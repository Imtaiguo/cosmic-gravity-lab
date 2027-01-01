const filters = [...document.querySelectorAll(".era-filter")];
const cards = [...document.querySelectorAll(".era-card")];
const empty = document.querySelector("#filter-empty");
const track = document.querySelector("#timeline-track");

for (const button of filters) {
  button.addEventListener("click", () => {
    const selected = button.dataset.filter;
    for (const filter of filters) {
      const active = filter === button;
      filter.classList.toggle("is-active", active);
      filter.setAttribute("aria-pressed", String(active));
    }
    let visible = 0;
    for (const card of cards) {
      const show = selected === "all" || card.dataset.era === selected;
      card.hidden = !show;
      if (show) visible += 1;
    }
    empty.hidden = visible !== 0;
    track.scrollTo({ left: 0, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  });
}
