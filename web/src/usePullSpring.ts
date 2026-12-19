import { computed, onBeforeUnmount, ref, watch } from "vue";
import { motion } from "./motion";

// One unit is one CSS pixel. Integrate in small steps even on slow displays.
export function usePullSpring(onSwitch: () => void) {
  const x = ref(0),
    y = ref(0),
    held = ref(false),
    armed = ref(false);
  const threshold = 26;
  let pointer = -1,
    startX = 0,
    startY = 0,
    excursion = 0,
    lastTime = 0,
    lastDrag = 0;
  let frame = 0,
    vx = 0,
    vy = 0;
  const tension = computed(() => Math.min(1, Math.max(0, y.value / threshold)));
  function stop() {
    cancelAnimationFrame(frame);
    frame = 0;
    x.value = y.value = vx = vy = 0;
  }
  function restore(now: number) {
    let dt = Math.min(0.06, (now - lastTime) / 1000);
    lastTime = now;
    while (dt > 0) {
      const h = Math.min(dt, 1 / 120);
      // The bead swings more slowly sideways than the return spring recoils.
      vx += (-185 * x.value - 10 * vx) * h;
      vy += (-525 * y.value - 22 * vy) * h;
      x.value += vx * h;
      y.value += vy * h;
      dt -= h;
    }
    if (Math.abs(x.value) + Math.abs(y.value) < 0.12 && Math.abs(vx) + Math.abs(vy) < 1) stop();
    else frame = requestAnimationFrame(restore);
  }
  function recoil(tap: boolean, switched: boolean) {
    if (!motion.value) {
      stop();
      return;
    }
    if (tap) vy = 570;
    else vy = Math.min(90, Math.max(-120, vy));
    vx = Math.max(-110, Math.min(110, vx)) + (switched ? 32 : 0);
    lastTime = performance.now();
    frame = requestAnimationFrame(restore);
  }
  function down(e: PointerEvent) {
    if (pointer !== -1 || e.button !== 0 || !e.isPrimary) return;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    cancelAnimationFrame(frame);
    pointer = e.pointerId;
    startX = e.clientX;
    startY = e.clientY;
    excursion = vx = vy = 0;
    held.value = true;
    armed.value = false;
    lastDrag = e.timeStamp;
  }
  function move(e: PointerEvent) {
    if (pointer !== e.pointerId) return;
    const dx = e.clientX - startX,
      dy = e.clientY - startY;
    excursion = Math.max(excursion, Math.hypot(dx, dy));
    // Nonlinear resistance past the detent. Hysteresis avoids flickering at its edge.
    const pull = Math.max(0, dy);
    const py = pull <= threshold ? pull : threshold + 24 * (1 - Math.exp(-(pull - threshold) / 25));
    const px = 14 * Math.tanh(dx / 30);
    const dt = Math.max(0.008, (e.timeStamp - lastDrag) / 1000);
    vx = 0.55 * vx + (0.45 * (px - x.value)) / dt;
    vy = 0.55 * vy + (0.45 * (py - y.value)) / dt;
    x.value = px;
    y.value = py;
    armed.value = pull >= (armed.value ? threshold - 4 : threshold);
    lastDrag = e.timeStamp;
  }
  function release(e: PointerEvent, cancelled = false) {
    if (e.pointerId !== pointer) return;
    if (!cancelled) move(e);
    const tap = !cancelled && excursion < 6;
    const switched = !cancelled && (tap || armed.value);
    pointer = -1;
    held.value = armed.value = false;
    if (switched) onSwitch();
    recoil(tap, switched);
  }
  function click(e: MouseEvent) {
    // The physical pointer was handled on release. Keyboard and AT fire detail=0.
    if (e.detail || held.value) return;
    stop();
    onSwitch();
    recoil(true, true);
  }
  watch(motion, (enabled) => {
    if (!enabled && !held.value) stop();
  });
  onBeforeUnmount(stop);
  return { x, y, held, armed, tension, down, move, release, click };
}
