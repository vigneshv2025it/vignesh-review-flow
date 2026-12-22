import type { WorkflowConfig } from '../types/workflow';
import { generateDummyReviewsCode } from '../data/defaults';

export function buildN8nWorkflowJson(config: WorkflowConfig) {
  return {
    name: 'AI-Powered Customer Review Analysis Agent (Groq)',
    nodes: [
      {
        parameters: {},
        id: 'manual-trigger',
        name: 'Manual Trigger',
        type: 'n8n-nodes-base.manualTrigger',
        typeVersion: 1,
        position: [120, 260],
      },
      {
        parameters: {
          jsCode: generateDummyReviewsCode(config.reviews),
        },
        id: 'code-generate',
        name: 'Code (Generate Dummy Reviews)',
        type: 'n8n-nodes-base.code',
        typeVersion: 2,
        position: [340, 260],
      },
      {
        parameters: {
          model: 'llama-3.3-70b-versatile',
          options: {},
        },
        id: 'groq-chat-model',
        name: 'Groq Chat Model',
        type: '@n8n/n8n-nodes-langchain.lmChatGroq',
        typeVersion: 1,
        position: [560, 480],
      },
      {
        parameters: {
          promptType: 'define',
          text: config.userPromptTemplate,
          options: {
            systemMessage: config.systemPrompt,
          },
        },
        id: 'ai-agent',
        name: 'AI Agent',
        type: '@n8n/n8n-nodes-langchain.agent',
        typeVersion: 1.7,
        position: [560, 260],
      },
      {
        parameters: {
          conditions: {
            options: { caseSensitive: false },
            conditions: [
              config.ifRule === 'sentiment_positive'
                ? {
                    leftValue: '={{ $json.sentiment }}',
                    rightValue: 'Positive',
                    operator: { type: 'string', operation: 'equals' },
                  }
                : {
                    leftValue: '={{ $json.rating }}',
                    rightValue: 4,
                    operator: { type: 'number', operation: 'gte' },
                  },
            ],
            combinator: 'and',
          },
        },
        id: 'if-node',
        name: 'IF',
        type: 'n8n-nodes-base.if',
        typeVersion: 2,
        position: [820, 260],
      },
      {
        parameters: {
          assignments: {
            assignments: [
              { id: 'pos-route', name: 'route', value: config.positiveRouteLabel, type: 'string' },
              { id: 'pos-action', name: 'followUpAction', value: config.positiveFollowUp, type: 'string' },
              { id: 'pos-sla', name: 'slaHours', value: config.positiveSlaHours, type: 'number' },
              { id: 'pos-tag', name: 'tag', value: 'Promoter', type: 'string' },
            ],
          },
          includeOtherFields: true,
        },
        id: 'edit-positive',
        name: 'Edit Fields (Positive)',
        type: 'n8n-nodes-base.set',
        typeVersion: 3.4,
        position: [1060, 140],
      },
      {
        parameters: {
          assignments: {
            assignments: [
              { id: 'neg-route', name: 'route', value: config.negativeRouteLabel, type: 'string' },
              { id: 'neg-action', name: 'followUpAction', value: config.negativeFollowUp, type: 'string' },
              { id: 'neg-sla', name: 'slaHours', value: config.negativeSlaHours, type: 'number' },
              { id: 'neg-tag', name: 'tag', value: 'Urgent Follow-Up', type: 'string' },
            ],
          },
          includeOtherFields: true,
        },
        id: 'edit-negative',
        name: 'Edit Fields (Negative)',
        type: 'n8n-nodes-base.set',
        typeVersion: 3.4,
        position: [1060, 380],
      },
      {
        parameters: {
          mode: config.mergeMode === 'append' ? 'append' : 'combineByPosition',
        },
        id: 'merge-node',
        name: 'Merge',
        type: 'n8n-nodes-base.merge',
        typeVersion: 3,
        position: [1300, 260],
      },
      {
        parameters: {
          jsCode: 'return $input.all();',
        },
        id: 'final-code',
        name: 'Final Code Output',
        type: 'n8n-nodes-base.code',
        typeVersion: 2,
        position: [1520, 260],
      },
    ],
    connections: {
      'Manual Trigger': {
        main: [[{ node: 'Code (Generate Dummy Reviews)', type: 'main', index: 0 }]],
      },
      'Code (Generate Dummy Reviews)': {
        main: [[{ node: 'AI Agent', type: 'main', index: 0 }]],
      },
      'Groq Chat Model': {
        ai_languageModel: [[{ node: 'AI Agent', type: 'ai_languageModel', index: 0 }]],
      },
      'AI Agent': {
        main: [[{ node: 'IF', type: 'main', index: 0 }]],
      },
      IF: {
        main: [
          [{ node: 'Edit Fields (Positive)', type: 'main', index: 0 }],
          [{ node: 'Edit Fields (Negative)', type: 'main', index: 0 }],
        ],
      },
      'Edit Fields (Positive)': {
        main: [[{ node: 'Merge', type: 'main', index: 0 }]],
      },
      'Edit Fields (Negative)': {
        main: [[{ node: 'Merge', type: 'main', index: 1 }]],
      },
      Merge: {
        main: [[{ node: 'Final Code Output', type: 'main', index: 0 }]],
      },
    },
    active: false,
    settings: { executionOrder: 'v1' },
  };
}

export function downloadTextFile(filename: string, content: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
