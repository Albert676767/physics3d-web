import { test } from "node:test";
import assert from "node:assert/strict";
import { makeHeightStand } from "../js/scene.js";
import { specs, model } from "../js/physics.js";

test("Свободное падение — стойка видна между шарами, шкала совпадает с началом и концом пути", () => {
  const stand = makeHeightStand();
  const pole = stand.group.getObjectByName("height-pole");
  assert.ok(pole?.isMesh && pole.visible);
  assert.equal(pole.position.x, 0);
  const initialSize = stand.group.children.length;
  for (let height = 1; height <= 20; height++) {
    stand.update(height);
    assert.equal(stand.group.children.length, initialSize);
    const marks = stand.group.children.filter((part) => part.visible && part.name === "scale-tick");
    assert.equal(marks.length, height + 1);
    marks.forEach((tick, i) => assert.equal(tick.position.y, i));
    assert.equal(pole.scale.y, height + 0.16);
    const top = marks.at(-1).position.y;
    const bottom = marks[0].position.y;
    assert.ok(pole.position.y + pole.scale.y / 2 >= top);
    for (const medium of ["air", "vacuum"]) {
      const experiment = model("free-fall", { ...specs["free-fall"].defaults, height, medium });
      for (const value of experiment.at(0)) assert.ok(Math.abs(value - top) < 1e-8);
      for (const value of experiment.at(experiment.duration)) assert.equal(value, bottom);
      assert.ok(Math.abs(height / 2 - (top + bottom) / 2) < 1e-8);
    }
  }
});
