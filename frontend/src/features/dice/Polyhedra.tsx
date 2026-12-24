import { useEffect, useRef } from "react";
import type { Roll } from "./rules";

type V = [number, number, number];
type Face = { normal: V; points: V[] };
const tau = Math.PI * 2;
const sub = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: V, b: V) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const mul = (a: V, n: number): V => [a[0] * n, a[1] * n, a[2] * n];
const cross = (a: V, b: V): V => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const unit = (v: V) => mul(v, 1 / (Math.hypot(...v) || 1));
const mean = (vs: V[]) =>
  mul(
    vs.reduce<V>((a, v) => sub(a, mul(v, -1)), [0, 0, 0]),
    1 / vs.length,
  );
const cache = new Map<number, Face[]>();

// Supporting planes of the convex hull, with coplanar vertices ordered around each normal.
function geometry(n: number) {
  const cached = cache.get(n);
  if (cached) return cached;
  const vs: V[] = [],
    signs = [-1, 1],
    phi = (1 + Math.sqrt(5)) / 2;
  for (const x of signs) {
    if (n === 8) vs.push([x, 0, 0], [0, x, 0], [0, 0, x]);
    for (const y of signs) {
      if (n === 4) vs.push([x, y, x * y]);
      if (n === 6 || n === 12) for (const z of signs) vs.push([x, y, z]);
      if (n === 12 || n === 20) {
        const a = n === 12 ? x / phi : x,
          b = y * phi;
        vs.push([0, a, b], [a, b, 0], [b, 0, a]);
      }
    }
  }
  if (n === 10) {
    const h = 1.14;
    vs.push([0, 0, h], [0, 0, -h]);
    for (let i = 0; i < 10; i++)
      vs.push([
        Math.cos((i * tau) / 10),
        Math.sin((i * tau) / 10),
        (-1) ** i * h * Math.tan(Math.PI / 10) ** 2,
      ]);
  }
  const radius = Math.max(...vs.map((v) => Math.hypot(...v)));
  const vertices = vs.map((v) => mul(v, 1 / radius));
  const faces: Face[] = [];
  for (let i = 0; i < vs.length; i++)
    for (let j = i + 1; j < vs.length; j++)
      for (let k = j + 1; k < vs.length; k++) {
        const v = vertices[i];
        let normal = unit(cross(sub(vertices[j], v), sub(vertices[k], v)));
        if (dot(normal, v) < 0) normal = mul(normal, -1);
        const d = dot(v, normal);
        if (
          d < 0.001 ||
          vertices.some((p) => dot(p, normal) > d + 0.0001) ||
          faces.some((f) => dot(f.normal, normal) > 0.99999)
        )
          continue;
        const points = vertices.filter((p) => Math.abs(dot(p, normal) - d) < 0.0001);
        const c = mean(points),
          x = unit(sub(points[0], c)),
          y = cross(normal, x);
        const angle = (p: V) => Math.atan2(dot(p, y), dot(p, x));
        faces.push({ normal, points: points.sort((a, b) => angle(a) - angle(b)) });
      }
  cache.set(n, faces);
  return faces;
}

function rotate([x, y, z]: V, a: number, b: number, c: number): V {
  const s = Math.sin,
    t = Math.cos;
  const v = y * t(a) - z * s(a),
    w = y * s(a) + z * t(a),
    u = x * t(b) + w * s(b);
  return [u * t(c) - v * s(c), u * s(c) + v * t(c), w * t(b) - x * s(b)];
}

function paint(
  ctx: CanvasRenderingContext2D,
  n: number,
  value: number,
  t: number,
  hue: number,
  seed: number,
  percentile: boolean,
  tens: boolean,
) {
  const mesh = geometry(n),
    target = mesh[(value + n - 1) % n];
  const z = target.normal,
    x = unit(sub(target.points[1], target.points[0])),
    y = cross(z, x);
  const spin = (1 - t) ** 1.65;
  const orient = (v: V) =>
    rotate(
      [dot(v, x), dot(v, y), dot(v, z)],
      spin * tau * (1.2 + (seed % 3) * 0.23),
      spin * tau * 1.45,
      spin * 4 * (seed % 2 ? 1 : -1),
    );
  const project = ([a, b, c]: V) => [(a * 4) / (4 - c), (b * 4) / (4 - c)];
  for (const [i, face] of mesh.entries()) {
    const normal = orient(face.normal),
      center = orient(mean(face.points));
    if (normal[2] * 4 <= dot(center, normal)) continue;
    const light = dot(normal, [-0.35, -0.62, 0.68]),
      l = 25 + light * 21;
    const pts = face.points.map((v) => project(orient(v)));
    ctx.beginPath();
    pts.forEach(([px, py], j) => (j ? ctx.lineTo(px, py) : ctx.moveTo(px, py)));
    ctx.closePath();
    const g = ctx.createLinearGradient(-0.5, -0.85, 0.45, 0.9);
    g.addColorStop(0, `hsl(${hue} 70% ${l + 20}%)`);
    g.addColorStop(0.55, `hsl(${hue} 62% ${l}%)`);
    g.addColorStop(1, `hsl(${hue} 66% ${l - 11}%)`);
    ctx.fillStyle = g;
    ctx.fill();
    ctx.lineWidth = 0.026;
    ctx.strokeStyle = "rgba(13,8,24,.9)";
    ctx.stroke();
    ctx.lineWidth = 0.011;
    ctx.strokeStyle = "rgba(255,224,158,.86)";
    ctx.stroke();
    if (normal[2] < 0.33) continue;
    const [cx, cy] = project(center);
    const edge = unit(sub(face.points[1], face.points[0])),
      ev = orient(edge),
      up = orient(cross(face.normal, edge));
    ctx.save();
    ctx.translate(cx, cy);
    ctx.transform(ev[0], ev[1], up[0], up[1], 0, 0);
    const size = n === 20 ? 0.36 : n === 10 ? 0.4 : n === 12 ? 0.46 : n === 8 ? 0.56 : 0.66;
    ctx.scale(size / 60, size / 60);
    ctx.font = "bold 60px Georgia";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#fffae6";
    ctx.shadowColor = "#080414";
    ctx.shadowBlur = 3;
    ctx.fillText(percentile ? String((i + 1) % 10) + (tens ? "0" : "") : String(i + 1), 0, 3);
    ctx.restore();
  }
}
export function Polyhedra({ roll, hue }: { roll: Roll; hue: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current,
      ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const dice =
      roll.sides === 100
        ? roll.values.flatMap((v) => [Math.floor((v % 100) / 10) || 10, v % 10 || 10])
        : roll.values;
    const cols = Math.min(6, dice.length),
      rows = Math.ceil(dice.length / cols);
    const size = Math.min(145, 299 / cols, 167 / rows);
    const start = performance.now(),
      reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let frame = 0;
    function draw(now: number) {
      if (!ctx) return;
      ctx.setTransform(3, 0, 0, 3, 0, 0);
      ctx.clearRect(0, 0, 340, 232);
      let moving = false;
      dice.forEach((value, i) => {
        const t = reduced ? 1 : Math.min(1, Math.max(0, (now - start - (i % 5) * 38) / 1120));
        if (t < 1) moving = true;
        const seed = roll.id + i;
        const bounce =
          t < 0.48
            ? 1 - (t / 0.48) ** 2
            : t < 0.78
              ? 0.31 * (1 - ((t - 0.63) / 0.15) ** 2)
              : 0.09 * (1 - ((t - 0.89) / 0.11) ** 2);
        const col = i % cols,
          row = Math.floor(i / cols);
        const x =
          170 +
          (col - (Math.min(cols, dice.length - row * cols) - 1) / 2) * size +
          (1 - t) ** 2 * (seed % 2 ? 1 : -1) * 115;
        const y = 124 + (row - (rows - 1) / 2) * size;
        const reveal =
          roll.kept === undefined
            ? 0
            : reduced
              ? 1
              : Math.min(1, Math.max(0, (now - start - 1160) / 230));
        if (roll.kept !== undefined && reveal < 1) moving = true;
        const kept = roll.kept === i;
        const r = size * (0.44 - (kept ? 0 : 0.09) * reveal);
        ctx.save();
        ctx.translate(x, y - (kept ? 6 : -5) * reveal);
        if (kept && reveal > 0) {
          const halo = ctx.createRadialGradient(0, 0, 24, 0, 0, 91);
          halo.addColorStop(0, "#fff6ce");
          halo.addColorStop(0.62, "#ffc356ba");
          halo.addColorStop(1, "#ffc35600");
          ctx.globalAlpha = reveal;
          ctx.fillStyle = halo;
          ctx.fillRect(-92, -92, 184, 184);
          ctx.strokeStyle = "#ffe19c";
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(0, 0, r + 8, 0, tau);
          ctx.stroke();
          ctx.globalAlpha = 1;
        } else if (!kept) ctx.globalAlpha = 1 - 0.62 * reveal;
        ctx.fillStyle = `rgba(0,0,0,${0.58 - 0.42 * bounce})`;
        ctx.beginPath();
        ctx.ellipse(0, r * 0.81, r * (0.86 + bounce * 0.22), r * 0.22, 0, 0, tau);
        ctx.fill();
        ctx.translate(0, -bounce * 86);
        ctx.scale(r, r);
        ctx.lineJoin = "round";
        paint(
          ctx,
          roll.sides === 100 ? 10 : roll.sides,
          value,
          t,
          hue,
          seed,
          roll.sides === 100,
          roll.sides === 100 && i % 2 === 0,
        );
        ctx.restore();
      });
      if (moving) frame = requestAnimationFrame(draw);
    }
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, [roll, hue]);
  return <canvas ref={ref} width={1020} height={696} aria-hidden="true" />;
}
