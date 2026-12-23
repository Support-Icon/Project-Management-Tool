import React from 'react';
import AiChatPanel from '../components/AiChatPanel';
import AskAiIcon from '../components/AskAiIcon';

export default function AiChatPage() {
  return (
    <div className="p-4 sm:p-6 max-w-6xl mx-auto h-[calc(100vh-3.5rem)] flex flex-col">
      <div className="mb-4 flex-shrink-0">
        <h2 className="text-[24px] sm:text-[26px] font-semibold text-slate-900 apple-display flex items-center gap-2.5">
          <AskAiIcon size={18} className="w-9 h-9 rounded-xl bg-brand-ink text-brand-green shadow-sm" />
          Ask AI
        </h2>
        <p className="text-[13px] text-slate-500 mt-1">
          Persistent AI conversations — pin, star, tag, rename, or archive threads, and launch inline task/project builders.
        </p>
      </div>
      <div className="flex-1 min-h-0">
        <AiChatPanel />
      </div>
    </div>
  );
}
