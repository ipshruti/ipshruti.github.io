// Footprints across fresh snow to a cottage with a lit window: someone has
// walked this way before, and the steps are still there to follow.
import { clamp01, css, dab, fbm, grain, mix, paintField, prepare, type RGB } from '../engine';
import { sky, skyAngle } from '../nature';

const SEED = 5.3;
const skyAt = sky(
  {
    top: [150, 170, 214], mid: [222, 178, 196], low: [250, 206, 172],
    glow: [255, 224, 170], sun: [255, 244, 214],
    cloudShade: [146, 142, 190], cloudDeep: [116, 120, 178], cloudLit: [252, 214, 200],
  },
  { sunU: 0.24, sunV: 0.5, cloudV: 0.18, cloudW: 0.14, seed: SEED, glowR: 0.55 },
);

const woods = (u: number) => 0.5 - 0.05 * Math.sin(u * 4 + 2) - 0.07 * fbm(u * 16, 4);
const snow = (u: number) => 0.6 - 0.045 * Math.sin(u * 3.6 + 0.4) - 0.015 * fbm(u * 5, 7);

const LIT: RGB = [252, 238, 232];
const SHADE: RGB = [164, 174, 216];
const HOUSE_U = 0.8;

export default function paint(canvas: HTMLCanvasElement) {
  const box = prepare(canvas);
  if (!box) return;
  const { ctx, w, h, k } = box;
  const aspect = w / h;

  const r = paintField(ctx, w, h, (u, v) => {
    const s = snow(u);
    if (v > s) {
      const drift = clamp01(0.25 + (v - s) * 1.1 + 0.35 * (fbm(u * 5, v * 9 + 3) - 0.5));
      return { c: mix(LIT, SHADE, drift), angle: Math.sin(u * 3.6 + 0.4) * 0.15, zone: 'snow' };
    }
    const t = woods(u);
    if (v > t) return { c: mix([104, 112, 160], [70, 80, 128], clamp01((v - t) * 8)), angle: Math.PI / 2, zone: 'wood' };
    return { c: skyAt(u, v, aspect), angle: skyAngle(u, v, aspect, SEED), zone: 'sky' };
  }, { seed: 31, k });

  // The cottage, sitting on the snow line.
  const hx = w * HOUSE_U, base = h * (snow(HOUSE_U) + 0.04), hw = h * 0.27, hh = h * 0.17;
  ctx.fillStyle = 'rgb(92,66,82)';
  ctx.fillRect(hx - hw / 2, base - hh, hw, hh);
  for (let j = 0; j < 220; j++)
    dab(ctx, hx + (r() - 0.5) * hw, base - r() * hh, (4 + r() * 5) * k, (r() - 0.5) * 0.2, 2 * k, css([104, 74, 88], (r() - 0.5) * 36, 0.8));
  // Snow on the roof.
  for (let j = 0; j < 420; j++) {
    const t = r(), half = (hw * 0.62) * t;
    const x = (r() * 2 - 1) * half;
    dab(ctx, hx + x, base - hh - h * 0.13 * (1 - t), (5 + r() * 5) * k, x < 0 ? -0.6 : 0.6, 2.6 * k, css(mix(LIT, SHADE, x < 0 ? 0.1 : 0.55), (r() - 0.5) * 14, 0.95));
  }
  // Lit window and its glow.
  const wx = hx - hw * 0.16, wy = base - hh * 0.55, ws = h * 0.055;
  const g = ctx.createRadialGradient(wx, wy, 0, wx, wy, h * 0.24);
  g.addColorStop(0, 'rgba(255,214,130,0.75)');
  g.addColorStop(1, 'rgba(255,206,120,0)');
  ctx.fillStyle = g;
  ctx.fillRect(wx - h * 0.24, wy - h * 0.24, h * 0.48, h * 0.48);
  ctx.fillStyle = 'rgb(255,226,146)';
  ctx.fillRect(wx - ws / 2, wy - ws / 2, ws, ws);
  dab(ctx, wx, wy, ws, 0, 1.3 * k, 'rgba(92,60,66,0.9)');
  dab(ctx, wx, wy, ws, Math.PI / 2, 1.3 * k, 'rgba(92,60,66,0.9)');
  ctx.fillStyle = 'rgb(62,44,62)';
  ctx.fillRect(hx + hw * 0.14, base - hh * 0.68, hw * 0.17, hh * 0.68);

  // The trail: left, right, left, right, smaller as it nears the door.
  const at = (t: number) => ({
    x: w * (0.1 + (HOUSE_U + 0.03 - 0.1) * t) + Math.sin(t * 6) * h * 0.12 * (1 - t),
    y: h * 0.95 + (base + h * 0.02 - h * 0.95) * t ** 0.8,
  });
  const steps = 30;
  for (let i = 0; i < steps; i++) {
    const t = i / (steps - 1), p = at(t), q = at(Math.min(1, t + 0.01)), o = at(Math.max(0, t - 0.01));
    const a = Math.atan2(q.y - o.y, q.x - o.x), size = h * (0.046 - 0.03 * t), side = (i % 2 ? 1 : -1) * size * 0.55;
    const x = p.x - Math.sin(a) * side, y = p.y + Math.cos(a) * side;
    dab(ctx, x, y + size * 0.12, size * 1.25, a, size * 0.5, 'rgba(255,248,244,0.8)');
    dab(ctx, x, y, size * 1.1, a, size * 0.42, 'rgba(98,106,164,0.9)');
  }
  grain(ctx, w, h, r);
}
