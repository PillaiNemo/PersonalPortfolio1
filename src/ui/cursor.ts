// The lens cursor lives in the DOM; the board can also park it on an item (keyboard focus).
export const cursor = { el: null as HTMLDivElement | null }
export function placeCursor(x: number, y: number) {
  if (cursor.el) cursor.el.style.transform = `translate3d(${x}px, ${y}px, 0)`
}
