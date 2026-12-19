<script setup lang="ts">
import TakeTwo from "./TakeTwo.vue";
import { onBeforeUnmount, ref, watch } from "vue";
import { motion } from "./motion";
import { rewindLogo } from "./rewindLogo";
const emit = defineEmits<{ click: [event: MouseEvent] }>();
const engaged = ref(false);
let playback: Animation[] = [];
function stop() {
  playback.forEach((a) => a.cancel());
  playback = [];
}
function activate(e: MouseEvent) {
  emit("click", e);
  if (!motion.value || playback.some((a) => a.playState === "running")) return;
  engaged.value = true;
  playback = rewindLogo(e.currentTarget as HTMLElement);
}
watch(motion, (on) => {
  if (!on) stop();
});
onBeforeUnmount(stop);
</script>
<template>
  <button
    class="logo brand-home"
    type="button"
    aria-label="转场 TAKE TWO，返回首页"
    :class="{ engaged }"
    @click="activate"
    @pointerleave="engaged = false"
  >
    <TakeTwo :time="1.6" :stacked="false" :loading="false" aria-hidden="true" />
  </button>
</template>
<style scoped>
.top .bar .brand-home {
  --accent: #f54c20;
  --stock: var(--paper);
  flex: 0 0 auto;
  width: clamp(164px, 15.8vw, 224px);
  min-height: 44px;
  color: #141815;
  transition: transform 0.15s;
  border-radius: 3px;
}
.top.raised .brand-home {
  --stock: #faf7f1;
}
.night .top .brand-home {
  --accent: #ff6539;
  --stock: #141312;
  color: #f4eee2;
}
.night .top.raised .brand-home {
  --stock: #1f1b18;
}
.brand-home :deep(.type) {
  width: 100%;
  pointer-events: none;
}
.brand-home :deep(.film-wheel),
.brand-home :deep(.letter-key) {
  transform-box: view-box;
  transform-origin: 0 0;
}
.top .bar .brand-home:active {
  transform: translateY(1px);
}
.quiet .top .bar .brand-home:active {
  transform: none;
  --accent: #ad3918;
}
@media (prefers-reduced-motion: no-preference) and (hover: hover) {
  html:not(.quiet) .brand-home:not(.engaged):hover :deep(.engraving) {
    animation: click-stop 0.55s cubic-bezier(0.23, 0.75, 0.19, 1.28);
  }
  html:not(.quiet) .brand-home:not(.engaged):hover :deep(.pupil) {
    animation: blink 0.42s ease-in-out;
  }
}
@keyframes click-stop {
  from {
    transform: rotate(0);
  }
  to {
    transform: rotate(360deg);
  }
}
@keyframes blink {
  0%,
  100% {
    transform: translateY(-1px);
  }
  45% {
    transform: translateY(-1px) scaleY(0.08);
  }
}
@media (max-width: 1100px) {
  .top .bar .brand-home {
    width: 148px;
  }
}
@media (min-width: 721px) and (max-width: 920px) {
  .top .bar .brand-home {
    width: clamp(94px, 13.5vw, 128px);
  }
}
@media (max-width: 720px) {
  .top .bar .brand-home {
    width: clamp(118px, 35vw, 164px);
  }
}
@media (max-width: 385px) {
  .top .bar .brand-home {
    width: 33vw;
  }
}
@media (max-width: 420px) {
  .top .bar:has(.mail-icon) .brand-home {
    width: 28vw;
  }
}
</style>
