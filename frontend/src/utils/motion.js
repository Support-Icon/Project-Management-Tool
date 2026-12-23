// Motion primitives combining Apple Fluid Interfaces + Emil Kowalski's animation tokens
// Exact curves only — never approximated.

export const easeOut = [0.23, 1, 0.32, 1];       // Strong UI ease-out (entrances, exits)
export const easeInOut = [0.77, 0, 0.175, 1];    // Strong ease-in-out (on-screen movement)
export const appleEase = [0.32, 0.72, 0, 1];     // iOS drawer / sheet curve

export const appleSpring = {
  type: 'spring',
  bounce: 0,
  duration: 0.38,
};

export const appleSnappy = {
  type: 'spring',
  bounce: 0,
  duration: 0.28,
};

export const appleMomentum = {
  type: 'spring',
  bounce: 0.14,
  duration: 0.42,
};

export const appleBackdropTransition = {
  duration: 0.2,
  ease: appleEase,
};

// Exponential-decay momentum projection (WWDC 2018)
export function projectVelocity(initialVelocity, decelerationRate = 0.998) {
  return ((initialVelocity / 1000) * decelerationRate) / (1 - decelerationRate);
}

// Soft boundary resistance past scroll/drag limits
export function rubberband(overshoot, dimension = 300, constant = 0.55) {
  return (overshoot * dimension * constant) / (dimension + constant * Math.abs(overshoot));
}

export const popoverVariants = {
  initial: {
    opacity: 0,
    scale: 0.95,
    y: -4,
  },
  animate: {
    opacity: 1,
    scale: 1,
    y: 0,
    transition: { duration: 0.18, ease: easeOut },
  },
  exit: {
    opacity: 0,
    scale: 0.96,
    y: -3,
    transition: { duration: 0.14, ease: easeOut },
  },
};

export const bottomPopoverVariants = {
  initial: {
    opacity: 0,
    scale: 0.94,
    y: 10,
  },
  animate: {
    opacity: 1,
    scale: 1,
    y: 0,
    transition: appleSpring,
  },
  exit: {
    opacity: 0,
    scale: 0.95,
    y: 8,
    transition: { duration: 0.16, ease: easeOut },
  },
};

// Chat message entrance: prevents jarring teleport, never scale(0)
export const chatMessageVariants = {
  initial: (isUser) => ({
    opacity: 0,
    y: isUser ? 6 : 10,
    scale: 0.98,
  }),
  animate: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { duration: 0.22, ease: easeOut },
  },
  exit: {
    opacity: 0,
    y: -4,
    scale: 0.98,
    transition: { duration: 0.14, ease: easeOut },
  },
};

// Subtle page route transition (under 220ms, transform + opacity only)
export const pageTransitionVariants = {
  initial: { opacity: 0, y: 6 },
  animate: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.2, ease: easeOut },
  },
};

// Staggered card list (35ms stagger, capped feel)
export const listContainerVariants = {
  initial: {},
  animate: {
    transition: {
      staggerChildren: 0.035,
      delayChildren: 0.02,
    },
  },
};

export const listItemVariants = {
  initial: { opacity: 0, y: 8, scale: 0.985 },
  animate: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { duration: 0.22, ease: easeOut },
  },
};
