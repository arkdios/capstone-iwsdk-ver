// stability-window.js
// Remembers the last second of the lab, so the judge can tell whether the ring is still and how
// much the scale reading moves (Unity's LabReading window). Pure: no engine imports.

/**
 * @param {number} seconds How long the window is (the judge's stableSeconds).
 */
export function createStabilityWindow(seconds = 1) {
  let samples = []; // { t, ringX, ringZ, forceN }, oldest first

  // Drops samples older than the window, keeping the newest one before it as the start point.
  function prune(now) {
    while (samples.length > 1 && now - samples[1].t >= seconds) samples.shift();
  }

  return {
    /** Adds one frame. `t` is in seconds and must grow. */
    push(t, ringX, ringZ, forceN) {
      samples.push({ t, ringX, ringZ, forceN });
      prune(t);
    },

    /**
     * @returns {{full: boolean, ringSpreadM: number, forceSpreadN: number}} `full` once the window
     *   covers `seconds`. The spreads are how far the ring wandered (box diagonal) and how much the
     *   reading moved (highest minus lowest) inside the window.
     */
    spread() {
      if (samples.length === 0) return { full: false, ringSpreadM: 0, forceSpreadN: 0 };
      const xs = samples.map((sample) => sample.ringX);
      const zs = samples.map((sample) => sample.ringZ);
      const forces = samples.map((sample) => sample.forceN);
      const span = (values) => Math.max(...values) - Math.min(...values);
      return {
        full: samples[samples.length - 1].t - samples[0].t >= seconds,
        ringSpreadM: Math.hypot(span(xs), span(zs)),
        forceSpreadN: span(forces),
      };
    },

    /** Forgets everything, for example after Reset parts. */
    clear() {
      samples = [];
    },
  };
}
