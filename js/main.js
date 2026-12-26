/* entry point: wires localization, the living logo, the sections and the minigame together */

// ---------- which section is on screen ----------
const MOVES = { games: "gulme", about: "evet", contact: "selam" };
const wordLinks = [...document.querySelectorAll("nav .links a")];
let sectionEls = [];
const readSections = () => { sectionEls = [...document.querySelectorAll("main > section:not([hidden])")]; };
let openId = ""; // "" at the top of the page
let speakTimer = null;

/* where the page comes to rest: the top, then every section. A section taller than the
   space between jelu and the words has a stretch (from..to) that scrolls freely */
function restingPlaces() {
  const foot = wordLinks[0].parentElement.offsetHeight;
  return [{ id: "", from: 0, to: 0 }, ...sectionEls.map((s) => {
    const top = s.id === "minigame" ? navH : canopyEl.offsetHeight;
    const from = s.offsetTop - top;
    return { id: s.id, from, to: from + Math.max(0, s.offsetHeight - (innerHeight - top - foot)) };
  })];
}

function findSection() {
  // the next one takes over halfway
  const places = restingPlaces();
  let id = "";
  for (let i = 1; i < places.length; i++) if (scrollY >= (places[i - 1].to + places[i].from) / 2) id = places[i].id;
  if (id === openId) return;
  if (gameMode() !== "off") exitGame(true);
  openId = id;
  if (id) document.documentElement.dataset.open = id;
  else delete document.documentElement.dataset.open;
  wordLinks.forEach((a) => (a.hash === "#" + id ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current")));
  hush();
  // jelu comments once the scrolling has settled on a section, not on the ones passed by
  clearTimeout(speakTimer);
  speakTimer = setTimeout(() => {
    if (!MOVES[openId] || !isIntroDone()) return;
    say(L.sections[openId], 2200);
    play(MOVES[openId], () => {});
  }, 320);
}

initContent(() => { readSections(); findSection(); });
readSections();
initI18n();
initTheme();
initSound();
initMascot(() => gameMode() === "off" && S.seat < 0.5);
initGame();
findSection();
addEventListener("scroll", findSection, { passive: true });
addEventListener("resize", findSection);

// ---------- mouse wheel: one turn carries you to the next section ----------
/* CSS snapping pulls a single wheel click back to where it started, so after a wheel turn
   we finish the move ourselves, in the direction of the turn. Sections taller than the
   space scroll freely inside. */
let wheelDir = 0, wheelTimer = null;
function settle() {
  const y = scrollY, stops = restingPlaces();
  if (stops.some((s) => y >= s.from - 2 && y <= s.to + 2)) return;
  const before = stops.findLast((s) => s.to < y), after = stops.find((s) => s.from > y);
  if (!before || !after) return;
  const part = (y - before.to) / (after.from - before.to);
  const onward = wheelDir > 0 ? part > 0.05 : part > 0.95; // a tiny nudge goes back
  scrollTo({ top: onward ? after.from : before.to, behavior: RM ? "auto" : "smooth" });
}
addEventListener("wheel", (e) => {
  if (e.ctrlKey || !e.deltaY) return;
  wheelDir = Math.sign(e.deltaY);
  clearTimeout(wheelTimer);
  wheelTimer = setTimeout(settle, 170);
}, { passive: true });
addEventListener("scroll", () => {
  if (!wheelTimer) return;
  clearTimeout(wheelTimer);
  wheelTimer = setTimeout(() => { wheelTimer = null; settle(); }, 130);
}, { passive: true });

// ---------- finger: a short quick flick is enough ----------
/* the browser's own momentum and snapping do the work; this only steps in when a flick
   was too short for them and the page is about to slide back */
let touch = null;
addEventListener("touchstart", (e) => {
  const y = e.touches[0].clientY, t = performance.now();
  touch = e.touches.length === 1 ? { from: scrollY, trail: [[t, y]] } : null;
}, { passive: true });
addEventListener("touchmove", (e) => {
  if (!touch) return;
  touch.trail.push([performance.now(), e.touches[0].clientY]);
  if (touch.trail.length > 6) touch.trail.shift();
}, { passive: true });
addEventListener("touchend", () => {
  if (!touch) return;
  const { from, trail } = touch, now = performance.now(), end = scrollY, moved = end - from;
  touch = null;
  const [t0, y0] = trail[0], [t1, y1] = trail[trail.length - 1];
  const speed = Math.abs(y1 - y0) / Math.max(1, t1 - t0); // px per ms
  if (Math.abs(moved) < 24 || speed < 0.25 || now - t1 > 90) return;
  const dir = Math.sign(moved), places = restingPlaces();
  if (places.some((p) => end >= p.from && end <= p.to)) return;
  const goal = dir > 0 ? places.find((p) => p.from > from + 2)?.from : places.findLast((p) => p.to < from - 2)?.to;
  if (goal === undefined || (goal - end) * dir <= 0) return;
  setTimeout(() => {
    if (!touch && (scrollY - end) * dir < 4) scrollTo({ top: goal, behavior: RM ? "auto" : "smooth" });
  }, 60);
}, { passive: true });

// ---------- cards: hover with a mouse; tap, Enter or Space picks one ----------
/* listened to on their box: the cards themselves may be drawn again when new ones come (js/content.js) */
const cardBox = document.querySelector(".cards");
const cardAt = (e) => e.target.closest?.(".card");
cardBox.addEventListener("pointerover", (e) => e.pointerType === "mouse" && cardAt(e)?.classList.add("on"));
cardBox.addEventListener("pointerout", (e) => {
  const c = cardAt(e);
  if (e.pointerType === "mouse" && c && !c.contains(e.relatedTarget)) c.classList.remove("on");
});
cardBox.addEventListener("click", (e) => {
  const c = cardAt(e);
  if (!c || e.target.closest("a")) return;
  const cards = [...cardBox.children];
  const pick = c.getAttribute("aria-pressed") !== "true";
  cards.forEach((o) => o.setAttribute("aria-pressed", String(o === c && pick)));
  if (!pick) { c.classList.remove("on"); return; }
  const n = cards.indexOf(c);
  note(PENTA[(n * 2) % PENTA.length]);
  if (isIntroDone()) {
    const line = cardLine(c);
    if (line) say(line, 1800);
    play(["evet", "kulak", "hayir", "gulme"][n % 4]);
  }
});

// ---------- main loop ----------
let lastFrameT = performance.now();
function frame(now) {
  const dt = clamp((now - lastFrameT) / 1000, 0.001, 0.05);
  lastFrameT = now;
  if (gameMode() !== "off") {
    gameStep(dt);
    render(dt, runPose);
  } else {
    homeStep(dt, gameSeat());
    render(dt);
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
