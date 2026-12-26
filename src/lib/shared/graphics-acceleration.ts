type CanvasFactory = () => Pick<HTMLCanvasElement, "getContext">;

const strictWebGLContextOptions = { failIfMajorPerformanceCaveat: true } as const;

/** A WebGL check, because browsers don't expose whether hardware acceleration is on. */
export function isGraphicsAccelerationAvailable(
  createCanvas: CanvasFactory = () => document.createElement("canvas")
): boolean {
  try {
    if (createCanvas().getContext("webgl2", strictWebGLContextOptions)) return true;
    return !!createCanvas().getContext("webgl", strictWebGLContextOptions);
  } catch {
    return false;
  }
}
