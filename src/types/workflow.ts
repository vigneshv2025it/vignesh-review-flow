export type WorkflowNodeId =
  | 'trigger'
  | 'code_generate'
  | 'groq_model'
  | 'ai_agent'
  | 'if_node'
  | 'edit_positive'
  | 'edit_negative'
  | 'merge'
  | 'final_code';

export type NodeRunState = 'idle' | 'running' | 'success' | 'error';

export type AppView = 'workflow' | 'output' | 'guide' | 'questions' | 'checklist';

export interface CustomerReview {
  id: string;
  customerName: string;
  product: string;
  rating: number;
  review: string;
}

export interface AnalyzedReview extends CustomerReview {
  sentiment: 'Positive' | 'Negative' | 'Neutral';
  priority: 'Low' | 'Medium' | 'High';
  reply: string;
  reasoning: string;
}

export interface RoutedReview extends AnalyzedReview {
  branch: 'Positive' | 'Negative';
  route: string;
  followUpAction: string;
  slaHours: number;
  tag: string;
}

export interface WorkflowConfig {
  reviews: CustomerReview[];
  systemPrompt: string;
  userPromptTemplate: string;
  thinkingLevel: 'minimal' | 'low' | 'medium';
  ifRule: 'sentiment_positive' | 'rating_gte_4';
  positiveRouteLabel: string;
  positiveFollowUp: string;
  positiveSlaHours: number;
  negativeRouteLabel: string;
  negativeFollowUp: string;
  negativeSlaHours: number;
  mergeMode: 'append' | 'combine_by_position';
}

export interface ExecutionSnapshot {
  status: 'idle' | 'running' | 'completed' | 'error';
  activeNodeId: WorkflowNodeId | null;
  nodeStates: Record<WorkflowNodeId, NodeRunState>;
  generatedReviews: CustomerReview[];
  analyzedReviews: AnalyzedReview[];
  positiveBranch: RoutedReview[];
  negativeBranch: RoutedReview[];
  mergedOutput: RoutedReview[];
  errorMessage: string | null;
  startedAt: string | null;
  completedAt: string | null;
  durationMs: number | null;
}

export interface LabStep {
  number: number;
  title: string;
  nodeId?: WorkflowNodeId;
  summary: string;
  details: string;
  codeSnippet?: string;
}

export interface AnalysisQuestionItem {
  number: number;
  question: string;
  sampleAnswer: string;
}

export interface ChecklistItem {
  id: string;
  label: string;
  note: string;
}
