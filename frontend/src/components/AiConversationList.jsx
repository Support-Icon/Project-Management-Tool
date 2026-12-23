import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Plus, Search, Pin, Star, Archive, Trash2, Edit3,
  MoreHorizontal, Tag, MessageSquare, Check, X,
} from 'lucide-react';
import { popoverVariants } from '../utils/motion';

const QUICK_TAGS = ['projects', 'tasks', 'reports', 'urgent'];

function shortTime(iso) {
  if (!iso) return '';
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'now';
  if (mins < 60) return `${mins}m`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d`;
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export default function AiConversationList({
  conversations = [],
  activeId,
  filter,
  onFilterChange,
  search,
  onSearchChange,
  onSelect,
  onNew,
  onUpdateAnnotations,
  onDelete,
  loading = false,
}) {
  const [menuId, setMenuId] = useState(null);
  const [renamingId, setRenamingId] = useState(null);
  const [renameValue, setRenameValue] = useState('');
  const [taggingId, setTaggingId] = useState(null);

  useEffect(() => {
    const close = () => {
      setMenuId(null);
      setTaggingId(null);
    };
    window.addEventListener('click', close);
    return () => window.removeEventListener('click', close);
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return conversations.filter((c) => {
      const ann = c.annotations || {};
      if (filter === 'archived') {
        if (!ann.archived) return false;
      } else {
        if (ann.archived) return false;
        if (filter === 'pinned' && !ann.pinned) return false;
        if (filter === 'starred' && !ann.starred) return false;
      }
      if (q) {
        const hay = `${c.title || ''} ${c.summary || ''} ${(ann.tags || []).join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [conversations, filter, search]);

  const startRename = (conv, e) => {
    e.stopPropagation();
    setMenuId(null);
    setRenamingId(conv._id);
    setRenameValue(conv.annotations?.title || conv.title || '');
  };

  const commitRename = async (conv) => {
    const next = renameValue.trim();
    setRenamingId(null);
    if (next !== (conv.annotations?.title || '')) {
      await onUpdateAnnotations(conv._id, { title: next });
    }
  };

  const toggleTag = async (conv, tag, e) => {
    e.stopPropagation();
    const existing = conv.annotations?.tags || [];
    const next = existing.includes(tag)
      ? existing.filter((t) => t !== tag)
      : [...existing, tag];
    await onUpdateAnnotations(conv._id, { tags: next });
  };

  const filterTabs = [
    { id: 'all', label: 'All' },
    { id: 'pinned', label: 'Pinned' },
    { id: 'starred', label: 'Starred' },
    { id: 'archived', label: 'Archived' },
  ];

  return (
    <div className="flex flex-col h-full bg-[#FBFBFD] border-r border-black/[0.06]">
      <div className="p-3 space-y-2.5 border-b border-black/[0.05]">
        <button
          type="button"
          onClick={onNew}
          className="w-full py-2 px-3 rounded-xl bg-brand-ink hover:bg-black text-white text-xs font-semibold flex items-center justify-center gap-1.5 apple-press shadow-sm"
        >
          <Plus size={14} /> New Conversation
        </button>

        <div className="relative">
          <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search conversations…"
            className="w-full pl-8 pr-2.5 py-1.5 text-xs text-slate-900 apple-input"
          />
        </div>

        <div className="flex gap-1 overflow-x-auto scrollbar-thin">
          {filterTabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => onFilterChange(t.id)}
              className={`whitespace-nowrap px-2.5 py-1 rounded-full text-[11px] font-medium apple-press ${
                filter === t.id
                  ? 'bg-brand-ink text-white'
                  : 'bg-surface-canvas text-slate-500 hover:text-slate-800'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-2 space-y-1 scrollbar-thin">
        {loading && conversations.length === 0 ? (
          <p className="py-8 text-center text-xs text-slate-400">Loading chats…</p>
        ) : filtered.length === 0 ? (
          <div className="py-10 px-3 text-center">
            <MessageSquare size={22} className="mx-auto text-slate-300 mb-2" />
            <p className="text-xs text-slate-400">
              {filter === 'archived'
                ? 'No archived conversations.'
                : search
                  ? 'No matching conversations.'
                  : 'No saved conversations yet.'}
            </p>
          </div>
        ) : (
          filtered.map((conv) => {
            const ann = conv.annotations || {};
            const isActive = activeId === conv._id;
            const isRenaming = renamingId === conv._id;

            return (
              <div
                key={conv._id}
                onClick={() => !isRenaming && onSelect(conv._id)}
                className={`group relative rounded-xl px-2.5 py-2 cursor-pointer transition-colors ${
                  isActive
                    ? 'bg-white shadow-apple-sm ring-1 ring-black/[0.06]'
                    : 'hover:bg-black/[0.035]'
                }`}
              >
                {isRenaming ? (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      commitRename(conv);
                    }}
                    onClick={(e) => e.stopPropagation()}
                    className="flex items-center gap-1"
                  >
                    <input
                      type="text"
                      value={renameValue}
                      onChange={(e) => setRenameValue(e.target.value)}
                      autoFocus
                      className="flex-1 min-w-0 px-2 py-1 text-xs text-slate-900 apple-input"
                    />
                    <button
                      type="submit"
                      className="p-1 rounded-lg bg-brand-ink text-white apple-press"
                      aria-label="Save title"
                    >
                      <Check size={12} />
                    </button>
                    <button
                      type="button"
                      onClick={() => setRenamingId(null)}
                      className="p-1 rounded-lg text-slate-400 hover:text-slate-700"
                      aria-label="Cancel rename"
                    >
                      <X size={12} />
                    </button>
                  </form>
                ) : (
                  <>
                    <div className="flex items-start justify-between gap-1.5">
                      <p className={`text-[12.5px] leading-snug truncate flex-1 ${
                        isActive ? 'font-semibold text-slate-900' : 'font-medium text-slate-700'
                      }`}>
                        {conv.title || conv.summary || 'New conversation'}
                      </p>
                      <div className="flex items-center gap-0.5 flex-shrink-0">
                        {ann.pinned && <Pin size={10.5} className="text-brand-blue fill-brand-blue" />}
                        {ann.starred && <Star size={10.5} className="text-amber-500 fill-amber-400" />}
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setTaggingId(null);
                            setMenuId(menuId === conv._id ? null : conv._id);
                          }}
                          aria-label="Conversation options"
                          className={`p-1 rounded-lg text-slate-400 hover:text-slate-800 hover:bg-black/[0.06] transition-opacity ${
                            menuId === conv._id ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
                          }`}
                        >
                          <MoreHorizontal size={13} />
                        </button>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 mt-1">
                      <div className="flex items-center gap-1 min-w-0 overflow-hidden">
                        {(ann.tags || []).slice(0, 2).map((tag) => (
                          <span
                            key={tag}
                            className="text-[10px] px-1.5 py-0.5 rounded-full bg-brand-blue/10 text-brand-blue font-medium truncate"
                          >
                            #{tag}
                          </span>
                        ))}
                        {(!ann.tags || ann.tags.length === 0) && (
                          <span className="text-[10.5px] text-slate-400 tabular-nums">
                            {conv.messageCount || 0} msg{conv.messageCount === 1 ? '' : 's'}
                          </span>
                        )}
                      </div>
                      <span className="text-[10.5px] text-slate-400 tabular-nums flex-shrink-0">
                        {shortTime(conv.updatedAt)}
                      </span>
                    </div>
                  </>
                )}

                <AnimatePresence>
                  {menuId === conv._id && (
                    <motion.div
                      variants={popoverVariants}
                      initial="initial"
                      animate="animate"
                      exit="exit"
                      style={{ transformOrigin: 'top right' }}
                      onClick={(e) => e.stopPropagation()}
                      className="absolute right-2 top-8 w-44 apple-glass-popover rounded-xl py-1 z-30 text-xs"
                    >
                      <button
                        type="button"
                        onClick={(e) => startRename(conv, e)}
                        className="w-full text-left px-3 py-1.5 hover:bg-black/[0.04] flex items-center gap-2 text-slate-700 font-medium"
                      >
                        <Edit3 size={12.5} /> Rename
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setMenuId(null);
                          onUpdateAnnotations(conv._id, { pinned: !ann.pinned });
                        }}
                        className="w-full text-left px-3 py-1.5 hover:bg-black/[0.04] flex items-center gap-2 text-slate-700 font-medium"
                      >
                        <Pin size={12.5} /> {ann.pinned ? 'Unpin' : 'Pin to top'}
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setMenuId(null);
                          onUpdateAnnotations(conv._id, { starred: !ann.starred });
                        }}
                        className="w-full text-left px-3 py-1.5 hover:bg-black/[0.04] flex items-center gap-2 text-slate-700 font-medium"
                      >
                        <Star size={12.5} /> {ann.starred ? 'Remove star' : 'Star'}
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setTaggingId(taggingId === conv._id ? null : conv._id);
                        }}
                        className="w-full text-left px-3 py-1.5 hover:bg-black/[0.04] flex items-center gap-2 text-slate-700 font-medium"
                      >
                        <Tag size={12.5} /> Tags
                      </button>
                      {taggingId === conv._id && (
                        <div className="px-2.5 py-1.5 flex flex-wrap gap-1 border-y border-black/[0.05] bg-surface-canvas/70">
                          {QUICK_TAGS.map((tag) => {
                            const has = (ann.tags || []).includes(tag);
                            return (
                              <button
                                key={tag}
                                type="button"
                                onClick={(e) => toggleTag(conv, tag, e)}
                                className={`px-2 py-0.5 rounded-full text-[10.5px] font-medium ${
                                  has
                                    ? 'bg-brand-blue text-white'
                                    : 'bg-white text-slate-600 border border-black/[0.08]'
                                }`}
                              >
                                #{tag}
                              </button>
                            );
                          })}
                        </div>
                      )}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setMenuId(null);
                          onUpdateAnnotations(conv._id, { archived: !ann.archived });
                        }}
                        className="w-full text-left px-3 py-1.5 hover:bg-black/[0.04] flex items-center gap-2 text-slate-700 font-medium"
                      >
                        <Archive size={12.5} /> {ann.archived ? 'Unarchive' : 'Archive'}
                      </button>
                      <div className="my-1 border-t border-black/[0.06]" />
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setMenuId(null);
                          onDelete(conv._id);
                        }}
                        className="w-full text-left px-3 py-1.5 hover:bg-red-50 flex items-center gap-2 text-red-600 font-medium"
                      >
                        <Trash2 size={12.5} /> Delete
                      </button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
