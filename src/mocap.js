// On-device motion capture. Frames are downscaled to 64×48, differenced against the previous frame,
// and the centroid of changed pixels becomes the motion point. Nothing is stored or sent anywhere.

/** Pure: centroid and energy of motion between two greyscale frames. Exported for tests. */
export function motionCentroid(prev, curr, w, h, threshold = 28) {
  let sx = 0, sy = 0, n = 0;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      if (Math.abs(curr[i] - prev[i]) > threshold) { sx += x; sy += y; n++; }
    }
  }
  const energy = n / (w * h);
  return n < 6 ? { x: null, y: null, energy } : { x: sx / n / (w - 1), y: sy / n / (h - 1), energy };
}

export function toGrey(rgba, out) {
  for (let i = 0, j = 0; i < rgba.length; i += 4, j++) out[j] = (rgba[i] * 77 + rgba[i + 1] * 150 + rgba[i + 2] * 29) >> 8;
  return out;
}

export class MotionCapture {
  constructor(video, preview, w = 64, h = 48) {
    Object.assign(this, { video, preview, w, h, stream: null, raf: 0, onMotion: null });
    this.work = document.createElement("canvas"); this.work.width = w; this.work.height = h;
    this.wctx = this.work.getContext("2d", { willReadFrequently: true });
    this.pctx = preview.getContext("2d");
    this.prev = new Uint8ClampedArray(w * h); this.curr = new Uint8ClampedArray(w * h);
    this.smooth = null;
  }
  async start() {
    if (!navigator.mediaDevices?.getUserMedia) throw Object.assign(new Error("No camera"), { name: "NotFoundError" });
    this.stream = await navigator.mediaDevices.getUserMedia({ video: { width: 320, height: 240, facingMode: "user" }, audio: false });
    this.video.srcObject = this.stream; await this.video.play();
    this.preview.hidden = false;
    let first = true;
    const loop = () => {
      this.wctx.drawImage(this.video, 0, 0, this.w, this.h);
      toGrey(this.wctx.getImageData(0, 0, this.w, this.h).data, this.curr);
      if (!first) {
        const m = motionCentroid(this.prev, this.curr, this.w, this.h);
        if (m.x !== null) {
          this.smooth = this.smooth ? { x: this.smooth.x * 0.6 + m.x * 0.4, y: this.smooth.y * 0.6 + m.y * 0.4 } : { x: m.x, y: m.y };
          this.onMotion?.({ ...this.smooth, energy: m.energy });
        }
        this.drawPreview(m);
      }
      first = false;
      [this.prev, this.curr] = [this.curr, this.prev];
      this.raf = requestAnimationFrame(loop);
    };
    this.raf = requestAnimationFrame(loop);
  }
  drawPreview(m) {
    const c = this.pctx, W = this.preview.width, H = this.preview.height;
    c.save(); c.translate(W, 0); c.scale(-1, 1); c.globalAlpha = 0.55; c.drawImage(this.video, 0, 0, W, H); c.restore();
    c.globalAlpha = 1; c.fillStyle = "rgba(7,8,12,0.35)"; c.fillRect(0, 0, W, H);
    if (this.smooth && m.x !== null) {
      const x = (1 - this.smooth.x) * W, y = this.smooth.y * H;
      c.strokeStyle = "#4ade80"; c.lineWidth = 2; c.beginPath(); c.arc(x, y, 10, 0, Math.PI * 2); c.stroke();
      c.beginPath(); c.moveTo(x - 16, y); c.lineTo(x + 16, y); c.moveTo(x, y - 16); c.lineTo(x, y + 16); c.stroke();
    }
    c.fillStyle = "#4ade80"; c.font = "10px monospace"; c.fillText("● MOCAP", 8, 14);
  }
  stop() {
    cancelAnimationFrame(this.raf);
    this.stream?.getTracks().forEach((t) => t.stop());
    this.stream = null; this.video.srcObject = null; this.preview.hidden = true; this.smooth = null;
  }
}
