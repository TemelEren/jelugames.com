/* the living logo: springs, eyes, speech bubble, moods and the intro.
   Drawing and the 18 moves live in rig.js; this file decides when they play. */
const mascotEl = document.getElementById("mascot");
const stage = document.getElementById("stage");
const bubble = document.getElementById("bubble");
const bubbleText = document.getElementById("bubbleText");
const rig = jeluRig(document.getElementById("logoSvg"));
const VB = 331.12; // side of the drawing's square, in logo units

const S = {
  x: innerWidth / 2, y: innerHeight * 0.42, size: 100,
  home: null, seat: 0,       // home: where the page wants him; seat: 0 at home, 1 in the game box
  sway: { v: 0, vel: 0 },    // degrees around the round base: jelu wobbles but never falls
  nod: { v: 0, vel: 0 },
  squash: { v: 0, vel: 0 },
  hop: { v: 0, vel: 0 },     // logo units
  look: { x: 0, y: 0 },
  dizzy: 0,                  // seconds left
};

let pointer = null;
let lastActive = Date.now();
let introDone = false;
let mood = "awake"; // awake | bored | sleep
let smile = 0, blink = false, talking = false, lit = 0, litTimer = null, nextIdle = 0;
let pokeTimes = [], pokeIdx = 0, pressed = [], stick = null;
let px = 0, py = 0, ps = 0, lastScroll = scrollY;

const isIntroDone = () => introDone;
const markActive = () => { lastActive = Date.now(); };
const play = (move, then) => { if (!RM) rig.oyna(move, then); };
const isIdle = () => !rig.calan || rig.calan === "nefes";

// ---------- speech bubble ----------
let typeTimer = null, hideTimer = null;
let bubbleW = 0, bubbleH = 0, bubbleEnds = 0; // full size of the current line, and when it goes away
let quiet = false, spot = null;               // hidden for lack of room; the place found instead of the usual one
function say(text, holdMs = 2400) {
  clearInterval(typeTimer);
  clearTimeout(hideTimer);
  bubble.classList.add("show");
  // measure the finished line first, so the bubble doesn't grow over something while it types
  bubble.style.minHeight = "";
  bubbleText.textContent = text;
  bubbleW = bubble.offsetWidth;
  bubbleH = bubble.offsetHeight;
  bubble.style.minHeight = bubbleH + "px";
  bubbleText.textContent = "";
  bubbleEnds = performance.now() + holdMs + text.length * 26;
  quiet = false;
  spot = null;
  let i = 0;
  typeTimer = setInterval(() => {
    bubbleText.textContent = text.slice(0, ++i);
    talking = i % 5 < 3 && i < text.length;
    if (i >= text.length) clearInterval(typeTimer);
  }, 26);
  hideTimer = setTimeout(() => bubble.classList.remove("show"), holdMs + text.length * 26);
}
function hush() {
  clearInterval(typeTimer);
  talking = false;
  bubble.classList.remove("show");
}

function scheduleBlink() {
  setTimeout(() => {
    blink = true;
    setTimeout(() => { blink = false; }, 120);
    scheduleBlink();
  }, 2500 + Math.random() * 4000);
}

function wake() {
  markActive();
  if (mood === "sleep") {
    hush();
    play("irkilme");
  }
  mood = "awake";
}

// ---------- poking ----------
function particles(x, y) {
  if (RM) return;
  for (let i = 0; i < 10; i++) {
    const el = document.createElement("div");
    el.className = "pt " + ["round", "plus"][i % 2];
    el.style.left = x - 5 + "px";
    el.style.top = y - 5 + "px";
    document.body.appendChild(el);
    const a = Math.random() * Math.PI * 2;
    const d = 40 + Math.random() * 70;
    el.animate(
      [
        { transform: "none", opacity: 1 },
        { transform: `translate(${Math.cos(a) * d}px, ${Math.sin(a) * d}px) rotate(${Math.random() * 360}deg) scale(0.15)`, opacity: 0 },
      ],
      { duration: 450 + Math.random() * 350, easing: "cubic-bezier(0.1, 0.8, 0.3, 1)" }
    ).onfinish = () => el.remove();
  }
}

function poke(x, y) {
  wake();
  S.sway.vel += (x < S.x ? 1 : -1) * 3.2;
  S.squash.vel += 0.05;
  particles(x, y);
  const n = PENTA[Math.floor(Math.random() * PENTA.length)];
  note(n);
  note(n * 1.5, 0.07);
  if (S.dizzy > 0) return;

  const now = Date.now();
  pokeTimes = pokeTimes.filter((t) => now - t < 2400);
  pokeTimes.push(now);
  if (pokeTimes.length >= 6) {
    pokeTimes = [];
    play("takla", () => { S.dizzy = 2.2; S.sway.vel += 7; });
    if (RM) S.dizzy = 0.8;
    say(L.dizzy, 2800);
  } else {
    smile = 0.5;
    play("gulme");
    say(L.poke[pokeIdx++ % L.poke.length], 1400);
  }
}

/* the cheeks are real buttons, and there is an old secret on the d-pad */
const SECRET = "0,0,2,2,3,1,3,1";
function press(i) {
  wake();
  note([...PENTA, 880, 1046.5][i]);
  lit = 1 << i;
  clearTimeout(litTimer);
  litTimer = setTimeout(() => { lit = 0; }, 190);
  if (!isIdle()) rig.oyna("");
  const d = i % 4;
  if (i >= 4) { S.hop.vel -= 9; return; }
  if (d === 0) S.hop.vel -= 30;
  if (d === 1) S.sway.vel += 5;
  if (d === 2) S.squash.vel += 0.09;
  if (d === 3) S.sway.vel -= 5;
  pressed = [...pressed, d].slice(-8);
  if (pressed.join() === SECRET) {
    pressed = [];
    say(L.secret, 2600);
    PENTA.forEach((n, k) => note(n, k * 0.1));
    play("takla", () => rig.oyna("dans", () => {}));
  }
}

// ---------- eyes: two thumbsticks ----------
const EYES = [200.3, 274.1], EYE_Y = 215.5;
function eyeTarget() {
  if (S.dizzy > 0) {
    const t = performance.now() / 70;
    return [Math.cos(t) * 5, Math.sin(t) * 4];
  }
  if (stick) return [stick.x * 6, stick.y * 6];
  if (!pointer || !introDone) return [0, 0];
  const dx = pointer[0] - (S.x + S.size * 0.1), dy = pointer[1] - (S.y - S.size * 0.1);
  const len = Math.hypot(dx, dy) || 1, g = Math.min(1, len / 160);
  return [(dx / len) * g * 5.4, (dy / len) * g * 4.4];
}

// ---------- room between the menu and the tagline ----------
const navEl = document.querySelector("nav");
const heroEl = document.querySelector(".hero");
const taglineEl = document.querySelector(".tagline");
let navH = 57, hero = { size: 100, y: 100 };
function measure() {
  navH = navEl.offsetHeight;
  const top = navH + 24, bottom = taglineEl.offsetTop - 18; // a waving ear needs some air
  const size = clamp(Math.min(innerWidth, innerHeight) * 0.52, 72, Math.max(72, (bottom - top) * 0.96));
  hero = { size, y: clamp(heroEl.offsetHeight * 0.42, top + size / 2, Math.max(top + size / 2, bottom - size / 2)) };
}
measure();
addEventListener("resize", measure);
document.fonts?.ready.then(measure);

// ---------- position (when no game is running) ----------
/* big in the middle at the top of the page; the first scroll carries him up to his place,
   where he stays while the sections pass below.
   seat: { on, x, y, size } is the spot in the game box */
const canopyEl = document.getElementById("canopy");
function homeStep(dt, seat) {
  const top = canopyEl.offsetHeight, room = top - navH;
  const p = ease(clamp(scrollY / Math.max(1, heroEl.offsetHeight - top), 0, 1));
  const slim = innerWidth < 620; // no room beside him: leave some above, for the bubble
  const small = Math.min(slim ? 150 : 180, slim ? room - 62 : room * 0.82);
  const x = innerWidth / 2;
  const y = lerp(hero.y, slim ? top - small / 2 - 10 : navH + room / 2 - 2, p);
  const size = lerp(hero.size, small, p);
  const h = (S.home ??= { x, y, size }), k = soft(0.3, dt);
  h.x += (x - h.x) * k;
  h.y += (y - h.y) * k;
  h.size += (size - h.size) * k;
  heroEl.style.opacity = clamp(1 - p * 5, 0, 1);

  // hop into the game box, hop back out
  S.seat = RM ? +seat.on : clamp(S.seat + (seat.on ? dt : -dt) / 0.6, 0, 1);
  const e = ease(S.seat);
  S.size = lerp(h.size, seat.size, e);
  S.x = lerp(h.x, seat.x, e);
  S.y = lerp(h.y, seat.y, e) - (RM ? 0 : Math.sin(Math.PI * S.seat) * 36);
  document.body.classList.toggle("seated", S.seat > 0.5);

  if (!RM) S.sway.vel += clamp((scrollY - lastScroll) * 0.018, -1.3, 1.3);
  lastScroll = scrollY;
}

// ---------- where the bubble may go ----------
/* everything a visitor reads or taps. Words count by the area they fill, boxes by their edges */
const WORDS = [...document.querySelectorAll(".tagline, .lead, .first .line, .small, .same, footer p")];
const BOXES = [...document.querySelectorAll(".card, .btn, .rows a, .socials a, .footLinks a, #gameBox, nav .links a")];
const range = document.createRange();
const GAP = 8;

const hits = (a, b, gap) =>
  a.left < b.right + gap && a.right > b.left - gap && a.top < b.bottom + gap && a.bottom > b.top - gap;

function obstacles() {
  const rects = BOXES.map((el) => el.getBoundingClientRect());
  for (const el of WORDS) {
    range.selectNodeContents(el);
    rects.push(range.getBoundingClientRect());
  }
  // what has scrolled under the strip behind jelu is out of sight
  const edge = openId === "minigame" ? navH : canopyEl.offsetHeight;
  const seen = (r) => ({ left: r.left, right: r.right, top: openId ? Math.max(r.top, edge) : r.top, bottom: r.bottom });
  return rects.filter((r) => r.width && r.top < innerHeight && r.bottom > (openId ? edge : navH)).map(seen);
}

let lastScrollT = 0, bx0 = 0, by0 = 0;
addEventListener("scroll", () => { lastScrollT = performance.now(); }, { passive: true });

function placeBubble(dt, playing) {
  const w = bubbleW, h = bubbleH, now = performance.now();
  const big = !openId && !playing;
  const lo = navH + 8, hi = Math.max(lo, innerHeight - h - 12);
  const far = Math.max(12, innerWidth - 12 - w);
  const half = S.size / 2;

  // the usual place: beside the head; above the horns when a narrow screen leaves no room there
  const above = !playing && S.x + half + w > innerWidth - 12;
  const usual = {
    left: clamp(S.x + S.size * (above ? 0.12 : 0.5), 12, far),
    top: clamp(above ? S.y - S.size * 0.54 - h : S.y - S.size * (big ? 0.3 : 0.42) - h * 0.5, lo, hi),
  };

  let at = usual;
  if (!playing) {
    const speed = Math.hypot(S.x - bx0, S.y - by0) / (dt * 60);
    const moving = now - lastScrollT < 140 || speed > 1.2;
    const walls = obstacles();
    const me = { left: S.x - half, right: S.x + half, top: S.y - half, bottom: S.y + half };
    const box = (p) => ({ left: p.left, right: p.left + w, top: p.top, bottom: p.top + h });
    const free = (p) => { const b = box(p); return !hits(b, me, -0.1 * S.size) && !walls.some((o) => hits(b, o, GAP)); };
    // close enough that it still reads as jelu speaking, without covering him
    const near = (p) => {
      const b = box(p);
      const dx = Math.max(0, b.left - me.right, me.left - b.right), dy = Math.max(0, b.top - me.bottom, me.top - b.bottom);
      return Math.hypot(dx, dy) <= 48 && !hits(b, me, -1);
    };

    at = null;
    if (S.seat > 0) spot = null; // standing in the game box: nothing to say over it
    else if (free(usual)) { at = usual; spot = null; }
    else if (spot && free(spot) && near(spot)) at = spot;
    else if (!moving && !big) {
      // slide it above, below, left or right of whatever is in the way; the shortest move wins
      const xs = [usual.left, me.left, 12], ys = [usual.top, me.top - 4 - h, hi];
      for (const o of walls) {
        xs.push(o.right + GAP, o.left - GAP - w);
        ys.push(o.top - GAP - h, o.bottom + GAP);
      }
      let best = Infinity;
      for (const left of xs) for (const top of ys) {
        if (left < 12 || left > far || top < lo || top > hi) continue;
        const d = Math.hypot(left - usual.left, top - usual.top);
        if (d < best && near({ left, top }) && free({ left, top })) { best = d; at = { left, top }; }
      }
      spot = at;
    }
    // hide at once when something is in the way; come back only at rest, with time left to be read
    if (!at) quiet = true;
    else if (quiet && !moving && bubbleEnds - now > 700) quiet = false;
  } else {
    quiet = false;
  }
  bx0 = S.x; by0 = S.y;

  bubble.classList.toggle("quiet", quiet);
  if (at) {
    bubble.style.left = (at.left - S.x).toFixed(0) + "px";
    bubble.style.top = (at.top - S.y).toFixed(0) + "px";
  }
}

// ---------- per-frame rendering shared by both modes ----------
function render(dt, gamePose) {
  S.dizzy = Math.max(0, S.dizzy - dt);
  smile = Math.max(0, smile - dt);
  stepSpring(S.sway, dt, 0.045, 0.955);
  S.sway.v = clamp(S.sway.v, -34, 34);
  stepSpring(S.squash, dt, 0.18, 0.8);
  stepSpring(S.hop, dt, 0.12, 0.82);
  if (S.hop.v > 0) S.hop.v *= 0.5;

  mascotEl.style.transform = `translate3d(${S.x.toFixed(1)}px, ${S.y.toFixed(1)}px, 0)`;
  stage.style.width = stage.style.height = S.size.toFixed(1) + "px";

  // the body's own motion makes the horns and the tail lag behind
  const u = VB / S.size, steady = Math.abs(S.size - ps) < 3;
  const P = rig.ilerle(dt, steady ? (S.x - px) * u : 0, steady ? (S.y - py) * u : 0);
  px = S.x; py = S.y; ps = S.size;

  if (gamePose) {
    gamePose(P);
  } else {
    const [ex, ey] = eyeTarget(), k = soft(stick ? 0.5 : 0.22, dt);
    S.look.x += (ex - S.look.x) * k;
    S.look.y += (ey - S.look.y) * k;
    if (stick) {
      S.sway.vel += (stick.x * 17 - S.sway.v) * 0.07;
      S.squash.v += (stick.y * 0.13 - S.squash.v) * 0.2;
    }
    const own = rig.calan ? JELU_HAREKET[rig.calan].k : {};
    if (!own.bx) { P.bx += S.look.x; P.by += S.look.y; }
    if (rig.calan === "yuruyus") P.x *= 0.7;
    if (rig.calan === "nefes") P.gz = 1;
    if (blink && !P.gm) P.gz = 0.07;
    if (smile > 0 && !P.gm) P.gm = 1;
    if (mood === "sleep" && RM) P.gm = 2;
  }
  if (!RM) P.don += S.sway.v;
  P.esn -= clamp(S.squash.v, -0.22, 0.22);
  P.y += S.hop.v;
  if (talking && P.ag < 0.1 && mood !== "sleep") P.ag = 0.5;
  P.isik |= lit;
  P.ters = S.dizzy > 0; // dizzy eyes turn against each other
  rig.ciz(P);

  if (bubble.classList.contains("show")) placeBubble(dt, !!gamePose);

  if (introDone && !gamePose) moods();
}

// ---------- boredom / sleep ----------
function moods() {
  const idle = Date.now() - lastActive;
  const now = performance.now();
  if (idle > 28000 && mood !== "sleep") {
    mood = "sleep";
    hush();
    play("uyku");
    if (RM) say(L.sleep, 4000);
  } else if (idle > 13000 && mood === "awake") {
    mood = "bored";
    say(L.bored, 2000);
    play("gerinme", () => {});
  } else if (!rig.calan && mood !== "sleep") {
    play("nefes");
  } else if (mood === "awake" && isIdle() && now > nextIdle && !bubble.classList.contains("show")) {
    if (nextIdle) play(Math.random() < 0.6 ? "bakinma" : "kulak");
    nextIdle = now + 5000 + Math.random() * 4500;
  }
}

// ---------- setup + intro ----------
function initMascot(isFree) {
  rig.hale.setAttribute("opacity", 0);
  const tut = rig.tut;
  tut.addEventListener("pointerdown", (e) => {
    if (!introDone || !isFree()) return;
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(tut.getScreenCTM().inverse());
    if (S.size >= 150) {
      for (const [first, cx] of [[0, 148.5], [4, 325.87]]) {
        const x = p.x - cx, y = p.y - 229.6, r = Math.hypot(x, y);
        if (r < 27 && r > 2) {
          press(first + (Math.abs(x) > Math.abs(y) ? (x > 0 ? 1 : 3) : y > 0 ? 2 : 0));
          return;
        }
      }
      if (EYES.some((cx) => Math.hypot(p.x - cx, p.y - EYE_Y) < 29)) {
        stick = { x0: e.clientX, y0: e.clientY, x: 0, y: 0 };
        wake();
        rig.oyna("");
        try { tut.setPointerCapture(e.pointerId); } catch (err) {}
        return;
      }
    }
    poke(e.clientX, e.clientY);
  });
  tut.addEventListener("pointermove", (e) => {
    if (!stick) return;
    const x = e.clientX - stick.x0, y = e.clientY - stick.y0;
    const len = Math.hypot(x, y) || 1, g = Math.min(1, len / (S.size * 0.13));
    stick.x = (x / len) * g;
    stick.y = (y / len) * g;
  });
  for (const type of ["pointerup", "pointercancel"]) {
    tut.addEventListener(type, (e) => {
      if (!stick) return;
      const { x, y } = stick;
      stick = null;
      if (Math.hypot(x, y) < 0.5) { if (type === "pointerup") poke(e.clientX, e.clientY); return; }
      note(PENTA[4]);
      note(PENTA[5], 0.08);
      if (y > 0.5) S.hop.vel -= 34;
      S.look.x = -x * 5;
      S.look.y = -y * 4;
      say(L.stick, 1300);
    });
  }

  const seen = (e) => { pointer = [e.clientX, e.clientY]; wake(); };
  addEventListener("pointermove", seen, { passive: true });
  addEventListener("pointerdown", seen, { passive: true });
  addEventListener("scroll", wake, { passive: true });
  addEventListener("keydown", wake);

  const c = mascotEl.classList;
  setTimeout(() => c.add("assembled"), RM ? 0 : 250);
  setTimeout(() => { c.add("live"); S.squash.vel += 0.07; S.sway.vel += RM ? 0 : 2; }, RM ? 0 : 1290); // "splat"
  setTimeout(() => c.add("faceIn"), RM ? 0 : 1400);
  setTimeout(() => {
    introDone = true;
    markActive();
    say(L.intro, 2800);
    play("selam");
    scheduleBlink();
  }, RM ? 200 : 1800);
}
