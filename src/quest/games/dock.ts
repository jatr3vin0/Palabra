/**
 * Parks a floating game button at the right end of a HUD row ("Salir" = hearts row, "Escuchar" = word row) and makes the row give up that space,
 * so a button never covers an answer or the board. Follows the row on every resize.
 */
export function dock(button: HTMLElement, rowOf: "Salir" | "Escuchar"): () => void {
  const style = document.createElement("style");
  style.textContent = `body[data-screen=play]:has(#${button.id}) div:has(>button[aria-label="${rowOf}"]){right:104px;--dock:1}
 body[data-screen]:not([data-screen=play]) #${button.id}{display:none!important}`;
  document.head.append(style);
  function place() {
    const row = document.querySelector(`button[aria-label="${rowOf}"]`)?.parentElement;
    const board = row?.offsetParent?.getBoundingClientRect();
    button.style.visibility = row && board ? "" : "hidden"; // no word on screen yet
    if (!row || !board) return;
    const phone = !!row.closest(".pal-display"); // the row leaves exactly this much room at its right end (screen.ts)
    const r = row.getBoundingClientRect(),
      size = phone ? 45 : Math.max(40, Math.min(56, (84 * board.width) / 720));
    button.style.width = button.style.height = size + "px";
    button.style.minWidth = button.style.minHeight = "0";
    button.style.padding = "0";
    button.style.font = `900 ${size * 0.5}px/1 system-ui`;
    button.style.left = (phone ? r.right + 6 : (r.right + board.right - size) / 2) + "px";
    button.style.top = r.top + (r.height - size) / 2 + "px";
    button.style.right = "auto";
  }
  place();
  const timer = window.setInterval(place, 200);
  return () => {
    window.clearInterval(timer);
    style.remove();
  };
}
