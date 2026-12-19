import { Stage } from './core.js';
import { THEMES } from './themes.js';

const QUALITY = {
  high: { low: false, dpr: 2, fps: 60, fx: 0.6 },
  low: { low: true, dpr: 1, fps: 30, fx: 0.3 },
};

/**
 * Starts a theme. Returns { stop, host }, or null when the theme is unknown or disabled.
 * Throws when WebGL 2 is missing.
 *
 * opts: theme, quality ('high' | 'low'), config (server options), base (resource URL), still (draw one frame only),
 *       onSlow (called once if the device cannot keep up; omit it to disable the check).
 */
export function start(opts) {
  const [key, build, z] = THEMES[opts.theme] || [];
  const conf = opts.config?.[key] || {};
  const read = (name, fallback) => conf[name] ?? fallback;
  if (!build || read(`Enable${key}`, true) === false) return null;

  const q = { ...QUALITY[opts.quality] || QUALITY.high, base: opts.base };
  const host = document.createElement('div');
  host.className = 'seasonals-stage';
  host.setAttribute('aria-hidden', 'true');
  host.style.zIndex = typeof z === 'function' ? z(read) : z || 10;
  document.body.appendChild(host);

  let stage;
  try { stage = new Stage(host, q); } catch (e) { host.remove(); throw e; }
  if (window.SEASONALS_DEBUG) window.seasonalsStage = stage;

  const step = 1000 / q.fps * 0.75; // the margin keeps an even cadence on 60, 120 and 144 Hz screens
  let raf = 0, last = 0, prev = 0, seen = 0, slow = 0, onSlow = opts.onSlow;
  const frame = now => {
    raf = requestAnimationFrame(frame);
    if (onSlow && ++seen > 60) { // after the warm-up, leak a counter: sustained < 33 fps trips it, a hiccup does not
      slow = Math.max(0, slow + (now - prev > 30 ? 1 : -0.5));
      if (slow > 45) { const f = onSlow; onSlow = null; f(); return; }
    }
    prev = now;
    if (now - last < step) return;
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    stage.render(dt);
  };

  const onResize = () => { stage.resize(); if (opts.still) stage.render(0); };
  const onMove = e => stage.pointer.set((e.clientX / innerWidth * 2 - 1) * stage.hw, 5 - e.clientY / innerHeight * 10, 1);
  const onLeave = () => { stage.pointer.z = 0; };
  const onVisible = () => { last = prev = performance.now(); seen = slow = 0; };
  addEventListener('resize', onResize);
  document.addEventListener('visibilitychange', onVisible);
  if (!q.low && !opts.still) {
    addEventListener('pointermove', onMove, { passive: true });
    document.documentElement.addEventListener('pointerleave', onLeave);
  }

  const stop = () => {
    if (!stage.alive) return;
    cancelAnimationFrame(raf);
    removeEventListener('resize', onResize);
    removeEventListener('pointermove', onMove);
    document.documentElement.removeEventListener('pointerleave', onLeave);
    document.removeEventListener('visibilitychange', onVisible);
    stage.destroy();
    host.remove();
  };

  build(stage, read).then(() => {
    if (!stage.alive) return;
    if (opts.still) { stage.render(0); stage.render(8); } else { onVisible(); raf = requestAnimationFrame(frame); }
    host.classList.add('seasonals-on');
  }).catch(e => {
    if (!stage.alive) return; // stopped while loading
    console.error('🎉 Seasonals: theme failed', e);
    stop();
  });
  return { stop, host };
}

export const names = Object.keys(THEMES);
