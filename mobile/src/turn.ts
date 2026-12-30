let turning = false;
export function busy() {
  return turning;
}
export function turn(
  slot: string,
  reverse: boolean,
  change: () => void,
  reduced: boolean,
) {
  const card = () =>
    document.querySelector<HTMLElement>('[data-slot="' + slot + '"]');
  const board = () => document.querySelector<HTMLElement>(".board");
  const origin = reverse ? board() : card();
  if (
    reduced ||
    matchMedia("(prefers-reduced-motion: reduce)").matches ||
    !origin ||
    turning ||
    !origin.animate
  ) {
    if (!turning) change();
    return;
  }
  const front = origin.cloneNode(true) as HTMLElement,
    from = origin.getBoundingClientRect();
  const before = board()!.cloneNode(true) as HTMLElement,
    rect = board()!.getBoundingClientRect();
  before.querySelector<HTMLElement>(
    '[data-slot="' + slot + '"]',
  )!.style.visibility = "hidden";
  change();
  turning = true;
  const dest = reverse ? card() : board();
  if (!dest) {
    turning = false;
    return;
  }
  const to = dest.getBoundingClientRect(),
    back = dest.cloneNode(true) as HTMLElement;
  const root = document.getElementById("root")!;
  root.inert = true;
  dest.style.visibility = "hidden";
  function place(el: HTMLElement, r: DOMRect) {
    el.classList.add("turn");
    el.inert = true;
    el.setAttribute("aria-hidden", "true");
    Object.assign(el.style, {
      left: r.left + "px",
      top: r.top + "px",
      width: r.width + "px",
      height: r.height + "px",
    });
    document.body.append(el);
  }
  if (!reverse) place(before, rect);
  place(front, from);
  place(back, to);
  const style = getComputedStyle(document.documentElement),
    duration = +style.getPropertyValue("--turn"),
    ease = style.getPropertyValue("--ease");
  const dx = to.x + to.width / 2 - from.x - from.width / 2,
    dy = to.y + to.height / 2 - from.y - from.height / 2;
  const frames = (x: number, y: number, scale: number) =>
    "translate(" + x + "px," + y + "px) scale(" + scale + ")";
  const small = reverse
    ? frames(-dx, -dy, from.width / to.width)
    : frames(0, 0, 1);
  const big = reverse ? frames(0, 0, 1) : frames(dx, dy, to.width / from.width);
  const opts: KeyframeAnimationOptions = {
    duration,
    fill: "both",
    direction: reverse ? "reverse" : "normal",
  };
  const a = (reverse ? back : front).animate(
    [
      { transform: small + " perspective(1300px) rotateY(0deg)", easing: ease },
      { offset: 0.55, transform: big + " perspective(1300px) rotateY(0deg)" },
      {
        offset: 0.77,
        transform: big + " perspective(1300px) rotateY(-90deg)",
        opacity: 1,
      },
      { offset: 0.771, opacity: 0 },
      { opacity: 0 },
    ],
    opts,
  );
  const b = (reverse ? front : back).animate(
    [
      { opacity: 0 },
      { offset: 0.769, opacity: 0 },
      {
        offset: 0.77,
        opacity: 1,
        transform: "perspective(1300px) rotateY(90deg)",
      },
      { transform: "perspective(1300px) rotateY(0deg)", opacity: 1 },
    ],
    opts,
  );
  if (!reverse)
    before.animate([{ opacity: 1 }, { opacity: 0 }], {
      duration: duration * 0.65,
      fill: "forwards",
    });
  function finish() {
    window.removeEventListener("resize", finish);
    document.removeEventListener("visibilitychange", finish);
    front.remove();
    back.remove();
    before.remove();
    dest!.style.visibility = "";
    turning = false;
    root.inert = false;
    (reverse ? dest : document.querySelector<HTMLElement>("h1"))?.focus({
      preventScroll: true,
    });
  }
  window.addEventListener("resize", finish);
  document.addEventListener("visibilitychange", finish);
  Promise.allSettled([a.finished, b.finished]).then(() => {
    if (front.isConnected) finish();
  });
}
