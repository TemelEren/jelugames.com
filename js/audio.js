/* tiny chime synth on top of Web Audio, with an on/off switch remembered on this device */
let ac = null;
let soundOn = store.get("jelu-sound") !== "off";

/* call it from a tap, click or key press: browsers only start audio there.
   Safari hands out a suspended context, and suspends it again after a phone call or a tab switch. */
function ensureAudio() {
  if (!soundOn) return;
  if (!ac) {
    if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return;
    try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
  }
  if (ac.state !== "running") ac.resume().catch(() => {});
}

function note(freq, delay = 0, dur = 0.22, vol = 0.06) {
  if (!soundOn || !ac) return;
  if (ac.state === "suspended") ac.resume().catch(() => {});
  const t = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = "sine";
  osc.frequency.value = freq;
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(vol, t + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g).connect(ac.destination);
  osc.start(t);
  osc.stop(t + dur + 0.05);
}

const PENTA = [392, 440, 523.25, 587.33, 659.25, 783.99];

function initSound() {
  const btn = document.getElementById("soundBtn");
  function label() {
    const text = soundOn ? L.sound.on : L.sound.off;
    btn.dataset.on = soundOn;
    btn.title = text;
    btn.setAttribute("aria-label", text);
  }
  label();
  onLang.push(label);
  btn.addEventListener("click", () => {
    soundOn = !soundOn;
    store.set("jelu-sound", soundOn ? "on" : "off");
    label();
    ensureAudio();
    note(PENTA[2]);
    note(PENTA[4], 0.09);
  });
  // a touch only counts as a gesture once the finger lifts, so listen to all of these
  for (const type of ["pointerdown", "pointerup", "click", "keydown"]) {
    addEventListener(type, ensureAudio, { capture: true, passive: true });
  }
}
