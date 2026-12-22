import {
  Group,
  BufferGeometry,
  BufferAttribute,
  DynamicDrawUsage,
  LineSegments,
  LineBasicMaterial,
} from "../vendor/three.js";
function rulerSegments(id, p, vals, { balls = [], startY, marker, pivot, maxRange } = {}) {
  const tape = (from2, to2, meters, scaleMeters, color = "#e6f4fb", tickSign = 1) => ({
    from: from2,
    to: to2,
    meters,
    scaleMeters,
    color,
    tickSign,
  });
  if (id === "free-fall" && balls.length === 2)
    return balls.map(({ x: x2, y: y2, z: z2 }, i) => {
      const side = i ? 1 : -1,
        lane = x2 + side * 0.5,
        depth = z2 + 0.2;
      return tape(
        pos(lane, startY, depth),
        pos(lane, y2, depth),
        Math.max(0, p.height - vals[i]),
        p.height,
        i ? "#ffbf8b" : "#9ae6ff",
        side,
      );
    });
  if (!marker) return [];
  const { x, y, z } = marker;
  if (id === "projectile") {
    const depth = z + 0.65;
    return [tape(pos(-2.6, 0.18, depth), pos(x, 0.18, depth), vals[1], maxRange)];
  }
  if (id === "incline") {
    const a = (p.angle * Math.PI) / 180,
      c = Math.cos(a),
      s = Math.sin(a);
    const traveled = (vals[0] * 3.54) / 3,
      depth = z + 0.95;
    return [tape(pos(x - c * traveled, y + s * traveled, depth), pos(x, y, depth), vals[0], 3)];
  }
  if (id === "pendulum" && pivot) {
    const depth = 0.35;
    return [tape(pos(pivot.x, pivot.y, pivot.z + depth), pos(x, y, z + depth), p.length, p.length)];
  }
  if (id === "spring") {
    const depth = z + 0.65,
      height = y + 0.74;
    return [tape(pos(1.22, height, depth), pos(x, height, depth), vals[0], 0.15)];
  }
  return [];
}
function rulerTickMeters(total, fullScale = total) {
  const magnitude = Math.abs(total);
  if (!(magnitude > nearZero) || !Number.isFinite(magnitude)) return [];
  const minStep = Math.max(magnitude, Math.abs(fullScale)) / 12,
    order = 10 ** Math.floor(Math.log10(minStep));
  const step = [1, 2, 5, 10].find((f) => f * order >= minStep - 1e-12) * order;
  if (!Number.isFinite(step) || step <= 0) return [];
  const ticks = [0];
  for (let i = 1; i < maxTicks && i * step < magnitude - nearZero; i++) ticks.push(i * step);
  ticks.push(magnitude);
  return ticks;
}
function tapeVertices({ from: from2, to: to2, meters, scaleMeters, tickSign }) {
  const dx = to2[0] - from2[0],
    dy = to2[1] - from2[1],
    dz = to2[2] - from2[2];
  const span = Math.hypot(dx, dy),
    total = Math.abs(meters),
    ticks = rulerTickMeters(total, scaleMeters);
  if (span < nearZero || ticks.length < 2) return [];
  const nx = (-dy / span) * tickSign,
    ny = (dx / span) * tickSign;
  const out = [...from2, ...to2];
  for (const [i, v] of ticks.entries()) {
    const fraction2 = v / total,
      x = from2[0] + dx * fraction2,
      y = from2[1] + dy * fraction2,
      z = from2[2] + dz * fraction2;
    const length = i === 0 || i === ticks.length - 1 ? 0.13 : i % 5 === 0 ? 0.092 : 0.059;
    out.push(x, y, z, x + nx * length, y + ny * length, z);
  }
  return out;
}
function makeRulers() {
  const group2 = new Group();
  group2.name = "measurement-rulers";
  group2.visible = false;
  const tapes = [0, 1].map((i) => {
    const geometry = new BufferGeometry(),
      buffer = new BufferAttribute(new Float32Array((maxTicks + 2) * 6), 3);
    buffer.setUsage(DynamicDrawUsage);
    geometry.setAttribute("position", buffer);
    geometry.setDrawRange(0, 0);
    const object = new LineSegments(geometry, new LineBasicMaterial({ color: "#e6f4fb" }));
    object.frustumCulled = false;
    object.name = i ? "measurement-tape-2" : "measurement-tape-1";
    group2.add(object);
    return { object, buffer };
  });
  return {
    group: group2,
    update(id, p, vals, coords, enabled) {
      const segments = enabled ? rulerSegments(id, p, vals, coords) : [];
      group2.visible = false;
      tapes.forEach(({ object, buffer }, i) => {
        const current2 = segments[i],
          values = current2 ? tapeVertices(current2) : [];
        object.visible = Boolean(values.length);
        if (!object.visible) return;
        group2.visible = true;
        const last2 = values.slice(-3);
        for (let j = 0; j < buffer.count; j++) {
          const k = j * 3;
          buffer.setXYZ(
            j,
            k < values.length ? values[k] : last2[0],
            k < values.length ? values[k + 1] : last2[1],
            k < values.length ? values[k + 2] : last2[2],
          );
        }
        buffer.needsUpdate = true;
        object.geometry.setDrawRange(0, values.length / 3);
        object.material.color.set(current2.color);
      });
    },
  };
}

const nearZero = 1e-8;
const maxTicks = 24;
const pos = (x, y, z) => [x, y, z];
export { makeRulers };
