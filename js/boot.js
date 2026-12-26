/* runs before the stylesheets: the saved theme and language are in place before the first paint */
(function (d) {
  var get = function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } };
  var theme = get("jelu-look"), lang = get("jelu-lang"), first = null;
  try { first = JSON.parse(get("jelu-content")).look.language; } catch (e) {}
  d.classList.add("js");
  if (theme === "dark") d.dataset.look = "dark";
  if (lang !== "tr" && lang !== "en") lang = first === "tr" || first === "en" ? first : /^tr/i.test(navigator.language || "") ? "tr" : "en";
  d.lang = lang;
  if (lang !== "en") {
    /* the page is written in English: keep its words hidden until js/i18n.js has swapped them */
    d.classList.add("lang-wait");
    setTimeout(function () { d.classList.remove("lang-wait"); }, 3000);
  }
})(document.documentElement);
