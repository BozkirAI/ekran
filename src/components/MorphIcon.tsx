import { AnimatePresence, motion } from "motion/react";
import type { ReactNode } from "react";

interface MorphIconProps {
  iconKey: string;
  children: ReactNode;
  reducedMotion?: boolean;
}

/**
 * Contextual icon cross-fade morph (better-motion exact spec: scale 0.25 -> 1, opacity 0 -> 1, blur 4px -> 0px).
 */
export function MorphIcon({ iconKey, children, reducedMotion = false }: MorphIconProps) {
  if (reducedMotion) {
    return <span className="inline-flex items-center justify-center">{children}</span>;
  }

  return (
    <span className="relative inline-flex items-center justify-center">
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={iconKey}
          initial={{ opacity: 0, scale: 0.25, filter: "blur(4px)" }}
          animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
          exit={{ opacity: 0, scale: 0.25, filter: "blur(4px)" }}
          transition={{ type: "spring", duration: 0.3, bounce: 0 }}
          className="inline-flex items-center justify-center"
        >
          {children}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}
