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
import { makeSoftwareRenderer } from "./software-scene.js";
import { makeRulers } from "./ruler-scene.js";
import { extraScenes } from "./series-a.js";
import { advancedScenes } from "./series-b.js";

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
    update(balls, model2, time, tools) {
      const states = model2.bodiesAt(time);
      const maxSpeed = Math.max(model2.results.speedLight, model2.results.speedHeavy);
      impacts.forEach(({ trail, velocity }, i) => {
        const { x, y, z } = balls[i].position;
        const startY = 0.23 + 3.7,
          length = startY - y;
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
  scene.background = new Color("#253a46");
  const camera = new PerspectiveCamera(42, 1, 0.1, 100),
    ctrl = new OrbitControls(camera, renderer.domElement);
  ctrl.minDistance = 3;
  ctrl.maxDistance = 20;
  ctrl.maxPolarAngle = Math.PI * 0.5;
  ctrl.enablePan = false;
  const light = new DirectionalLight("#f0f7ff", 2.8);
  light.position.set(-4, 7, 5);
  scene.add(light, new HemisphereLight("#a9dfff", "#293038", 1.8));
  const geo = (g, color) => new Mesh(g, new MeshStandardMaterial({ color, roughness: 0.5 }));
  const platform = geo(new BoxGeometry(7, 0.13, 4.6), "#344d59");
  platform.position.y = -0.09;
  scene.add(platform);
  const grid = new GridHelper(6, 16, "#7395a4", "#4c6978");
  grid.position.y = 3e-3;
  grid.scale.z = 0.72;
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
  const a = geo(new SphereGeometry(0.23, 24, 16), "#18b5f5"),
    b = geo(new SphereGeometry(0.23, 24, 16), "#ff892d");
  fallGroup.add(a, b);
  const fallGuides = makeFreeFallGuides();
  fallGroup.add(fallGuides.group);
  const pole = geo(new CylinderGeometry(0.065, 0.065, 4.3), "#758c97");
  pole.position.set(-2, 2.13, 0);
  swingGroup.add(pole);
  const beam = geo(new BoxGeometry(2.07, 0.1, 0.1), "#839faa");
  beam.position.set(-1, 4.24, 0);
  swingGroup.add(beam);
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
      camera.updateProjectionMatrix();
    }
    renderer.render(scene, camera);
  };
  let previous = "";
  function reset() {
    const narrow = host.clientWidth < 450;
    camera.position.set(narrow ? 7.4 : 6.7, narrow ? 5.9 : 5.1, narrow ? 9 : 7.7);
    ctrl.target.set(0, 1.95, 0);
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
        a.position.set(-1.5, 0.23 + (3.7 * vals[0]) / p.height, 0);
        b.position.set(1.05, 0.23 + (3.7 * vals[1]) / p.height, 0);
        fallGuides.update([a, b], simulation, time, tools);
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
        vector.setDirection(new Vector3(velocity[0] / speed, velocity[1] / speed, 0));
        const length =
          0.94 * Math.min(1, speed / (id === "projectile" ? p.speed : id === "pendulum" ? 1.1 : 2.1));
        vector.setLength(length, Math.min(0.18, length * 0.42), Math.min(0.105, length * 0.35));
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
      if (changed) {
        previous = id;
        reset();
      } else render();
    },
  };
}
const scenes = { ...extraScenes, ...advancedScenes };
export { makeScene };
