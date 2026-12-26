/* jelu chase: auto-runner on climbing terrain. jump over spikes, pits and
   minions, duck under floating blocks, and stay ahead of the chasing storm. */
const mgSection = document.getElementById("minigame");
const gameBox = document.getElementById("gameBox");
const gameField = document.getElementById("gameField");
const terrainSvg = document.getElementById("terrainSvg");
const terrainPath = document.getElementById("terrainPath");
const spikePath = document.getElementById("spikePath");
const lavaPath = document.getElementById("lavaPath");
const chaserEl = document.getElementById("chaser");
const hudScore = document.getElementById("hudScore");
const hudBest = document.getElementById("hudBest");
const ovScore = document.getElementById("ovScore");
const ovBest = document.getElementById("ovBest");
const jumpInBtn = document.getElementById("jumpInBtn");
const againBtn = document.getElementById("againBtn");
const exitBtn = document.getElementById("exitBtn");

const GRAV = 2200, JUMP_V = 830;         // px/s^2, px/s (apex ~157px)
const BASE_SPEED = 260, MAX_SPEED = 500; // forward speed ramp
const TSTEP = 8;                         // terrain sample spacing
const WALK = 15, DROP = 18;              // max walkable rise / step-off drop per sample
const PX_PER_M = 40, CATCH_GAP = 30;
/* a wide box shows the same stretch of world, just bigger, so the game stays as hard as it was */
const zoomFor = (width) => clamp(width / 860, 1, 1.32);
const PR = 17;                           // body radius; the feet are at G.y + PR
const BLOCK_TOP = 96, BLOCK_BOT = 80;    // floating blocks clear the horns while running

const G = {
  mode: "off", // off | entering | playing | over
  score: 0, milestone: 0,
  best: parseInt(store.get("jelu-chase-best") || "0", 10) || 0,
  w: 0, h: 0, time: 0,
  X: 0, y: 0, vy: 0, speed: 0, stride: 0, blocked: false,
  grounded: true, coyote: 0, jumpBuf: 0,
  stun: 0, inv: 0, blockedT: 0, hinted: false, warnCd: 0,
  chX: 0, chY: 0, camX: 0, camY: 0,
  pts: [], genX: 0, justWall: false, lastTrapX: 0,
  traps: [], decos: [], decoT: 0,
  minions: [], minionT: 0,
  pits: [], groundRef: 0,
};
hudBest.textContent = G.best + "m";

const gameMode = () => G.mode;

function terrainY(x) {
  const pts = G.pts;
  if (pts.length < 2) return 0;
  const i = clamp(Math.floor((x - pts[0].x) / TSTEP), 0, pts.length - 2);
  const t = clamp((x - pts[i].x) / TSTEP, 0, 1);
  return lerp(pts[i].y, pts[i + 1].y, t);
}

function addTrap(x, type) {
  const w = type === "spike" ? 46 + Math.random() * 24 : 40 + Math.random() * 24;
  let el = null;
  if (type === "block") {
    // floating blocks get a DOM element; spikes are drawn into the terrain svg
    el = document.createElement("div");
    el.className = "trap";
    el.style.width = w + "px";
    gameField.appendChild(el);
  }
  G.traps.push({ x, w, ty: terrainY(x + w / 2), type, el });
  G.lastTrapX = x;
}

function spawnMinion() {
  const el = document.createElement("div");
  el.className = "minion";
  el.innerHTML =
    '<svg viewBox="0 0 40 40"><circle class="cloud" cx="20" cy="22" r="14"/>' +
    '<circle class="ceye" cx="15" cy="20" r="3.4"/><circle class="ceye" cx="25" cy="20" r="3.4"/></svg>';
  gameField.appendChild(el);
  G.minions.push({ x: G.camX + G.w + 80, speed: 110 + Math.random() * 80, phase: Math.random() * 6, el });
}

function genTerrain(toX) {
  const slope = (n, dy) => {
    const y0 = G.pts[G.pts.length - 1].y;
    for (let i = 1; i <= n; i++) {
      G.pts.push({ x: G.genX, y: y0 + (dy * (1 - Math.cos((Math.PI * i) / n))) / 2 });
      G.genX += TSTEP;
    }
  };
  const put = (y) => { G.pts.push({ x: G.genX, y }); G.genX += TSTEP; };

  while (G.genX < toX) {
    const segX = G.genX;
    const prevY = G.pts.length ? G.pts[G.pts.length - 1].y : 0;
    const roll = Math.random();
    let type =
      roll < 0.28 ? "flat" :
      roll < 0.58 ? "hill" :
      roll < 0.72 ? "down" :
      roll < 0.93 ? "wall" : "gap";
    // a calm start, and a breather after every wall and pit
    if (G.justWall || G.pts.length < 2 || segX < 90) type = "flat";
    else if (segX < 260 || (type === "gap" && segX < 500)) type = "hill";
    G.justWall = false;

    if (type === "flat") {
      const n = 12 + Math.floor(Math.random() * 14);
      for (let i = 0; i < n; i++) put(prevY);
    } else if (type === "hill") {
      slope(20 + Math.floor(Math.random() * 15), -(50 + Math.random() * 70));
    } else if (type === "down") {
      slope(15 + Math.floor(Math.random() * 12), 20 + Math.random() * 45);
    } else if (type === "wall") {
      // a sharp step up that has to be jumped
      const rise = 72 + Math.random() * 38;
      put(prevY - rise * 0.5);
      put(prevY - rise);
      G.justWall = true;
    } else {
      // a deep pit that has to be cleared with a jump; open air, then lava
      const x0 = G.genX;
      const n = Math.ceil((70 + Math.random() * 60) / TSTEP);
      for (let i = 0; i < n; i++) put(prevY + 260);
      put(prevY - Math.random() * 20);
      G.pits.push({ x0, x1: G.genX - TSTEP, top: prevY, lavaY: prevY + 110 });
      G.justWall = true;
    }

    // traps live on calm ground only, never right after a wall
    if ((type === "flat" || type === "hill") && segX > G.X + 300 && segX - G.lastTrapX > 280 && Math.random() < 0.34) {
      addTrap(segX + 30 + Math.random() * 40, type === "flat" && Math.random() < 0.45 ? "block" : "spike");
    }
  }
}

function addDeco() {
  const depth = Math.random() < 0.5 ? 0.3 : 0.55; // parallax factor: smaller = farther
  const kind = ["q", "circle", "plus"][Math.floor(Math.random() * 3)];
  const size = (kind === "q" ? 30 : 22) * (depth + 0.5) + Math.random() * 14;
  const el = document.createElement("div");
  el.className = "deco " + kind;
  if (kind === "q") {
    el.textContent = "?";
    el.style.fontSize = size + "px";
  } else {
    el.style.width = el.style.height = size + "px";
  }
  el.style.opacity = (depth * 0.2).toFixed(2);
  gameField.appendChild(el);
  G.decos.push({ wx: G.camX * depth + G.w + 60, fy: 0.04 + Math.random() * 0.42, depth, el });
}

function clearWorld() {
  [...G.traps, ...G.decos, ...G.minions].forEach((o) => o.el && o.el.remove());
  G.traps = []; G.decos = []; G.minions = []; G.pts = []; G.pits = [];
}

function fitField() {
  const w = gameBox.clientWidth, h = gameBox.clientHeight, z = zoomFor(w);
  if (G.boxW === w && G.boxH === h) return;
  Object.assign(G, { boxW: w, boxH: h, z, w: w / z, h: h / z });
  gameField.style.width = G.w + "px";
  gameField.style.height = G.h + "px";
  gameField.style.transform = `scale(${z})`;
  terrainSvg.setAttribute("viewBox", `0 0 ${G.w} ${G.h}`);
}

function initWorld() {
  fitField();
  clearWorld();
  Object.assign(G, {
    time: 0, score: 0, milestone: 0,
    X: 0, vy: 0, grounded: true, coyote: 0, jumpBuf: 0, stride: 0, blocked: false,
    stun: 0, inv: 0, blockedT: 0, hinted: false, warnCd: 0,
    speed: BASE_SPEED, genX: -G.w, justWall: false, lastTrapX: 0,
    chX: -280, decoT: 0, minionT: 6,
  });
  genTerrain(G.w + 400);
  G.y = terrainY(0) - PR;
  G.groundRef = terrainY(0);
  G.camX = -G.w * 0.34;
  G.camY = terrainY(0) - G.h * 0.62;
  G.chY = G.camY + G.h * 0.4;
  gameBox.classList.remove("over");
  hudScore.textContent = "0m";
  S.dizzy = 0;
}

/* between runs the box shows the next world, with jelu standing at the start line */
function showWorld() {
  if (G.mode !== "off") return;
  initWorld();
  drawWorld();
}

const jeluSize = (h) => clamp(h * 0.135, 46, 58);
function gameSeat() {
  const r = gameField.getBoundingClientRect(), size = jeluSize(G.h) * G.z;
  return { on: openId === "minigame" && isIntroDone(), size, x: r.left + (G.X - G.camX) * G.z, y: r.top + (G.y - G.camY + PR + 1) * G.z - size / 2 };
}

function enterGame() {
  if (G.mode !== "off" || !isIntroDone()) return;
  ensureAudio();
  wake();
  rig.oyna("");
  jumpInBtn.blur(); // so the space bar jumps instead of pressing the button again
  document.body.classList.add("playing");
  const r = gameBox.getBoundingClientRect();
  if (r.top < navH || r.bottom > innerHeight) document.getElementById("minigame").scrollIntoView({ behavior: RM ? "auto" : "smooth" });
  G.mode = "entering";
  G.wait = 0.35;
  G.seen = false;
  S.hop.vel -= 30;
  say(L.mgGo, 1400);
  note(PENTA[0]); note(PENTA[2], 0.09); note(PENTA[4], 0.18);
}

function restartRun() {
  G.mode = "entering";
  G.wait = 0.2;
  initWorld();
}

function doJump() {
  if (G.mode !== "playing" || G.stun > 0) return;
  if (G.grounded || G.coyote > 0) {
    G.grounded = false;
    G.coyote = 0;
    G.vy = -JUMP_V;
    S.squash.vel -= 0.05;
    note(PENTA[3], 0, 0.12, 0.045);
  } else {
    G.jumpBuf = 0.12;
  }
}

function stunPlayer() {
  G.stun = 0.55;
  G.inv = 1.2;
  G.X -= 24;
  if (G.vy < 0) G.vy = 120;
  S.squash.vel += 0.08;
  S.dizzy = 0.6;
  particles(S.x, S.y);
  note(160, 0, 0.25, 0.06);
}

function endRun(msg) {
  G.mode = "over";
  S.dizzy = 1.6;
  say(msg, 2600);
  note(392, 0, 0.16, 0.05); note(330, 0.12, 0.16, 0.05); note(262, 0.24, 0.3, 0.05);
  gameBox.classList.add("shake");
  setTimeout(() => gameBox.classList.remove("shake"), 500);
  if (G.score > G.best) {
    G.best = G.score;
    store.set("jelu-chase-best", String(G.best));
  }
  ovScore.textContent = G.score + "m";
  ovBest.textContent = hudBest.textContent = G.best + "m";
  setTimeout(() => { if (G.mode === "over") gameBox.classList.add("over"); }, 350);
}

function exitGame(quiet) {
  if (G.mode === "off") return;
  G.mode = "off";
  document.body.classList.remove("playing");
  gameBox.classList.remove("over");
  S.seat = 1; // it is standing in the box; scrollStep takes it from here
  showWorld();
  markActive();
  if (!quiet) {
    say(L.mgBye, 1800);
    jumpInBtn.focus({ preventScroll: true });
  }
}

function drawWorld() {
  const X = (x) => (x - G.camX).toFixed(1), Y = (y) => (y - G.camY).toFixed(1);
  let d = "";
  for (let x = Math.floor(G.camX / TSTEP) * TSTEP; x <= G.camX + G.w + TSTEP; x += TSTEP) {
    d += (d ? "L" : "M") + X(x) + " " + Y(terrainY(x));
  }
  terrainPath.setAttribute("d", d + `L${G.w + 20} ${G.h + 20}L-20 ${G.h + 20}Z`);

  let sd = "";
  for (let i = G.traps.length - 1; i >= 0; i--) {
    const t = G.traps[i];
    if (t.x + t.w < G.camX - 60) {
      if (t.el) t.el.remove();
      G.traps.splice(i, 1);
    } else if (t.type === "block") {
      t.el.style.transform = `translate(${X(t.x)}px, ${Y(t.ty - BLOCK_TOP)}px)`;
    } else {
      // spike teeth conform to the terrain line
      const n = Math.max(3, Math.round(t.w / 13)), tw = t.w / n;
      for (let k = 0; k < n; k++) {
        const a = t.x + k * tw, m = a + tw / 2, b = a + tw;
        sd += `M${X(a)} ${Y(terrainY(a) + 1)}L${X(m)} ${Y(terrainY(m) - 15)}L${X(b)} ${Y(terrainY(b) + 1)}Z`;
      }
    }
  }
  spikePath.setAttribute("d", sd);

  // lava pools with a gently waving surface, sealed under the pit edges
  let ld = "";
  const now = performance.now(), wob = RM ? 0 : now / 300;
  for (const p of G.pits) {
    if (p.x1 < G.camX || p.x0 > G.camX + G.w) continue;
    let seg = "";
    for (let x = p.x0 - 16; x <= p.x1 + 16; x += TSTEP) {
      seg += (seg ? "L" : "M") + X(x) + " " + Y(p.lavaY + Math.sin(x * 0.08 + wob) * 3);
    }
    ld += seg + `L${X(p.x1 + 16)} ${Y(p.top + 270)}L${X(p.x0 - 16)} ${Y(p.top + 270)}Z`;
  }
  lavaPath.setAttribute("d", ld);

  for (const mn of G.minions) {
    const my = (mn.y === undefined ? terrainY(mn.x) - 13 : mn.y) - 13 + Math.sin(now / 130 + mn.phase) * 2;
    mn.el.style.transform = `translate(${X(mn.x - 15)}px, ${Y(my)}px)`;
  }
  for (let i = G.decos.length - 1; i >= 0; i--) {
    const o = G.decos[i], sx = o.wx - G.camX * o.depth;
    if (sx < -80) {
      o.el.remove();
      G.decos.splice(i, 1);
    } else {
      o.el.style.transform = `translate(${sx.toFixed(1)}px, ${(o.fy * G.h).toFixed(1)}px)`;
    }
  }
  chaserEl.style.transform = `translate(${X(G.chX - 40)}px, ${Y(G.chY - 40)}px)`;
}

function gameStep(dt) {
  const r = gameField.getBoundingClientRect();
  fitField();
  // leaving the box behind ends the run quietly
  if (r.bottom > navH && r.top < innerHeight) G.seen = true;
  else if (G.seen) return exitGame(true);
  S.size += (jeluSize(G.h) * G.z - S.size) * soft(0.18, dt);
  // where the drawing's center goes so that its feet touch the ground
  const sx = () => r.left + (G.X - G.camX) * G.z;
  const sy = () => r.top + (G.y - G.camY + PR + 1) * G.z - S.size / 2;

  if (G.mode === "entering") {
    S.x += (sx() - S.x) * soft(0.11, dt);
    S.y += (sy() - S.y) * soft(0.11, dt);
    drawWorld();
    G.wait -= dt;
    if (G.wait <= 0 && Math.abs(sx() - S.x) < 5 && Math.abs(sy() - S.y) < 5) G.mode = "playing";
    return;
  }
  if (G.mode === "playing") playStep(dt);
  if (G.mode === "off") return;
  drawWorld();
  S.x = sx();
  S.y = sy();
}

function playStep(dt) {
  G.time += dt;
  G.speed = Math.min(MAX_SPEED, BASE_SPEED + G.time * 6);
  for (const k of ["stun", "inv", "coyote", "jumpBuf", "warnCd"]) G[k] = Math.max(0, G[k] - dt);

  // forward motion + terrain following
  const nx = G.X + (G.stun > 0 ? 0 : G.speed * dt);
  const g = terrainY(nx);
  let blocked = false;
  if (G.grounded) {
    if (G.y + PR - g > WALK) {
      blocked = true; // wall in front: stop and wait for a jump
    } else {
      G.stride += nx - G.X;
      G.X = nx;
      if (g - PR - G.y > DROP) {
        G.grounded = false;
        G.vy = 0;
        G.coyote = 0.09;
      } else {
        G.y = g - PR;
        G.groundRef = g;
      }
    }
  } else {
    if (G.y < g - PR + 2) G.X = nx;
    else blocked = true;
    G.y += G.vy * dt;
    G.vy += GRAV * dt;
    const g2 = terrainY(G.X);
    if (G.vy > 0 && G.y >= g2 - PR) {
      G.y = g2 - PR;
      G.vy = 0;
      G.grounded = true;
      G.stride = 0;
      G.groundRef = g2;
      S.squash.vel += 0.05;
      note(PENTA[0], 0, 0.07, 0.025);
      if (G.jumpBuf > 0) { G.jumpBuf = 0; doJump(); }
    }
  }
  G.blocked = blocked && G.grounded;
  G.blockedT = G.blocked ? G.blockedT + dt : 0;
  if (G.blockedT > 0.25 && !G.hinted) {
    G.hinted = true;
    say(L.mgJump, 2000);
  }

  // traps
  if (G.inv <= 0) {
    for (const t of G.traps) {
      let hit;
      if (t.type === "spike") {
        // terrain-relative: hit when over the strip and close to the ground
        hit = G.X > t.x - 6 && G.X < t.x + t.w + 6 && G.y + PR > terrainY(G.X) - 19;
      } else {
        const hy = G.y - 14; // the head
        const dx = G.X - clamp(G.X, t.x, t.x + t.w);
        const dy = hy - clamp(hy, t.ty - BLOCK_TOP, t.ty - BLOCK_BOT);
        hit = dx * dx + dy * dy < PR * PR;
      }
      if (hit) { stunPlayer(); break; }
    }
  }

  // minion scouts running in from ahead: jump over them
  G.minionT -= dt;
  if (G.minionT <= 0) {
    G.minionT = Math.max(3.5, 9 - G.time * 0.08) + Math.random() * 2;
    spawnMinion();
  }
  for (let i = G.minions.length - 1; i >= 0; i--) {
    const mn = G.minions[i];
    mn.x -= mn.speed * dt;
    if (mn.x < G.camX - 80) {
      mn.el.remove();
      G.minions.splice(i, 1);
      continue;
    }
    const gy = terrainY(mn.x) - 13;
    mn.y = mn.y === undefined ? gy : mn.y + (gy - mn.y) * Math.min(1, 12 * dt);
    if (G.inv <= 0 && Math.hypot(G.X - mn.x, G.y - mn.y) < PR + 11) stunPlayer();
  }

  // the chasing storm: rubber-banded to a shrinking target gap
  const target = Math.max(170, 320 - G.time * 2);
  const gap = G.X - G.chX;
  G.chX += clamp(G.speed + (gap - target) * 0.5, 60, G.speed + 260) * dt;
  G.chY += (terrainY(G.chX) - 74 - G.chY) * Math.min(1, 5 * dt);
  if (gap < 160 && G.warnCd <= 0) {
    G.warnCd = 6;
    say(L.mgWarn, 1600);
  }
  if (gap <= CATCH_GAP) return endRun(L.mgOver);
  if (G.pits.some((p) => G.X > p.x0 && G.X < p.x1 && G.y + PR > p.lavaY)) return endRun(L.mgFall);

  // camera: rigid horizontally, smooth vertically; follows the last solid
  // ground (groundRef) so it doesn't dive into pits mid-jump
  G.camX = G.X - G.w * 0.34;
  G.camY += (G.groundRef - G.h * 0.62 - G.camY) * Math.min(1, 6 * dt);
  genTerrain(G.camX + G.w + 400);
  while (G.pts.length > 2 && G.pts[1].x < G.camX - 320) G.pts.shift();
  while (G.pits.length && G.pits[0].x1 < G.camX - 400) G.pits.shift();

  G.decoT -= dt;
  if (G.decoT <= 0) {
    G.decoT = 0.5 + Math.random() * 0.7;
    addDeco();
  }

  // score + quips
  const m = Math.floor(G.X / PX_PER_M);
  if (m > G.score) {
    G.score = m;
    hudScore.textContent = m + "m";
  }
  if (G.score - G.milestone >= 100) {
    G.milestone = G.score;
    say(L.mgQuips[Math.floor(Math.random() * L.mgQuips.length)], 1600);
    note(PENTA[4], 0, 0.1, 0.04); note(PENTA[5], 0.08, 0.14, 0.04);
  }
}

/* jelu doesn't roll, it hops: small bounds on the ground, one big stretch in the air */
function runPose(P) {
  if (S.dizzy > 0) {
    const [x, y] = eyeTarget();
    P.bx += x; P.by += y; P.mk = -0.6;
    return;
  }
  if (G.mode !== "playing") return;
  const chased = G.X - G.chX < 185;
  P.bx += chased ? -6 : 5;
  P.fx += chased ? -16 : 12;
  if (RM) return;
  if (!G.grounded) {
    P.esn += clamp(-G.vy / 830, -0.6, 1) * 0.14;
    P.don += clamp(G.vy / 830, -1, 1) * 9;
    P.gz *= 1.1;
  } else if (G.blocked) {
    P.don -= 7;
    P.mk = 0.4;
  } else {
    const hop = Math.abs(Math.sin((G.stride / 58) * Math.PI));
    P.y -= hop * 52;
    P.esn += hop * 0.16 - 0.09;
    P.don += 7;
    P.kd += 10 - hop * 26;
  }
}

function initGame() {
  jumpInBtn.addEventListener("click", enterGame);
  againBtn.addEventListener("click", restartRun);
  exitBtn.addEventListener("click", () => exitGame());
  // the box itself starts the game too; a click, so that scrolling past with a finger doesn't
  gameBox.addEventListener("click", (e) => { if (!e.target.closest("button")) enterGame(); });
  gameBox.addEventListener("pointerdown", (e) => {
    if (G.mode === "playing") { e.preventDefault(); doJump(); }
  });
  addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const onControl = e.target.closest?.("button, a:not(.links a), input"); // the space bar does nothing on the four words
    if (G.mode === "off") {
      if (e.code === "Space" && S.seat === 1 && !onControl) { e.preventDefault(); enterGame(); }
    } else if (e.code === "Escape") {
      exitGame();
    } else if (G.mode !== "over" && ["Space", "ArrowUp", "KeyW"].includes(e.code)) {
      e.preventDefault();
      if (!e.repeat) doJump();
    } else if (G.mode === "over" && e.code === "Space" && gameBox.classList.contains("over") && !onControl) {
      e.preventDefault();
      restartRun();
    }
  });
  new ResizeObserver(showWorld).observe(gameBox);
}
