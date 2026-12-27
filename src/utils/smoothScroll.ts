/**
 * Attaches butter-smooth exponential inertia wheel scrolling to an element
 * on non-touch desktop wheel interactions while leaving native touch/trackpad
 * pinch scrolling intact.
 */
export function attachSmoothWheelScroll(element: HTMLElement): () => void {
  if (typeof window === 'undefined') return () => undefined;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reducedMotion) return () => undefined;

  let targetY = element.scrollTop;
  let currentY = element.scrollTop;
  let rafId = 0;
  let animating = false;

  const stop = () => {
    animating = false;
    if (rafId) {
      window.cancelAnimationFrame(rafId);
      rafId = 0;
    }
  };

  const step = () => {
    const diff = targetY - currentY;
    if (Math.abs(diff) < 0.5) {
      element.scrollTop = targetY;
      currentY = targetY;
      stop();
      return;
    }
    currentY += diff * 0.115;
    element.scrollTop = currentY;
    rafId = window.requestAnimationFrame(step);
  };

  const onWheel = (e: WheelEvent) => {
    // Allow horizontal scroll and zoomed pinch-scroll untouched
    if (e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
    // Allow nested scrollable elements inside the container to scroll normally
    const nested = (e.target as HTMLElement | null)?.closest('[data-native-scroll], textarea, select');
    if (nested && nested !== element) return;

    const maxScroll = Math.max(0, element.scrollHeight - element.clientHeight);
    if (maxScroll <= 0) return;

    // Normalize line/page wheel deltas to pixels
    let delta = e.deltaY;
    if (e.deltaMode === 1) delta *= 32;
    else if (e.deltaMode === 2) delta *= element.clientHeight;

    e.preventDefault();

    if (!animating) {
      currentY = element.scrollTop;
      targetY = element.scrollTop;
    }

    targetY = Math.max(0, Math.min(maxScroll, targetY + delta * 0.92));

    if (!animating) {
      animating = true;
      rafId = window.requestAnimationFrame(step);
    }
  };

  const onScroll = () => {
    // Keep internal targets aligned when scrolled programmatically or via scrollbar drag
    if (!animating) {
      currentY = element.scrollTop;
      targetY = element.scrollTop;
    }
  };

  const prevScrollBehavior = element.style.scrollBehavior;
  element.style.scrollBehavior = 'auto';

  element.addEventListener('wheel', onWheel, { passive: false });
  element.addEventListener('scroll', onScroll, { passive: true });

  return () => {
    stop();
    element.style.scrollBehavior = prevScrollBehavior;
    element.removeEventListener('wheel', onWheel);
    element.removeEventListener('scroll', onScroll);
  };
}
