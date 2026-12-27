<script lang="ts">
  import { innerWidth } from "svelte/reactivity/window";

  const COLORS = ["#ff3b3b", "#ffc93b", "#3bdc6a", "#3b9dff", "#ff5fd2"];
  // One strand segment on a 24×11 pixel grid; each grid pixel renders 2×2 CSS px.
  const W = 24;
  const sag = Array.from({ length: W }, (_, x) => Math.round(3 * (1 - ((x - 11.5) / 11.5) ** 2)));
  const px = (cells: [number, number][]) => cells.map(([x, y]) => `M${x} ${y}h1v1h-1z`).join("");
  const wire = px(sag.map((y, x) => [x, y]));
  const twist = px(sag.flatMap((y, x) => (x % 3 === 1 ? [[x, y] as [number, number]] : [])));
  const socket = px([
    [12, 4],
    [12, 5]
  ]);
  const glass = px([
    [11, 6],
    [12, 6],
    [13, 6],
    [11, 7],
    [12, 7],
    [13, 7],
    [11, 8],
    [12, 8],
    [13, 8],
    [12, 9]
  ]);
  const shade = px([
    [13, 7],
    [13, 8],
    [12, 9]
  ]);
  const halo = px([
    [10, 6],
    [10, 7],
    [10, 8],
    [14, 6],
    [14, 7],
    [14, 8],
    [11, 9],
    [13, 9],
    [12, 10],
    [11, 5],
    [13, 5]
  ]);
  const bulbs = $derived(
    // Each segment is 48px wide.
    Array.from({ length: Math.ceil((innerWidth.current ?? 0) / 48) }, (_, i) => ({
      color: COLORS[i % COLORS.length],
      delay: `${((i * 0.73) % 3).toFixed(2)}s`,
      duration: `${2.2 + (i % 4) * 0.55}s`
    }))
  );

  let strip = $state<HTMLDivElement>();
  let mask = $state("");

  // The header buttons are translucent, so punch holes in the strand behind them instead of letting bulbs show through.
  $effect(() => {
    const header = document.querySelector("header");
    if (!strip || !header) return;
    const update = () => {
      const top = strip!.getBoundingClientRect().top;
      const holes = [...header.querySelectorAll("a, button")]
        .map((el) => el.getBoundingClientRect())
        .filter((r) => r.width && r.height)
        // Holes start below the wire (top 8px) so the strand stays continuous and only bulbs hide.
        .map((r) => `<rect x='${r.left - 3}' y='8' width='${r.width + 6}' height='${r.bottom - top - 5}'/>`);
      // A luminance mask rather than an evenodd clip-path, where overlapping holes would cancel each other out.
      const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='${window.innerWidth}' height='${strip!.offsetHeight}'><rect width='100%' height='100%' fill='white'/>${holes.join("")}</svg>`;
      mask = `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
    };
    const resize = new ResizeObserver(update);
    const observeAll = () => {
      resize.disconnect();
      resize.observe(header);
      header.querySelectorAll("a, button").forEach((el) => resize.observe(el));
      update();
    };
    const mutations = new MutationObserver(observeAll);
    mutations.observe(header, { childList: true, subtree: true });
    observeAll();
    return () => {
      resize.disconnect();
      mutations.disconnect();
    };
  });
</script>

<!-- Sits between the header's glass panel (z-30) and its content (z-35), so bulbs show only between the buttons. -->
<div
  bind:this={strip}
  style:mask-image={mask || undefined}
  style:mask-mode="luminance"
  style:mask-repeat="no-repeat"
  class="pointer-events-none fixed top-[env(safe-area-inset-top,0)] left-0 z-31 flex h-5.5 w-full overflow-hidden"
  aria-hidden="true">
  {#each bulbs as bulb, i (i)}
    <svg
      viewBox="0 0 {W} 11"
      shape-rendering="crispEdges"
      class="h-5.5 w-12 shrink-0"
      style:color={bulb.color}
      style:--delay={bulb.delay}
      style:--duration={bulb.duration}>
      <path class="halo" d={halo} />
      <path class="wire" d={wire} />
      <path class="twist" d={twist} />
      <path class="socket" d={socket} />
      <path class="glass" d={glass} />
      <path class="shade" d={shade} />
      <path class="shine" d="M11 6h1v1h-1z" />
      <path class="dim" d={glass} />
    </svg>
  {/each}
</div>

<style>
  .wire {
    fill: #1d3522;
  }

  .twist {
    fill: #3d6b45;
  }

  .socket {
    fill: #2b2b2b;
  }

  .glass {
    fill: currentColor;
  }

  .shade {
    fill: #000;
    opacity: 0.25;
  }

  .shine {
    fill: #fff;
    opacity: 0.7;
  }

  .halo {
    fill: currentColor;
    opacity: 0.35;
    animation: halo var(--duration) steps(1) var(--delay) infinite;
  }

  .dim {
    fill: #000;
    opacity: 0;
    animation: dim var(--duration) steps(1) var(--delay) infinite;
  }

  /* Hard on/off steps instead of fades, like a Minecraft redstone lamp. */
  @keyframes halo {
    0% {
      opacity: 0.35;
    }
    60% {
      opacity: 0;
    }
  }

  @keyframes dim {
    0% {
      opacity: 0;
    }
    60% {
      opacity: 0.45;
    }
  }

  :global([data-performance="true"]) :is(.halo, .dim) {
    animation: none;
  }

  @media (prefers-reduced-motion: reduce) {
    .halo,
    .dim {
      animation: none;
    }
  }
</style>
