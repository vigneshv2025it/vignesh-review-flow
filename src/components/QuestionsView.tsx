import React, { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { ANALYSIS_QUESTIONS } from '../data/defaults';

interface QuestionsViewProps {
  answers: Record<number, string>;
  onChangeAnswer: (questionNumber: number, value: string) => void;
}

export const QuestionsView: React.FC<QuestionsViewProps> = ({ answers, onChangeAnswer }) => {
  const [revealed, setRevealed] = useState<Record<number, boolean>>({});

  const toggleReveal = (num: number) => {
    setRevealed((prev) => ({ ...prev, [num]: !prev[num] }));
  };

  const answeredCount = ANALYSIS_QUESTIONS.filter((q) => (answers[q.number] ?? '').trim().length > 0).length;

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E4E7EC] pb-5">
        <div>
          <h2 className="text-2xl font-semibold text-[#111827] tracking-tight">
            Analysis Questions
          </h2>
          <p className="text-sm text-[#667085] mt-1.5 leading-relaxed">
            Draft your responses for submission. Your answers save automatically in this browser.
          </p>
        </div>
        <div className="text-xs text-[#475467] tabular-nums">
          <span className="font-semibold text-[#111827]">{answeredCount}</span> / {ANALYSIS_QUESTIONS.length} answered
        </div>
      </div>

      <div className="divide-y divide-[#E4E7EC] rounded-xl border border-[#E4E7EC] bg-white overflow-hidden">
        {ANALYSIS_QUESTIONS.map((item) => {
          const isOpen = Boolean(revealed[item.number]);
          return (
            <div key={item.number} className="p-5 space-y-3">
              <div className="flex items-start justify-between gap-4">
                <label
                  htmlFor={`q-${item.number}`}
                  className="text-[15px] font-semibold text-[#111827] leading-snug"
                >
                  <span className="font-mono text-xs text-[#EA580C] mr-2 tabular-nums">
                    {String(item.number).padStart(2, '0')}
                  </span>
                  {item.question}
                </label>
                <button
                  type="button"
                  onClick={() => toggleReveal(item.number)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-[#475467] hover:text-[#111827] border border-[#E4E7EC] rounded-lg bg-[#F9FAFB] whitespace-nowrap shrink-0"
                >
                  {isOpen ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  {isOpen ? 'Hide guide' : 'Reference'}
                </button>
              </div>

              <textarea
                id={`q-${item.number}`}
                rows={2}
                value={answers[item.number] ?? ''}
                onChange={(e) => onChangeAnswer(item.number, e.target.value)}
                placeholder="Write your explanation here..."
                className="w-full px-3 py-2 text-sm rounded-lg border border-[#D0D5DD] bg-white focus:border-[#EA580C] outline-none leading-relaxed"
              />

              {isOpen && (
                <div className="p-3.5 rounded-lg bg-[#F9FAFB] border border-[#E4E7EC] text-sm text-[#344054] leading-relaxed">
                  <span className="font-medium text-[#111827]">Reference answer: </span>
                  {item.sampleAnswer}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
