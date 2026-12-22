import { BufferAttribute, Matrix4, Vector3, EdgesGeometry, WireframeGeometry } from "../vendor/three.js";
function makeSoftwareRenderer() {
  const domElement = document.createElement("canvas"),
    ctx = domElement.getContext("2d", { alpha: false });
  if (!ctx) throw Error("Canvas 2D недоступен");
  const edges = new WeakMap(),
    clip = new Matrix4(),
    center = new Vector3(),
    worldCenter = new Vector3();
  let ratio = 1,
    w = 0,
    h = 0;
  function shape(v) {
    let x = edges.get(v);
    if (!x) {
      if (v.type === "TubeGeometry") {
        // Draw a continuous centreline instead of clipping the mesh wireframe.
        const { path, tubularSegments } = v.parameters;
        const samples = path.getSpacedPoints(tubularSegments);
        const coords = [];
        for (let i = 1; i < samples.length; i++)
          coords.push(...samples[i - 1].toArray(), ...samples[i].toArray());
        x = new BufferAttribute(new Float32Array(coords), 3);
        edges.set(v, x);
        return x;
      }
      const strong = new EdgesGeometry(v, v.type === "CylinderGeometry" ? 1 : 23);
      let points = strong.getAttribute("position");
      if (!points.count) {
        const wire = new WireframeGeometry(v);
        points = wire.getAttribute("position");
        wire.dispose();
      }
      strong.dispose();
      x = points;
      edges.set(v, x);
    }
    return x;
  }
  function homogeneous(x, y, z, simulation, out) {
    const a = simulation.elements;
    out[0] = a[0] * x + a[4] * y + a[8] * z + a[12];
    out[1] = a[1] * x + a[5] * y + a[9] * z + a[13];
    out[2] = a[2] * x + a[6] * y + a[10] * z + a[14];
    out[3] = a[3] * x + a[7] * y + a[11] * z + a[15];
    return out;
  }
  const clipA = new Float64Array(4),
    clipB = new Float64Array(4),
    scratch = new Float64Array(4);
  function point(x, y, z, simulation) {
    const c = homogeneous(x, y, z, simulation, scratch),
      d = c[3];
    if (d <= 0 || Math.abs(c[2]) > d || !Number.isFinite(c[0] + c[1] + d)) return null;
    return [((c[0] / d + 1) * w) / 2, ((1 - c[1] / d) * h) / 2, d];
  }
  function strokeSegment(p, i, simulation) {
    const a = homogeneous(p.getX(i), p.getY(i), p.getZ(i), simulation, clipA);
    const j = i + 1,
      b = homogeneous(p.getX(j), p.getY(j), p.getZ(j), simulation, clipB);
    if (!a.every(Number.isFinite) || !b.every(Number.isFinite)) return;
    let start = 0,
      end = 1;
    for (let k = 0; k < 3; k++)
      for (let sign2 = -1; sign2 <= 1; sign2 += 2) {
        const u = a[3] + sign2 * a[k],
          v = b[3] + sign2 * b[k];
        if (u < 0 && v < 0) return;
        if (u < 0) start = Math.max(start, u / (u - v));
        else if (v < 0) end = Math.min(end, u / (u - v));
        if (start > end) return;
      }
    function draw(time, first) {
      const depth = a[3] + (b[3] - a[3]) * time;
      if (depth <= 0) return;
      const x = (a[0] + (b[0] - a[0]) * time) / depth,
        y = (a[1] + (b[1] - a[1]) * time) / depth;
      const sx = Math.max(0, Math.min(w, ((x + 1) * w) / 2)),
        sy = Math.max(0, Math.min(h, ((1 - y) * h) / 2));
      if (first) ctx.moveTo(sx, sy);
      else ctx.lineTo(sx, sy);
    }
    draw(start, true);
    draw(end, false);
  }
  function tintBox(geo, simulation, opacity) {
    const { width, height, depth } = geo.parameters;
    const corners = [];
    for (const x of [-width / 2, width / 2])
      for (const y of [-height / 2, height / 2])
        for (const z of [-depth / 2, depth / 2]) {
          const p = point(x, y, z, simulation);
          if (!p) return;
          corners.push(p);
        }
    corners.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    function half(seq) {
      const out = [];
      for (const p of seq) {
        while (out.length > 1) {
          const a = out.at(-2),
            b = out.at(-1);
          if ((b[0] - a[0]) * (p[1] - a[1]) > (b[1] - a[1]) * (p[0] - a[0])) break;
          out.pop();
        }
        out.push(p);
      }
      return out.slice(0, -1);
    }
    const hull = [...half(corners), ...half(corners.reverse())];
    if (hull.length < 3) return;
    ctx.globalAlpha = opacity;
    ctx.beginPath();
    for (const [i, p] of hull.entries()) {
      if (i) ctx.lineTo(p[0], p[1]);
      else ctx.moveTo(p[0], p[1]);
    }
    ctx.fill();
  }
  return {
    domElement,
    isSoftware: true,
    setPixelRatio(v) {
      ratio = Math.min(v, 1.5);
      if (w && h) this.setSize(w, h);
    },
    getSize(v) {
      return v.set(w, h);
    },
    setSize(x, y) {
      w = x;
      h = y;
      domElement.width = Math.max(1, Math.round(w * ratio));
      domElement.height = Math.max(1, Math.round(h * ratio));
    },
    render(scene, camera) {
      if (!w || !h) return;
      scene.updateMatrixWorld();
      camera.updateMatrixWorld();
      clip.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      ctx.globalAlpha = 1;
      if (scene.background?.image) ctx.drawImage(scene.background.image, 0, 0, w, h);
      else {
        ctx.fillStyle = scene.background?.getStyle?.() ?? "#253a46";
        ctx.fillRect(0, 0, w, h);
      }
      const items = [];
      scene.traverseVisible((obj) => {
        if (!obj.isMesh && !obj.isLine && !obj.isSprite) return;
        const mat = Array.isArray(obj.material) ? obj.material.find((m3) => m3.visible) : obj.material;
        if (!mat?.visible) return;
        worldCenter.setFromMatrixPosition(obj.matrixWorld).applyMatrix4(camera.matrixWorldInverse);
        items.push([obj, mat, -worldCenter.z]);
      });
      items.sort(
        (a, b) =>
          (a[1].depthTest === false) - (b[1].depthTest === false) ||
          a[0].renderOrder - b[0].renderOrder ||
          b[2] - a[2],
      );
      const simulation = new Matrix4(),
        mv = new Matrix4();
      for (const [obj, mat] of items) {
        const opacity = mat.opacity ?? 1;
        if (opacity <= 0) continue;
        ctx.globalAlpha = obj.userData.floorGrid ? 0.12 : Math.max(0.24, Math.min(1, opacity));
        ctx.strokeStyle = ctx.fillStyle = mat.color?.getStyle?.() ?? "#cbdbe2";
        simulation.multiplyMatrices(clip, obj.matrixWorld);
        if (obj.isSprite) {
          const pos2 = point(0, 0, 0, simulation),
            image = mat.map?.image;
          if (pos2 && image?.width) {
            const width = obj.userData.labelWidth ?? Math.min(80, w * 0.17);
            const height = (width * image.height) / image.width;
            ctx.drawImage(image, pos2[0] - width / 2, pos2[1] - height / 2, width, height);
          }
          continue;
        }
        const geo = obj.geometry,
          p = geo?.getAttribute("position");
        if (!p) continue;
        if (obj.isMesh && obj.userData.softwareTint && geo.type === "BoxGeometry") {
          tintBox(geo, simulation, opacity);
          continue;
        }
        if (obj.isMesh && /SphereGeometry|IcosahedronGeometry/.test(geo.type)) {
          if (!geo.boundingSphere) geo.computeBoundingSphere();
          center.copy(geo.boundingSphere.center);
          const a = mv.multiplyMatrices(camera.matrixWorldInverse, obj.matrixWorld).elements,
            pr = camera.projectionMatrix.elements;
          const c = center.applyMatrix4(mv),
            depth = -c.z,
            r = geo.boundingSphere.radius;
          const rz = Math.hypot(a[2], a[6], a[10]) * r;
          if (depth + rz < camera.near || depth - rz > camera.far) continue;
          const z = Math.min(camera.far, Math.max(camera.near, depth)),
            div = camera.isPerspectiveCamera ? z : 1;
          const cap = Math.abs(z - depth),
            fraction2 = cap && rz ? Math.sqrt(Math.max(0, 1 - (cap / rz) ** 2)) : 1;
          const sx = (Math.hypot(a[0], a[4], a[8]) * Math.abs(pr[0]) * w) / (2 * div);
          const sy = (Math.hypot(a[1], a[5], a[9]) * Math.abs(pr[5]) * h) / (2 * div);
          const radius = Math.max(2, Math.min(Math.max(w, h), Math.max(sx, sy) * r * fraction2));
          const x = ((1 + (pr[0] * c.x - pr[8] * z + pr[12]) / div) * w) / 2,
            y = ((1 - (pr[5] * c.y - pr[9] * z + pr[13]) / div) * h) / 2;
          if (x + radius >= 0 && x - radius <= w && y + radius >= 0 && y - radius <= h) {
            ctx.beginPath();
            if (radius > 3) {
              const shade = ctx.createRadialGradient(
                x - 0.32 * radius,
                y - 0.45 * radius,
                0,
                x,
                y,
                radius,
              );
              shade.addColorStop(0, "#eefcff");
              shade.addColorStop(0.32, ctx.fillStyle);
              shade.addColorStop(1, mat.color.clone().multiplyScalar(0.33).getStyle());
              ctx.fillStyle = shade;
            }
            ctx.arc(x, y, radius, 0, 2 * Math.PI);
            ctx.fill();
          }
          continue;
        }
        const points = obj.isMesh ? shape(geo) : p;
        const byPairs = obj.isMesh || obj.isLineSegments,
          limit = byPairs ? points.count - 1 : Math.min(points.count, geo.drawRange.count) - 1;
        ctx.lineWidth = geo.type === "TubeGeometry" ? 3 : obj.isMesh ? 1.35 : 1;
        ctx.beginPath();
        for (let i = 0; i < limit; i += byPairs ? 2 : 1) {
          strokeSegment(points, i, simulation);
        }
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    },
  };
}
export { makeSoftwareRenderer };
