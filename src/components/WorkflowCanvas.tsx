import React, { useState } from 'react';
import {
  AlertCircle,
  Bot,
  CheckCircle2,
  Code2,
  GitBranch,
  Loader2,
  Merge,
  MousePointerClick,
  PenLine,
  Sparkles,
  Terminal,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type { ExecutionSnapshot, WorkflowConfig, WorkflowNodeId } from '../types/workflow';

interface WorkflowCanvasProps {
  selectedNodeId: WorkflowNodeId;
  onSelectNode: (id: WorkflowNodeId) => void;
  config: WorkflowConfig;
  execution: ExecutionSnapshot;
  onRunWorkflow: () => void;
  onExportWorkflowJson: () => void;
  onOpenOutput: () => void;
}

interface NodeGeometry {
  id: WorkflowNodeId;
  title: string;
  subtitle: string;
  x: number;
  y: number;
  w: number;
  h: number;
  accentBg: string;
  accentColor: string;
  icon: React.FC<{ className?: string }>;
}

const CANVAS_W = 1190;
const CANVAS_H = 500;

const NODES: NodeGeometry[] = [
  {
    id: 'trigger',
    title: 'Manual Trigger',
    subtitle: 'On click execute',
    x: 24,
    y: 170,
    w: 146,
    h: 88,
    accentBg: 'bg-[#FFF1EB]',
    accentColor: 'text-[#EA580C]',
    icon: MousePointerClick,
  },
  {
    id: 'code_generate',
    title: 'Code',
    subtitle: 'Dummy Reviews',
    x: 210,
    y: 170,
    w: 152,
    h: 88,
    accentBg: 'bg-[#EFF6FF]',
    accentColor: 'text-[#2563EB]',
    icon: Code2,
  },
  {
    id: 'ai_agent',
    title: 'AI Agent',
    subtitle: 'Analyze & Reply',
    x: 404,
    y: 162,
    w: 176,
    h: 104,
    accentBg: 'bg-[#F5F3FF]',
    accentColor: 'text-[#6D28D9]',
    icon: Bot,
  },
  {
    id: 'groq_model',
    title: 'Groq Chat Model',
    subtitle: 'Chat Model port',
    x: 408,
    y: 356,
    w: 168,
    h: 84,
    accentBg: 'bg-[#FFF7ED]',
    accentColor: 'text-[#C2410C]',
    icon: Sparkles,
  },
  {
    id: 'if_node',
    title: 'IF',
    subtitle: 'Route Sentiment',
    x: 626,
    y: 170,
    w: 140,
    h: 88,
    accentBg: 'bg-[#FEF9C3]',
    accentColor: 'text-[#A16207]',
    icon: GitBranch,
  },
  {
    id: 'edit_positive',
    title: 'Edit Fields',
    subtitle: 'Positive Branch',
    x: 818,
    y: 66,
    w: 156,
    h: 88,
    accentBg: 'bg-[#ECFDF5]',
    accentColor: 'text-[#059669]',
    icon: PenLine,
  },
  {
    id: 'edit_negative',
    title: 'Edit Fields',
    subtitle: 'Negative Branch',
    x: 818,
    y: 274,
    w: 156,
    h: 88,
    accentBg: 'bg-[#FEF2F2]',
    accentColor: 'text-[#DC2626]',
    icon: PenLine,
  },
  {
    id: 'merge',
    title: 'Merge',
    subtitle: 'Append Mode',
    x: 1018,
    y: 170,
    w: 146,
    h: 88,
    accentBg: 'bg-[#F1F5F9]',
    accentColor: 'text-[#334155]',
    icon: Merge,
  },
];

const FINAL_NODE: NodeGeometry = {
  id: 'final_code',
  title: 'Final Code',
  subtitle: 'return $input.all()',
  x: 1018,
  y: 356,
  w: 146,
  h: 84,
  accentBg: 'bg-[#EFF6FF]',
  accentColor: 'text-[#1D4ED8]',
  icon: Terminal,
};

const ALL_NODES: NodeGeometry[] = [...NODES, FINAL_NODE];

function getNodeById(id: WorkflowNodeId): NodeGeometry {
  return ALL_NODES.find((n) => n.id === id)!;
}

function cubicPath(x1: number, y1: number, x2: number, y2: number): string {
  const dx = Math.max(40, Math.abs(x2 - x1) * 0.5);
  return `M ${x1} ${y1} C ${x1 + dx} ${y1}, ${x2 - dx} ${y2}, ${x2} ${y2}`;
}

export const WorkflowCanvas: React.FC<WorkflowCanvasProps> = ({
  selectedNodeId,
  onSelectNode,
  config,
  execution,
  onRunWorkflow,
  onExportWorkflowJson,
  onOpenOutput,
}) => {
  const [zoom, setZoom] = useState(0.9);

  const getItemCountText = (id: WorkflowNodeId): string | null => {
    if (execution.status === 'idle') {
      if (id === 'code_generate') return `${config.reviews.length} queued`;
      return null;
    }
    switch (id) {
      case 'trigger':
        return execution.nodeStates.trigger === 'success' ? '1 event' : null;
      case 'code_generate':
        return execution.generatedReviews.length > 0 ? `${execution.generatedReviews.length} items` : null;
      case 'ai_agent':
        return execution.analyzedReviews.length > 0 ? `${execution.analyzedReviews.length} items` : null;
      case 'groq_model':
        return execution.nodeStates.groq_model === 'success' ? 'Invoked' : null;
      case 'if_node':
        return execution.analyzedReviews.length > 0
          ? `${execution.positiveBranch.length} true · ${execution.negativeBranch.length} false`
          : null;
      case 'edit_positive':
        return execution.nodeStates.edit_positive === 'success' ? `${execution.positiveBranch.length} items` : null;
      case 'edit_negative':
        return execution.nodeStates.edit_negative === 'success' ? `${execution.negativeBranch.length} items` : null;
      case 'merge':
        return execution.nodeStates.merge === 'success' ? `${execution.mergedOutput.length} items` : null;
      case 'final_code':
        return execution.nodeStates.final_code === 'success' ? `${execution.mergedOutput.length} rows` : null;
    }
  };

  const trigger = getNodeById('trigger');
  const codeGen = getNodeById('code_generate');
  const agent = getNodeById('ai_agent');
  const groq = getNodeById('groq_model');
  const ifNode = getNodeById('if_node');
  const editPos = getNodeById('edit_positive');
  const editNeg = getNodeById('edit_negative');
  const merge = getNodeById('merge');
  const finalCode = getNodeById('final_code');

  const isRunning = execution.status === 'running';

  const edgeColor = (sourceId: WorkflowNodeId, defaultColor = '#98A2B3', customActive?: string) => {
    const state = execution.nodeStates[sourceId];
    if (state === 'running') return customActive || '#EA580C';
    if (state === 'success') return customActive || '#475467';
    if (state === 'error') return '#DC2626';
    return defaultColor;
  };

  const edges: Array<{
    key: string;
    d: string;
    stroke: string;
    dashed?: boolean;
    activeAnim?: boolean;
    label?: { x: number; y: number; text: string; color: string };
  }> = [
    {
      key: 'trigger-code',
      d: cubicPath(trigger.x + trigger.w, trigger.y + trigger.h / 2, codeGen.x, codeGen.y + codeGen.h / 2),
      stroke: edgeColor('trigger'),
      activeAnim: execution.nodeStates.code_generate === 'running',
    },
    {
      key: 'code-agent',
      d: cubicPath(codeGen.x + codeGen.w, codeGen.y + codeGen.h / 2, agent.x, agent.y + agent.h / 2),
      stroke: edgeColor('code_generate'),
      activeAnim: execution.nodeStates.ai_agent === 'running',
    },
    {
      key: 'groq-agent',
      d: `M ${groq.x + groq.w / 2} ${groq.y} C ${groq.x + groq.w / 2} ${groq.y - 36}, ${agent.x + agent.w / 2} ${agent.y + agent.h + 36}, ${agent.x + agent.w / 2} ${agent.y + agent.h}`,
      stroke: edgeColor('groq_model', '#C2410C', '#EA580C'),
      dashed: true,
      activeAnim: execution.nodeStates.groq_model === 'running',
      label: { x: groq.x + groq.w / 2, y: 312, text: 'Chat Model', color: '#9A3412' },
    },
    {
      key: 'agent-if',
      d: cubicPath(agent.x + agent.w, agent.y + agent.h / 2, ifNode.x, ifNode.y + ifNode.h / 2),
      stroke: edgeColor('ai_agent'),
      activeAnim: execution.nodeStates.if_node === 'running',
    },
    {
      key: 'if-pos',
      d: cubicPath(ifNode.x + ifNode.w, ifNode.y + 28, editPos.x, editPos.y + editPos.h / 2),
      stroke: edgeColor('if_node', '#059669', '#059669'),
      activeAnim: execution.nodeStates.edit_positive === 'running',
      label: { x: 786, y: 122, text: 'True', color: '#047857' },
    },
    {
      key: 'if-neg',
      d: cubicPath(ifNode.x + ifNode.w, ifNode.y + ifNode.h - 28, editNeg.x, editNeg.y + editNeg.h / 2),
      stroke: edgeColor('if_node', '#DC2626', '#DC2626'),
      activeAnim: execution.nodeStates.edit_negative === 'running',
      label: { x: 786, y: 292, text: 'False', color: '#B91C1C' },
    },
    {
      key: 'pos-merge',
      d: cubicPath(editPos.x + editPos.w, editPos.y + editPos.h / 2, merge.x, merge.y + 28),
      stroke: edgeColor('edit_positive', '#059669', '#059669'),
      activeAnim: execution.nodeStates.merge === 'running',
    },
    {
      key: 'neg-merge',
      d: cubicPath(editNeg.x + editNeg.w, editNeg.y + editNeg.h / 2, merge.x, merge.y + merge.h - 28),
      stroke: edgeColor('edit_negative', '#DC2626', '#DC2626'),
      activeAnim: execution.nodeStates.merge === 'running',
    },
    {
      key: 'merge-final',
      d: `M ${merge.x + merge.w / 2} ${merge.y + merge.h} L ${finalCode.x + finalCode.w / 2} ${finalCode.y}`,
      stroke: edgeColor('merge'),
      activeAnim: execution.nodeStates.final_code === 'running',
      label: { x: merge.x + merge.w / 2, y: 308, text: 'Append', color: '#475467' },
    },
  ];

  return (
    <div className="flex flex-col rounded-xl border border-[#E4E7EC] bg-white overflow-hidden">
      {/* Canvas Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-b border-[#E4E7EC] bg-white">
        <div className="flex items-center gap-2 text-xs text-[#475467] tabular-nums">
          <span className="font-medium text-[#111827]">9 nodes</span>
          <span aria-hidden="true">·</span>
          <span>{config.reviews.length} reviews configured</span>
          {execution.durationMs !== null && execution.status === 'completed' && (
            <>
              <span aria-hidden="true">·</span>
              <span className="text-[#059669] font-medium">Completed in {(execution.durationMs / 1000).toFixed(2)}s</span>
            </>
          )}
          {execution.status === 'error' && (
            <>
              <span aria-hidden="true">·</span>
              <span className="text-[#DC2626] font-medium">Execution failed</span>
            </>
          )}
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center border border-[#E4E7EC] rounded-lg bg-[#F9FAFB] overflow-hidden">
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(0.65, Number((z - 0.1).toFixed(2))))}
              className="p-1.5 text-[#475467] hover:text-[#111827] hover:bg-white transition-colors"
              aria-label="Zoom out"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <span className="px-2 text-xs font-mono text-[#344054] tabular-nums select-none">
              {Math.round(zoom * 100)}%
            </span>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(1.15, Number((z + 0.1).toFixed(2))))}
              className="p-1.5 text-[#475467] hover:text-[#111827] hover:bg-white transition-colors"
              aria-label="Zoom in"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
          </div>

          <button
            type="button"
            onClick={onExportWorkflowJson}
            className="px-3 py-1.5 text-xs font-medium text-[#344054] bg-white border border-[#D0D5DD] rounded-lg hover:bg-[#F9FAFB] transition-colors whitespace-nowrap shrink-0"
          >
            Export n8n JSON
          </button>

          {execution.status === 'completed' && (
            <button
              type="button"
              onClick={onOpenOutput}
              className="px-3 py-1.5 text-xs font-medium text-[#059669] bg-[#ECFDF5] border border-[#A7F3D0] rounded-lg hover:bg-[#D1FAE5] transition-colors whitespace-nowrap shrink-0"
            >
              View Output
            </button>
          )}
        </div>
      </div>

      {/* Dot-grid Interactive Canvas */}
      <div className="workflow-grid relative overflow-x-auto overflow-y-hidden min-h-[470px] flex items-center">
        <div
          style={{
            width: CANVAS_W * zoom,
            height: CANVAS_H * zoom,
            position: 'relative',
            flexShrink: 0,
            margin: '0 auto',
          }}
        >
          <div
            style={{
              width: CANVAS_W,
              height: CANVAS_H,
              transform: `scale(${zoom})`,
              transformOrigin: 'top left',
              position: 'relative',
            }}
          >
            {/* SVG Connections */}
            <svg
              width={CANVAS_W}
              height={CANVAS_H}
              className="absolute inset-0 pointer-events-none"
              aria-hidden="true"
            >
              {edges.map((edge) => (
                <g key={edge.key}>
                  <path
                    d={edge.d}
                    fill="none"
                    stroke={edge.stroke}
                    strokeWidth={edge.activeAnim ? 2.5 : 2}
                    strokeDasharray={edge.dashed ? '5 5' : undefined}
                    className={edge.activeAnim ? 'flow-dash' : undefined}
                  />
                  {edge.label && (
                    <g>
                      <rect
                        x={edge.label.x - 36}
                        y={edge.label.y - 10}
                        width={72}
                        height={20}
                        rx={4}
                        fill="#FFFFFF"
                        stroke="#E4E7EC"
                        strokeWidth={1}
                      />
                      <text
                        x={edge.label.x}
                        y={edge.label.y + 4}
                        textAnchor="middle"
                        fontSize={10.5}
                        fontWeight={600}
                        fill={edge.label.color}
                        style={{ fontFamily: 'var(--font-sans)' }}
                      >
                        {edge.label.text}
                      </text>
                    </g>
                  )}
                </g>
              ))}
            </svg>

            {/* Nodes */}
            {ALL_NODES.map((node) => {
              const Icon = node.icon;
              const isSelected = selectedNodeId === node.id;
              const state = execution.nodeStates[node.id];
              const countText = getItemCountText(node.id);

              return (
                <button
                  key={node.id}
                  type="button"
                  onClick={() => onSelectNode(node.id)}
                  style={{
                    left: node.x,
                    top: node.y,
                    width: node.w,
                    height: node.h,
                  }}
                  className={`absolute flex flex-col justify-between text-left p-3 rounded-xl bg-white transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 ${
                    isSelected
                      ? 'border-2 border-[#EA580C] shadow-sm'
                      : state === 'running'
                        ? 'border-2 border-[#EA580C]/70'
                        : state === 'error'
                          ? 'border border-[#DC2626]'
                          : 'border border-[#D0D5DD] hover:border-[#98A2B3]'
                  }`}
                >
                  {/* Connection Ports */}
                  {node.id !== 'trigger' && node.id !== 'groq_model' && node.id !== 'final_code' && (
                    <span
                      aria-hidden="true"
                      className="w-2.5 h-2.5 rounded-full bg-white border-2 border-[#98A2B3] absolute -left-[6px] top-1/2 -translate-y-1/2"
                    />
                  )}
                  {node.id === 'final_code' && (
                    <span
                      aria-hidden="true"
                      className="w-2.5 h-2.5 rounded-full bg-white border-2 border-[#98A2B3] absolute -top-[6px] left-1/2 -translate-x-1/2"
                    />
                  )}
                  {node.id !== 'if_node' && node.id !== 'groq_model' && node.id !== 'merge' && node.id !== 'final_code' && (
                    <span
                      aria-hidden="true"
                      className="w-2.5 h-2.5 rounded-full bg-white border-2 border-[#98A2B3] absolute -right-[6px] top-1/2 -translate-y-1/2"
                    />
                  )}
                  {node.id === 'if_node' && (
                    <>
                      <span
                        aria-hidden="true"
                        className="w-2.5 h-2.5 rounded-full bg-white border-2 border-[#059669] absolute -right-[6px] top-[24px]"
                      />
                      <span
                        aria-hidden="true"
                        className="w-2.5 h-2.5 rounded-full bg-white border-2 border-[#DC2626] absolute -right-[6px] bottom-[24px]"
                      />
                    </>
                  )}
                  {node.id === 'merge' && (
                    <span
                      aria-hidden="true"
                      className="w-2.5 h-2.5 rounded-full bg-white border-2 border-[#98A2B3] absolute -bottom-[6px] left-1/2 -translate-x-1/2"
                    />
                  )}
                  {node.id === 'groq_model' && (
                    <span
                      aria-hidden="true"
                      className="w-2.5 h-2.5 rounded-full bg-white border-2 border-[#C2410C] absolute -top-[6px] left-1/2 -translate-x-1/2"
                    />
                  )}
                  {node.id === 'ai_agent' && (
                    <span
                      aria-hidden="true"
                      className="w-2.5 h-2.5 rounded-full bg-white border-2 border-[#C2410C] absolute -bottom-[6px] left-1/2 -translate-x-1/2"
                    />
                  )}

                  <div className="flex items-start gap-2.5 w-full min-w-0">
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${node.accentBg} ${node.accentColor}`}>
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-[13px] font-semibold text-[#111827] leading-tight truncate">
                        {node.title}
                      </div>
                      <div className="text-[11px] text-[#667085] leading-snug truncate mt-0.5">
                        {node.subtitle}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 w-full text-[11px] pt-1 border-t border-[#F2F4F7]">
                    <span className="text-[#667085] tabular-nums truncate">
                      {countText ?? 'Ready'}
                    </span>
                    {state === 'running' && <Loader2 className="w-3.5 h-3.5 text-[#EA580C] animate-spin shrink-0" />}
                    {state === 'success' && <CheckCircle2 className="w-3.5 h-3.5 text-[#059669] shrink-0" />}
                    {state === 'error' && <AlertCircle className="w-3.5 h-3.5 text-[#DC2626] shrink-0" />}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Bottom Action Hint */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 border-t border-[#E4E7EC] bg-[#F9FAFB] text-xs text-[#475467]">
        <span>Select any node to inspect or edit its parameters, dummy data, or prompt variables.</span>
        <button
          type="button"
          onClick={onRunWorkflow}
          disabled={isRunning}
          className="font-medium text-[#EA580C] hover:text-[#C2410C] disabled:opacity-50 whitespace-nowrap shrink-0"
        >
          {isRunning ? 'Executing workflow...' : 'Run workflow now'}
        </button>
      </div>
    </div>
  );
};
