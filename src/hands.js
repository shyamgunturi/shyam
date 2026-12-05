// Real hand tracking with Google MediaPipe HandLandmarker (21 landmarks per hand), loaded on demand.
// Runs fully in the browser (WebAssembly + GPU); video never leaves the device.
const VERSION = "0.10.14";
const CDN = `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${VERSION}`;
const MODEL = "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task";

export const BONES = [[0, 1], [1, 2], [2, 3], [3, 4], [0, 5], [5, 6], [6, 7], [7, 8], [5, 9], [9, 10], [10, 11], [11, 12],
  [9, 13], [13, 14], [14, 15], [15, 16], [13, 17], [0, 17], [17, 18], [18, 19], [19, 20]];

/** Pure: is the hand pinching? Thumb tip (4) to index tip (8), relative to palm size (0→9). */
export function pinchRatio(lm) {
  const d = (a, b) => Math.hypot(lm[a].x - lm[b].x, lm[a].y - lm[b].y);
  const palm = d(0, 9) || 1e-6;
  return d(4, 8) / palm;
}

/** Pure: count extended fingers (tip farther from wrist than its middle joint). */
export function extendedFingers(lm) {
  const d = (a) => Math.hypot(lm[a].x - lm[0].x, lm[a].y - lm[0].y);
  return [[8, 6], [12, 10], [16, 14], [20, 18]].filter(([tip, pip]) => d(tip) > d(pip) * 1.1).length;
}

export async function createHandTracker() {
  const { FilesetResolver, HandLandmarker } = await import(/* @vite-ignore */ `${CDN}/vision_bundle.mjs`);
  const fileset = await FilesetResolver.forVisionTasks(`${CDN}/wasm`);
  const make = (delegate) => HandLandmarker.createFromOptions(fileset, {
    baseOptions: { modelAssetPath: MODEL, delegate }, runningMode: "VIDEO", numHands: 1,
    minHandDetectionConfidence: 0.6, minTrackingConfidence: 0.5,
  });
  let lm;
  try { lm = await make("GPU"); } catch { lm = await make("CPU"); }
  let last = -1;
  return {
    detect(video, now) {
      if (video.readyState < 2 || now === last) return null;
      last = now;
      const res = lm.detectForVideo(video, now);
      return res.landmarks?.[0] ?? null;
    },
    close: () => lm.close(),
  };
}
