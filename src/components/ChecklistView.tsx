import React, { useState } from 'react';
import { Check, Copy, RotateCcw } from 'lucide-react';
import { SUBMISSION_CHECKLIST } from '../data/defaults';

interface ChecklistViewProps {
  checkedMap: Record<string, boolean>;
  onToggleItem: (id: string) => void;
  onReset: () => void;
}

export const ChecklistView: React.FC<ChecklistViewProps> = ({
  checkedMap,
  onToggleItem,
  onReset,
}) => {
  const [copied, setCopied] = useState(false);

  const completedCount = SUBMISSION_CHECKLIST.filter((item) => checkedMap[item.id]).length;
  const pct = Math.round((completedCount / SUBMISSION_CHECKLIST.length) * 100);

  const handleCopySummary = async () => {
    const text = SUBMISSION_CHECKLIST.map(
      (item) => `[${checkedMap[item.id] ? 'x' : ' '}] ${item.label}`
    ).join('\n');
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // Ignore clipboard failure
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E4E7EC] pb-5">
        <div>
          <h2 className="text-2xl font-semibold text-[#111827] tracking-tight">
            Submission Checklist
          </h2>
          <p className="text-sm text-[#667085] mt-1.5 leading-relaxed">
            Verify each requirement before exporting your n8n JSON and attaching screenshots.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleCopySummary}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#344054] bg-white border border-[#D0D5DD] rounded-lg hover:bg-[#F9FAFB]"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-[#059669]" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? 'Copied' : 'Copy Markdown'}
          </button>
          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#667085] hover:text-[#111827]"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset
          </button>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs tabular-nums">
          <span className="font-medium text-[#111827]">
            {completedCount} of {SUBMISSION_CHECKLIST.length} requirements verified
          </span>
          <span className="font-mono text-[#475467]">{pct}%</span>
        </div>
        <div className="h-2 rounded-full bg-[#E4E7EC] overflow-hidden">
          <div
            className="h-full bg-[#EA580C] transition-transform duration-200 origin-left"
            style={{ transform: `scaleX(${pct / 100})` }}
          />
        </div>
      </div>

      <ul className="divide-y divide-[#E4E7EC] rounded-xl border border-[#E4E7EC] bg-white overflow-hidden">
        {SUBMISSION_CHECKLIST.map((item) => {
          const checked = Boolean(checkedMap[item.id]);
          return (
            <li key={item.id}>
              <label className="flex items-start gap-3.5 px-5 py-3.5 cursor-pointer hover:bg-[#F9FAFB] transition-colors">
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => onToggleItem(item.id)}
                  className="mt-1 h-4 w-4 rounded border-[#D0D5DD] accent-[#EA580C]"
                />
                <div className="min-w-0">
                  <div
                    className={`text-sm font-medium ${
                      checked ? 'line-through text-[#667085]' : 'text-[#111827]'
                    }`}
                  >
                    {item.label}
                  </div>
                  <div className="text-xs text-[#667085] mt-0.5">{item.note}</div>
                </div>
              </label>
            </li>
          );
        })}
      </ul>
    </div>
  );
};
