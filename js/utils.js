/* small shared helpers */
const RM = matchMedia("(prefers-reduced-motion: reduce)").matches;

const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ease = (t) => t * t * (3 - 2 * t);
/* per-frame easing factor, corrected so it feels the same at 60, 120 or 144 Hz */
const soft = (k, dt) => 1 - Math.pow(1 - k, dt * 60);

function stepSpring(s, dt, k = 0.18, damp = 0.8) {
  const f = dt * 60;
  s.vel += -s.v * k * f;
  s.vel *= Math.pow(damp, f);
  s.v += s.vel * f;
}

/* localStorage that never throws (private windows, embedded pages) */
const store = {
  get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} },
};
