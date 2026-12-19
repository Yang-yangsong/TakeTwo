import { computed, onBeforeUnmount, onMounted, ref, watch } from "vue";
import { motion } from "./motion";
import type { Item } from "./api";

type Strip = { items: Item[]; offset: number; reverse?: boolean };
const wrap = (n: number, size: number) => ((n % size) + size) % size;
const clamp = (x: number, lo: number, hi: number) => Math.max(lo, Math.min(x, hi));

export function useFilmTransport(props: Readonly<Strip>) {
  const reel = ref<HTMLElement>(),
    track = ref<HTMLElement>();
  const passes = ref(2);
  const active = ref(-1);
  const noteX = ref(0);
  const dragging = ref(false);
  const focused = ref(false);
  const picked = computed(() =>
    active.value < 0 ? undefined : props.items[active.value % props.items.length],
  );
  const speed = props.reverse ? -30 : 43;
  let width = 0,
    pitch = 0,
    loop = 0,
    pos = 0,
    frame = 0,
    last = 0,
    velocity = 0;
  let visible = false,
    hoverX: number | null = null,
    goal: number | null = null;
  let holdTimer = 0,
    resumeTimer = 0,
    paused = false,
    blockClick = false;
  let press:
    | { id: number; x: number; y: number; prev: number; t: number; touch: boolean; v: number; held: boolean }
    | undefined;
  let observer: IntersectionObserver, resize: ResizeObserver;
  const stop = () => {
    cancelAnimationFrame(frame);
    frame = last = 0;
  };
  function resumeAfter(ms: number) {
    paused = true;
    clearTimeout(resumeTimer);
    resumeTimer = window.setTimeout(() => {
      paused = false;
      if (hoverX === null && !focused.value) active.value = -1;
      run();
    }, ms);
  }
  function expose(x: number) {
    if (!pitch || !loop) return;
    const n = Math.floor((wrap(pos, loop) + clamp(x, 0, width - 1)) / pitch);
    active.value = n;
    noteX.value = (n + 0.5) * pitch - wrap(pos, loop);
  }
  function place() {
    if (!track.value || !loop) return;
    const offset = wrap(pos, loop);
    track.value.style.transform = "translate3d(" + (-offset).toFixed(3) + "px,0,0)";
    if (hoverX !== null && !dragging.value && !focused.value && goal === null && !press) expose(hoverX);
  }
  function measure() {
    const first = track.value?.children[0],
      copy = track.value?.children[props.items.length];
    if (!first || !copy || !props.items.length || !reel.value) return;
    width = reel.value.clientWidth;
    const next = copy.getBoundingClientRect().left - first.getBoundingClientRect().left;
    if (next <= 0) return;
    const ratio = loop ? next / loop : 1;
    if (loop) {
      pos *= ratio;
      if (goal !== null) goal *= ratio;
    } else {
      pos = props.reverse ? (next / props.items.length) * 0.62 : 47;
      if (motion.value) pos += props.offset * (props.reverse ? -0.7 : 1);
    }
    loop = next;
    pitch = loop / props.items.length;
    passes.value = Math.ceil((width + pitch) / loop) + 1;
    if (focused.value) center(active.value % props.items.length);
    else if (hoverX === null) active.value = -1;
    place();
    run();
  }
  function run() {
    if (
      !frame &&
      loop &&
      visible &&
      !document.hidden &&
      !press &&
      motion.value &&
      !focused.value &&
      (goal !== null || Math.abs(velocity) > 0.12 || (!paused && hoverX === null))
    ) {
      if (!last) last = performance.now();
      frame = requestAnimationFrame(tick);
    }
  }
  function tick(now: number) {
    frame = 0;
    const dt = clamp((now - last) / 1000, 0, 0.06);
    last = now;
    if (goal !== null) {
      // Exact underdamped solution, with position in pixels and speed in px/s.
      const displacement = pos - goal;
      const k = 11,
        omega = 12,
        b = (velocity + k * displacement) / omega;
      const sin = Math.sin(omega * dt),
        cos = Math.cos(omega * dt),
        decay = Math.exp(-k * dt);
      pos = goal + decay * (displacement * cos + b * sin);
      velocity = decay * (velocity * cos - (k * b + omega * displacement) * sin);
      if (Math.abs(velocity) < 3 && Math.abs(goal - pos) < 0.45) {
        pos = goal;
        goal = null;
        velocity = 0;
        if (hoverX !== null || paused) expose(hoverX ?? width / 2);
      }
    } else {
      // Bring the film to rest progressively when the pointer reaches the light table.
      const cruise = hoverX === null && !paused ? speed : 0;
      const tau = cruise ? 0.32 : 0.092;
      const blend = 1 - Math.exp(-dt / tau);
      pos += cruise * dt + (velocity - cruise) * tau * blend;
      velocity += (cruise - velocity) * blend;
      if (!cruise && Math.abs(velocity) < 0.12) velocity = 0;
    }
    place();
    run();
    if (!frame) last = 0;
  }
  function pointerX(e: PointerEvent) {
    return e.clientX - reel.value!.getBoundingClientRect().left;
  }
  function hover(e: PointerEvent) {
    if (e.pointerType !== "mouse" || press || focused.value) return;
    hoverX = pointerX(e);
    if (goal === null) expose(hoverX);
    run();
  }
  function leave() {
    hoverX = null;
    if (!focused.value && !press) active.value = -1;
    run();
  }
  function down(e: PointerEvent) {
    if (!e.isPrimary || e.button !== 0 || press || !loop) return;
    stop();
    focused.value = false;
    goal = null;
    velocity = 0;
    blockClick = false;
    const touch = e.pointerType !== "mouse";
    hoverX = touch ? null : pointerX(e);
    press = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      prev: e.clientX,
      t: e.timeStamp,
      touch,
      v: 0,
      held: false,
    };
    // Capture on the actual button, so a normal tap still activates that button.
    const handle = (e.target as Element).closest("button") ?? track.value;
    handle?.setPointerCapture(e.pointerId);
    clearTimeout(resumeTimer);
    paused = false;
    if (touch) {
      active.value = -1;
      const x = pointerX(e);
      holdTimer = window.setTimeout(() => {
        if (press && !dragging.value) {
          press.held = true;
          blockClick = true;
          expose(x);
        }
      }, 350);
    }
  }
  function move(e: PointerEvent) {
    if (!press) {
      hover(e);
      return;
    }
    if (press.id !== e.pointerId) return;
    const dx = e.clientX - press.x,
      dy = e.clientY - press.y;
    if (!dragging.value) {
      if (Math.hypot(dx, dy) < 6) return;
      clearTimeout(holdTimer);
      if (Math.abs(dy) > Math.abs(dx)) {
        blockClick = true;
        return;
      }
      dragging.value = blockClick = true;
      active.value = -1;
    }
    const dt = clamp(e.timeStamp - press.t, 5, 80);
    const diff = press.prev - e.clientX;
    const blend = 1 - Math.exp(-dt / 37);
    press.v += (clamp((1000 * diff) / dt, -2600, 2600) - press.v) * blend;
    press.prev = e.clientX;
    press.t = e.timeStamp;
    pos += diff;
    place();
  }
  function up(e: PointerEvent, cancel = false) {
    if (!press || press.id !== e.pointerId) return;
    const p = press;
    clearTimeout(holdTimer);
    press = undefined;
    const x = pointerX(e);
    hoverX = !cancel && !p.touch && x >= 0 && x <= width && reel.value!.matches(":hover") ? x : null;
    const moved = dragging.value;
    dragging.value = false;
    if (cancel) {
      blockClick = true;
      active.value = -1;
    } else if (moved) {
      velocity = motion.value ? p.v * Math.exp(-Math.max(0, e.timeStamp - p.t - 30) / 62) : 0;
      const predicted = pos + clamp(velocity * 0.155, -pitch * 3, pitch * 3);
      const center = width / 2;
      if (motion.value && Math.abs(velocity) > 100) {
        goal = (Math.round((predicted + center) / pitch - 0.5) + 0.5) * pitch - center;
      } else {
        velocity = 0;
        expose(hoverX ?? center);
      }
      resumeAfter(p.touch ? 3000 : 1100);
    } else if (p.held) {
      resumeAfter(3200);
    } else if (hoverX === null) {
      active.value = -1;
    }
    run();
  }
  function wheel(e: WheelEvent) {
    if (press || e.ctrlKey || (!e.shiftKey && Math.abs(e.deltaY) >= Math.abs(e.deltaX))) return;
    e.preventDefault();
    stop();
    focused.value = false;
    goal = null;
    velocity = 0;
    pos += (e.deltaX || e.deltaY) * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? width : 1);
    place();
    resumeAfter(750);
  }
  function center(i: number) {
    if (!loop || i < 0) return;
    goal = null;
    velocity = 0;
    pos = (i + 0.5) * pitch - width / 2;
    expose(width / 2);
    place();
  }
  function focus(e: FocusEvent, i: number) {
    if (press || !(e.target as HTMLElement).matches(":focus-visible")) return;
    stop();
    focused.value = true;
    hoverX = null;
    center(i);
  }
  function blur() {
    focused.value = false;
    active.value = -1;
    run();
  }
  function navigate(e: KeyboardEvent, i: number) {
    if (e.key === "Escape") {
      active.value = -1;
      return;
    }
    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key)) return;
    e.preventDefault();
    const n = props.items.length;
    const index =
      e.key === "Home" ? 0 : e.key === "End" ? n - 1 : wrap(i + (e.key === "ArrowRight" ? 1 : -1), n);
    const target = track.value?.children[index] as HTMLButtonElement;
    target?.focus({ preventScroll: true });
    focused.value = true;
    center(index);
  }
  function canOpen(e: MouseEvent) {
    if (blockClick && e.detail !== 0) {
      e.preventDefault();
      return false;
    }
    if (!focused.value) {
      active.value = -1;
      hoverX = null;
      run();
    }
    return true;
  }
  function visibility() {
    if (document.hidden || !visible) stop();
    else run();
  }
  watch(
    () => props.offset,
    (now, prev) => {
      if (!motion.value || !loop || press || paused || focused.value || hoverX !== null || goal !== null)
        return;
      pos += (now - prev) * (props.reverse ? -0.7 : 1);
      place();
    },
  );
  watch(motion, (enabled) => {
    stop();
    goal = null;
    velocity = 0;
    if (enabled) run();
  });
  watch(() => props.items, measure, { flush: "post" });
  onMounted(() => {
    observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      visibility();
    });
    resize = new ResizeObserver(measure);
    observer.observe(reel.value!);
    resize.observe(reel.value!);
    document.addEventListener("visibilitychange", visibility);
    measure();
  });
  onBeforeUnmount(() => {
    stop();
    observer.disconnect();
    resize.disconnect();
    clearTimeout(holdTimer);
    clearTimeout(resumeTimer);
    document.removeEventListener("visibilitychange", visibility);
  });
  return {
    reel,
    track,
    passes,
    active,
    picked,
    dragging,
    focused,
    noteX,
    down,
    up,
    move,
    leave,
    hover,
    wheel,
    focus,
    blur,
    navigate,
    canOpen,
  };
}
