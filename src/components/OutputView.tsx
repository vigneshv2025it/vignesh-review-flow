import React, { useMemo, useState } from 'react';
import { Check, Copy, Download, Play, Search } from 'lucide-react';
import type { ExecutionSnapshot, RoutedReview } from '../types/workflow';
import { downloadTextFile } from '../utils/n8nExport';

interface OutputViewProps {
  execution: ExecutionSnapshot;
  onRunWorkflow: () => void;
}

export const OutputView: React.FC<OutputViewProps> = ({ execution, onRunWorkflow }) => {
  const [branchFilter, setBranchFilter] = useState<'all' | 'Positive' | 'Negative'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [displayMode, setDisplayMode] = useState<'table' | 'json'>('table');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const filteredRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return execution.mergedOutput.filter((item) => {
      if (branchFilter !== 'all' && item.branch !== branchFilter) return false;
      if (!q) return true;
      return (
        item.customerName.toLowerCase().includes(q) ||
        item.product.toLowerCase().includes(q) ||
        item.sentiment.toLowerCase().includes(q) ||
        item.reply.toLowerCase().includes(q)
      );
    });
  }, [execution.mergedOutput, branchFilter, searchQuery]);

  const highPriorityCount = execution.mergedOutput.filter((r) => r.priority === 'High').length;
  const avgRating =
    execution.mergedOutput.length > 0
      ? (
          execution.mergedOutput.reduce((acc, r) => acc + r.rating, 0) / execution.mergedOutput.length
        ).toFixed(1)
      : '—';

  const copyText = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(key);
      setTimeout(() => setCopiedId(null), 1600);
    } catch {
      // Clipboard fallback ignored if blocked by browser policy
    }
  };

  const handleExportCsv = () => {
    const headers = [
      'Customer Name',
      'Product',
      'Rating',
      'Sentiment',
      'Priority',
      'Branch',
      'Route',
      'SLA Hours',
      'AI-generated Reply',
    ];
    const escapeCsv = (val: string | number) => `"${String(val).replace(/"/g, '""')}"`;
    const rows = execution.mergedOutput.map((r: RoutedReview) =>
      [
        r.customerName,
        r.product,
        r.rating,
        r.sentiment,
        r.priority,
        r.branch,
        r.route,
        r.slaHours,
        r.reply,
      ]
        .map(escapeCsv)
        .join(',')
    );
    downloadTextFile('customer-review-analysis.csv', [headers.join(','), ...rows].join('\n'), 'text/csv;charset=utf-8;');
  };

  const formatPipeOutput = (r: RoutedReview) =>
    `${r.customerName} | ${r.product} | ${r.rating} | ${r.sentiment} | ${r.priority} | ${r.reply}`;

  if (execution.status === 'idle') {
    return (
      <div className="rounded-xl border border-[#E4E7EC] bg-white px-6 py-16 text-center max-w-2xl mx-auto">
        <h2 className="text-xl font-semibold text-[#111827]">No execution output yet</h2>
        <p className="text-sm text-[#667085] mt-2 max-w-md mx-auto leading-relaxed">
          Run the workflow to send your dummy customer reviews through the AI Agent, split them at the IF node, and merge both branches into the final output table.
        </p>
        <button
          type="button"
          onClick={onRunWorkflow}
          className="mt-6 inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#EA580C] text-white text-sm font-medium hover:bg-[#C2410C] transition-colors"
        >
          <Play className="w-4 h-4" />
          Execute Workflow
        </button>
      </div>
    );
  }

  if (execution.status === 'running') {
    return (
      <div className="rounded-xl border border-[#E4E7EC] bg-white p-6 space-y-4">
        <div className="text-sm font-medium text-[#111827]">Analyzing customer reviews with AI Agent...</div>
        <div className="space-y-2.5">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-11 rounded-lg bg-[#F2F4F7] animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  if (execution.status === 'error') {
    return (
      <div className="rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-6 py-10 max-w-2xl mx-auto text-center">
        <h2 className="text-lg font-semibold text-[#991B1B]">Workflow execution failed</h2>
        <p className="text-sm text-[#B91C1C] mt-2">{execution.errorMessage || 'An unexpected error occurred.'}</p>
        <button
          type="button"
          onClick={onRunWorkflow}
          className="mt-5 px-4 py-2 rounded-lg bg-[#DC2626] text-white text-sm font-medium hover:bg-[#B91C1C] transition-colors"
        >
          Retry Execution
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Compact single-surface summary strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-[#E4E7EC] rounded-xl border border-[#E4E7EC] bg-white overflow-hidden">
        <div className="p-4">
          <div className="text-xs text-[#667085]">Merged output</div>
          <div className="text-2xl font-semibold text-[#111827] mt-1 tabular-nums">
            {execution.mergedOutput.length}
          </div>
          <div className="text-xs text-[#667085] mt-0.5 tabular-nums">
            Average rating {avgRating} / 5
          </div>
        </div>
        <div className="p-4">
          <div className="text-xs text-[#667085]">Positive branch</div>
          <div className="text-2xl font-semibold text-[#059669] mt-1 tabular-nums">
            {execution.positiveBranch.length}
          </div>
          <div className="text-xs text-[#667085] mt-0.5">Routed to loyalty</div>
        </div>
        <div className="p-4">
          <div className="text-xs text-[#667085]">Negative / other</div>
          <div className="text-2xl font-semibold text-[#DC2626] mt-1 tabular-nums">
            {execution.negativeBranch.length}
          </div>
          <div className="text-xs text-[#667085] mt-0.5">Routed to escalation</div>
        </div>
        <div className="p-4">
          <div className="text-xs text-[#667085]">High priority</div>
          <div className="text-2xl font-semibold text-[#111827] mt-1 tabular-nums">
            {highPriorityCount}
          </div>
          <div className="text-xs text-[#667085] mt-0.5">
            {execution.durationMs ? `Run took ${(execution.durationMs / 1000).toFixed(2)}s` : 'Completed'}
          </div>
        </div>
      </div>

      {/* Main Output Table / JSON Container */}
      <div className="rounded-xl border border-[#E4E7EC] bg-white overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-b border-[#E4E7EC]">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-1 p-0.5 bg-[#F2F4F7] rounded-lg">
              {(['all', 'Positive', 'Negative'] as const).map((branch) => (
                <button
                  key={branch}
                  type="button"
                  onClick={() => setBranchFilter(branch)}
                  className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    branchFilter === branch
                      ? 'bg-white text-[#111827] shadow-xs'
                      : 'text-[#667085] hover:text-[#111827]'
                  }`}
                >
                  {branch === 'all' ? 'All branches' : branch === 'Positive' ? 'Positive' : 'Negative / Other'}
                </button>
              ))}
            </div>

            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[#98A2B3] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search reviews..."
                className="pl-8 pr-3 py-1.5 text-xs rounded-lg border border-[#D0D5DD] bg-white focus:border-[#EA580C] outline-none w-48"
              />
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1 p-0.5 bg-[#F2F4F7] rounded-lg">
              <button
                type="button"
                onClick={() => setDisplayMode('table')}
                className={`px-2.5 py-1 text-xs font-medium rounded-md ${
                  displayMode === 'table' ? 'bg-white text-[#111827] shadow-xs' : 'text-[#667085]'
                }`}
              >
                Table
              </button>
              <button
                type="button"
                onClick={() => setDisplayMode('json')}
                className={`px-2.5 py-1 text-xs font-medium rounded-md ${
                  displayMode === 'json' ? 'bg-white text-[#111827] shadow-xs' : 'text-[#667085]'
                }`}
              >
                JSON
              </button>
            </div>

            <button
              type="button"
              onClick={() =>
                copyText(
                  'pipe',
                  filteredRows.map((r) => formatPipeOutput(r)).join('\n')
                )
              }
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#344054] border border-[#D0D5DD] rounded-lg hover:bg-[#F9FAFB] whitespace-nowrap shrink-0"
            >
              {copiedId === 'pipe' ? <Check className="w-3.5 h-3.5 text-[#059669]" /> : <Copy className="w-3.5 h-3.5" />}
              {copiedId === 'pipe' ? 'Copied' : 'Copy Lines'}
            </button>

            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#344054] border border-[#D0D5DD] rounded-lg hover:bg-[#F9FAFB] whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              CSV
            </button>
          </div>
        </div>

        {displayMode === 'table' ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[820px]">
              <thead>
                <tr className="border-b border-[#E4E7EC] bg-[#F9FAFB] text-xs font-medium text-[#475467]">
                  <th className="py-2.5 px-4">Customer</th>
                  <th className="py-2.5 px-4">Product</th>
                  <th className="py-2.5 px-4 text-right">Rating</th>
                  <th className="py-2.5 px-4">Sentiment</th>
                  <th className="py-2.5 px-4">Priority</th>
                  <th className="py-2.5 px-4">Branch &amp; SLA</th>
                  <th className="py-2.5 px-4">AI-generated Reply</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F2F4F7] text-[13px] align-top">
                {filteredRows.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-10 px-4 text-center text-sm text-[#667085]">
                      No matching reviews found for the current filter.
                    </td>
                  </tr>
                ) : (
                  filteredRows.map((row) => (
                    <tr key={row.id} className="hover:bg-[#F9FAFB] transition-colors">
                      <td className="py-3 px-4 font-medium text-[#111827] whitespace-nowrap">
                        {row.customerName}
                      </td>
                      <td className="py-3 px-4 text-[#344054]">
                        <div>{row.product}</div>
                        <div className="text-xs text-[#667085] mt-0.5 max-w-[210px] truncate" title={row.review}>
                          {row.review}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-[#111827] tabular-nums whitespace-nowrap">
                        {row.rating} / 5
                      </td>
                      <td
                        className={`py-3 px-4 font-medium whitespace-nowrap ${
                          row.sentiment === 'Positive'
                            ? 'text-[#059669]'
                            : row.sentiment === 'Negative'
                              ? 'text-[#DC2626]'
                              : 'text-[#B45309]'
                        }`}
                      >
                        {row.sentiment}
                      </td>
                      <td
                        className={`py-3 px-4 font-medium whitespace-nowrap ${
                          row.priority === 'High'
                            ? 'text-[#DC2626]'
                            : row.priority === 'Medium'
                              ? 'text-[#B45309]'
                              : 'text-[#475467]'
                        }`}
                      >
                        {row.priority}
                      </td>
                      <td className="py-3 px-4 text-xs text-[#475467] whitespace-nowrap tabular-nums">
                        <div className="font-medium text-[#111827]">{row.route}</div>
                        <div className="mt-0.5">
                          {row.tag} · {row.slaHours}h SLA
                        </div>
                      </td>
                      <td className="py-3 px-4 text-[#344054] max-w-[340px] leading-relaxed">
                        <div>{row.reply}</div>
                        <div className="text-xs text-[#667085] mt-1">{row.reasoning}</div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="p-4 bg-[#0F172A]">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-mono text-[#94A3B8]">
                Final Code Output — return $input.all();
              </span>
              <button
                type="button"
                onClick={() =>
                  copyText(
                    'json',
                    JSON.stringify(
                      filteredRows.map((item) => ({ json: item })),
                      null,
                      2
                    )
                  )
                }
                className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-[#E2E8F0] bg-[#1E293B] hover:bg-[#334155] rounded-md"
              >
                {copiedId === 'json' ? <Check className="w-3.5 h-3.5 text-[#34D399]" /> : <Copy className="w-3.5 h-3.5" />}
                {copiedId === 'json' ? 'Copied JSON' : 'Copy JSON'}
              </button>
            </div>
            <pre className="text-xs font-mono text-[#E2E8F0] leading-relaxed overflow-x-auto max-h-[520px]">
              {JSON.stringify(
                filteredRows.map((item) => ({ json: item })),
                null,
                2
              )}
            </pre>
          </div>
        )}
      </div>
    </div>
  );
};
