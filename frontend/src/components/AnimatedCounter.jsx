import { useEffect, useRef, useState } from 'react';

// Counts up from 0 to `value` whenever `value` changes, giving KPI tiles a
// little life on load instead of just popping in with the final number.
// Non-numeric values (already-formatted currency strings, etc.) are passed
// straight through unanimated.
export default function AnimatedCounter({ value, duration = 900, formatter }) {
  const numeric = typeof value === 'number' ? value : Number(String(value).replace(/[^0-9.-]/g, ''));
  const isAnimatable = typeof value === 'number' || (!Number.isNaN(numeric) && String(value).trim() !== '');
  const [display, setDisplay] = useState(0);
  const frameRef = useRef(null);

  useEffect(() => {
    if (!isAnimatable) return undefined;
    const start = performance.now();
    const from = 0;
    const to = numeric;

    function tick(now) {
      const progress = Math.min(1, (now - start) / duration);
      // ease-out cubic
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(from + (to - from) * eased);
      if (progress < 1) frameRef.current = requestAnimationFrame(tick);
    }
    frameRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameRef.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [numeric, duration, isAnimatable]);

  if (!isAnimatable) return <>{value}</>;

  const rounded = Math.round(display);
  return <>{formatter ? formatter(rounded) : rounded.toLocaleString('en-IN')}</>;
}
