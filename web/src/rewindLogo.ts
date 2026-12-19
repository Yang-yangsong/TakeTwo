// All distances are in the shared TakeTwo component's viewBox (1162 × 160).
// Precompute the reel's flight once. No timer or reactive redraw in the navigation bar.
const clamp = (n: number) => Math.max(0, Math.min(1, n));
const ease = (n: number) => n * n * (3 - 2 * n);
const arc = (n: number) => 4 * n * (1 - n);
const home = 1071,
  first = 86;
const duration = 1070;
function position(t: number) {
  if (t < 0.09) {
    const p = ease(t / 0.09);
    return { x: home, y: 80 + 16 * p, size: 1, squash: p * 0.2, roll: 0 };
  }
  if (t < 0.39) {
    const u = (t - 0.09) / 0.3;
    const x = home - (home - first) * ease(u);
    const lift = 1 - (1 - u) ** 3;
    return {
      x,
      y: 96 - 81 * lift - 101 * arc(u),
      size: 1 - 0.43 * lift,
      squash: 0.2 * (1 - lift),
      roll: -720 * ease(u),
    };
  }
  if (t < 0.88) {
    const u = (t - 0.39) / 0.49;
    const jump = Math.min(2, Math.floor(u * 3));
    const q = u * 3 - jump;
    const end = jump === 2 ? ease(q) : 0;
    const contact = Math.max(0, 1 - Math.min(q, 1 - q) * 6);
    return {
      x: first + (home - first) * u,
      y: 15 + 65 * end - [66, 55, 82][jump] * arc(q),
      size: 0.57 + 0.43 * end,
      squash: 0.12 * contact,
      roll: -720 + 720 * u,
    };
  }
  const u = (t - 0.88) / 0.12;
  const squash = 0.12 * Math.cos(3 * Math.PI * u) * (1 - u) ** 2;
  return { x: home, y: 80 + 80 * squash, size: 1, squash, roll: 0 };
}
const path = Array.from({ length: 101 }, (_, i) => position(i / 100));
const reel = path.map(({ x, y, size, squash, roll }) => ({
  transform: `translate(${x}px,${y}px) scale(${size * (1 + squash)},${size * (1 - squash)}) rotate(${roll}deg)`,
}));
const centers = [89, 207, 368, 514, 697, 890];
const keys = centers.map((cx) =>
  path.map(({ x, y }, i) => {
    const contact = clamp(1 - Math.abs(x - cx) / 135);
    const sink = i < 35 ? 0 : contact * clamp((y + 60) / 73);
    return { transform: `translateY(160px) scaleY(${1 - 0.4 * sink}) translateY(-160px)` };
  }),
);
export function rewindLogo(el: HTMLElement) {
  const wheel = el.querySelector<SVGGElement>(".film-wheel");
  if (!wheel || !wheel.animate) return [];
  const play = (node: Element, frames: Keyframe[]) => node.animate(frames, { duration, easing: "linear" });
  const group = [play(wheel, reel)];
  el.querySelectorAll(".letter-key").forEach((letter, i) => group.push(play(letter, keys[i])));
  return group;
}
