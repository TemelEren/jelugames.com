/* localization: TR/EN text tables and DOM application.
   data-i18n="key"          the element's text
   data-i18n-label="key"    its aria-label
   data-i18n-content="key"  its content attribute (meta tags)
   data-i18n-mail="key"     a mailto link whose subject (and "key.body") comes from the table
   A key missing from the English table falls back to the English written in the page,
   which is how privacy, terms and support work (their Turkish is in pages.js). */
let MAIL = "hello@jelugames.com";

const I18N = {
  tr: {
    dom: {
      "title": "jelu games: oyunlar yapıyoruz",
      "desc": "jelu games: mobil oyunlar ve uygulamalar yapan bağımsız bir stüdyo. ilk oyunlarımız üzerinde çalışıyoruz.",
      "skip": "içeriğe geç", "nav.label": "ana menü",
      "nav.games": "oyunlar", "nav.about": "hakkımızda", "nav.contact": "iletişim", "nav.minigame": "mini oyun",
      "tagline": "oyunlar yapıyoruz.",
      "games.h": "oyunlar",
      "games.lead": "ilk oyunlarımız üzerinde çalışıyoruz. şimdilik bu kadarını söyleyebiliriz:",
      "soon": "yakında",
      "card.game": "mobil oyun", "card.game.tease": "cebinize sığacak. adı henüz sır.",
      "card.app": "mobil uygulama", "card.app.tease": "oyun değil ama içinde oyun ruhu var.",
      "card.surprise": "sürpriz", "card.surprise.tease": "jelu’ya sormayın, o da bilmiyor.",
      "first.line": "ilk oyunu ilk siz duyun.", "first.btn": "beni listeye ekleyin",
      "first.note": "adresinizi yalnız oyun haberi için kullanırız.",
      "mail.first": "ilk oyunu ilk ben duyayım",
      "mail.first.body": "merhaba jelu, ilk oyununuz çıkınca bana haber verin.",
      "about.h": "hakkımızda",
      "about.p1": "jelu games küçük, bağımsız bir stüdyo. asıl işimiz telefon: mobil oyunlar ve her gün işinize yarayacak mobil uygulamalar yapıyoruz.",
      "about.p2": "zaman zaman bilgisayara da uğruyor, steam için oyun hazırlıyoruz. ileride masaya da oturmak istiyoruz: kutu ve kart oyunları aklımızda. az kişiyiz, çok hayalimiz var.",
      "contact.h": "iletişim",
      "contact.lead": "bir fikriniz mi var? sadece merhaba mı demek istediniz?",
      "contact.players": "oyuncular", "contact.players.d": "bir soru, bir hata, bir fikir.",
      "contact.partners": "yayıncılar ve iş ortakları", "contact.partners.d": "yayıncılık, ortak proje, lisans.",
      "contact.press": "basın", "contact.press.d": "logo, görsel, söyleşi.",
      "contact.same": "hepsi aynı kutuya düşer:",
      "mail.players": "oyuncu: bir sorum var", "mail.partners": "iş ortaklığı: tanışalım", "mail.press": "basın: bilgi isteği",
      "mail.support": "destek: yardım lazım",
      "footer": "© 2026 jelu games. logomuz canlıdır, nazik olun.",
      "foot.label": "alt menü", "foot.privacy": "gizlilik", "foot.terms": "kullanım koşulları", "foot.support": "destek",
      "mg.h": "mini oyun",
      "mg.btn": "oyuna atla", "mg.hint": "dokunun veya boşluk ile zıplayın",
      "mg.score": "skor", "mg.best": "rekor", "mg.again": "tekrar", "mg.exit": "çık",
    },
    toOther: "switch to english",
    theme: { label: "görünüm", dark: "koyu", light: "açık" },
    sound: { on: "ses açık, kapat", off: "ses kapalı, aç" },
    intro: "merhaba, ben jelu.",
    poke: ["hihi.", "bir daha!", "gıdıklanıyorum.", "bunu sevdim.", "hey!"],
    dizzy: "of… başım döndü.",
    stick: "boing!",
    secret: "eski numara. hâlâ çalışıyor!",
    bored: "sıkıldım…",
    sleep: "zZz…",
    cards: { game: "bunu ben de oynuyorum.", app: "bu işe yarayacak.", surprise: "ben de bilmiyorum!" },
    mgGo: "geliyorum!",
    mgOver: "yakalandım…",
    mgFall: "aaa… düştüm.",
    mgBye: "iyi oyundu!",
    mgWarn: "eyvah, geliyorlar!",
    mgJump: "zıplayın! (boşluk / dokunun)",
    mgQuips: ["beni yakalayamazsınız!", "yukarı, hep yukarı!", "daha hızlı!", "tırmanmaya devam!"],
    sections: {
      games: "oyunlarımız… yakında. söz.",
      about: "evet, bunlar biziz.",
      contact: "bize yazın, cevap veririz!",
    },
  },
  en: {
    dom: {
      "title": "jelu games: we make games",
      "desc": "jelu games: an independent studio making mobile games and apps. we're working on our first games.",
      "skip": "skip to content", "nav.label": "main menu",
      "nav.games": "games", "nav.about": "about", "nav.contact": "contact", "nav.minigame": "minigame",
      "tagline": "we make games.",
      "games.h": "games",
      "games.lead": "we're working on our first games. this is all we can say for now:",
      "soon": "soon",
      "card.game": "mobile game", "card.game.tease": "fits in your pocket. its name is a secret.",
      "card.app": "mobile app", "card.app.tease": "not a game, but it has a playful heart.",
      "card.surprise": "surprise", "card.surprise.tease": "don't ask jelu, he doesn't know either.",
      "first.line": "be the first to hear about our first game.", "first.btn": "add me to the list",
      "first.note": "we use your address for game news only.",
      "mail.first": "tell me first about your first game",
      "mail.first.body": "hi jelu, let me know when your first game is out.",
      "about.h": "about",
      "about.p1": "jelu games is a small, independent studio. phones are our main playground: we make mobile games, and mobile apps you can use every day.",
      "about.p2": "now and then we drop by the pc with a game for steam. one day we'd like to sit at your table too, with board and card games. few people, many dreams.",
      "contact.h": "contact",
      "contact.lead": "got an idea? or just wanted to say hi?",
      "contact.players": "players", "contact.players.d": "a question, a bug, an idea.",
      "contact.partners": "publishers and partners", "contact.partners.d": "publishing, joint projects, licensing.",
      "contact.press": "press", "contact.press.d": "logo, images, interviews.",
      "contact.same": "it all lands in the same inbox:",
      "mail.players": "player: i have a question", "mail.partners": "partnership: let's talk", "mail.press": "press: information request",
      "mail.support": "support: i need help",
      "footer": "© 2026 jelu games. our logo is alive, please be gentle.",
      "foot.label": "footer menu", "foot.privacy": "privacy", "foot.terms": "terms", "foot.support": "support",
      "mg.h": "minigame",
      "mg.btn": "jump in", "mg.hint": "tap or press space to jump",
      "mg.score": "score", "mg.best": "best", "mg.again": "again", "mg.exit": "exit",
    },
    toOther: "türkçeye geç",
    theme: { label: "theme", dark: "dark", light: "light" },
    sound: { on: "sound on, turn off", off: "sound off, turn on" },
    intro: "hi, i'm jelu.",
    poke: ["hehe.", "again!", "that tickles.", "i liked that.", "hey!"],
    dizzy: "whoa… my head is spinning.",
    stick: "boing!",
    secret: "old trick. still works!",
    bored: "i'm bored…",
    sleep: "zZz…",
    cards: { game: "i play this one too.", app: "this one will be handy.", surprise: "i don't know either!" },
    mgGo: "here i come!",
    mgOver: "they got me…",
    mgFall: "aaah… i fell.",
    mgBye: "good game!",
    mgWarn: "uh oh, they're coming!",
    mgJump: "jump! (space / tap)",
    mgQuips: ["can't catch me!", "up, always up!", "faster!", "keep climbing!"],
    sections: {
      games: "our games… soon. promise.",
      about: "yep, that's us.",
      contact: "write to us, we reply!",
    },
  },
};

// always points at the current language table
let L = I18N.en;
// called again after every language switch
const onLang = [];
// puts a language on the page again (js/content.js, after new words came); set by initI18n
let relang = () => {};

function initI18n() {
  const root = document.documentElement;
  const langBtn = document.getElementById("langBtn");
  const each = (attr, fn) => document.querySelectorAll(`[${attr}]`).forEach((el) => fn(el, el.getAttribute(attr)));

  // the page itself is written in English: keep its words for keys the table doesn't have
  each("data-i18n", (el, k) => { I18N.en.dom[k] ??= el.textContent; });
  each("data-i18n-content", (el, k) => { I18N.en.dom[k] ??= el.content; });

  function applyLang(lang) {
    L = I18N[lang];
    const t = L.dom;
    root.lang = lang;
    each("data-i18n", (el, k) => { if (t[k]) el.textContent = t[k]; });
    each("data-i18n-label", (el, k) => { if (t[k]) el.setAttribute("aria-label", t[k]); });
    each("data-i18n-content", (el, k) => { if (t[k]) el.content = t[k]; });
    each("data-i18n-mail", (el, k) => {
      const body = t[k + ".body"];
      el.href = `mailto:${MAIL}?subject=${encodeURIComponent(t[k])}` + (body ? `&body=${encodeURIComponent(body)}` : "");
    });
    // the button offers the language you would switch to
    const other = lang === "tr" ? "en" : "tr";
    langBtn.textContent = other.toUpperCase();
    langBtn.lang = other;
    langBtn.title = L.toOther;
    langBtn.setAttribute("aria-label", L.toOther);
    onLang.forEach((fn) => fn());
    root.classList.remove("lang-wait");
  }

  relang = (lang) => applyLang(lang || root.lang);
  // js/boot.js has already picked the language
  applyLang(I18N[root.lang] ? root.lang : "en");
  langBtn.addEventListener("click", () => {
    applyLang(root.lang === "tr" ? "en" : "tr");
    store.set("jelu-lang", root.lang);
  });
}
