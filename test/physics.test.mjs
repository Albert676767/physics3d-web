import { test } from "node:test";
import assert from "node:assert/strict";
import { model, specs } from "../js/physics.js";
test("Вакуум, 5 м, Земля: оба тела 1 с, 10 м/с", () => {
  const m = model("free-fall", specs["free-fall"].defaults);
  assert.equal(m.duration, 1);
  assert.deepEqual(m.at(1), [0, 0]);
  assert.equal(m.results.speedHeavy, 10);
});
test("В воздухе лёгкий шар падает медленнее; контрольные значения ТЗ", () => {
  const m = model("free-fall", { ...specs["free-fall"].defaults, medium: "air" });
  assert.ok(Math.abs(m.results.timeLight - 1.061) < 0.001);
  assert.ok(Math.abs(m.results.timeHeavy - 1.015) < 0.001);
});
test("Период для 1 и 2 м", () => {
  const p = specs.pendulum.defaults;
  assert.ok(Math.abs(model("pendulum", p).results.period - 1.99) < 0.01);
  assert.ok(Math.abs(model("pendulum", { ...p, length: 2 }).results.period - 2.81) < 0.01);
});
test("Недопустимый параметр и неизвестный опыт отклоняются", () => {
  assert.throws(() => model("free-fall", { ...specs["free-fall"].defaults, height: -1 }));
  assert.throws(() => model("constructor", {}));
});
