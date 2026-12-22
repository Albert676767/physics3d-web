import {
  BufferAttribute,
  DynamicDrawUsage,
  Group,
  Mesh,
  CylinderGeometry,
  MeshBasicMaterial,
  ArrowHelper,
  Vector3,
  WebGLRenderer,
  Scene,
  Color,
  PerspectiveCamera,
  OrbitControls,
  DirectionalLight,
  HemisphereLight,
  MeshStandardMaterial,
  BoxGeometry,
  GridHelper,
  Line,
  BufferGeometry,
  LineBasicMaterial,
  SphereGeometry,
  Vector2,
  three_module_exports,
  MathUtils,
} from "../vendor/three.js";
import { makeSoftwareRenderer } from "./software-scene.js?v=studio5";
import { makeRulers } from "./ruler-scene.js?v=studio5";
import { extraScenes } from "./series-a.js?v=studio5";
import { advancedScenes } from "./series-b.js?v=studio5";

function motionVelocity(id, p, time, simulation) {
  if (!(time >= 0 && time < simulation.duration)) return null;
  const rad = Math.PI / 180;
  if (id === "projectile") {
    const angle = p.angle * rad,
      physicalTime = time * (simulation.plot?.timeScale ?? 1);
    return [p.speed * Math.cos(angle), p.speed * Math.sin(angle) - simulation.results.g * physicalTime];
  }
  if (id === "pendulum") {
    const phase = (2 * Math.PI * time) / simulation.results.period,
      theta = rad * p.angle * Math.cos(phase);
    const speed =
      ((-p.length * rad * p.angle * 2 * Math.PI) / simulation.results.period) * Math.sin(phase);
    return [speed * Math.cos(theta), speed * Math.sin(theta)];
  }
  if (id === "spring") {
    const phase = (2 * Math.PI * time * (simulation.plot?.timeScale ?? 1)) / simulation.results.period;
    return [((-0.15 * 2 * Math.PI) / simulation.results.period) * Math.sin(phase), 0];
  }
  return null;
}
function makeFreeFallGuides() {
  const guides = new Group();
  guides.name = "free-fall-guides";
  const impacts = ["#67d5f7", "#ffad68"].map((color, index) => {
    const trail = new Mesh(new CylinderGeometry(0.026, 0.026, 1, 8), new MeshBasicMaterial({ color }));
    trail.name = index ? "trace-orange" : "trace-blue";
    guides.add(trail);
    const velocity = new ArrowHelper(new Vector3(0, -1, 0), new Vector3(), 1, color, 0.16, 0.1);
    velocity.name = index ? "velocity-orange" : "velocity-blue";
    guides.add(velocity);
    return { trail, velocity };
  });
  return {
    group: guides,
    update(balls, model2, time, tools, startY) {
      const states = model2.bodiesAt(time);
      const maxSpeed = Math.max(model2.results.speedLight, model2.results.speedHeavy);
      impacts.forEach(({ trail, velocity }, i) => {
        const { x, y, z } = balls[i].position;
        const length = startY - y;
        trail.visible = Boolean(tools.trace && length > 1e-5);
        trail.position.set(x, (startY + y) / 2, z);
        trail.scale.y = Math.max(1e-4, length);
        const { speed, landed } = states[i];
        velocity.visible = Boolean(tools.vectors && !landed && speed > 1e-5);
        if (velocity.visible) {
          const len = (0.9 * speed) / maxSpeed;
          velocity.position.set(x + (i ? 0.35 : -0.35), y + len, z + 0.13);
          velocity.setLength(len, Math.min(0.16, len * 0.45), Math.min(0.1, len * 0.36));
        }
      });
    },
  };
}
// Unity uses metres. The scale reads the bottom of each sphere.
const radius = 0.2;
export function makeHeightStand() {
  const group = new Group();
  const bar = (w, h, d, y, color) => {
    const part = new Mesh(new BoxGeometry(w, h, d), new MeshBasicMaterial({ color }));
    part.position.set(0, y, 0);
    group.add(part);
    return part;
  };
  const pole = bar(0.044, 1, 0.044, 0.5, "#d6dbd3");
  pole.name = "height-pole";
  bar(0.38, 0.12, 0.35, 0.06, "#ff902e");
  const ticks = Array.from({ length: 21 }, (_, i) => {
    const tick = bar(i % 5 === 0 ? 0.43 : 0.18, 0.025, 0.025, i, "#d6dbd3");
    tick.name = "scale-tick";
    return tick;
  });
  const labels = ticks.map((_, i) => {
    if (typeof document === "undefined") return null;
    const canvas = document.createElement("canvas");
    canvas.width = 128;
    canvas.height = 48;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#eef7f7";
    ctx.font = "600 39px system-ui";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(i + " м", 64, 24);
    const map = new three_module_exports.CanvasTexture(canvas);
    map.colorSpace = three_module_exports.SRGBColorSpace;
    const label = new three_module_exports.Sprite(
      new three_module_exports.SpriteMaterial({ map, depthWrite: false, depthTest: false }),
    );
    label.userData.labelWidth = 36;
    label.renderOrder = 10;
    group.add(label);
    return label;
  });
  let height = 0;
  function update(meters) {
    if (height === meters) return false;
    height = meters;
    pole.scale.y = height + 0.16;
    pole.position.y = pole.scale.y / 2;
    ticks.forEach((tick, i) => (tick.visible = i <= height));
    return true;
  }
  function layout(camera, w, h) {
    camera.updateMatrixWorld();
    const pixels =
      (h * camera.projectionMatrix.elements[5]) /
      (2 * camera.position.distanceTo(new Vector3(0, height / 2, 0)));
    pole.scale.x = pole.scale.z = Math.max(1, 1.5 / (0.044 * pixels));
    let last = -Infinity;
    labels.forEach((label, i) => {
      const tick = ticks[i];
      tick.scale.y = Math.max(1, 1.25 / (0.025 * pixels));
      tick.scale.x = Math.max(1, (i % 5 === 0 ? 16 : 9) / (tick.geometry.parameters.width * pixels));
      const p = label.position.copy(tick.position).project(camera);
      const y = (p.y * h) / 2;
      label.visible =
        tick.visible &&
        (height <= 10 || i % 2 === 0) &&
        Math.abs(p.y) < 0.96 &&
        p.x < 0.76 &&
        p.x > -0.95 &&
        y - last >= 12;
      if (!label.visible) return;
      last = y;
      p.x += (2 * (pixels < 45 ? Math.max(31, pixels + 23) : Math.max(22, pixels * 0.22 + 15))) / w;
      p.unproject(camera);
      const unit = (2 * camera.position.distanceTo(p)) / (h * camera.projectionMatrix.elements[5]);
      label.scale.set(36 * unit, 13.5 * unit, 1);
    });
  }
  return {
    group,
    update,
    layout,
    get height() {
      return height;
    },
  };
}
function makeScene(host) {
  let renderer;
  try {
    renderer = new WebGLRenderer({ antialias: true, alpha: false });
  } catch {
    renderer = makeSoftwareRenderer();
  }
  renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1));
  host.append(renderer.domElement);
  const scene = new Scene();

  // Sample the radial studio backdrop once, using the LabGloss falloff.
  const background = document.createElement("canvas");
  background.width = background.height = 512;
  const ctx = background.getContext("2d");
  const glow = ctx.createRadialGradient(195, 215, 0, 195, 215, 331);
  for (let i = 0; i <= 16; i++) {
    const t = i / 16;
    glow.addColorStop(
      t,
      "rgb(" + [61 - 40 * t * t, 83 - 52 * t * t, 93 - 55 * t * t].map(Math.round).join(",") + ")",
    );
  }
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 512, 512);
  scene.background = new three_module_exports.CanvasTexture(background);
  scene.background.colorSpace = three_module_exports.SRGBColorSpace;

  const camera = new PerspectiveCamera(42, 1, 0.1, 100),
    ctrl = new OrbitControls(camera, renderer.domElement);
  ctrl.minDistance = 3;
  ctrl.maxDistance = 20;
  ctrl.maxPolarAngle = Math.PI * 0.5;
  ctrl.enablePan = false;
  const light = new DirectionalLight("#fff5e8", 3.15);
  light.position.set(-4, 7, 5);
  const rim = new DirectionalLight("#b5e5ff", 2.4);
  rim.position.set(4, 3, -4);
  scene.add(light, rim, new HemisphereLight("#c6edff", "#475364", 1.3));
  const geo = (g, color) => new Mesh(g, new MeshStandardMaterial({ color, roughness: 0.31 }));
  const platform = geo(new BoxGeometry(7, 0.13, 4.6), "#293942");
  platform.position.y = -0.09;
  const trim = new three_module_exports.LineSegments(
    new three_module_exports.EdgesGeometry(platform.geometry),
    new LineBasicMaterial({ color: "#829ca6", transparent: true, opacity: 0.65 }),
  );
  platform.add(trim);
  scene.add(platform);
  const grid = new GridHelper(6, 16, "#7395a4", "#4c6978");
  grid.position.y = 3e-3;
  grid.scale.z = 0.72;
  grid.material.transparent = true;
  grid.material.opacity = renderer.isSoftware ? 0.09 : 0.42;
  grid.userData.floorGrid = true;
  scene.add(grid);
  const fallGroup = new Group(),
    swingGroup = new Group(),
    other = new Group(),
    overlays = new Group();
  scene.add(fallGroup, swingGroup, other, overlays);
  const trail = new Line(
    new BufferGeometry(),
    new LineBasicMaterial({ color: "#67d5f7", transparent: true, opacity: 0.8 }),
  );
  const capacity = 130;
  const path = new BufferAttribute(new Float32Array(capacity * 3), 3).setUsage(DynamicDrawUsage);
  trail.geometry.setAttribute("position", path);
  trail.frustumCulled = false;
  overlays.add(trail);
  const rulers = makeRulers();
  overlays.add(rulers.group);
  const vector = new ArrowHelper(new Vector3(0, -1, 0), new Vector3(0, 2, 0), 1, "#ff912f", 0.2, 0.12);
  // A solid shaft remains legible even with the instrument ruler enabled.
  vector.line.visible = false;
  const shaft = new Mesh(
    new CylinderGeometry(0.024, 0.024, 1, 10),
    new MeshBasicMaterial({ color: "#ffb355" }),
  );
  vector.cone.material.color.set("#ffb355");
  for (const part of [shaft, vector.cone]) {
    part.material.transparent = true;
    part.material.depthWrite = false;
    part.material.depthTest = false;
    part.renderOrder = 8;
  }
  vector.add(shaft);
  overlays.add(vector);
  let updateOther,
    pointCount = 0,
    lastT = 0;
  function clearOther() {
    const materials = new Set(),
      geometries = new Set();
    other.traverse((x) => {
      if (x.geometry) geometries.add(x.geometry);
      for (const mat of Array.isArray(x.material) ? x.material : x.material ? [x.material] : [])
        materials.add(mat);
    });
    other.clear();
    other.userData = {};
    for (const g of geometries) g.dispose();
    for (const simulation of materials) {
      simulation.map?.dispose();
      simulation.dispose();
    }
  }
  const a = geo(new SphereGeometry(radius, 24, 16), "#18b5f5"),
    b = geo(new SphereGeometry(radius, 24, 16), "#ff892d");
  // Scale the visible spheres around their contact points on small screens.
  for (const ball of [a, b]) ball.geometry.translate(0, radius, 0);
  fallGroup.add(a, b);
  const stand = makeHeightStand();
  fallGroup.add(stand.group);
  const fallGuides = makeFreeFallGuides();
  fallGroup.add(fallGuides.group);
  const pole = geo(new CylinderGeometry(0.09, 0.09, 4.3), "#adcadb");
  pole.position.set(-2, 2.13, 0);
  swingGroup.add(pole);
  const foot = geo(new BoxGeometry(0.82, 0.14, 0.9), "#829aaa");
  foot.position.set(-2, 0.07, 0);
  swingGroup.add(foot);
  const beam = geo(new BoxGeometry(2.07, 0.1, 0.1), "#839faa");
  beam.position.set(-1, 4.24, 0);
  swingGroup.add(beam);
  const pivot = geo(new SphereGeometry(0.14, 16, 10), "#65dbbf");
  pivot.position.set(0, 4.2, 0);
  swingGroup.add(pivot);
  const arm = new Group();
  arm.position.y = 4.18;
  swingGroup.add(arm);
  const line = geo(new CylinderGeometry(0.018, 0.018, 1, 16), "#d0e7f3");
  arm.add(line);
  const weight = geo(new SphereGeometry(0.26, 24, 16), "#ff912f");
  arm.add(weight);
  const render = () => {
    const w = host.clientWidth,
      h = host.clientHeight;
    if (!w || !h) return;
    const size = renderer.getSize(new Vector2());
    if (size.x !== w || size.y !== h) {
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.zoom = Math.min(1, camera.aspect / 1.08);
      camera.updateProjectionMatrix();
    }
    if (fallGroup.visible && stand.height) {
      const half = Math.max(stand.height * 0.58 + 1.1, 3 / camera.aspect);
      camera.fov = MathUtils.radToDeg(2 * Math.atan(half / 32));
      camera.zoom = 1;
      camera.updateProjectionMatrix();
      const pixelsPerMeter =
        (h * camera.projectionMatrix.elements[5]) / (2 * camera.position.distanceTo(ctrl.target));
      for (const ball of [a, b]) ball.scale.setScalar(Math.max(1, 4.5 / (radius * pixelsPerMeter)));
      stand.layout(camera, w, h);
    }
    renderer.render(scene, camera);
  };
  let previous = "";
  function reset() {
    // Front views keep the two balls, charges and optical rays on the same scale.
    const circuits = ["capacitor", "ohm", "lc"].includes(previous);
    const front = [
      "free-fall",
      "coulomb",
      "lorentz",
      "standing-wave",
      "crane",
      "pendulum",
      "lens",
      "half-mirror",
      "reflection",
    ].includes(previous);
    const targetY = circuits
      ? 1.55
      : previous === "reflection"
        ? 2.45
        : ["spring", "projectile", "standing-wave"].includes(previous)
          ? 1.2
          : 1.95;
    const falling = previous === "free-fall";
    ctrl.minDistance = falling ? 16 : 3;
    ctrl.maxDistance = falling ? 64 : 20;
    camera.fov = 42;
    camera.zoom = Math.min(1, camera.aspect / 1.08);
    camera.updateProjectionMatrix();
    platform.scale.set(
      falling ? 5.3 / 7 : circuits ? 0.73 : 1,
      1,
      falling ? 2.7 / 4.6 : circuits ? 0.51 : 1,
    );
    grid.scale.set(falling ? 0.82 : circuits ? 0.8 : 1, 1, falling ? 0.4 : circuits ? 0.35 : 0.72);
    const distance = falling ? 32 : previous === "diffraction" ? 9.35 : circuits ? 6.65 : 8.5;
    const direction = falling
      ? [0, 0.245, 1]
      : previous === "diffraction"
        ? [-0.49, 0.22, 1]
        : circuits
          ? [0.18, 0.24, 1]
          : front
            ? [0, 0.16, 1]
            : [0.31, 0.27, 1];
    ctrl.target.set(0, falling ? stand.height / 2 : targetY, 0);
    camera.position
      .set(...direction)
      .normalize()
      .multiplyScalar(distance)
      .add(ctrl.target);
    ctrl.update();
    render();
  }
  ctrl.addEventListener("change", render);
  new ResizeObserver(render).observe(host);
  return {
    reset,
    isSoftware: renderer.isSoftware === true,
    preferences(prefs2) {
      renderer.setPixelRatio(Math.min(Number(prefs2.quality) || 1.5, devicePixelRatio || 1));
      render();
    },
    draw(id, p, vals, time, simulation, tools) {
      let reframe = false;
      const changed = previous !== id;
      fallGroup.visible = id === "free-fall";
      swingGroup.visible = id === "pendulum";
      other.visible = !fallGroup.visible && !swingGroup.visible;
      if (changed) {
        clearOther();
        updateOther = scenes[id]?.(other, { T: three_module_exports, geo });
        pointCount = 0;
        lastT = 0;
      }
      if (fallGroup.visible) {
        reframe = stand.update(p.height);
        a.position.set(-1, vals[0], 0);
        b.position.set(1, vals[1], 0);
        fallGuides.update([a, b], simulation, time, tools, p.height);
      } else if (swingGroup.visible) {
        const len = p.length * 1.72;
        line.position.y = -len / 2;
        line.scale.y = len;
        weight.position.y = -len;
        arm.rotation.z = MathUtils.degToRad(vals[0]);
      } else updateOther?.(p, vals, time, tools);
      const marker = new Vector3();
      if (swingGroup.visible) weight.getWorldPosition(marker);
      else {
        const candidate = other.userData.traceTarget;
        if (candidate?.getWorldPosition) candidate.getWorldPosition(marker);
        else marker.set(0, 1.2, 0);
      }
      const motion = !fallGroup.visible && (swingGroup.visible || !!other.userData.traceTarget);
      rulers.update(
        id,
        p,
        vals,
        {
          startY: p.height,
          balls: [a.position, b.position],
          marker,
          pivot: arm.position,
          maxRange: simulation.results.range,
        },
        tools.ruler,
      );
      const velocity = tools.vectors ? motionVelocity(id, p, time, simulation) : null;
      const speed = velocity ? Math.hypot(...velocity) : 0;
      vector.visible = speed > 1e-5;
      if (vector.visible) {
        vector.position.copy(marker);
        vector.position.z += 0.32;
        if (id === "spring") vector.position.y += 1.02;
        vector.setDirection(new Vector3(velocity[0] / speed, velocity[1] / speed, 0));
        const length =
          0.94 * Math.min(1, speed / (id === "projectile" ? p.speed : id === "pendulum" ? 1.1 : 2.1));
        const head = Math.min(0.21, length * 0.42);
        shaft.scale.y = length - head * 0.88;
        shaft.position.y = shaft.scale.y / 2;
        vector.setLength(length, head, Math.min(0.17, length * 0.42));
      }
      if (!tools.trace || time === 0 || time < lastT) pointCount = 0;
      if (tools.trace && motion && time > lastT) {
        if (pointCount === capacity) {
          path.array.copyWithin(0, 3);
          pointCount--;
        }
        path.setXYZ(pointCount++, marker.x, marker.y, marker.z);
        path.needsUpdate = true;
        trail.geometry.setDrawRange(0, pointCount);
      }
      lastT = time;
      trail.visible = tools.trace && motion && pointCount > 1;
      if (changed || reframe) {
        previous = id;
        reset();
      } else render();
    },
  };
}
const scenes = { ...extraScenes, ...advancedScenes };
export { makeScene };
