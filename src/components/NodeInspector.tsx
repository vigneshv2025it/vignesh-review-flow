import React, { useState } from 'react';
import { Plus, RotateCcw, Trash2 } from 'lucide-react';
import type {
  CustomerReview,
  ExecutionSnapshot,
  WorkflowConfig,
  WorkflowNodeId,
} from '../types/workflow';
import {
  DEFAULT_REVIEWS,
  DEFAULT_SYSTEM_PROMPT,
  DEFAULT_USER_PROMPT_TEMPLATE,
  generateDummyReviewsCode,
  interpolatePromptPreview,
} from '../data/defaults';

interface NodeInspectorProps {
  selectedNodeId: WorkflowNodeId;
  config: WorkflowConfig;
  execution: ExecutionSnapshot;
  onUpdateConfig: (patch: Partial<WorkflowConfig>) => void;
  onRunWorkflow: () => void;
}

const NODE_TITLES: Record<WorkflowNodeId, { title: string; typeLabel: string }> = {
  trigger: { title: 'Manual Trigger', typeLabel: 'n8n-nodes-base.manualTrigger' },
  code_generate: { title: 'Code (Generate Dummy Reviews)', typeLabel: 'n8n-nodes-base.code' },
  groq_model: { title: 'Groq Chat Model', typeLabel: 'lmChatGroq sub-node' },
  ai_agent: { title: 'AI Agent', typeLabel: 'langchain.agent' },
  if_node: { title: 'IF Node', typeLabel: 'n8n-nodes-base.if' },
  edit_positive: { title: 'Edit Fields (Positive)', typeLabel: 'n8n-nodes-base.set' },
  edit_negative: { title: 'Edit Fields (Negative)', typeLabel: 'n8n-nodes-base.set' },
  merge: { title: 'Merge Node', typeLabel: 'n8n-nodes-base.merge' },
  final_code: { title: 'Final Code Output', typeLabel: 'n8n-nodes-base.code' },
};

export const NodeInspector: React.FC<NodeInspectorProps> = ({
  selectedNodeId,
  config,
  execution,
  onUpdateConfig,
  onRunWorkflow,
}) => {
  const [newCustomer, setNewCustomer] = useState('');
  const [newProduct, setNewProduct] = useState('');
  const [newRating, setNewRating] = useState(5);
  const [newReviewText, setNewReviewText] = useState('');
  const [showJsPreview, setShowJsPreview] = useState(false);

  const meta = NODE_TITLES[selectedNodeId];
  const sampleReview = config.reviews[0] ?? DEFAULT_REVIEWS[0];

  const handleAddReview = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCustomer.trim() || !newProduct.trim() || !newReviewText.trim()) return;
    const item: CustomerReview = {
      id: `rev-${Date.now()}`,
      customerName: newCustomer.trim(),
      product: newProduct.trim(),
      rating: newRating,
      review: newReviewText.trim(),
    };
    onUpdateConfig({ reviews: [...config.reviews, item] });
    setNewCustomer('');
    setNewProduct('');
    setNewRating(5);
    setNewReviewText('');
  };

  const handleRemoveReview = (id: string) => {
    if (config.reviews.length <= 1) return;
    onUpdateConfig({ reviews: config.reviews.filter((r) => r.id !== id) });
  };

  const insertVariable = (token: string) => {
    onUpdateConfig({
      userPromptTemplate: `${config.userPromptTemplate}${config.userPromptTemplate.endsWith(' ') || config.userPromptTemplate.endsWith('\n') ? '' : ' '}${token}`,
    });
  };

  return (
    <aside className="flex flex-col rounded-xl border border-[#E4E7EC] bg-white overflow-hidden h-full">
      <div className="px-4 py-3.5 border-b border-[#E4E7EC]">
        <h2 className="text-sm font-semibold text-[#111827] leading-snug">{meta.title}</h2>
        <div className="text-xs font-mono text-[#667085] mt-0.5">{meta.typeLabel}</div>
      </div>

      <div className="p-4 flex-1 overflow-y-auto space-y-5 text-sm">
        {/* Manual Trigger */}
        {selectedNodeId === 'trigger' && (
          <div className="space-y-4">
            <p className="text-[#475467] leading-relaxed">
              Starts the review analysis workflow manually when you click Execute Workflow. Ideal for testing dummy payloads and inspecting node-by-node routing before switching to a live webhook or schedule.
            </p>
            <div className="pt-2 border-t border-[#F2F4F7] space-y-2 text-xs text-[#475467]">
              <div className="flex justify-between py-1">
                <span>Trigger mode</span>
                <span className="font-medium text-[#111827]">On click</span>
              </div>
              <div className="flex justify-between py-1">
                <span>Last run</span>
                <span className="font-mono text-[#111827] tabular-nums">
                  {execution.completedAt ? new Date(execution.completedAt).toLocaleTimeString() : 'Not run yet'}
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={onRunWorkflow}
              disabled={execution.status === 'running'}
              className="w-full py-2 px-4 rounded-lg bg-[#EA580C] text-white text-sm font-medium hover:bg-[#C2410C] disabled:opacity-50 transition-colors"
            >
              {execution.status === 'running' ? 'Executing...' : 'Execute Workflow'}
            </button>
          </div>
        )}

        {/* Code Node: Generate Dummy Reviews */}
        {selectedNodeId === 'code_generate' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1 p-0.5 bg-[#F2F4F7] rounded-lg">
                <button
                  type="button"
                  onClick={() => setShowJsPreview(false)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors ${
                    !showJsPreview ? 'bg-white text-[#111827] shadow-xs' : 'text-[#667085] hover:text-[#111827]'
                  }`}
                >
                  Reviews ({config.reviews.length})
                </button>
                <button
                  type="button"
                  onClick={() => setShowJsPreview(true)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors ${
                    showJsPreview ? 'bg-white text-[#111827] shadow-xs' : 'text-[#667085] hover:text-[#111827]'
                  }`}
                >
                  JS Code
                </button>
              </div>
              <button
                type="button"
                onClick={() => onUpdateConfig({ reviews: DEFAULT_REVIEWS })}
                className="flex items-center gap-1 text-xs text-[#667085] hover:text-[#111827]"
                title="Reset sample reviews"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset
              </button>
            </div>

            {showJsPreview ? (
              <div className="space-y-2">
                <p className="text-xs text-[#667085]">
                  Generated n8n JavaScript Code node output matching your active review items:
                </p>
                <pre className="p-3 rounded-lg bg-[#0F172A] text-[#E2E8F0] font-mono text-[11px] leading-relaxed overflow-x-auto max-h-[300px]">
                  {generateDummyReviewsCode(config.reviews)}
                </pre>
              </div>
            ) : (
              <>
                <div className="divide-y divide-[#F2F4F7] border border-[#E4E7EC] rounded-lg overflow-hidden">
                  {config.reviews.map((rev) => (
                    <div key={rev.id} className="p-3 bg-white flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 text-xs font-medium text-[#111827] tabular-nums">
                          <span>{rev.customerName}</span>
                          <span aria-hidden="true" className="text-[#98A2B3]">·</span>
                          <span className="truncate">{rev.product}</span>
                          <span aria-hidden="true" className="text-[#98A2B3]">·</span>
                          <span className="text-[#475467]">{rev.rating}/5</span>
                        </div>
                        <p className="text-xs text-[#667085] mt-1 leading-snug">{rev.review}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemoveReview(rev.id)}
                        disabled={config.reviews.length <= 1}
                        className="p-1 text-[#98A2B3] hover:text-[#DC2626] disabled:opacity-30 shrink-0"
                        aria-label={`Remove ${rev.customerName}'s review`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>

                <form onSubmit={handleAddReview} className="space-y-2.5 pt-2 border-t border-[#F2F4F7]">
                  <div className="text-xs font-semibold text-[#111827]">Add Customer Review</div>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      placeholder="Customer name"
                      value={newCustomer}
                      onChange={(e) => setNewCustomer(e.target.value)}
                      className="px-2.5 py-1.5 text-xs rounded-lg border border-[#D0D5DD] bg-white focus:border-[#EA580C] outline-none"
                    />
                    <input
                      type="text"
                      placeholder="Product name"
                      value={newProduct}
                      onChange={(e) => setNewProduct(e.target.value)}
                      className="px-2.5 py-1.5 text-xs rounded-lg border border-[#D0D5DD] bg-white focus:border-[#EA580C] outline-none"
                    />
                  </div>
                  <select
                    value={newRating}
                    onChange={(e) => setNewRating(Number(e.target.value))}
                    className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#D0D5DD] bg-white focus:border-[#EA580C] outline-none"
                  >
                    <option value={5}>5 — Excellent</option>
                    <option value={4}>4 — Good</option>
                    <option value={3}>3 — Mixed</option>
                    <option value={2}>2 — Poor</option>
                    <option value={1}>1 — Very Poor</option>
                  </select>
                  <textarea
                    rows={2}
                    placeholder="Write review text..."
                    value={newReviewText}
                    onChange={(e) => setNewReviewText(e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#D0D5DD] bg-white focus:border-[#EA580C] outline-none resize-none"
                  />
                  <button
                    type="submit"
                    className="w-full flex items-center justify-center gap-1.5 py-1.5 px-3 text-xs font-medium text-[#111827] bg-[#F2F4F7] hover:bg-[#E4E7EC] rounded-lg transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add to Dummy Dataset
                  </button>
                </form>
              </>
            )}
          </div>
        )}

        {/* Groq Chat Model Sub-Node */}
        {selectedNodeId === 'groq_model' && (
          <div className="space-y-4">
            <p className="text-[#475467] leading-relaxed">
              This sub-node connects to the AI Agent&apos;s Chat Model port. In n8n, it specifies the LLM engine responsible for sentiment classification, priority triage, and reply drafting.
            </p>
            <div className="space-y-3 pt-2 border-t border-[#F2F4F7]">
              <div>
                <label className="block text-xs font-medium text-[#344054] mb-1">
                  n8n Export Model Target
                </label>
                <div className="px-3 py-2 rounded-lg border border-[#E4E7EC] bg-[#F9FAFB] text-xs font-mono text-[#111827]">
                  llama-3.3-70b-versatile
                </div>
                <p className="text-[11px] text-[#667085] mt-1">
                  Used in exported n8n workflow JSON. Live runs in this studio execute through the built-in server-side AI endpoint.
                </p>
              </div>
              <div>
                <label htmlFor="reasoning-depth" className="block text-xs font-medium text-[#344054] mb-1">
                  Reasoning Depth
                </label>
                <select
                  id="reasoning-depth"
                  value={config.thinkingLevel}
                  onChange={(e) =>
                    onUpdateConfig({ thinkingLevel: e.target.value as 'minimal' | 'low' | 'medium' })
                  }
                  className="w-full px-3 py-2 text-xs rounded-lg border border-[#D0D5DD] bg-white focus:border-[#EA580C] outline-none"
                >
                  <option value="minimal">Minimal (Fastest triage)</option>
                  <option value="low">Low (Balanced speed &amp; accuracy)</option>
                  <option value="medium">Medium (Deeper nuance detection)</option>
                </select>
              </div>
            </div>
          </div>
        )}

        {/* AI Agent */}
        {selectedNodeId === 'ai_agent' && (
          <div className="space-y-4">
            <div>
              <div className="flex items-center justify-between mb-1">
                <label htmlFor="sys-prompt" className="text-xs font-medium text-[#344054]">
                  System Prompt
                </label>
                <button
                  type="button"
                  onClick={() => onUpdateConfig({ systemPrompt: DEFAULT_SYSTEM_PROMPT })}
                  className="text-[11px] text-[#667085] hover:text-[#111827]"
                >
                  Reset
                </button>
              </div>
              <textarea
                id="sys-prompt"
                rows={6}
                value={config.systemPrompt}
                onChange={(e) => onUpdateConfig({ systemPrompt: e.target.value })}
                className="w-full px-3 py-2 font-mono text-[11.5px] leading-relaxed rounded-lg border border-[#D0D5DD] bg-white focus:border-[#EA580C] outline-none"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label htmlFor="user-prompt" className="text-xs font-medium text-[#344054]">
                  User Prompt Template
                </label>
                <button
                  type="button"
                  onClick={() => onUpdateConfig({ userPromptTemplate: DEFAULT_USER_PROMPT_TEMPLATE })}
                  className="text-[11px] text-[#667085] hover:text-[#111827]"
                >
                  Reset
                </button>
              </div>
              <div className="flex flex-wrap gap-1 mb-2">
                {['customerName', 'product', 'rating', 'review'].map((field) => (
                  <button
                    key={field}
                    type="button"
                    onClick={() => insertVariable(`{{ $json.${field} }}`)}
                    className="px-2 py-1 text-[10.5px] font-mono text-[#6D28D9] bg-[#F5F3FF] hover:bg-[#EDE9FE] rounded transition-colors"
                  >
                    + $json.{field}
                  </button>
                ))}
              </div>
              <textarea
                id="user-prompt"
                rows={5}
                value={config.userPromptTemplate}
                onChange={(e) => onUpdateConfig({ userPromptTemplate: e.target.value })}
                className="w-full px-3 py-2 font-mono text-[11.5px] leading-relaxed rounded-lg border border-[#D0D5DD] bg-white focus:border-[#EA580C] outline-none"
              />
            </div>

            <div className="pt-3 border-t border-[#F2F4F7]">
              <div className="text-xs font-medium text-[#344054] mb-1.5">
                Live Interpolation Preview ({sampleReview.customerName})
              </div>
              <pre className="p-2.5 rounded-lg bg-[#F9FAFB] border border-[#E4E7EC] font-mono text-[11px] text-[#344054] whitespace-pre-wrap leading-relaxed">
                {interpolatePromptPreview(config.userPromptTemplate, sampleReview)}
              </pre>
            </div>
          </div>
        )}

        {/* IF Node */}
        {selectedNodeId === 'if_node' && (
          <div className="space-y-4">
            <p className="text-[#475467] leading-relaxed">
              Evaluates every AI Agent output item and routes it down the True (Positive) or False (Negative / Neutral) branch.
            </p>
            <div>
              <label htmlFor="if-rule" className="block text-xs font-medium text-[#344054] mb-1.5">
                Routing Condition
              </label>
              <select
                id="if-rule"
                value={config.ifRule}
                onChange={(e) =>
                  onUpdateConfig({ ifRule: e.target.value as 'sentiment_positive' | 'rating_gte_4' })
                }
                className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-[#D0D5DD] bg-white focus:border-[#EA580C] outline-none"
              >
                <option value="sentiment_positive">{'{{ $json.sentiment }} === "Positive"'}</option>
                <option value="rating_gte_4">{'{{ $json.rating }} >= 4'}</option>
              </select>
            </div>
            {execution.status === 'completed' && (
              <div className="pt-3 border-t border-[#F2F4F7] space-y-2 text-xs tabular-nums">
                <div className="flex justify-between">
                  <span className="text-[#059669] font-medium">True branch (Positive)</span>
                  <span className="font-mono text-[#111827]">{execution.positiveBranch.length} items</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#DC2626] font-medium">False branch (Negative / Other)</span>
                  <span className="font-mono text-[#111827]">{execution.negativeBranch.length} items</span>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Edit Fields Positive */}
        {selectedNodeId === 'edit_positive' && (
          <div className="space-y-3.5">
            <p className="text-[#475467] leading-relaxed text-xs">
              Fields assigned to every item routed through the <strong className="text-[#059669]">Positive (True)</strong> branch.
            </p>
            <div>
              <label className="block text-xs font-medium text-[#344054] mb-1">Route Label</label>
              <input
                type="text"
                value={config.positiveRouteLabel}
                onChange={(e) => onUpdateConfig({ positiveRouteLabel: e.target.value })}
                className="w-full px-3 py-1.5 text-xs rounded-lg border border-[#D0D5DD] bg-white focus:border-[#EA580C] outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#344054] mb-1">Follow-Up Action</label>
              <textarea
                rows={2}
                value={config.positiveFollowUp}
                onChange={(e) => onUpdateConfig({ positiveFollowUp: e.target.value })}
                className="w-full px-3 py-1.5 text-xs rounded-lg border border-[#D0D5DD] bg-white focus:border-[#EA580C] outline-none resize-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#344054] mb-1">SLA Target (hours)</label>
              <input
                type="number"
                min={1}
                max={168}
                value={config.positiveSlaHours}
                onChange={(e) => onUpdateConfig({ positiveSlaHours: Math.max(1, Number(e.target.value) || 24) })}
                className="w-full px-3 py-1.5 text-xs font-mono tabular-nums rounded-lg border border-[#D0D5DD] bg-white focus:border-[#EA580C] outline-none"
              />
            </div>
          </div>
        )}

        {/* Edit Fields Negative */}
        {selectedNodeId === 'edit_negative' && (
          <div className="space-y-3.5">
            <p className="text-[#475467] leading-relaxed text-xs">
              Fields assigned to every item routed through the <strong className="text-[#DC2626]">Negative / Other (False)</strong> branch.
            </p>
            <div>
              <label className="block text-xs font-medium text-[#344054] mb-1">Route Label</label>
              <input
                type="text"
                value={config.negativeRouteLabel}
                onChange={(e) => onUpdateConfig({ negativeRouteLabel: e.target.value })}
                className="w-full px-3 py-1.5 text-xs rounded-lg border border-[#D0D5DD] bg-white focus:border-[#EA580C] outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#344054] mb-1">Follow-Up Action</label>
              <textarea
                rows={2}
                value={config.negativeFollowUp}
                onChange={(e) => onUpdateConfig({ negativeFollowUp: e.target.value })}
                className="w-full px-3 py-1.5 text-xs rounded-lg border border-[#D0D5DD] bg-white focus:border-[#EA580C] outline-none resize-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#344054] mb-1">SLA Target (hours)</label>
              <input
                type="number"
                min={1}
                max={168}
                value={config.negativeSlaHours}
                onChange={(e) => onUpdateConfig({ negativeSlaHours: Math.max(1, Number(e.target.value) || 4) })}
                className="w-full px-3 py-1.5 text-xs font-mono tabular-nums rounded-lg border border-[#D0D5DD] bg-white focus:border-[#EA580C] outline-none"
              />
            </div>
          </div>
        )}

        {/* Merge Node */}
        {selectedNodeId === 'merge' && (
          <div className="space-y-4">
            <p className="text-[#475467] leading-relaxed">
              Combines both Edit Fields branches back into one unified output stream.
            </p>
            <div>
              <label htmlFor="merge-mode" className="block text-xs font-medium text-[#344054] mb-1">
                Merge Mode
              </label>
              <select
                id="merge-mode"
                value={config.mergeMode}
                onChange={(e) =>
                  onUpdateConfig({ mergeMode: e.target.value as 'append' | 'combine_by_position' })
                }
                className="w-full px-3 py-2 text-xs rounded-lg border border-[#D0D5DD] bg-white focus:border-[#EA580C] outline-none"
              >
                <option value="append">Append (Keep all items from both branches)</option>
                <option value="combine_by_position">Interleave by position (Demo comparison)</option>
              </select>
            </div>
            {execution.status === 'completed' && (
              <div className="pt-3 border-t border-[#F2F4F7] text-xs space-y-1.5 tabular-nums text-[#475467]">
                <div className="flex justify-between">
                  <span>Input 1 (Positive)</span>
                  <span className="font-mono text-[#111827]">{execution.positiveBranch.length}</span>
                </div>
                <div className="flex justify-between">
                  <span>Input 2 (Negative / Other)</span>
                  <span className="font-mono text-[#111827]">{execution.negativeBranch.length}</span>
                </div>
                <div className="flex justify-between pt-1.5 border-t border-[#F2F4F7] font-medium text-[#111827]">
                  <span>Merged total</span>
                  <span className="font-mono">{execution.mergedOutput.length}</span>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Final Code Output */}
        {selectedNodeId === 'final_code' && (
          <div className="space-y-4">
            <p className="text-[#475467] leading-relaxed">
              The final JavaScript Code node collects and returns every merged review item ready for inspection, CSV export, Google Sheets, or email automation.
            </p>
            <pre className="p-3 rounded-lg bg-[#0F172A] text-[#E2E8F0] font-mono text-xs">
              {'return $input.all();'}
            </pre>
            {execution.mergedOutput.length > 0 && (
              <div className="pt-2 border-t border-[#F2F4F7] text-xs space-y-2">
                <div className="font-medium text-[#111827] tabular-nums">
                  Sample item ({execution.mergedOutput.length} total):
                </div>
                <pre className="p-2.5 rounded-lg bg-[#F9FAFB] border border-[#E4E7EC] font-mono text-[10.5px] text-[#344054] overflow-x-auto max-h-[200px]">
                  {JSON.stringify(execution.mergedOutput[0], null, 2)}
                </pre>
              </div>
            )}
          </div>
        )}
      </div>
    </aside>
  );
};
