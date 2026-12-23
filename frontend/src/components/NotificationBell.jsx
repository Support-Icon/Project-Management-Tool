import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Bell, CheckCheck } from 'lucide-react';
import { useNotifications } from '../context/NotificationContext';
import { formatIST } from '../utils/time';
import PersonName from './PersonName';
import { popoverVariants } from '../utils/motion';

export default function NotificationBell() {
  const { items, unreadCount, markRead, markAllRead, requestDesktopPermission } = useNotifications() || {};
  const [open, setOpen] = useState(false);
  const wrapRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    const onClick = (event) => {
      if (wrapRef.current && !wrapRef.current.contains(event.target)) setOpen(false);
    };
    const onKey = (event) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onClick);
      document.removeEventListener('keydown', onKey);
    };
  }, []);

  const handleOpen = () => {
    setOpen((v) => !v);
    requestDesktopPermission?.();
  };

  const handleItem = async (item) => {
    if (!item.read) await markRead(item._id);
    setOpen(false);
    if (item.link) navigate(item.link);
  };

  return (
    <div className="relative" ref={wrapRef}>
      <button
        type="button"
        onClick={handleOpen}
        className={`relative p-2 rounded-xl apple-press transition-colors ${
          open
            ? 'bg-black/[0.06] text-slate-900'
            : 'text-slate-500 hover:text-slate-900 hover:bg-black/[0.05]'
        }`}
        title="Notifications"
        aria-label="Notifications"
      >
        <Bell size={18} />
        {unreadCount > 0 && (
          <span className="absolute -top-0.5 -right-0.5 min-w-[17px] h-[17px] px-1 rounded-full bg-brand-red text-white text-[10px] font-bold flex items-center justify-center tabular-nums shadow-sm ring-2 ring-white">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            variants={popoverVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            style={{ transformOrigin: 'top right' }}
            className="absolute right-0 mt-2.5 w-[min(22.5rem,calc(100vw-1.5rem))] apple-glass-popover rounded-2xl z-50 overflow-hidden"
          >
            <div className="flex items-center justify-between px-4 py-3 border-b border-black/[0.06]">
              <p className="text-[13.5px] font-semibold text-slate-900 apple-heading">Notifications</p>
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={markAllRead}
                  className="text-xs font-medium text-brand-blue hover:text-brand-ink flex items-center gap-1 apple-press"
                >
                  <CheckCheck size={13} /> Clear all
                </button>
              )}
            </div>
            <div className="max-h-96 overflow-y-auto scrollbar-thin divide-y divide-black/[0.04]">
              {!items?.length ? (
                <p className="p-8 text-[13px] text-slate-400 text-center">You’re all caught up.</p>
              ) : items.map((item) => (
                <button
                  key={item._id}
                  type="button"
                  onClick={() => handleItem(item)}
                  className={`w-full text-left px-4 py-3 hover:bg-black/[0.03] transition-colors flex items-start gap-2.5 ${
                    item.read ? '' : 'bg-brand-blue/[0.04]'
                  }`}
                >
                  <span
                    className={`mt-1.5 w-2 h-2 rounded-full flex-shrink-0 ${
                      item.read ? 'bg-transparent' : 'bg-brand-blue'
                    }`}
                  />
                  <div className="flex-1 min-w-0">
                    {item.actor?.username ? (
                      <PersonName user={item.actor} size={20} nameClassName="text-[13px] font-semibold text-slate-900" />
                    ) : (
                      <p className="text-[13px] font-semibold text-slate-900 leading-snug">{item.title}</p>
                    )}
                    {item.actor?.username && (
                      <p className="text-[13px] font-medium text-slate-800 mt-0.5 leading-snug">{item.title}</p>
                    )}
                    {item.body && <p className="text-xs text-slate-500 mt-0.5 line-clamp-2 leading-relaxed">{item.body}</p>}
                    <p className="text-[11px] text-slate-400 mt-1 tabular-nums">{formatIST(item.createdAt)}</p>
                  </div>
                </button>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
