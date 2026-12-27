<script lang="ts">
  import { getPreferences } from "$ctx";
  import { onAnimationFrame } from "svelte";
  import { toast } from "svelte-sonner";

  const preferences = getPreferences();

  let frames = 0;
  let lastTime = performance.now();
  let lowSeconds = 0;
  let shownToast = $state(false);

  // Browsers slow or stop frames in a hidden tab.
  function reset() {
    frames = 0;
    lastTime = performance.now();
    lowSeconds = 0;
  }

  function measure(now: number) {
    frames++;
    const delta = now - lastTime;
    if (delta < 1000) return;

    // Rounded so a 23.976 Hz screen passes.
    lowSeconds = Math.round((frames * 1000) / delta) < 24 ? lowSeconds + 1 : 0;
    frames = 0;
    lastTime = now;
    if (lowSeconds >= 15) suggestPerformanceMode();
  }

  function suggestPerformanceMode() {
    toast.warning("Low Performance Detected", {
      id: "low-performance",
      description: "We've detected low performance on your device. Would you like to enable Performance Mode?",
      action: {
        label: "Enable",
        onClick: () => {
          preferences.performanceMode = true;
          toast.message("Performance Mode Enabled", {
            id: "performance-mode-enabled",
            description:
              "Please note that the performance detection is not 100% accurate and may not always reflect your device's capabilities, be your own judge. You can always disable performance mode in settings.",
            duration: 5000
          });
        }
      },
      duration: Number.POSITIVE_INFINITY
    });
    shownToast = true;
  }

  $effect(() => {
    if (!shownToast) onAnimationFrame(measure);
  });
</script>

<svelte:document onvisibilitychange={reset} />
