import test from "node:test";
import assert from "node:assert/strict";
import { three_module_exports as T } from "../vendor/three.js";
import { extraModels as models, extraScenes as scenes, extraSpecs as specs } from "../js/series-a.js";

const approx = (a, want, epsilon = 0.001) => assert.ok(Math.abs(a - want) <= epsilon, `${a} vs ${want}`);
const exp = (id, p = {}, g = 10) => models[id]({ ...specs[id].defaults, ...p }, g);

test("OP-02: контрольный бросок и зависимость от планеты", () => {
  const ex = exp("projectile");
  approx(ex.results.range, 10);
  approx(ex.results.height, 2.5);
  approx(ex.results.time, 1.4142);
  approx(ex.at(ex.duration / 2)[0], 2.5);
  approx(ex.at(ex.duration)[1], 10);
  assert.ok(exp("projectile", {}, 1.62).results.range > ex.results.range);
});
test("OP-03: движение и отсутствие проскальзывания", () => {
  const a = exp("incline");
  approx(a.results.time, 1.355);
  approx(a.at(a.duration)[0], 3);
  const b = exp("incline", { angle: 15, friction: 0.4 });
  assert.equal(b.duration, 0);
  assert.equal(b.results.status, "Брусок не скользит");
  assert.equal(b.at(b.duration)[0], 0);
});
test("OP-05: периоды грузов 1 и 2 кг", () => {
  const a = exp("spring"),
    b = exp("spring", { mass: 2 });
  approx(a.results.period, 0.9935);
  approx(b.results.period, 1.405);
  approx(a.at(a.duration / 6)[0], -0.15);
  assert.equal(a.results.cycles, 3);
});
test("OP-06: плавает, взвешен и тонет", () => {
  const a = exp("buoyancy"),
    b = exp("buoyancy", { density: 1000 }),
    c = exp("buoyancy", { density: 1200 });
  assert.equal(a.results.immersion, 60);
  approx(a.results.buoyantForce, 6);
  approx(a.results.weight, 6);
  assert.equal(b.results.state, "Взвешен");
  assert.equal(c.results.state, "На дне");
  approx(c.results.buoyantForce, 10);
  approx(c.results.weight, 12);
});
test("OP-07: отражение, включая падение по нормали", () => {
  assert.equal(exp("reflection", { angle: 35 }).results.reflected, 35);
  assert.equal(exp("reflection", { angle: 0 }).results.reflected, 0);
});
test("OP-08: преломление, ПВО и критический угол", () => {
  approx(exp("refraction").results.refracted, 32.1176);
  const tir = exp("refraction", { media: "glass-air" });
  assert.equal(tir.results.state, "Полное внутреннее отражение");
  assert.equal(tir.results.reflected, 45);
  const critical = (180 * Math.asin(1 / 1.5)) / Math.PI;
  approx(exp("refraction", { media: "glass-air", angle: critical }).results.refracted, 90);
});
test("OP-09: ток, мощность и теплота", () =>
  assert.deepEqual(exp("ohm").results, { current: 1, power: 12, heat: 48 }));
test("OP-10: экспоненциальный заряд и постоянная времени", () => {
  const a = exp("capacitor");
  approx(a.results.voltage, 11.9191);
  assert.equal(a.results.tau, 1);
  approx(a.at(1)[0], 12 * 0.63212);
  assert.equal(a.at(0)[0], 0);
});
test("OP-11: период, частота и замедление LC", () => {
  const a = exp("lc");
  approx(a.results.period, 1.40496);
  approx(a.results.frequency, 711.7625);
  approx(a.plot.timeScale, 0.001, 1e-10);
  approx(a.at(a.duration / 6)[0], -6);
});
test("OP-12: длина и частота волны, узлы", () => {
  const a = exp("standing-wave", { harmonic: 3 });
  assert.equal(a.results.wavelength, 1);
  assert.equal(a.results.frequency, 2);
  assert.equal(a.results.nodes, 4);
  approx(a.at(0)[0], 0.08);
  approx(a.at(0.25)[0], -0.08);
});
test("Трёхмерная геометрия всех десяти опытов создаётся и обновляется", () => {
  assert.deepEqual(Object.keys(specs), Object.keys(scenes));
  for (const [id, s] of Object.entries(specs)) {
    const group = new T.Group();
    const update = scenes[id](group, {
      T,
      geo: (g, c) => new T.Mesh(g, new T.MeshStandardMaterial({ color: c })),
    });
    const a = exp(id);
    for (const t of [0, a.duration / 2, a.duration]) {
      const vals = a.at(t);
      assert.ok(vals.every(Number.isFinite), id);
      assert.doesNotThrow(() => update(s.defaults, vals, t), id);
    }
    assert.ok(group.children.length > 0, id);
    group.traverse((o) => assert.ok(o.position.toArray().every(Number.isFinite), id));
  }
});
