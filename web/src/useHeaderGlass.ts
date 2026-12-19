import { onMounted, onBeforeUnmount, ref } from "vue";
export function useHeaderGlass() {
  const raised = ref(window.scrollY > 0);
  const sync = () => {
    raised.value = window.scrollY > 0;
  };
  onMounted(() => {
    sync();
    window.addEventListener("scroll", sync, { passive: true });
    window.addEventListener("pageshow", sync);
  });
  onBeforeUnmount(() => {
    window.removeEventListener("scroll", sync);
    window.removeEventListener("pageshow", sync);
  });
  return raised;
}
