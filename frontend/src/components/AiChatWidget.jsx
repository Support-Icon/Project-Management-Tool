import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import AiChatPanel from './AiChatPanel';
import AskAiIcon from './AskAiIcon';
import { bottomPopoverVariants, appleSnappy } from '../utils/motion';

export default function AiChatWidget() {
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const hide = location.pathname === '/ai-chat'
    || location.pathname.startsWith('/messages')
    || location.pathname.startsWith('/meet');

  if (hide) return null;

  return (
    <>
      <AnimatePresence>
        {!open && (
          <motion.button
            key="ask-ai-trigger"
            type="button"
            initial={{ opacity: 0, scale: 0.85 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.85 }}
            transition={appleSnappy}
            onClick={() => setOpen(true)}
            className="ask-ai-btn fixed bottom-20 right-4 md:bottom-5 md:right-5 z-40"
            title="Ask AI"
            aria-label="Ask AI"
          >
            <AskAiIcon size={21} className="w-full h-full rounded-full bg-transparent text-brand-green" />
          </motion.button>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {open && (
          <motion.div
            key="ask-ai-panel"
            variants={bottomPopoverVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            style={{ transformOrigin: 'bottom right' }}
            className="fixed bottom-20 right-3 md:bottom-5 md:right-5 z-40 w-[min(100vw-1.5rem,420px)] h-[min(72vh,640px)] rounded-[22px] shadow-apple-lg border border-black/[0.08] overflow-hidden bg-white"
          >
            <AiChatPanel
              compact
              onClose={() => setOpen(false)}
              onExpand={() => {
                setOpen(false);
                navigate('/ai-chat');
              }}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
