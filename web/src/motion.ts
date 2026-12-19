import { computed, ref, watch } from "vue";
const media = matchMedia("(prefers-reduced-motion: reduce)");
export const systemReduced = ref(media.matches);
const enabled = ref(localStorage.getItem("take-two-motion") !== "off");
export const motion = computed(() => enabled.value && !systemReduced.value);
watch(motion, (on) => document.documentElement.classList.toggle("quiet", !on), {
  immediate: true,
  flush: "sync",
});
media.addEventListener("change", () => {
  systemReduced.value = media.matches;
});
export function toggleMotion() {
  enabled.value = !enabled.value;
  localStorage.setItem("take-two-motion", enabled.value ? "on" : "off");
}
export function jump(id:string) {
  document.getElementById(id)?.scrollIntoView({behavior:motion.value?"smooth":"instant"});
}
