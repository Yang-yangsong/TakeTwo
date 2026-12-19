<script setup lang="ts">
import { onMounted, onBeforeUnmount } from "vue";
const emit = defineEmits<{ closed: []; done: [] }>();
let closeTimer: number, openTimer: number;
// Adjacent leaves meet at the eight vertices of the aperture. Use one
// viewport-sized SVG instead of eight composited full-screen clip masks.
function leaf(radius: number) {
  const lip = radius * Math.tan(Math.PI / 8);
  return `M${radius} ${-lip}V${lip}l180 180V${-lip}Z`;
}
const open = leaf(144),
  shut = leaf(0);
const travel = [open, shut, shut, open].join(";");
onMounted(() => {
  closeTimer = window.setTimeout(() => emit("closed"), 150);
  openTimer = window.setTimeout(() => emit("done"), 310);
});
onBeforeUnmount(() => {
  clearTimeout(closeTimer);
  clearTimeout(openTimer);
});
</script>
<template>
  <svg
    class="iris-shutter"
    aria-hidden="true"
    viewBox="-100 -100 200 200"
    preserveAspectRatio="xMidYMid slice"
  >
    <g class="iris-rotor">
      <animateTransform attributeName="transform" type="rotate" values="-14;10;-14" dur="300ms" />
      <path
        v-for="i in 8"
        :key="i"
        :transform="'rotate(' + 45 * i + ')'"
        :d="open"
        :class="{ darkLeaf: i % 2 === 0 }"
      >
        <animate
          attributeName="d"
          :values="travel"
          keyTimes="0;0.47;0.54;1"
          calcMode="spline"
          keySplines=".42 0 .48 1;0 0 1 1;.42 0 .48 1"
          dur="300ms"
        />
      </path>
    </g>
  </svg>
</template>
<style scoped>
.iris-shutter {
  position: fixed;
  inset: 0;
  width: 100%;
  height: 100%;
  overflow: hidden;
  pointer-events: none;
  z-index: 150;
}
path {
  color: #2c2925;
  fill: currentColor;
  stroke: currentColor;
  stroke-width: 0.35;
}
.darkLeaf {
  color: #191815;
}
@media (prefers-reduced-motion: reduce) {
  .iris-shutter {
    display: none;
  }
}
</style>
