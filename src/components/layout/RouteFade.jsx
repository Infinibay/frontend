'use client';

import { usePathname } from 'next/navigation';
import { motion, useReducedMotion } from 'framer-motion';

/**
 * Lightweight route fade-in keyed by Next.js pathname.
 *
 * Avoids `AnimatePresence mode="wait"`, which can occasionally stall on an
 * empty `<main>` during overlapping App Router client-side transitions or
 * chunk/suspense mounts (observed navigating to `/events`).
 */
export function RouteFade({ children }) {
  const pathname = usePathname();
  const prefersReduced = useReducedMotion();

  return (
    <motion.div
      key={pathname}
      initial={prefersReduced ? false : { opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: prefersReduced ? 0 : 0.1, ease: 'easeOut' }}
      style={{ minHeight: '100%' }}
    >
      {children}
    </motion.div>
  );
}
