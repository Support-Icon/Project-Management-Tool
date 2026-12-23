import React, { useMemo, useState } from 'react';
import { Copy, Check } from 'lucide-react';

const STATUS_STYLES = {
  done: 'bg-emerald-50 text-emerald-700 border-emerald-200/80',
  completed: 'bg-emerald-50 text-emerald-700 border-emerald-200/80',
  'in progress': 'bg-amber-50 text-amber-700 border-amber-200/80',
  inprogress: 'bg-amber-50 text-amber-700 border-amber-200/80',
  review: 'bg-rose-50 text-rose-700 border-rose-200/80',
  'to do': 'bg-brand-blue/10 text-brand-blue border-brand-blue/20',
  todo: 'bg-brand-blue/10 text-brand-blue border-brand-blue/20',
  overdue: 'bg-red-50 text-red-700 border-red-200/80',
  pending: 'bg-amber-50 text-amber-700 border-amber-200/80',
  high: 'bg-red-50 text-red-700 border-red-200/80',
  medium: 'bg-amber-50 text-amber-700 border-amber-200/80',
  low: 'bg-emerald-50 text-emerald-700 border-emerald-200/80',
};

function renderSmartCell(raw) {
  const clean = String(raw || '').replace(/\*\*/g, '').trim();
  const pctMatch = clean.match(/^(\d{1,3})%$/);
  if (pctMatch) {
    const pct = Math.min(100, Math.max(0, Number(pctMatch[1])));
    return (
      <div className="flex items-center gap-2 min-w-[92px]">
        <div className="flex-1 h-1.5 rounded-full bg-slate-100 overflow-hidden">
          <div
            className={`h-full rounded-full ${
              pct >= 80 ? 'bg-emerald-500' : pct >= 40 ? 'bg-brand-blue' : 'bg-amber-500'
            }`}
            style={{ width: `${pct}%` }}
          />
        </div>
        <span className="text-[11px] font-semibold text-slate-700 tabular-nums w-8 text-right">
          {pct}%
        </span>
      </div>
    );
  }

  const statusKey = clean.toLowerCase();
  if (STATUS_STYLES[statusKey]) {
    return (
      <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold border capitalize ${STATUS_STYLES[statusKey]}`}>
        {clean}
      </span>
    );
  }

  return inlineFormat(raw);
}

function inlineFormat(text) {
  const parts = [];
  const re = /(\*\*([^*]+)\*\*|\*([^*]+)\*|`([^`]+)`)/g;
  let last = 0;
  let match;
  let key = 0;
  while ((match = re.exec(text)) !== null) {
    if (match.index > last) parts.push(text.slice(last, match.index));
    if (match[2]) {
      parts.push(<strong key={key++} className="font-semibold text-slate-900">{match[2]}</strong>);
    } else if (match[3]) {
      parts.push(<em key={key++}>{match[3]}</em>);
    } else if (match[4]) {
      parts.push(
        <code key={key++} className="px-1.5 py-0.5 rounded-md bg-slate-100 text-slate-800 text-[11.5px] font-mono">
          {match[4]}
        </code>
      );
    }
    last = match.index + match[0].length;
  }
  if (last < text.length) parts.push(text.slice(last));
  return parts;
}

function isTableSeparator(line) {
  return /^\|?\s*:?-+:?\s*(\|\s*:?-+:?\s*)+\|?$/.test(line.trim());
}

function parseTableRow(line) {
  const trimmed = line.trim().replace(/^\|/, '').replace(/\|$/, '');
  return trimmed.split('|').map((cell) => cell.trim());
}

function parseBlocks(content) {
  const lines = String(content || '').split('\n');
  const blocks = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];

    if (line.trim().startsWith('|') && i + 1 < lines.length && isTableSeparator(lines[i + 1])) {
      const headers = parseTableRow(line);
      i += 2;
      const rows = [];
      while (i < lines.length && lines[i].trim().startsWith('|')) {
        rows.push(parseTableRow(lines[i]));
        i += 1;
      }
      blocks.push({ type: 'table', headers, rows });
      continue;
    }

    if (/^#{1,3}\s+/.test(line)) {
      const level = line.match(/^#+/)[0].length;
      blocks.push({ type: 'heading', level, text: line.replace(/^#{1,3}\s+/, '') });
      i += 1;
      continue;
    }

    if (/^[-*•]\s+/.test(line.trim())) {
      const items = [];
      while (i < lines.length && /^[-*•]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^[-*•]\s+/, ''));
        i += 1;
      }
      blocks.push({ type: 'list', items });
      continue;
    }

    if (!line.trim()) {
      i += 1;
      continue;
    }

    const para = [];
    while (
      i < lines.length
      && lines[i].trim()
      && !lines[i].trim().startsWith('|')
      && !/^#{1,3}\s+/.test(lines[i])
      && !/^[-*•]\s+/.test(lines[i].trim())
    ) {
      para.push(lines[i]);
      i += 1;
    }
    blocks.push({ type: 'paragraph', text: para.join('\n') });
  }

  return blocks;
}

// Detect key-value bullet lists like "- **Project:** Website" so we can render clean structured rows
function isKeyValueList(items) {
  if (!items || items.length < 2) return false;
  return items.every((item) => /^\*\*[^*]+:\*\*\s*/.test(item.trim()));
}

export default function AiMessageContent({ content, allowCopy = false }) {
  const blocks = useMemo(() => parseBlocks(content), [content]);
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(String(content || ''));
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch (_) {}
  };

  return (
    <div className="space-y-2.5 text-[13.5px] leading-relaxed relative group/msg">
      {allowCopy && String(content || '').length > 90 && (
        <button
          type="button"
          onClick={handleCopy}
          title={copied ? 'Copied' : 'Copy response'}
          aria-label="Copy response"
          className="absolute -top-1 -right-1 p-1.5 rounded-lg bg-white/90 border border-black/[0.06] text-slate-400 hover:text-slate-800 opacity-0 group-hover/msg:opacity-100 focus:opacity-100 transition-opacity apple-press shadow-sm"
        >
          {copied ? <Check size={12} className="text-emerald-600" /> : <Copy size={12} />}
        </button>
      )}

      {blocks.map((block, index) => {
        if (block.type === 'heading') {
          const Tag = block.level === 1 ? 'h3' : 'h4';
          return (
            <Tag key={index} className="font-semibold text-slate-900 text-[15px] apple-heading pt-0.5">
              {inlineFormat(block.text)}
            </Tag>
          );
        }

        if (block.type === 'list') {
          if (isKeyValueList(block.items)) {
            return (
              <div
                key={index}
                className="rounded-xl bg-surface-canvas border border-black/[0.06] divide-y divide-black/[0.05] overflow-hidden"
              >
                {block.items.map((item, itemIndex) => {
                  const match = item.trim().match(/^\*\*([^*]+):\*\*\s*(.*)$/);
                  const label = match?.[1] || '';
                  const value = match?.[2] || '';
                  return (
                    <div key={itemIndex} className="flex items-center justify-between gap-3 px-3 py-2 text-xs">
                      <span className="text-slate-500 font-medium">{label}</span>
                      <span className="text-slate-900 font-semibold text-right">{renderSmartCell(value)}</span>
                    </div>
                  );
                })}
              </div>
            );
          }

          return (
            <ul key={index} className="space-y-1.5 pl-0.5">
              {block.items.map((item, itemIndex) => (
                <li key={itemIndex} className="flex gap-2.5 text-slate-700">
                  <span className="mt-2 w-1.5 h-1.5 rounded-full bg-brand-blue/80 flex-shrink-0" />
                  <span className="flex-1">{inlineFormat(item)}</span>
                </li>
              ))}
            </ul>
          );
        }

        if (block.type === 'table') {
          return (
            <div key={index} className="overflow-x-auto rounded-xl border border-black/[0.08] bg-white shadow-apple-sm">
              <table className="w-full min-w-[440px] text-left text-xs">
                <thead className="bg-surface-canvas border-b border-black/[0.06]">
                  <tr>
                    {block.headers.map((header, hIndex) => (
                      <th
                        key={hIndex}
                        className="px-3 py-2.5 font-semibold text-slate-500 uppercase text-[10.5px] tracking-wider whitespace-nowrap"
                      >
                        {inlineFormat(header)}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-black/[0.04]">
                  {block.rows.map((row, rIndex) => (
                    <tr key={rIndex} className="hover:bg-slate-50/70 transition-colors">
                      {row.map((cell, cIndex) => (
                        <td key={cIndex} className="px-3 py-2.5 text-slate-700 whitespace-nowrap">
                          {renderSmartCell(cell)}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          );
        }

        return (
          <p key={index} className="text-slate-700 whitespace-pre-wrap">
            {inlineFormat(block.text)}
          </p>
        );
      })}
    </div>
  );
}
