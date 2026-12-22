/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useState } from 'react';
import { Loader2, Play } from 'lucide-react';
import { ChecklistView } from './components/ChecklistView';
import { LabGuideView } from './components/LabGuideView';
import { NodeInspector } from './components/NodeInspector';
import { OutputView } from './components/OutputView';
import { QuestionsView } from './components/QuestionsView';
import { WorkflowCanvas } from './components/WorkflowCanvas';
import { DEFAULT_CONFIG, INITIAL_NODE_STATES } from './data/defaults';
import type {
  AnalyzedReview,
  AppView,
  ExecutionSnapshot,
  RoutedReview,
  WorkflowConfig,
  WorkflowNodeId,
} from './types/workflow';
import { buildN8nWorkflowJson, downloadTextFile } from './utils/n8nExport';

const STORAGE_CONFIG_KEY = 'reviewflow_config_v1';
const STORAGE_ANSWERS_KEY = 'reviewflow_answers_v1';
const STORAGE_CHECKLIST_KEY = 'reviewflow_checklist_v1';

const NAV_ITEMS: Array<{ id: AppView; label: string }> = [
  { id: 'workflow', label: 'Workflow' },
  { id: 'output', label: 'Output' },
  { id: 'guide', label: 'Lab Guide' },
  { id: 'questions', label: 'Questions' },
  { id: 'checklist', label: 'Checklist' },
];

const INITIAL_CHECKLIST: Record<string, boolean> = {
  'chk-1': true,
  'chk-2': true,
  'chk-3': true,
  'chk-4': true,
  'chk-5': true,
  'chk-6': true,
  'chk-7': true,
  'chk-8': true,
  'chk-9': true,
};

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function pause(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export default function App() {
  const [activeView, setActiveView] = useState<AppView>('workflow');
  const [selectedNodeId, setSelectedNodeId] = useState<WorkflowNodeId>('ai_agent');

  const [config, setConfig] = useState<WorkflowConfig>(() => ({
    ...DEFAULT_CONFIG,
    ...readStorage<Partial<WorkflowConfig>>(STORAGE_CONFIG_KEY, {}),
  }));

  const [answers, setAnswers] = useState<Record<number, string>>(() =>
    readStorage<Record<number, string>>(STORAGE_ANSWERS_KEY, {})
  );

  const [checklist, setChecklist] = useState<Record<string, boolean>>(() =>
    readStorage<Record<string, boolean>>(STORAGE_CHECKLIST_KEY, INITIAL_CHECKLIST)
  );

  const [execution, setExecution] = useState<ExecutionSnapshot>({
    status: 'idle',
    activeNodeId: null,
    nodeStates: { ...INITIAL_NODE_STATES },
    generatedReviews: [],
    analyzedReviews: [],
    positiveBranch: [],
    negativeBranch: [],
    mergedOutput: [],
    errorMessage: null,
    startedAt: null,
    completedAt: null,
    durationMs: null,
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_CONFIG_KEY, JSON.stringify(config));
    } catch {
      // Ignore storage quota errors
    }
  }, [config]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_ANSWERS_KEY, JSON.stringify(answers));
    } catch {
      // Ignore storage quota errors
    }
  }, [answers]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_CHECKLIST_KEY, JSON.stringify(checklist));
    } catch {
      // Ignore storage quota errors
    }
  }, [checklist]);

  const handleUpdateConfig = (patch: Partial<WorkflowConfig>) => {
    setConfig((prev) => ({ ...prev, ...patch }));
  };

  const handleExportWorkflowJson = () => {
    const workflow = buildN8nWorkflowJson(config);
    downloadTextFile(
      'customer-review-analysis-n8n.json',
      JSON.stringify(workflow, null, 2),
      'application/json'
    );
  };

  const handleOpenNodeFromGuide = (nodeId: WorkflowNodeId) => {
    setSelectedNodeId(nodeId);
    setActiveView('workflow');
  };

  const handleRunWorkflow = async () => {
    if (execution.status === 'running') return;
    const startedMs = Date.now();
    const startedAt = new Date(startedMs).toISOString();

    setExecution({
      status: 'running',
      activeNodeId: 'trigger',
      nodeStates: {
        ...INITIAL_NODE_STATES,
        trigger: 'running',
      },
      generatedReviews: [],
      analyzedReviews: [],
      positiveBranch: [],
      negativeBranch: [],
      mergedOutput: [],
      errorMessage: null,
      startedAt,
      completedAt: null,
      durationMs: null,
    });

    try {
      await pause(220);

      // Step 2: Code node generates dummy reviews
      const generated = config.reviews.map((r) => ({ ...r }));
      setExecution((prev) => ({
        ...prev,
        activeNodeId: 'code_generate',
        generatedReviews: generated,
        nodeStates: {
          ...prev.nodeStates,
          trigger: 'success',
          code_generate: 'running',
        },
      }));
      await pause(260);

      // Step 3–6: AI Agent + Groq Chat Model (real server-side AI call)
      setExecution((prev) => ({
        ...prev,
        activeNodeId: 'ai_agent',
        nodeStates: {
          ...prev.nodeStates,
          code_generate: 'success',
          ai_agent: 'running',
          groq_model: 'running',
        },
      }));

      const response = await fetch('/api/analyze-reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          reviews: generated,
          systemPrompt: config.systemPrompt,
          userPromptTemplate: config.userPromptTemplate,
          thinkingLevel: config.thinkingLevel,
        }),
      });

      const payload = (await response.json()) as {
        results?: AnalyzedReview[];
        error?: string;
      };

      if (!response.ok || !Array.isArray(payload.results)) {
        throw new Error(payload.error || 'Failed to analyze customer reviews.');
      }

      const analyzed = payload.results;

      // Step 7: IF Node
      setExecution((prev) => ({
        ...prev,
        activeNodeId: 'if_node',
        analyzedReviews: analyzed,
        nodeStates: {
          ...prev.nodeStates,
          ai_agent: 'success',
          groq_model: 'success',
          if_node: 'running',
        },
      }));
      await pause(240);

      // Step 8: Edit Fields (Positive / Negative branches)
      const positiveItems: RoutedReview[] = [];
      const negativeItems: RoutedReview[] = [];

      analyzed.forEach((item) => {
        const isPositive =
          config.ifRule === 'sentiment_positive'
            ? item.sentiment === 'Positive'
            : item.rating >= 4;

        if (isPositive) {
          positiveItems.push({
            ...item,
            branch: 'Positive',
            route: config.positiveRouteLabel,
            followUpAction: config.positiveFollowUp,
            slaHours: config.positiveSlaHours,
            tag: 'Promoter',
          });
        } else {
          negativeItems.push({
            ...item,
            branch: 'Negative',
            route: config.negativeRouteLabel,
            followUpAction: config.negativeFollowUp,
            slaHours: config.negativeSlaHours,
            tag: 'Urgent Follow-Up',
          });
        }
      });

      setExecution((prev) => ({
        ...prev,
        activeNodeId: 'edit_positive',
        positiveBranch: positiveItems,
        negativeBranch: negativeItems,
        nodeStates: {
          ...prev.nodeStates,
          if_node: 'success',
          edit_positive: 'running',
          edit_negative: 'running',
        },
      }));
      await pause(260);

      // Step 9: Merge Node
      let merged: RoutedReview[];
      if (config.mergeMode === 'append') {
        merged = [...positiveItems, ...negativeItems];
      } else {
        merged = [];
        const maxLen = Math.max(positiveItems.length, negativeItems.length);
        for (let i = 0; i < maxLen; i++) {
          if (positiveItems[i]) merged.push(positiveItems[i]);
          if (negativeItems[i]) merged.push(negativeItems[i]);
        }
      }

      setExecution((prev) => ({
        ...prev,
        activeNodeId: 'merge',
        nodeStates: {
          ...prev.nodeStates,
          edit_positive: 'success',
          edit_negative: 'success',
          merge: 'running',
        },
      }));
      await pause(220);

      // Step 10: Final Code Output (return $input.all())
      const completedMs = Date.now();
      setExecution((prev) => ({
        ...prev,
        status: 'completed',
        activeNodeId: 'final_code',
        mergedOutput: merged,
        nodeStates: {
          ...prev.nodeStates,
          merge: 'success',
          final_code: 'success',
        },
        completedAt: new Date(completedMs).toISOString(),
        durationMs: completedMs - startedMs,
      }));

      setChecklist((prev) => ({
        ...prev,
        'chk-10': true,
        'chk-11': true,
      }));
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Unexpected workflow execution error.';
      setExecution((prev) => ({
        ...prev,
        status: 'error',
        errorMessage: message,
        nodeStates: {
          ...prev.nodeStates,
          ai_agent: 'error',
          groq_model: 'error',
        },
      }));
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F7F9] text-[#111827]">
      {/* Strictly 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 h-16 px-6 flex items-center justify-between gap-8 bg-white border-b border-[#E4E7EC]">
        <a
          href="#workflow"
          onClick={(e) => {
            e.preventDefault();
            setActiveView('workflow');
          }}
          className="text-lg font-bold tracking-tight text-[#111827] whitespace-nowrap shrink-0"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          ReviewFlow Lab
        </a>

        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-6 text-sm font-medium"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveView(item.id)}
                className={`py-1 transition-colors whitespace-nowrap shrink-0 border-b-2 ${
                  isActive
                    ? 'text-[#111827] border-[#EA580C]'
                    : 'text-[#667085] border-transparent hover:text-[#111827]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="shrink-0">
          <button
            type="button"
            onClick={handleRunWorkflow}
            disabled={execution.status === 'running'}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#EA580C] rounded-lg hover:bg-[#C2410C] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0"
          >
            {execution.status === 'running' ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Play className="w-3.5 h-3.5" />
            )}
            {execution.status === 'running' ? 'Running...' : 'Execute Workflow'}
          </button>
        </div>
      </header>

      {/* Mobile Navigation Tabs */}
      <div className="md:hidden flex items-center gap-1 px-4 py-2 bg-white border-b border-[#E4E7EC] overflow-x-auto">
        {NAV_ITEMS.map((item) => {
          const isActive = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveView(item.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 ${
                isActive ? 'bg-[#FFF1EB] text-[#C2410C]' : 'text-[#667085]'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-[1440px] mx-auto px-4 sm:px-6 py-6 space-y-6">
        {activeView === 'workflow' && (
          <>
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <h1 className="text-2xl sm:text-[26px] font-semibold text-[#111827] tracking-tight text-balance">
                  AI Customer Review Analysis Agent
                </h1>
                <p className="text-sm text-[#667085] mt-1">
                  n8n + Groq workflow simulator · Sentiment classification, priority triage, automated replies, and branch merging
                </p>
              </div>
            </div>

            {execution.status === 'error' && execution.errorMessage && (
              <div className="px-4 py-3 rounded-lg border border-[#FECACA] bg-[#FEF2F2] text-sm text-[#B91C1C]">
                {execution.errorMessage}
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_390px] gap-5 items-stretch">
              <WorkflowCanvas
                selectedNodeId={selectedNodeId}
                onSelectNode={setSelectedNodeId}
                config={config}
                execution={execution}
                onRunWorkflow={handleRunWorkflow}
                onExportWorkflowJson={handleExportWorkflowJson}
                onOpenOutput={() => setActiveView('output')}
              />
              <NodeInspector
                selectedNodeId={selectedNodeId}
                config={config}
                execution={execution}
                onUpdateConfig={handleUpdateConfig}
                onRunWorkflow={handleRunWorkflow}
              />
            </div>

            {/* Inline Execution Output Preview for easy canvas + table screenshots */}
            {execution.status === 'completed' && (
              <section className="space-y-3 pt-2">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-semibold text-[#111827]">
                    Final Code Output Preview
                  </h2>
                  <button
                    type="button"
                    onClick={() => setActiveView('output')}
                    className="text-xs font-medium text-[#EA580C] hover:text-[#C2410C]"
                  >
                    Open full output view
                  </button>
                </div>
                <OutputView execution={execution} onRunWorkflow={handleRunWorkflow} />
              </section>
            )}
          </>
        )}

        {activeView === 'output' && (
          <OutputView execution={execution} onRunWorkflow={handleRunWorkflow} />
        )}

        {activeView === 'guide' && (
          <LabGuideView onOpenNode={handleOpenNodeFromGuide} />
        )}

        {activeView === 'questions' && (
          <QuestionsView
            answers={answers}
            onChangeAnswer={(num, val) => setAnswers((prev) => ({ ...prev, [num]: val }))}
          />
        )}

        {activeView === 'checklist' && (
          <ChecklistView
            checkedMap={checklist}
            onToggleItem={(id) => setChecklist((prev) => ({ ...prev, [id]: !prev[id] }))}
            onReset={() => setChecklist({})}
          />
        )}
      </main>
    </div>
  );
}
