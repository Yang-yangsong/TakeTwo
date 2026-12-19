<script setup lang="ts">
import { computed, ref, shallowRef, onMounted, onBeforeUnmount } from "vue";
import { cameraPose, type CameraPose } from "./cameraPose";
import { motion } from "./motion";
const props = defineProps<{ locked: boolean; live: boolean }>();
const pose = shallowRef(cameraPose());
const layer = ref<HTMLElement>();
const geometry = ref({ w: 600, h: 500, size: 560 });
let resize: ResizeObserver | undefined;
onMounted(() => {
  const root = layer.value!;
  const subject = root.parentElement!.querySelector<HTMLElement>(".instrument")!;
  const measure = () =>
    (geometry.value = { w: root.clientWidth, h: root.clientHeight, size: subject.clientWidth });
  resize = new ResizeObserver(measure);
  resize.observe(root);
  resize.observe(subject);
  measure();
});
onBeforeUnmount(() => resize?.disconnect());
function sync(frame: CameraPose) {
  pose.value = frame;
}
defineExpose({ sync });
const rotation = computed(() => Math.round((pose.value.turn * 180) / Math.PI));
const degrees = computed(() => String(((rotation.value % 360) + 360) % 360).padStart(3, "0"));
const diagram = computed(() => pose.value.open > 0.55);
const plates = {
  optics: ["前组镜片", "对焦环", "光圈叶片", "取景窗"],
  rear: ["快门转盘", "防滑蒙皮", "胶片仓盖", "取景目镜"],
  face: ["回卷旋钮", "镜头锁", "前组镜片", "背带环"],
};
const pinStyle = computed(() => {
  const { w, h, size } = geometry.value;
  const { target, scale } = pose.value;
  const s = Math.max(44, Math.min(size * 0.168 * scale, h * 0.26));
  return {
    left: w / 2 + target.x * size + "px",
    top: h / 2 + target.y * size + "px",
    width: s + "px",
    height: s + "px",
  };
});
const annotations = computed(() => {
  const { w, h, size } = geometry.value;
  const { parts: points, turn, tilt, plate, b } = pose.value;
  const small = w < 470 || h < 345;
  const font = small ? 11 : 12;
  const shift = motion.value ? Math.sin(turn) * 6 : 0;
  const rise = motion.value ? tilt * 25 : 0;
  return points.map((pt, i) => {
    const up = i === 0 || i === 3;
    const other = points[3 - i];
    const left = pt.x === other.x ? i < 2 : pt.x < other.x;
    const sign = left ? 1 : -1;
    const x = w / 2 + pt.x * size,
      y = h / 2 + pt.y * size;
    const dx = (left ? w * 0.071 : w * 0.929) + shift;
    const dy = (up ? h * 0.17 : h * 0.814) + rise;
    const text = plate === "optics" && i === 3 && Math.sin(b) > 0 ? "回卷旋钮" : plates[plate][i];
    const len = (text.length + 2.45) * font;
    const inner = dx + sign * len;
    const bendY = dy + (up ? 1 : -1) * Math.min(h * 0.14, Math.abs(y - dy) * 0.58);
    const d = "M" + dx + " " + dy + " H" + inner + " L" + x + " " + bendY + " V" + y;
    return { d, x, y, up, tx: left ? dx : dx - len, ty: dy + (up ? -font * 0.6 : font * 1.4), font, text };
  });
});
</script>
<template>
  <div
    class="dial optic-dial"
    aria-hidden="true"
    :style="{ transform: 'rotate(' + pose.turn + 'rad)', opacity: 1 - 0.85 * pose.open }"
  >
    <i v-for="n in 72" :key="n" :style="{ '--n': n }"></i>
  </div>
  <div class="optical-layer" aria-hidden="true" ref="layer">
    <svg
      class="callouts"
      v-if="diagram"
      :data-plate="pose.plate"
      :class="{ dim: locked }"
      width="100%"
      height="100%"
    >
      <g v-for="(p, i) in annotations" :key="i">
        <path class="keyline" :d="p.d" />
        <path class="leader" :d="p.d" />
        <circle :cx="p.x" :cy="p.y" r="3.4" />
        <text :x="p.tx" :y="p.ty" :font-size="p.font">
          <tspan>0{{ i + 1 }}</tspan>
          <tspan dx=".6em">{{ p.text }}</tspan>
        </text>
      </g>
    </svg>
    <div class="focus-reticle" v-if="locked" :style="pinStyle">
      <i></i><i></i><i></i><i></i>
      <span>AF-LOCK</span>
    </div>
    <div class="meter" v-if="live">
      <span class="mark"></span><b>ROT {{ degrees }}°</b><em></em>f/2.8<em></em>ISO 400
    </div>
  </div>
</template>
<style scoped>
.optical-layer {
  position: absolute;
  inset: 0;
  pointer-events: none;
  z-index: 2;
  --print: var(--ink);
  --mark: #aa370e;
  --hair: #403729;
}
.night .optical-layer {
  --mark: #ffaf76;
  --hair: #ffdfb8;
}
.optic-dial {
  pointer-events: none;
}
.optic-dial i:nth-child(6n)::before {
  height: 11px;
}
.optic-dial i:nth-child(18n)::before {
  height: 14px;
}
.optic-dial i:last-child:before,
.night .optic-dial i:last-child:before {
  background: var(--orange);
  width: 3px;
  height: 18px;
}
.optic-dial i:last-child:after {
  content: "";
  position: absolute;
  top: -6px;
  left: -2px;
  width: 7px;
  height: 4px;
  clip-path: polygon(0 0, 100% 0, 50% 100%);
  background: var(--orange);
}
.meter {
  position: absolute;
  bottom: 4.6%;
  height: 28px;
  left: 5%;
  display: flex;
  align-items: center;
  gap: 10px;
  font: 600 11px/1 var(--typewriter);
  letter-spacing: 0.04em;
  white-space: nowrap;
  color: var(--muted);
  font-variant-numeric: tabular-nums;
}
.meter b {
  color: var(--ink);
  font-weight: 700;
}
.meter em {
  width: 2px;
  height: 2px;
  background: currentColor;
  border-radius: 50%;
}
.mark {
  display: block;
  width: 15px;
  height: 10px;
  background:
    linear-gradient(var(--orange) 0 0) center/3px 100% no-repeat,
    repeating-linear-gradient(90deg, currentColor 0 1px, transparent 1px 3.5px) left center/100% 5px no-repeat;
}
.callouts {
  overflow: visible;
  position: absolute;
  inset: 0;
}
.callouts.dim {
  opacity: 0.2;
}
.callouts path {
  fill: none;
  stroke-linejoin: round;
}
.keyline {
  stroke: var(--paper);
  stroke-opacity: 0.68;
  stroke-width: 2.6;
}
.leader {
  stroke: var(--hair);
  stroke-width: 1;
}
.callouts circle {
  fill: #e85a2a;
  stroke: #fff5d9;
  stroke-width: 1.4;
}
.callouts text {
  font-family: var(--typewriter);
  font-weight: 700;
  letter-spacing: 0.035em;
  fill: var(--ink);
  paint-order: stroke;
  stroke: var(--paper);
  stroke-width: 3px;
  stroke-linejoin: round;
}
.callouts tspan:first-child {
  fill: var(--mark);
}
.focus-reticle {
  position: absolute;
  transform: translate(-50%, -50%);
  color: #ff955a;
}
.focus-reticle i {
  position: absolute;
  width: 21%;
  height: 21%;
  border: solid currentColor;
  border-width: 2px 0 0 2px;
  filter: drop-shadow(0 1px 1px #211509);
}
.focus-reticle i:nth-child(2) {
  right: 0;
  transform: rotate(90deg);
}
.focus-reticle i:nth-child(3) {
  right: 0;
  bottom: 0;
  transform: rotate(180deg);
}
.focus-reticle i:nth-child(4) {
  left: 0;
  bottom: 0;
  transform: rotate(-90deg);
}
.focus-reticle:before,
.focus-reticle:after {
  content: "";
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  background: #ffab6c;
  box-shadow: 0 0 1px #231407;
}
.focus-reticle:before {
  width: 11px;
  height: 1px;
}
.focus-reticle:after {
  height: 11px;
  width: 1px;
}
.focus-reticle span {
  position: absolute;
  bottom: calc(100% + 5px);
  left: 50%;
  transform: translateX(-50%);
  color: #ffb575;
  background: #221e18;
  padding: 4px 6px;
  border-radius: 2px;
  white-space: nowrap;
  font: 700 10px/1 var(--typewriter);
  letter-spacing: 0.06em;
}
@media (max-width: 1170px) {
  .meter {
    left: 3%;
    gap: 6px;
    font-size: 10px;
  }
}
@media (min-width: 721px) and (max-width: 1170px) {
  .meter {
    background: var(--paper);
    height: 20px;
    bottom: 5.3%;
    padding: 0 6px;
    box-shadow: 0 0 9px var(--paper);
  }
}
@media (max-width: 720px) {
  .meter {
    height: 14px;
    left: 50%;
    transform: translateX(-50%);
    bottom: -2%;
    font-size: 10px;
    gap: 8px;
  }
  .focus-reticle span {
    font-size: 9px;
  }
}
@media (prefers-reduced-motion: no-preference) {
  html:not(.quiet) .callouts {
    animation: label-in 0.23s both;
  }
  html:not(.quiet) .focus-reticle {
    animation: focus-in 0.22s cubic-bezier(0.15, 0.9, 0.25, 1.28) both;
  }
}
@keyframes label-in {
  from {
    opacity: 0;
  }
}
@keyframes focus-in {
  from {
    opacity: 0.2;
    transform: translate(-50%, -50%) scale(1.55);
  }
}
</style>
