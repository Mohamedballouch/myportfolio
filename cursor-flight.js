// The cursor in the open: an orange block with eyes and legs, flying between
// the screen and the keyboard. Resolves to true when it lands, false when the
// flight was cancelled. `animation` is null when nothing should move.
export function flyCursor(root, from, to, { ms, still = false }) {
  if (still || typeof root.animate !== "function")
    return { animation: null, landed: Promise.resolve(true) };
  const base = root.getBoundingClientRect();
  const middle = (element) => {
    const box = element.getBoundingClientRect();
    return [
      box.left + box.width / 2 - base.left,
      box.top + box.height / 2 - base.top,
    ];
  };
  const [ax, ay] = middle(from),
    [bx, by] = middle(to);
  const dx = bx - ax,
    dy = by - ay,
    falling = dy > 0;
  const sprite = document.createElement("span");
  sprite.className = "ho-sprite";
  sprite.setAttribute("aria-hidden", "true");
  sprite.style.left = `${ax}px`;
  sprite.style.top = `${ay}px`;
  root.append(sprite);
  const at = (x, y, turn) =>
    `translate(calc(-50% + ${x}px), calc(-50% + ${y}px)) rotate(${turn}deg)`;
  // Falling: a surprised little hop, then gravity. Going home: one big jump.
  const animation = sprite.animate(
    [
      { transform: at(0, 0, 0), easing: "cubic-bezier(.2,.8,.5,1)" },
      falling
        ? {
            offset: 0.28,
            transform: at(dx * 0.2, -24, -14),
            easing: "cubic-bezier(.5,0,.9,.6)",
          }
        : {
            offset: 0.72,
            transform: at(dx * 0.8, dy - 24, 10),
            easing: "cubic-bezier(.5,0,.9,.6)",
          },
      { transform: at(dx, dy, falling ? 180 : 0) },
    ],
    { duration: ms, fill: "forwards" },
  );
  const landed = animation.finished.then(
    () => true,
    () => false,
  );
  landed.then(() => sprite.remove());
  return { animation, landed };
}
