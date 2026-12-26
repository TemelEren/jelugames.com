/* theme switcher: white by default, dark on request, remembered on this device.
   The inline script in <head> applies the saved choice before the first paint. */
function initTheme() {
  const root = document.documentElement;
  const btn = document.getElementById("themeBtn");
  const bar = document.querySelector('meta[name="theme-color"]');
  let mode = root.dataset.look === "dark" ? "dark" : "light";

  function label() {
    const text = `${L.theme.label}: ${L.theme[mode]}`;
    btn.dataset.mode = mode;
    btn.title = text;
    btn.setAttribute("aria-label", text);
  }
  function apply() {
    if (mode === "dark") root.dataset.look = "dark";
    else delete root.dataset.look;
    bar.content = mode === "dark" ? "#351321" : "#ffffff"; // the browser's own bar follows the page
    label();
  }

  apply();
  onLang.push(label);
  btn.addEventListener("click", () => {
    mode = mode === "dark" ? "light" : "dark";
    store.set("jelu-look", mode);
    apply();
  });
}
