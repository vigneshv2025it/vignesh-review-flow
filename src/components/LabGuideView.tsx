import React from 'react';
import { ArrowUpRight } from 'lucide-react';
import { LAB_STEPS } from '../data/defaults';
import type { WorkflowNodeId } from '../types/workflow';

interface LabGuideViewProps {
  onOpenNode: (nodeId: WorkflowNodeId) => void;
}

export const LabGuideView: React.FC<LabGuideViewProps> = ({ onOpenNode }) => {
  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="border-b border-[#E4E7EC] pb-5">
        <h2 className="text-2xl font-semibold text-[#111827] tracking-tight">
          Step-by-Step Build Guide
        </h2>
        <p className="text-sm text-[#667085] mt-1.5 max-w-2xl leading-relaxed">
          Follow all 10 steps to recreate this customer review analysis workflow inside n8n with Groq, or click any step below to jump straight to its node on the canvas.
        </p>
      </div>

      <ol className="divide-y divide-[#E4E7EC] rounded-xl border border-[#E4E7EC] bg-white overflow-hidden">
        {LAB_STEPS.map((step) => (
          <li key={step.number} className="p-5 hover:bg-[#F9FAFB] transition-colors">
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-1.5 flex-1 min-w-0">
                <div className="flex items-baseline gap-2.5">
                  <span className="font-mono text-xs font-semibold text-[#EA580C] tabular-nums">
                    {String(step.number).padStart(2, '0')}
                  </span>
                  <h3 className="text-[15px] font-semibold text-[#111827]">
                    {step.title}
                  </h3>
                </div>
                <p className="text-sm text-[#344054] font-medium pl-7">
                  {step.summary}
                </p>
                <p className="text-sm text-[#667085] pl-7 leading-relaxed">
                  {step.details}
                </p>
                {step.codeSnippet && (
                  <div className="pl-7 pt-2">
                    <pre className="p-3.5 rounded-lg bg-[#0F172A] text-[#E2E8F0] font-mono text-xs leading-relaxed overflow-x-auto">
                      {step.codeSnippet}
                    </pre>
                  </div>
                )}
              </div>

              {step.nodeId && (
                <button
                  type="button"
                  onClick={() => onOpenNode(step.nodeId!)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-[#344054] bg-white border border-[#D0D5DD] rounded-lg hover:border-[#EA580C] hover:text-[#EA580C] transition-colors whitespace-nowrap shrink-0"
                >
                  Inspect node
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
};
