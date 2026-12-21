import test from "node:test";
import assert from "node:assert/strict";
import { three_module_exports as T } from "../vendor/three.js";
import {
  advancedModels as m,
  advancedSpecs as specs,
  advancedScenes as scenes,
} from "../js/series-b.js";

function approximately(value, expected, tol = 0.01) {
  assert.ok(Math.abs(value - expected) <= tol, `${value} not within ${tol} of ${expected}`);
}
const run = (id, change = {}) => m[id]({ ...specs[id].defaults, ...change }, 10);
test("OP-13–22 produce matching numeric results and educational summaries", () => {
  let r = run("diffraction").results;
  approximately(r.angle, 15.07);
  approximately(r.offset, 26.93);
  r = run("isothermal").results;
  assert.equal(r.pressure, 200);
  assert.equal(run("isothermal").at(0)[0], 100);
  r = run("lens").results;
  assert.equal(r.image, 20);
  assert.equal(r.magnification, -1);
  approximately(run("lens", { lens: "concave" }).results.image, -20 / 3);
  r = run("half-mirror").results;
  assert.equal(r.reflected, 30);
  assert.equal(r.transmitted, 30);
  assert.equal(run("half-mirror", { reflectance: 100 }).results.transmitted, 0);
  r = run("coulomb").results;
  approximately(r.force, 1.8);
  approximately(run("coulomb", { distance: 20 }).results.force, r.force / 4);
  r = run("lorentz").results;
  approximately(r.radius, 20.88);
  approximately(run("lorentz", { field: 20 }).results.radius, r.radius / 2);
  r = run("induction").results;
  approximately(r.peak, 182, 0.07);
  approximately(run("induction", { transit: 2 }).results.peak, 2 * r.peak);
  assert.equal(run("induction").at(2)[0], 0);
  r = run("crane").results;
  assert.equal(r.left, 80);
  assert.equal(r.right, 80);
  assert.ok(run("crane", { arm: 6 }).results.left > r.right);
  r = run("molecular").results;
  approximately(r.speed, 1368, 1);
  approximately(run("molecular", { gas: "nitrogen" }).results.speed, 517, 1);
  r = run("photoelectric").results;
  approximately(r.photon, 3.1);
  assert.ok(r.kinetic > 0);
  assert.equal(run("photoelectric", { metal: "zinc" }).results.kinetic, 0);
});
test("all 10 Three.js scenes accept every preset and draw finite transforms", () => {
  for (const [id, s] of Object.entries(specs)) {
    const group = new T.Group();
    const update = scenes[id](group, {
      T,
      geo: (g, c) => new T.Mesh(g, new T.MeshStandardMaterial({ color: c })),
    });
    assert.ok(group.children.length > 5, id);
    for (const param of [s.defaults, ...s.presets.map((x) => ({ ...s.defaults, ...x.parameters }))]) {
      const result = m[id](param, 10);
      assert.ok(result.duration > 0 && result.duration <= 12, id);
      for (const p of [0, 0.333, 0.666, 1]) {
        const t = p * result.duration,
          values = result.at(t);
        assert.ok(values.every(Number.isFinite), id);
        update(param, values, t);
        group.updateMatrixWorld(true);
        group.traverse((mesh) => {
          assert.ok(mesh.matrixWorld.elements.every(Number.isFinite), id);
        });
      }
    }
  }
});
