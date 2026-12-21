import { test } from "node:test";
import assert from "node:assert/strict";
import { laws, examLaws, tips, experimentNames } from "../js/study-data.js";
import { answer, matches } from "../js/study-solver.js";
import { unitGroups, convertUnits } from "../js/study.js";
test("Полный комплект учебных данных из мобильной версии", () => {
  assert.equal(laws.length, 44);
  assert.equal(examLaws.length, 22);
  assert.equal(new Set(examLaws).size, 22);
  assert.equal(experimentNames.length, 22);
  assert.equal(tips.length, 8);
});
test("44 примера решаются по значениям из мобильной версии", () => {
  for (const law of laws) {
    const res = answer(law.sample);
    assert.ok(Number.isFinite(res.result), law.title + ": " + res.title);
    assert.ok(
      Math.abs(res.result - law.expected) <= Math.max(Math.abs(law.expected) * 1e-3, 1e-24),
      law.title,
    );
  }
});
test("Помощник пересчитывает числа, сохраняет единицы и отказывает в неподдерживаемой задаче", () => {
  assert.equal(answer("Найди скорость, путь 100 м за 20 с").result, 5);
  assert.equal(answer(laws[25].sample.replace("500", "250")).result, 0.5);
  assert.equal(answer("Найди силу тяжести в вакууме; масса 50 штук.").title, "Проверь единицы");
  assert.equal(
    answer("Газ при 300 К, молярная масса 0 г/моль. Найди среднеквадратичную скорость молекул.").result,
    undefined,
  );
  assert.ok(matches(laws[32], "кулона"));
  assert.ok(matches(laws[0], "v=s/t"));
});
test("10 групп конвертации, обратный перевод и ошибочное значение", () => {
  assert.equal(unitGroups.length, 10);
  assert.equal(convertUnits(2, 1, 0, 72), 20);
  assert.equal(convertUnits(2, 0, 1, 20), 72);
  assert.equal(convertUnits(4, 3, 0, 1), 101325);
  assert.ok(Number.isNaN(convertUnits(2, 1, 0, NaN)));
});
