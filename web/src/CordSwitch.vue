<script setup lang="ts">
import { computed } from "vue";
import { ArrowDown, Check } from "lucide-vue-next";
import { usePullSpring } from "./usePullSpring";
const props = defineProps<{ lit: boolean }>();
const emit = defineEmits<{ switch: [] }>();
const { x, y, held, armed, tension, down, move, release, click } = usePullSpring(() => emit("switch"));
const label = computed(() =>
  armed.value ? "松手" : held.value ? "下拉" : props.lit ? "拉绳关灯" : "拉绳开灯",
);
</script>
<template>
  <button
    type="button"
    class="cord-switch"
    :class="{ held, armed }"
    :style="{ '--travel': y + 'px', '--swing': x + 'px', '--tension': tension }"
    :aria-label="lit ? '拉绳关灯，切回白天' : '拉绳开灯，进入暗房'"
    :aria-pressed="lit"
    @pointerdown.stop="down"
    @pointermove.stop="move"
    @pointerup.stop="release($event)"
    @pointercancel="release($event, true)"
    @lostpointercapture="release($event, true)"
    @click.stop="click"
    @keydown.stop
  >
    <svg class="braid" aria-hidden="true" width="48" height="100%">
      <g stroke-linecap="round">
        <line x1="24" y1="1" :x2="24 + x" y2="100%" stroke="#43260d" stroke-width="4.2" />
        <line x1="23.6" y1="2" :x2="23.6 + x" y2="100%" stroke="#bd8444" stroke-width="3.1" />
        <line
          x1="23.4"
          y1="1"
          :x2="23.4 + x"
          y2="100%"
          stroke="#ffedb5"
          stroke-width="2.4"
          stroke-dasharray="1.4 3.4"
        />
      </g>
    </svg>
    <span class="eyelet"></span>
    <span class="bead"><i></i></span>
    <span class="cue" aria-hidden="true">
      <component :is="armed ? Check : ArrowDown" :size="13" :stroke-width="2.7" />{{ label }}
    </span>
  </button>
</template>
<style scoped>
.cord-switch,
.cord-switch:active:not(:disabled) {
  --drop: clamp(36px, 10cqw, 74px);
  --size: clamp(21px, 4cqw, 28px);
  display: block;
  position: absolute;
  z-index: 4;
  width: 48px;
  height: calc(var(--drop) + var(--travel) + 26px);
  padding: 0;
  border: 0;
  background: none;
  transform: translateX(-50%);
  touch-action: none;
  cursor: grab;
  user-select: none;
  -webkit-tap-highlight-color: transparent;
  -webkit-touch-callout: none;
  outline: 0;
}
.cord-switch.held {
  cursor: grabbing;
}
.cord-switch > * {
  pointer-events: none;
}
.braid {
  position: absolute;
  inset: 0 0 auto;
  height: calc(100% - 26px);
  overflow: visible;
  filter: drop-shadow(1px 2px 1px #30190344);
}
.eyelet,
.bead:before {
  position: absolute;
  left: 50%;
  transform: translateX(-50%);
  width: 9px;
  border-radius: 2px;
  background: linear-gradient(90deg, #633d19, #ffdf92 32%, #b6823e 65%, #442f17);
  box-shadow:
    inset 0 -1px 0 #422714,
    0 1px 2px #26170455;
}
.eyelet {
  top: -3px;
  height: 7px;
}
.bead {
  position: absolute;
  left: calc(50% + var(--swing));
  bottom: 26px;
  transform: translate(-50%, 50%);
  width: var(--size);
  height: var(--size);
  border-radius: 50%;
  background: radial-gradient(circle at 34% 22%, #ffbe6f, #f86c29 32%, #d63b0b 60%, #862007 87%);
  box-shadow:
    inset 1px 2px 2px #fff2ba99,
    inset 0 -2px 2px #60140077,
    0 4px 5px #240a0052,
    0 0 0 4px #fff4d952;
}
.bead:before {
  content: "";
  top: -6px;
  height: 7px;
  width: 10px;
}
.bead:after {
  content: "";
  position: absolute;
  inset: 14% 47% 69% 23%;
  border-radius: 50%;
  background: #fff7cfaa;
  transform: rotate(-30deg);
}
.bead i {
  position: absolute;
  inset: -7px;
  border-radius: 50%;
  border: 2px solid transparent;
}
.cord-switch:focus-visible .bead i,
.cord-switch:hover .bead i,
.held .bead i {
  border-color: #ffe7b9;
  box-shadow: 0 0 0 1px #53281366;
}
.held .bead i {
  background: conic-gradient(#ff6a31 calc(var(--tension) * 100%), #fff8dd50 0);
  mask: radial-gradient(circle, transparent 55%, #000 57%);
}
.cue {
  position: absolute;
  left: calc(50% + var(--size) * 0.68 + var(--swing));
  bottom: 26px;
  transform: translateY(50%);
  display: flex;
  align-items: center;
  gap: 3px;
  white-space: nowrap;
  padding: 5px 8px 5px 6px;
  background: #25221e;
  color: #fff4da;
  border-radius: 4px;
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0.025em;
  box-shadow: 0 2px 4px #32140120;
}
.cue svg {
  color: #ff8854;
}
.cord-switch[aria-pressed="true"]:not(.armed) .cue {
  background: #f7e9ce;
  color: #392615;
}
.cord-switch[aria-pressed="true"]:not(.armed) .cue svg {
  color: #ad3916;
}
.armed .cue {
  background: #b63d11;
  color: white;
}
.armed .cue svg {
  color: white;
}
.cue {
  pointer-events: auto;
}
@container (max-width:670px) {
  .cue {
    left: calc(50% + var(--swing));
    bottom: 6px;
    transform: translate(-50%, 100%);
    font-size: 11px;
    padding: 4px 6px;
  }
}
</style>
