/* what the studio changes from its own system: words, cards, links, colours.
   The page carries its own words (js/i18n.js, js/pages.js and the HTML); what comes from here is put over them. When that
   system cannot be reached the page opens with what it saw last, or with its own words: it never waits.
   In the system's own screen the page is shown in a frame and is given the draft, before anybody else sees it. */
const STUDIO = "https://erp.jelugames.com";
const CONTENT_URL = STUDIO + "/site/icerik.json";
const CONTENT_KEY = "jelu-content";
const framed = window.parent !== window;

let cardLines = null; // what jelu says about each card, when the cards came from the studio
let contentReady = () => {};

/* jelu's sentence for a card: its own, or the one written in js/i18n.js for the first three */
function cardLine(card) {
  const own = cardLines?.[Number(card.dataset.n)]?.[document.documentElement.lang];
  return own ?? L.cards[card.dataset.card];
}

const safeUrl = (u) => (/^https:\/\//.test(u || "") ? u : "");
const make = (tag, cls, text) => Object.assign(document.createElement(tag), { className: cls || "", textContent: text || "" });
const both = (fn) => ["tr", "en"].forEach(fn);

function applyContent(c) {
  if (!c || typeof c !== "object") return;
  /* a pair ({ tr, en }) over a word of the tables; an empty one leaves the page's own */
  const put = (key, pair) => both((l) => { if (pair?.[l]) I18N[l].dom[key] = pair[l]; });
  const speak = (key, pair) => both((l) => { if (pair?.[l]) I18N[l][key] = pair[l]; });
  const lines = (key, list) => { if (list?.length) both((l) => { I18N[l][key] = list.map((p) => p[l]).filter(Boolean); }); };
  const { home = {}, games = {}, about = {}, contact = {}, jelu = {}, look = {}, legal = {} } = c;

  put("tagline", home.tagline); put("footer", home.footer); put("title", home.searchTitle); put("desc", home.searchText);
  put("games.h", games.heading); put("nav.games", games.heading); put("games.lead", games.lead);
  put("first.line", games.listLine); put("first.btn", games.listButton); put("first.note", games.listNote);
  put("about.h", about.heading); put("nav.about", about.heading);
  put("contact.h", contact.heading); put("nav.contact", contact.heading); put("contact.lead", contact.lead); put("contact.same", contact.sameBox);
  put("mg.h", jelu.minigameHeading); put("nav.minigame", jelu.minigameHeading); put("mg.btn", jelu.minigameButton); put("mg.hint", jelu.minigameHint);
  speak("intro", jelu.intro); speak("dizzy", jelu.dizzy); speak("stick", jelu.stick); speak("secret", jelu.secret); speak("bored", jelu.bored); speak("sleep", jelu.asleep);
  lines("poke", jelu.pokes); lines("mgQuips", jelu.quips);
  both((l) => ["onGames", "onAbout", "onContact"].forEach((k) => { if (jelu[k]?.[l]) I18N[l].sections[k.slice(2).toLowerCase()] = jelu[k][l]; }));
  if (contact.mail) {
    MAIL = contact.mail;
    document.querySelectorAll('a[href^="mailto:"]:not([data-i18n-mail])').forEach((a) => { a.href = "mailto:" + MAIL; if (a.textContent.includes("@")) a.textContent = MAIL; });
  }

  drawLists(games, about, contact);
  drawLook(look, jelu);
  const owner = document.getElementById("owner");
  if (owner) {
    owner.textContent = [legal.owner, legal.address].filter(Boolean).join(", ");
    owner.hidden = !owner.textContent;
  }
}

/* the parts of the home page that can be more or fewer: game cards, paragraphs, kinds of mail, accounts */
function drawLists(games, about, contact) {
  const box = document.querySelector(".cards");
  if (!box) return;
  const word = (key, el) => { el.dataset.i18n = key; return el; };
  const add = (key, pair) => { both((l) => { I18N[l].dom[key] = pair?.[l] || ""; }); return key; };

  if (games.cards) {
    const shown = games.cards.filter((g) => g.state !== "gizli");
    cardLines = shown.map((g) => g.says);
    box.replaceChildren(...shown.map((g, n) => {
      const out = g.state === "yayinda";
      const card = make(out ? "div" : "button", "card");
      if (!out) { card.type = "button"; card.setAttribute("aria-pressed", "false"); }
      card.dataset.n = n;
      card.append(word(add(`c${n}.name`, g.name), make("span", "kind")), word(add(`c${n}.tease`, g.tease), make("span", "tease")));
      if (!out) card.append(word("soon", make("span", "stamp")));
      else {
        const stores = make("span", "stores");
        [["app store", g.appStore], ["google play", g.googlePlay], ["steam", g.steam]].forEach(([name, url]) => {
          if (!safeUrl(url)) return;
          stores.append(Object.assign(make("a", "", name), { href: safeUrl(url), target: "_blank", rel: "noopener noreferrer" }));
        });
        card.append(stores);
      }
      return card;
    }));
  }
  const first = document.querySelector(".first");
  if (first && "listShown" in games) first.hidden = !games.listShown;
  if (first && games.listSubject) { add("mail.first", games.listSubject); add("mail.first.body", games.listBody); }

  if (about.paragraphs?.length) {
    const section = document.getElementById("about");
    section.querySelectorAll("p.lead").forEach((p) => p.remove());
    section.append(...about.paragraphs.map((pair, n) => word(add(`about.p${n + 1}`, pair), make("p", "lead"))));
  }
  if (contact.rows?.length) {
    document.querySelector("#contact .rows").replaceChildren(...contact.rows.map((r, n) => {
      const li = make("li"), a = make("a");
      a.dataset.i18nMail = add(`r${n}.subject`, r.subject);
      a.append(word(add(`r${n}.name`, r.name), make("span", "who")), word(add(`r${n}.about`, r.about), make("span", "what")));
      li.append(a);
      return li;
    }));
  }
  document.querySelectorAll("[data-social]").forEach((a) => {
    const url = safeUrl(contact[a.dataset.social]);
    if (url) Object.assign(a, { href: url, target: "_blank", rel: "noopener noreferrer" });
    else a.removeAttribute("href");
  });
}

/* colours (the white look only: the dark one keeps its own), the order of the sections, and which buttons there are */
function drawLook(look, jelu) {
  const hex = (v) => (/^#[0-9a-f]{6}$/i.test(v || "") ? v : "");
  let css = "";
  if (hex(look.paper)) css += `--paper:${look.paper};`;
  if (hex(look.ink)) css += `--ink:${look.ink};--body:${look.ink};`;
  if (hex(look.accent)) css += `--accent:${look.accent};` + (look.accent.toLowerCase() === "#ea6546" ? "" : `--accent-ink:color-mix(in srgb, ${look.accent} 72%, black);`);
  if (hex(look.face)) css += `--face:${look.face};`;
  let sheet = document.getElementById("studio-look");
  if (!sheet) { sheet = make("style"); sheet.id = "studio-look"; document.head.append(sheet); }
  sheet.textContent = css ? `:root:not([data-look="dark"]){${css}}` : "";

  const show = (id, on) => { const el = document.getElementById(id); if (el) el.hidden = !on; };
  if ("themeButton" in look) show("themeBtn", look.themeButton);
  if ("soundButton" in look) show("soundBtn", look.soundButton);
  const main = document.querySelector("main:has(> section)"), links = document.querySelector("nav .links");
  const place = (key, on) => {
    const s = document.getElementById(key), a = links.querySelector(`a[href$="#${key}"]`);
    if (s) { s.hidden = !on; main.append(s); }
    if (a) { a.hidden = !on; links.append(a); }
  };
  (look.sections || []).forEach(({ key, shown }) => place(key, shown));
  if ("minigame" in jelu) place("minigame", jelu.minigame);
}

/* `changed` runs after new content is on the page (the home page measures its sections again) */
function initContent(changed = () => {}) {
  contentReady = () => { relang(); changed(); };
  if (framed) return listenToStudio();
  let last = null;
  try { last = JSON.parse(store.get(CONTENT_KEY)); } catch (e) {}
  applyContent(last);
  if (location.origin === STUDIO) return;
  fetch(CONTENT_URL, { credentials: "omit" })
    .then((r) => (r.ok ? r.json() : null))
    .then((c) => {
      if (!c || JSON.stringify(c) === JSON.stringify(last)) return;
      store.set(CONTENT_KEY, JSON.stringify(c));
      applyContent(c);
      contentReady();
    })
    .catch(() => {});
}

/* the draft, from the studio's own screen around this page: { jelu: "content", content?, lang?, at? } */
function listenToStudio() {
  addEventListener("message", (e) => {
    if (e.source !== window.parent || (e.origin !== location.origin && e.origin !== STUDIO) || e.data?.jelu !== "content") return;
    const { content, lang, at } = e.data;
    if (content) applyContent(content);
    if (lang === "tr" || lang === "en") relang(lang);
    if (content) contentReady();
    if (typeof at === "string") {
      /* scrollTo, not scrollIntoView: that one would move the screen around this frame as well */
      scrollTo({ top: restingPlaces().find((p) => p.id === at)?.from ?? 0, behavior: "instant" });
    }
  });
  window.parent.postMessage({ jelu: "ready" }, "*");
}
