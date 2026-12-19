<script setup lang="ts">
import { computed } from "vue";
import { photo, colors, objects, type Item } from "./api";
import { filmNote } from "./filmNotes";
import { useFilmTransport } from "./useFilmTransport";

const props = defineProps<{ items: Item[]; offset: number; reverse?: boolean }>();
const emit = defineEmits<{ detail: [Item] }>();
const {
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
} = useFilmTransport(props);
const reelId = computed(() => (props.reverse ? "B" : "A"));
const label = (i: number) => String(i + 1).padStart(2, "0") + reelId.value;
</script>
<template>
  <div
    ref="reel"
    class="roll"
    :class="{ reverse, dragging, inspecting: picked, focused }"
    role="group"
    :aria-label="'市集胶片 ' + reelId + ' 卷'"
    :aria-describedby="'instructions-' + reelId"
    @pointerenter="hover"
    @pointerleave="$event.pointerType === 'mouse' && leave()"
    @wheel="wheel"
  >
    <span class="assist" :id="'instructions-' + reelId"
      >左右拖动浏览，长按阅读批注，点击打开商品。键盘可用左右方向键选片，回车查看详情。</span
    >
    <div class="gate">
      <div
        class="roll-track"
        ref="track"
        @pointerdown="down"
        @pointermove="move"
        @pointerup="up($event)"
        @pointercancel="up($event, true)"
        @lostpointercapture="up($event, true)"
        @contextmenu.prevent
        @focusout="blur"
      >
        <template v-for="n in passes" :key="n">
          <button
            type="button"
            v-for="(p, i) in items"
            :key="p.id"
            :class="{ alternate: i % 2 === 1, lit: active === (n - 1) * items.length + i }"
            :tabindex="n === 1 && i === 0 ? 0 : -1"
            :aria-hidden="n > 1 ? true : undefined"
            :aria-label="label(i) + '，' + p.name + '。' + p.location + '，' + filmNote(p)"
            @click="canOpen($event) && emit('detail', p)"
            @focus="focus($event, i)"
            @keydown="navigate($event, i)"
          >
            <span class="edge" aria-hidden="true"
              ><b>{{ label(i) }}</b
              ><i></i
            ></span>
            <span class="print-area" :style="{ backgroundColor: colors[p.image] || '#ebe4df' }">
              <img
                :src="photo(p.image)"
                loading="lazy"
                draggable="false"
                :class="{ real: !objects.includes(p.image) }"
                alt=""
              />
              <span class="corners" aria-hidden="true"></span>
            </span>
            <span class="edge lower" aria-hidden="true"><i></i></span>
          </button>
        </template>
      </div>
    </div>
    <Transition name="note">
      <div
        class="film-note"
        v-if="picked"
        :key="picked.id"
        :style="{ '--x': noteX + 'px' }"
        aria-hidden="true"
      >
        <span class="annotation">
          <span class="pinmark"></span>
          <span class="hand">{{ picked.location }}<i>·</i>{{ filmNote(picked) }}</span>
          <svg viewBox="0 0 76 6" preserveAspectRatio="none">
            <path class="pen-stroke" pathLength="100" d="M1 4.5 Q35 .5 73.5 1.9 Q75 2 73.4 2.3 L56 4.6" />
          </svg>
        </span>
      </div>
    </Transition>
  </div>
</template>
<style scoped>
.roll {
  --strip: #252421;
  --rim: 17px;
  --frame-w: clamp(124px, 12.2vw, 190px);
  --frame-h: clamp(90px, 8.75vw, 134px);
  --gutter: 9px;
  --hole: 7px;
  --tint: #ecdfc7;
  --note-deg: -2deg;
  position: relative;
  border-radius: 4px;
  margin-top: 12px;
  background-color: var(--strip);
  touch-action: pan-y pinch-zoom;
  user-select: none;
  -webkit-user-select: none;
  -webkit-touch-callout: none;
  -webkit-tap-highlight-color: transparent;
}
.roll.reverse {
  --strip: #302923;
  --rim: 15px;
  --frame-w: clamp(106px, 10.4vw, 162px);
  --frame-h: clamp(77px, 7.45vw, 114px);
  --gutter: 8px;
  --hole: 6px;
  --note-deg: 1.5deg;
  margin-top: 6px;
}
.roll.inspecting {
  z-index: 3;
}
.gate {
  position: relative;
  border-radius: inherit;
  overflow: hidden;
  overflow: clip;
  box-shadow:
    inset 0 1px #ffffff12,
    inset 0 -1px #140d0d6b;
}
.roll-track {
  position: relative;
  display: flex;
  gap: var(--gutter);
  width: max-content;
  transition: none;
  will-change: transform;
}
.roll-track button,
.roll-track button:active:not(:disabled) {
  display: flex;
  position: relative;
  flex: none;
  flex-direction: column;
  width: var(--frame-w);
  gap: 0;
  padding: 0;
  outline: none;
  transform: none;
  cursor: grab;
  touch-action: pan-y pinch-zoom;
}
.dragging .roll-track button {
  cursor: grabbing;
}
.print-area {
  display: block;
  position: relative;
  width: 100%;
  height: var(--frame-h);
  overflow: hidden;
  border-radius: 2px;
  isolation: isolate;
  transform-origin: top center;
  transition:
    transform 0.32s cubic-bezier(0.21, 0.8, 0.23, 1.22),
    box-shadow 0.25s;
}
.print-area img {
  width: 100%;
  height: 100%;
  object-fit: contain;
  transform: scale(1.36) rotate(-8deg);
  filter: saturate(0.84) drop-shadow(2px 7px 4px #32231343);
  transition:
    transform 0.46s cubic-bezier(0.18, 0.78, 0.26, 1),
    filter 0.35s;
}
.alternate .print-area img {
  transform: scale(1.18) rotate(6deg);
}
.print-area img.real {
  object-fit: cover;
  transform: none;
}
.print-area:after {
  content: "";
  position: absolute;
  inset: 0;
  background: #150f0a;
  opacity: 0;
  transition: opacity 0.28s;
}
.inspecting button:not(.lit) .print-area:after {
  opacity: 0.36;
}
.edge {
  display: flex;
  align-items: center;
  gap: 6px;
  height: var(--rim);
  width: calc(100% + var(--gutter));
  flex-shrink: 0;
  padding-inline: calc(var(--gutter) / 2);
  color: var(--tint);
}
.edge b {
  display: flex;
  align-items: center;
  gap: 4px;
  font: 700 10px/1 var(--typewriter);
  letter-spacing: 0.06em;
  color: #ffb575;
}
.edge b:before {
  content: "";
  border: solid transparent;
  border-width: 3px 0 3px 5px;
  border-left-color: currentColor;
}
.reverse .edge b:before {
  transform: rotate(180deg);
}
.edge i {
  flex: 1;
  height: var(--hole);
  background: var(--tint);
  mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 20 8' preserveAspectRatio='none'%3E%3Crect x='6' width='8' height='8' rx='1.3'/%3E%3C/svg%3E")
    left center / 16.666667% 100%;
  opacity: 0.9;
}
.edge.lower i {
  mask-size: 12.5% 100%;
}
.reverse .edge b {
  font-size: 9px;
}
.lit .edge b {
  color: #ff9353;
}
.lit .print-area {
  transform: translateY(-1.5px) scale(1.025);
  box-shadow:
    0 0 0 1.5px #fff2cf,
    0 0 15px #ffb64c93,
    0 4px 9px #1e150f91;
  z-index: 1;
}
.lit .print-area img {
  transform: scale(0.98);
  filter: saturate(1.08) brightness(1.06) drop-shadow(1px 7px 4px #41230d45);
}
.lit .print-area img.real {
  transform: scale(1.03);
}
.lit .corners {
  position: absolute;
  inset: 5px;
  background:
    linear-gradient(#db4917 0 0) top left/11px 2px,
    linear-gradient(#db4917 0 0) top left/2px 11px,
    linear-gradient(#db4917 0 0) top right/11px 2px,
    linear-gradient(#db4917 0 0) top right/2px 11px;
  background-repeat: no-repeat;
}
.focused .lit .print-area {
  outline: 2px solid #b93c0d;
  outline-offset: -3px;
}
.film-note {
  position: absolute;
  pointer-events: none;
  z-index: 4;
  top: calc(100% - var(--rim) - 10px);
  width: max-content;
  max-width: calc(100% - 8px);
  left: 0;
  right: 0;
  margin: auto;
  transform: translateX(clamp(calc(50% - 50cqw + 5px), calc(var(--x) - 50cqw), calc(50cqw - 50% - 5px)));
  filter: drop-shadow(1px 3px 2px #170f0850);
}
.annotation {
  display: flex;
  align-items: center;
  gap: 9px;
  padding: 8px 17px 9px;
  transform: rotate(var(--note-deg));
  color: #291f17;
  background: linear-gradient(#fff3cfdd, #ffedc2f5), url("/paper.svg");
  clip-path: polygon(
    0 0,
    100% 0,
    99% 12%,
    100% 24%,
    98.9% 35%,
    100% 51%,
    99% 66%,
    100% 82%,
    99% 95%,
    100% 100%,
    0.4% 100%,
    1% 87%,
    0 73%,
    1% 59%,
    0 44%,
    1% 27%
  );
}
.pinmark {
  width: 7px;
  height: 7px;
  flex: none;
  border-radius: 50%;
  background: #e45521;
}
.hand {
  font:
    600 15px/1.22 KaiTi,
    STKaiti,
    "Kaiti SC",
    FangSong,
    "Microsoft YaHei",
    serif;
  letter-spacing: 0.025em;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}
.hand i {
  margin: 0 0.17em;
  font-style: normal;
  color: #c2421c;
}
.annotation svg {
  position: absolute;
  bottom: 4px;
  right: 9%;
  width: 38%;
  height: 6px;
  fill: none;
  stroke: #e85b2d;
  stroke-linecap: round;
  stroke-width: 1.45;
}
@media (prefers-reduced-motion: no-preference) {
  html:not(.quiet) .annotation {
    animation: stick 0.24s cubic-bezier(0.22, 0.75, 0.26, 1.16) both;
  }
  html:not(.quiet) .pen-stroke {
    stroke-dasharray: 100 110;
    animation: underline 0.52s linear 0.115s both;
  }
}
/* The tip reaches the bend about four fifths of the way along this single path. */
@keyframes underline {
  0% {
    stroke-dashoffset: 102;
    stroke-width: 0.8;
    animation-timing-function: cubic-bezier(0.35, 0.05, 0.42, 1);
  }
  68% {
    stroke-dashoffset: 20;
    stroke-width: 1.6;
  }
  76% {
    stroke-dashoffset: 19;
    stroke-width: 1.7;
    animation-timing-function: cubic-bezier(0.2, 0.72, 0.45, 1);
  }
  100% {
    stroke-dashoffset: 0;
    stroke-width: 1.45;
  }
}
.note-leave-active {
  transition: opacity 0.12s;
}
.note-leave-to {
  opacity: 0;
}
@keyframes stick {
  from {
    opacity: 0;
    transform: translateY(-7px) rotate(-6deg) scale(0.96);
  }
  to {
    opacity: 1;
    transform: rotate(var(--note-deg));
  }
}
.assist {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
}
@media (max-width: 720px) {
  .roll {
    --frame-w: 112px;
    --frame-h: 80px;
    --rim: 13px;
    --gutter: 6px;
    --hole: 5px;
    margin-top: 8px;
  }
  .roll.reverse {
    --frame-w: 96px;
    --frame-h: 68px;
    --rim: 12px;
    --gutter: 5px;
    --hole: 4.5px;
    margin-top: 4px;
  }
  .edge b,
  .reverse .edge b {
    font-size: 8px;
    gap: 2px;
  }
  .edge {
    gap: 3px;
  }
  .hand {
    font-size: 14px;
    letter-spacing: 0;
  }
  .annotation {
    padding: 7px 12px 8px;
    gap: 6px;
  }
  .reverse .annotation {
    --note-deg: -1deg;
  }
  .film-note {
    top: calc(100% - var(--rim) - 5px);
  }
  .lit .print-area {
    transform: translateY(-1px) scale(1.016);
  }
}
@media (prefers-reduced-motion: reduce) {
  .roll *,
  .roll *:after {
    transition: none !important;
    animation: none !important;
  }
}
</style>
