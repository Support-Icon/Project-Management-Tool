import React, { useEffect, useRef } from 'react';
import { motion, useMotionValue, animate } from 'framer-motion';
import {
  appleSpring,
  appleMomentum,
  appleBackdropTransition,
  projectVelocity,
  rubberband,
} from '../utils/motion';

export default function AppleModal({
  onClose,
  children,
  maxWidth = 'max-w-lg',
  zIndex = 'z-50',
  panelClassName = '',
}) {
  const y = useMotionValue(0);
  const dragState = useRef({ active: false, startY: 0, samples: [] });

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const handlePointerDown = (e) => {
    if (window.innerWidth >= 640) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragState.current = {
      active: true,
      startY: e.clientY - y.get(),
      samples: [{ y: e.clientY, t: performance.now() }],
    };
  };

  const handlePointerMove = (e) => {
    if (!dragState.current.active) return;
    const raw = e.clientY - dragState.current.startY;
    // Rubber-band past top edge; track 1:1 downward
    const nextY = raw < 0 ? -rubberband(-raw, 220) : raw;
    y.set(nextY);

    const now = performance.now();
    const samples = dragState.current.samples;
    samples.push({ y: e.clientY, t: now });
    if (samples.length > 6) samples.shift();
  };

  const handlePointerUp = () => {
    if (!dragState.current.active) return;
    dragState.current.active = false;

    const samples = dragState.current.samples;
    let velocity = 0;
    if (samples.length >= 2) {
      const first = samples[0];
      const last = samples[samples.length - 1];
      const dt = (last.t - first.t) / 1000;
      if (dt > 0.004) velocity = (last.y - first.y) / dt;
    }

    const currentY = y.get();
    const projected = currentY + projectVelocity(velocity, 0.992);

    if (projected > 130 || currentY > 140) {
      animate(y, window.innerHeight * 0.65, {
        ...appleMomentum,
        velocity,
        onComplete: () => onClose?.(),
      });
    } else {
      animate(y, 0, { ...appleSpring, velocity });
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={appleBackdropTransition}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose?.();
      }}
      className={`fixed inset-0 ${zIndex} bg-black/35 backdrop-blur-[6px] flex items-end sm:items-center justify-center p-0 sm:p-4`}
    >
      <motion.div
        role="dialog"
        aria-modal="true"
        style={{ y }}
        initial={{ opacity: 0, scale: 0.96, y: 18 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.97, y: 12 }}
        transition={appleSpring}
        className={`bg-white w-full ${maxWidth} rounded-t-[24px] sm:rounded-[22px] shadow-apple-lg border border-black/[0.06] max-h-[92vh] overflow-y-auto scrollbar-thin ${panelClassName}`}
      >
        {/* Mobile drag handle for 1:1 gesture dismissal */}
        <div
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          className="sm:hidden flex justify-center pt-2.5 pb-1 cursor-grab active:cursor-grabbing touch-none"
        >
          <span className="w-10 h-1 rounded-full bg-slate-300/90" />
        </div>
        {children}
      </motion.div>
    </motion.div>
  );
}
