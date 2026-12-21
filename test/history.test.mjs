import { test } from "node:test";
import assert from "node:assert/strict";
import { conditions, resultFields } from "../js/lab-workflows.js";
import { specs, model } from "../js/physics.js";

test("История различает одинаковые углы при разных средах", () => {
  const spec = specs.refraction;
  const describe = (media) => conditions({ ...spec.defaults, media }, spec);
  assert.match(describe("air-water"), /Воздух → вода/);
  assert.match(describe("air-glass"), /Воздух → стекло/);
  assert.match(describe("glass-air"), /Стекло → воздух/);
});

test("В истории видны выбранный тип линзы и все режимы опытов", () => {
  for (const spec of Object.values(specs)) {
    for (const [key, choices] of Object.entries(spec.choices ?? {})) {
      for (const [value, name] of choices) {
        assert.ok(conditions({ [key]: value }, spec).includes(name), name);
      }
    }
  }
});

test("История сохраняет точность параметров и не подписывает пустой результат градусами", () => {
  assert.match(conditions({ mass: 0.05 }, { ranges: { mass: [0, 1, 0.01, "Масса", "кг"] } }), /0,05 кг/);
  for (const [experiment, spec] of Object.entries(specs)) {
    const { results } = model(experiment, spec.defaults);
    const fields = resultFields({ experiment, results }, spec);
    assert.ok(fields.length, experiment);
    for (const [, value] of fields) assert.doesNotMatch(value, /—\s*°|undefined|NaN/);
  }
});
