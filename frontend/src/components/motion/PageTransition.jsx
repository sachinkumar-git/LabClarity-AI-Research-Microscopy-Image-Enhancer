/**
 * Route transitions: the outgoing page fades out, the incoming page fades and rises in.
 * The blur is reset to `filter: none` afterwards: any other filter value makes this wrapper the
 * containing block for position:fixed descendants (e.g. the Enhance run dock) and un-pins them.
 */
import { AnimatePresence, motion } from 'motion/react';
import { useEffect } from 'react';
import { useLocation } from 'react-router';
import { EASE } from './Reveal.jsx';

export function PageTransition({ children }) {
  const location = useLocation();

  useEffect(() => {
    if (!location.hash) window.scrollTo({ top: 0 });
  }, [location.pathname, location.hash]);

  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.div
        key={location.pathname}
        initial={{ opacity: 0, y: 14, filter: 'blur(4px)' }}
        animate={{ opacity: 1, y: 0, filter: 'blur(0px)', transition: { duration: 0.45, ease: EASE }, transitionEnd: { filter: 'none' } }}
        exit={{ opacity: 0, y: -8, filter: 'blur(2px)', transition: { duration: 0.18, ease: 'easeIn' } }}
      >
        {children(location)}
      </motion.div>
    </AnimatePresence>
  );
}
