const doc = document.documentElement,
  os = matchMedia("(prefers-color-scheme: dark)");
let choice;
try {
  choice = localStorage.getItem("moist-map-mode");
} catch {}
if (!["day", "night"].includes(choice)) choice = null;
function paint() {
  let night = choice ? choice === "night" : os.matches;
  doc.classList.toggle("dark", night);
  doc.toggleAttribute("data-manual", !!choice);
  const b = document.querySelector("#theme");
  if (b) {
    b.hidden = false;
    b.setAttribute("aria-label", night ? "Use light mode" : "Use dark mode");
    b.innerHTML =
      '<svg width="28" height="28" viewBox="0 0 36 36" fill="currentColor">' +
      (night
        ? '<circle cx="18" cy="18" r="8"/><path stroke="currentColor" stroke-width="3" d="M18 0v6m0 24v6M0 18h6m24 0h6M5 5l4 4m18 18 4 4M5 31l4-4M27 9l4-4"/>'
        : '<path d="M17 2A16 16 0 1 0 34 23Q13 27 17 2Z"/>') +
      "</svg>";
  }
}
paint();
os.onchange = paint;
addEventListener("DOMContentLoaded", () => {
  paint();

  const theme = document.querySelector("#theme");
  function choose(mode) {
    choice = mode;
    try {
      if (mode) localStorage.setItem("moist-map-mode", mode);
      else localStorage.removeItem("moist-map-mode");
    } catch {}
    paint();
  }
  theme.onclick = (e) =>
    choose(
      e.shiftKey ? null : doc.classList.contains("dark") ? "day" : "night",
    );
  theme.onkeydown = (e) => {
    if (e.key === "Escape") choose(null);
  };
  const duck = document.querySelector(".duck button");
  if (duck) {
    const out = document.querySelector("#reply");
    function show(on) {
      out.hidden = !on;
      duck.setAttribute("aria-expanded", String(on));
    }
    duck.onclick = () => {
      duck.focus({ preventScroll: true });
      show(out.hidden);
    };
    duck.onblur = () => show(false);
    duck.onkeydown = (e) => {
      if (e.key === "Escape") show(false);
    };
    duck.hidden = false;
  }
});
