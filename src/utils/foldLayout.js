// Fold / reserved-region awareness for foldables (iPhone Duo) and resizable
// windows. This reads *real* layout metrics — the CSS Viewport Segments media
// feature and visualViewport width — never a device/model name. On iOS the
// WebView is driven by the OS for these values (and propagates safe-area insets
// automatically with viewport-fit=cover), so no bespoke native bridge is needed;
// where the API is unavailable the result degrades to the width-based layout the
// spec sanctions.
//
// Nothing here touches timers, fetches, notifications or prayer state, so folding,
// resizing and rotating never reset the app (state continuity).

export const RAIL_MIN_WIDTH = 768;

// Pure decision function — easy to unit test.
// fold: '2' when the viewport spans two horizontal segments (a crease is present).
// navPlacement: 'rail' once there's room for the side rail, or whenever folded.
export function computeLayout({ width, twoSegments }) {
  const fold = twoSegments ? '2' : '1';
  const navPlacement = (twoSegments || width >= RAIL_MIN_WIDTH) ? 'rail' : 'bar';
  return { fold, navPlacement };
}

function readLayout() {
  const mql = typeof window !== 'undefined' && window.matchMedia
    ? window.matchMedia('(horizontal-viewport-segments: 2)')
    : null;
  const vv = typeof window !== 'undefined' ? window.visualViewport : null;
  const width = vv?.width ?? (typeof window !== 'undefined' ? window.innerWidth : 0);
  return computeLayout({ width, twoSegments: Boolean(mql && mql.matches) });
}

// Observe fold/size changes and hand the current layout to `apply`.
// Returns a cleanup function. Safe to call when window APIs are missing.
export function observeFoldLayout(apply) {
  if (typeof window === 'undefined') return () => {};

  const run = () => apply(readLayout());
  run();

  const vv = window.visualViewport;
  const seg = window.matchMedia ? window.matchMedia('(horizontal-viewport-segments: 2)') : null;

  vv?.addEventListener('resize', run);
  window.addEventListener('orientationchange', run);
  window.addEventListener('resize', run);
  // matchMedia change: addEventListener where supported, legacy addListener otherwise.
  if (seg?.addEventListener) seg.addEventListener('change', run);
  else seg?.addListener?.(run);

  return () => {
    vv?.removeEventListener('resize', run);
    window.removeEventListener('orientationchange', run);
    window.removeEventListener('resize', run);
    if (seg?.removeEventListener) seg.removeEventListener('change', run);
    else seg?.removeListener?.(run);
  };
}
