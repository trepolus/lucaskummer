/** Cards that turn over: a sign on the front, its sound on the back. */
export const kanaCards = (list: Element): void => {
  list.addEventListener("click", (event) => {
    const card = event.target instanceof Element ? event.target.closest("button") : null;
    card?.setAttribute("aria-pressed", String(card.getAttribute("aria-pressed") !== "true"));
  });
};
