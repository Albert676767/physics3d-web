import { test } from "node:test";
import assert from "node:assert/strict";
import { specs, model, normalize } from "../js/physics.js";
import { makeTrialParameters, matchesTrial } from "../js/lab-workflows.js";
test("22 опыта, 66 вариантов и 44 лабораторных набора валидны", () => {
  assert.deepEqual(
    Object.values(specs).map((x) => x.number),
    Array.from({ length: 22 }, (_, i) => i + 1),
  );
  for (const [id, s] of Object.entries(specs)) {
    assert.equal(s.presets.length, 3, id);
    const a = makeTrialParameters(id, s, 0),
      b = makeTrialParameters(id, s, 1);
    assert.notDeepEqual(a, b, id);
    for (const p of [s.defaults, a, b, ...s.presets.map((x) => ({ ...s.defaults, ...x.parameters }))]) {
      const normalized = normalize(id, p);
      const m = model(id, normalized);
      assert.ok(Number.isFinite(m.duration) && m.duration >= 0, id);
      assert.ok(m.at(0).every(Number.isFinite) && m.at(m.duration).every(Number.isFinite), id);
      if (p === a || p === b) assert.ok(matchesTrial(normalized, p), id);
    }
  }
});
