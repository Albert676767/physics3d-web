function rod(group2, { T }, color, width = 0.034) {
  const mesh = new T.Mesh(
    new T.CylinderGeometry(width, width, 1, 10),
    new T.MeshBasicMaterial({ color }),
  );
  mesh.frustumCulled = false;
  group2.add(mesh);
  const a = new T.Vector3(),
    b = new T.Vector3(),
    axis = new T.Vector3(),
    up = new T.Vector3(0, 1, 0);
  return (from2, to2) => {
    a.set(...from2);
    b.set(...to2);
    axis.subVectors(b, a);
    const length = axis.length();
    mesh.visible = length > 1e-5;
    if (!mesh.visible) return mesh;
    mesh.position.copy(a).lerp(b, 0.5);
    mesh.scale.y = length;
    mesh.quaternion.setFromUnitVectors(up, axis.normalize());
    return mesh;
  };
}
function arrow(group2, tools, color, width = 0.035) {
  const line = rod(group2, tools, color, width);
  const tip = new tools.T.Mesh(
    new tools.T.ConeGeometry(width * 3.2, 0.23, 12),
    new tools.T.MeshBasicMaterial({ color }),
  );
  group2.add(tip);
  const point = new tools.T.Vector3(),
    dir = new tools.T.Vector3(),
    up = new tools.T.Vector3(0, 1, 0);
  return (from2, to2, visible = true) => {
    if (!visible) {
      line(from2, from2);
      tip.visible = false;
      return;
    }
    point.set(...from2);
    dir.set(...to2).sub(point);
    const len = dir.length();
    const mesh = line(from2, to2);
    tip.visible = len > 0.04;
    if (!tip.visible) return;
    dir.normalize();
    tip.position.set(...to2).addScaledVector(dir, -0.07);
    tip.quaternion.setFromUnitVectors(up, dir);
    mesh.position.addScaledVector(dir, -0.05);
    mesh.scale.y = Math.max(0.02, len - 0.1);
  };
}
function trace(group2, { T }, color, points, opacity = 1) {
  const geom = new T.BufferGeometry(),
    buffer = new T.BufferAttribute(new Float32Array(points * 3), 3);
  buffer.setUsage(T.DynamicDrawUsage);
  geom.setAttribute("position", buffer);
  const line = new T.Line(geom, new T.LineBasicMaterial({ color, opacity, transparent: opacity < 1 }));
  line.frustumCulled = false;
  group2.add(line);
  return (fn) => {
    for (let i = 0; i < points; i++) buffer.setXYZ(i, ...fn(i / (points - 1)));
    buffer.needsUpdate = true;
  };
}
function glass(group2, { T }, size, pos2, color, opacity) {
  const shape = new T.BoxGeometry(...size),
    mesh = new T.Mesh(
      shape,
      new T.MeshBasicMaterial({
        color,
        transparent: true,
        opacity,
        depthWrite: false,
        side: T.DoubleSide,
      }),
    );
  mesh.position.set(...pos2);
  group2.add(mesh);
  const frame2 = new T.LineSegments(
    new T.EdgesGeometry(shape),
    new T.LineBasicMaterial({ color, transparent: true, opacity: 0.8 }),
  );
  frame2.position.copy(mesh.position);
  group2.add(frame2);
  return [mesh, frame2];
}
function label(group2, { T }, x, y, z, initial, textColor = "#edf7ff") {
  if (typeof document === "undefined") return () => {};
  const canvas = document.createElement("canvas");
  canvas.width = 400;
  canvas.height = 96;
  const ctx = canvas.getContext("2d");
  if (!ctx) return () => {};
  const tex = new T.CanvasTexture(canvas);
  tex.colorSpace = T.SRGBColorSpace;
  const sprite = new T.Sprite(
    new T.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, depthTest: false }),
  );
  sprite.scale.set(1.65, 0.396, 1);
  sprite.position.set(x, y, z);
  sprite.renderOrder = 10;
  group2.add(sprite);
  let prev = null;
  const show = (value) => {
    if (value === prev) return;
    prev = value;
    ctx.clearRect(0, 0, 400, 96);
    ctx.fillStyle = "#192833";
    ctx.fillRect(4, 4, 392, 88);
    ctx.fillStyle = textColor;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "bold 45px system-ui";
    ctx.fillText(value, 200, 48, 380);
    tex.needsUpdate = true;
  };
  show(initial);
  return show;
}
function stageCircuit(group2, tools, type) {
  const { T, geo } = tools;

  const rail = 1.8,
    bottom = 0.45,
    top = 2.65;
  const lc = type === "lc",
    cap = type !== "ohm",
    plates = [];
  const solid = (w, h, d, x, y, z, color) => {
    const part = box(group2, tools, w, h, d, x, y, z, color);
    part.userData.softwareTint = true;
    return part;
  };
  const wire = (x, y, x2, y2) => rod(group2, tools, "#c7d7de", 0.037)([x, y, 0], [x2, y2, 0]);
  for (const side of [-1, 1]) {
    const x = side * rail;
    solid(0.28, 0.46, 0.34, x, 0.23, 0, steel);
    for (const y of [bottom, top]) {
      wire(x, y, side * (y === top ? 0.84 : lc ? 0.18 : 0.61), y);
      ball(group2, tools, 0.09, x, y, 0, orange);
    }
    if (side === 1 && cap) {
      for (const y of [1.74, 1.36]) {
        wire(x, y, x, y > 1.55 ? top : bottom);
        solid(0.82, 0.09, 0.84, x, y, 0, "#a4b9c3");
        plates.push(solid(0.8, 0.09, 0.03, x, y, 0.436, orange));
      }
    } else wire(x, bottom, x, top);
  }
  let body;
  if (lc) {
    const points = Array.from({ length: 193 }, (_, i) => {
      const u = i / 192,
        r = 0.29 * Math.min(1, 20 * u, 20 * (1 - u)),
        angle = 16 * Math.PI * u;
      return new T.Vector3((u - 0.5) * 1.68, top + r * Math.sin(angle), r * Math.cos(angle));
    });
    const coil = geo(new T.TubeGeometry(new T.CatmullRomCurve3(points), 192, 0.038, 8, false), orange);
    coil.name = "coil";
    group2.add(coil);
  } else {
    body = solid(1.7, 0.45, 0.45, 0, top, 0, orange);
    for (let i = 0; i < 4; i++)
      solid(0.09, 0.47, 0.47, -0.55 + i * 0.33, top, 0, i === 3 ? white : dark);
  }
  if (lc) solid(0.38, 0.22, 0.28, 0, bottom, 0, dark);
  else {
    solid(1.24, 0.59, 0.54, 0, bottom, 0, "#18232b");
    solid(0.26, 0.06, 0.04, -0.32, bottom, 0.29, orange);
    solid(0.06, 0.26, 0.04, -0.32, bottom, 0.29, orange);
    solid(0.26, 0.06, 0.04, 0.32, bottom, 0.29, blue);
  }
  const dots = Array.from({ length: 18 }, (_, i) => {
    const dot = ball(group2, tools, 0.066, 0, 0, 0, teal);
    dot.name = "current-marker-" + i;
    return dot;
  });
  const progress = (phase, level, started = true) => {
    const strength = Math.sqrt(lim(level, 1));
    dots.forEach((dot, i) => {
      const d = ((((i / dots.length + phase) % 1) + 1) % 1) * 11.6;
      const x = d < 3.6 ? rail - d : d < 5.8 ? -rail : d < 9.4 ? d - 5.8 - rail : rail;
      const y = d < 3.6 ? bottom : d < 5.8 ? bottom + d - 3.6 : d < 9.4 ? top : top - d + 9.4;
      dot.position.set(x, y, 0.09);
      dot.scale.setScalar(0.38 + 0.62 * strength);
      dot.visible =
        started &&
        strength > 1e-5 &&
        !(cap && x === rail && Math.abs(y - 1.55) < 0.3) &&
        !(y === bottom && Math.abs(x) < (lc ? 0.23 : 0.69)) &&
        !(y === top && Math.abs(x) < 0.9);
      dot.material.emissive.set(teal);
      dot.material.emissiveIntensity = strength * 0.36;
    });
  };
  return { body, plates, progress };
}
function optics(group2, tools, refracts) {
  const pivot = [0, 1.74, 0];
  const { T } = tools;
  let tint, outline, first, second;
  if (refracts) {
    [tint, outline] = glass(group2, tools, [5.15, 1.9, 1.95], [0, 0.79, 0], "#369fe7", 0.18);
    tint.name = "refraction-medium";
    outline.name = "refraction-medium-outline";
    tint.userData.softwareTint = true;
    const edge = [
      [-2.63, -1],
      [-2.63, 1],
      [2.63, 1],
      [2.63, -1],
      [-2.63, -1],
    ];
    const boundary = new T.Line(
      new T.BufferGeometry().setFromPoints(edge.map(([x, z]) => new T.Vector3(x, pivot[1], z))),
      new T.LineBasicMaterial({ color: "#bee8ff", transparent: true, opacity: 0.91 }),
    );
    boundary.name = "refraction-boundary";
    group2.add(boundary);
    first = label(group2, tools, -1.96, 2.63, 1.19, "Воздух");
    second = label(group2, tools, -1.96, 0.79, 1.19, "Вода");
  } else {
    box(group2, tools, 5.25, 0.12, 2.15, 0, 1.66, 0, "#a8c9d8");
    label(group2, tools, 1.8, 1.55, 0.9, "Зеркало");
  }
  for (let i = 0; i < 8; i++) {
    const y = 0.53 + i * 0.4;
    rod(group2, tools, white, 0.016)([0, y, -0.04], [0, y + 0.23, -0.04]);
  }
  label(group2, tools, 0.62, 3.82, 0.35, "Нормаль");
  const source = ball(group2, tools, 0.105, 0, 0, 0, blue);
  const incoming = arrow(group2, tools, blue),
    outgoing = arrow(group2, tools, orange);
  const incidenceArc = trace(group2, tools, blue, 26, 0.76),
    emergenceArc = trace(group2, tools, orange, 26, 0.76);
  return (p, vals) => {
    if (refracts) {
      const [n1, n2, a2, b2] = media[p.media];
      first(a2);
      second(b2);
      const above = n1 > 1,
        isGlass = (above ? n1 : n2) > 1.4;
      tint.position.y = pivot[1] + (above ? 0.95 : -0.95);
      outline.position.copy(tint.position);
      tint.material.color.set(isGlass ? "#b58aff" : "#329ff0");
      tint.material.opacity = isGlass ? 0.24 : 0.19;
      outline.material.color.set(isGlass ? "#ccaaff" : "#62c8ff");
    }
    const a = deg(vals[0]),
      b = deg(vals[1]),
      up = !refracts || vals[2] === 1;
    const separated = a < 1e-3 && up,
      zIn = separated ? -0.075 : 0,
      zOut = separated ? 0.075 : 0;
    const po = pivot[1];
    incidenceArc((s) => [-0.49 * Math.sin(a * s), po + 0.49 * Math.cos(a * s), 0.04]);
    emergenceArc((s) => [0.58 * Math.sin(b * s), po + (up ? 1 : -1) * 0.58 * Math.cos(b * s), 0.04]);
    const lenA = Math.min(2.48 / Math.max(1e-3, Math.sin(a)), 1.85 / Math.max(1e-3, Math.cos(a)));
    const lenB = Math.min(
      2.48 / Math.max(1e-3, Math.sin(b)),
      (up ? 1.85 : 1.45) / Math.max(1e-3, Math.cos(b)),
    );
    const from2 = [-lenA * Math.sin(a), po + lenA * Math.cos(a), zIn],
      to2 = [lenB * Math.sin(b), po + (up ? 1 : -1) * lenB * Math.cos(b), zOut];
    source.position.set(...from2);
    incoming(from2, [0, po, zIn]);
    outgoing([0, po, zOut], to2);
  };
}

const deg = (a) => (a * Math.PI) / 180;
const degrees = (r) => (r * 180) / Math.PI;
const lim = (v, max) => Math.max(0, Math.min(v, max));
const finish = (seconds, at, results, graph, display = Math.min(seconds, 12)) => {
  const scale = display > 0 ? seconds / display : 1;
  return {
    duration: display,
    at: (t2) => at(lim(t2, display) * scale),
    results,
    ...(graph ? { plot: { ...graph, timeScale: scale } } : {}),
  };
};
const metric = (key, name, unit = "", digits = 2) => [key, name, unit, digits];
const spec = (number, name, topic2, question, about, defaults, ranges, labels, more = {}) => ({
  number,
  name,
  topic: topic2,
  question,
  about,
  defaults,
  ranges,
  labels,
  ...more,
});
const media = {
  "air-water": [1, 1.33, "Воздух", "Вода"],
  "air-glass": [1, 1.5, "Воздух", "Стекло"],
  "glass-air": [1.5, 1, "Стекло", "Воздух"],
};
const extraSpecs = {
  projectile: spec(
    2,
    "Бросок мяча под углом",
    "Механика",
    "Как скорость и угол меняют дальность?",
    "Без сопротивления воздуха скорость по горизонтали постоянна. Мяч возвращается на высоту старта. x = v₀t cos α; y = v₀t sin α − gt²/2. Дальности при 30° и 60° одинаковы при одной скорости.",
    { speed: 10, angle: 45, planet: "earth" },
    { speed: [2, 15, 1, "Скорость", "м/с"], angle: [15, 75, 5, "Угол броска", "°"] },
    [
      metric("range", "Дальность", "м"),
      metric("height", "Макс. высота", "м"),
      metric("time", "Время полёта", "с"),
    ],
  ),
  incline: spec(
    3,
    "Наклонная плоскость",
    "Механика",
    "При каком наклоне трение удержит брусок?",
    "Длина плоскости 3 м. Если tan α ≤ μ, брусок не скользит. Иначе ускорение вдоль плоскости a = g(sin α − μ cos α). Голубая стрелка показывает реакцию опоры, оранжевая — силу тяжести.",
    { angle: 30, friction: 0.2, planet: "earth" },
    { angle: [5, 45, 5, "Наклон", "°"], friction: [0, 0.6, 0.05, "Трение μ", ""] },
    [
      metric("acceleration", "Ускорение", "м/с²"),
      metric("time", "Время спуска", "с"),
      metric("status", "Состояние"),
    ],
  ),
  spring: spec(
    5,
    "Груз на пружине",
    "Колебания",
    "Что меняется при увеличении массы груза?",
    "Пружина растянута на 0,15 м. Сила Гука F = −kx; потерь нет; T = 2π√(m/k). Сравни грузы 1 и 2 кг при одинаковой жёсткости.",
    { mass: 1, stiffness: 40 },
    { mass: [0.5, 2, 0.1, "Масса груза", "кг"], stiffness: [10, 80, 5, "Жёсткость", "Н/м"] },
    [metric("period", "Период", "с"), metric("cycles", "Полные колебания", "", 0)],
  ),
  buoyancy: spec(
    6,
    "Плавание тел",
    "Гидростатика",
    "Когда куб всплывает, а когда тонет?",
    "Fₐ = ρводы \xD7 g \xD7 Vпогр. Плотность воды 1 000 кг/м³, ребро куба 0,10 м. Переход к равновесию показан условно; голубая стрелка показывает силу Архимеда, оранжевая — вес куба.",
    { density: 600, planet: "earth" },
    { density: [200, 1400, 100, "Плотность куба", "кг/м³"] },
    [
      metric("immersion", "Погружение", "%", 0),
      metric("buoyantForce", "Сила Архимеда", "Н"),
      metric("weight", "Сила тяжести", "Н"),
      metric("state", "Состояние"),
    ],
  ),
  reflection: spec(
    7,
    "Отражение света",
    "Оптика",
    "Проверь, как луч отражается от зеркала.",
    "Угол измеряется от нормали, перпендикуляра к зеркалу. Угол отражения равен углу падения. Голубой луч идёт к зеркалу, оранжевый — от него. При 0° лучи лежат на одной линии и имеют противоположные направления.",
    { angle: 30 },
    { angle: [0, 75, 5, "Угол падения", "°"] },
    [metric("incident", "Угол падения", "°", 0), metric("reflected", "Угол отражения", "°", 0)],
  ),
  refraction: spec(
    8,
    "Преломление света",
    "Оптика",
    "Проследи путь луча через границу сред.",
    "Закон Снеллиуса: n₁ sin α = n₂ sin β. Воздух n = 1,00; вода n = 1,33; стекло n = 1,50. При полном внутреннем отражении оранжевый луч остаётся в первой среде. Яркость лучей не рассчитывается.",
    { angle: 45, media: "air-water" },
    { angle: [0, 75, 5, "Угол падения", "°"] },
    [
      metric("incident", "Угол падения", "°", 0),
      metric("refracted", "Угол преломления", "°", 1),
      metric("reflected", "Угол отражения", "°", 0),
      metric("state", "Режим"),
    ],
    {
      choices: {
        media: [
          ["air-water", "Воздух → вода"],
          ["air-glass", "Воздух → стекло"],
          ["glass-air", "Стекло → воздух"],
        ],
      },
    },
  ),
  ohm: spec(
    9,
    "Закон Ома",
    "Электричество",
    "Как сопротивление влияет на мощность?",
    "Для участка цепи I = U/R, P = UI. За 4 с резистор выделяет теплоту Q = Pt. Голубые метки движутся от плюса к минусу и показывают условное направление тока, а не электронов.",
    { voltage: 12, resistance: 12 },
    { voltage: [1, 24, 1, "Напряжение", "В"], resistance: [4, 48, 2, "Резистор", "Ом"] },
    [
      metric("current", "Сила тока", "А"),
      metric("power", "Мощность", "Вт"),
      metric("heat", "Теплота за 4 с", "Дж"),
    ],
  ),
  capacitor: spec(
    10,
    "Заряд конденсатора",
    "Электричество",
    "Как быстро растёт напряжение на пластинах?",
    "Изначально конденсатор разряжен. Источник 12 В. Постоянная времени τ = RC; Uс = 12(1 − exp(−t/τ)); I = (12 − Uс)/R. За время τ напряжение достигает 63,2%, а за 5τ — 99,3% от 12 В.",
    { resistance: 2, capacitance: 500 },
    { resistance: [1, 5, 1, "Резистор", "кОм"], capacitance: [200, 600, 50, "Ёмкость", "мкФ"] },
    [
      metric("voltage", "Напряжение при 5τ", "В"),
      metric("current", "Ток при 5τ", "мА", 3),
      metric("tau", "Постоянная времени", "с"),
      metric("chargeTime", "Время до 99,3%", "с"),
    ],
  ),
  lc: spec(
    11,
    "Колебательный контур",
    "Электричество",
    "Как L и C определяют частоту?",
    "Потерь нет. Заряженный до 6 В конденсатор и катушка обмениваются энергией. T = 2π√(LC), f = 1/T, Uс = 6 cos(2πt/T). Демонстрация замедлена в 1000 раз.",
    { inductance: 10, capacitance: 5 },
    { inductance: [5, 30, 5, "Катушка L", "мГн"], capacitance: [2, 10, 1, "Ёмкость", "мкФ"] },
    [
      metric("period", "Период", "мс", 3),
      metric("frequency", "Частота", "Гц", 2),
      metric("cycles", "Колебания", "", 0),
    ],
  ),
  "standing-wave": spec(
    12,
    "Стоячая волна",
    "Волны",
    "Найди узлы и пучности на струне.",
    "Оба конца струны закреплены. λ = 2L/n; частота f = v/λ; скорость v = 2 м/с. Оранжевые метки обозначают неподвижные узлы. Между ними лежат пучности. На графике показано смещение выбранной пучности.",
    { length: 1.5, harmonic: 2 },
    { length: [0.8, 2, 0.1, "Длина струны", "м"], harmonic: [1, 5, 1, "Гармоника", ""] },
    [
      metric("wavelength", "Длина волны", "м"),
      metric("frequency", "Частота", "Гц"),
      metric("nodes", "Число узлов", "", 0),
    ],
  ),
};
const rc = (p) => p.resistance * p.capacitance * 1e-3;
const lc = (p) => 2 * Math.PI * Math.sqrt(p.inductance * p.capacitance * 1e-9);
const extraModels = {
  projectile(p, g = 10) {
    const vx = p.speed * Math.cos(deg(p.angle)),
      vy = p.speed * Math.sin(deg(p.angle)),
      time = (2 * vy) / g;
    const height = (vy * vy) / (2 * g),
      range2 = vx * time;
    return finish(
      time,
      (t2) => [Math.max(0, vy * t2 - (g * t2 * t2) / 2), vx * t2],
      { range: range2, height, time, g },
      { label: "Высота", unit: "м", min: 0, max: height },
      Math.min(12, Math.max(1.2, time)),
    );
  },
  incline(p, g = 10) {
    const angle = deg(p.angle),
      slips = Math.tan(angle) > p.friction + 1e-12;
    if (!slips)
      return finish(0, () => [0], { acceleration: 0, time: 0, status: "Брусок не скользит", g });
    const acceleration = g * (Math.sin(angle) - p.friction * Math.cos(angle)),
      time = Math.sqrt(6 / acceleration);
    return finish(
      time,
      (t2) => [Math.min(3, (acceleration * t2 * t2) / 2)],
      { acceleration, time, status: "Скольжение", g },
      { label: "Путь", unit: "м", min: 0, max: 3 },
    );
  },
  spring(p) {
    const period = 2 * Math.PI * Math.sqrt(p.mass / p.stiffness),
      seconds = 3 * period;
    return finish(
      seconds,
      (t2) => [0.15 * Math.cos((2 * Math.PI * t2) / period)],
      { period, cycles: 3 },
      { label: "Смещение", unit: "м", min: -0.15, max: 0.15 },
    );
  },
  buoyancy(p, g = 10) {
    const fraction2 = Math.min(p.density / 1e3, 1),
      weight = p.density * g * 1e-3,
      buoyantForce = g * fraction2;
    return {
      duration: 2.4,
      at: (t2) => [lim(t2, 2.4) / 2.4],
      results: {
        immersion: fraction2 * 100,
        buoyantForce,
        weight,
        state: p.density < 1e3 ? "Плавает" : p.density === 1e3 ? "Взвешен" : "На дне",
        g,
      },
    };
  },
  reflection(p) {
    return finish(0, () => [p.angle, p.angle, 0], { incident: p.angle, reflected: p.angle });
  },
  refraction(p) {
    const [n1, n2] = media[p.media],
      s = (n1 / n2) * Math.sin(deg(p.angle)),
      tir = s > 1 + 1e-12;
    const angle = tir ? p.angle : degrees(Math.asin(Math.min(s, 1)));
    return finish(
      0,
      () => [p.angle, angle, Number(tir)],
      tir
        ? { incident: p.angle, reflected: angle, state: "Полное внутреннее отражение" }
        : { incident: p.angle, refracted: angle, state: "Преломление" },
    );
  },
  ohm(p) {
    const current2 = p.voltage / p.resistance,
      power = p.voltage * current2;
    return {
      ...finish(
        4,
        (t2) => [power * t2, current2],
        { current: current2, power, heat: power * 4 },
        { label: "Выделившаяся теплота", unit: "Дж", min: 0, max: power * 4 },
      ),
      metersAt: () => ({ voltage: p.voltage, current: current2 }),
    };
  },
  capacitor(p) {
    const tau2 = rc(p),
      at = (t2) => [12 * (1 - Math.exp(-t2 / tau2)), (12 / p.resistance) * Math.exp(-t2 / tau2)];
    const chargeTime = 5 * tau2,
      [voltage, current2] = at(chargeTime);
    const run = finish(
      chargeTime,
      at,
      { voltage, current: current2, tau: tau2, chargeTime },
      { label: "Напряжение на конденсаторе", unit: "В", min: 0, max: 12 },
    );
    return {
      ...run,
      metersAt: (t2) => {
        const [voltage2, currentMilli] = run.at(t2);
        return { voltage: voltage2, current: currentMilli / 1e3 };
      },
    };
  },
  lc(p) {
    const period = lc(p),
      frequency = 1 / period,
      peak = 6 * Math.sqrt((p.capacitance * 1e-6) / (p.inductance * 1e-3));
    const run = finish(
      3 * period,
      (t2) => [6 * Math.cos((2 * Math.PI * t2) / period), peak * Math.sin((2 * Math.PI * t2) / period)],
      { period: period * 1e3, frequency, cycles: 3 },
      { label: "Напряжение на конденсаторе", unit: "В", min: -6, max: 6, timeUnit: "мс" },
      3e3 * period,
    );
    return {
      ...run,
      metersAt: (t2) => {
        const [voltage, current2] = run.at(t2);
        return { voltage, current: current2 };
      },
    };
  },
  "standing-wave"(p) {
    const wavelength = (2 * p.length) / p.harmonic,
      frequency = 2 / wavelength;
    return finish(
      6 / frequency,
      (t2) => [0.08 * Math.cos(2 * Math.PI * frequency * t2)],
      { wavelength, frequency, nodes: p.harmonic + 1 },
      { label: "Смещение пучности", unit: "м", min: -0.08, max: 0.08 },
    );
  },
};
const blue = "#58dbff";
const orange = "#ff9a42";
const teal = "#59e2bc";
const white = "#d6e2e8";
const steel = "#637f91";
const dark = "#334d5e";
const box = (group2, { T, geo }, w, h, d, x, y, z, color) => {
  const mesh = geo(new T.BoxGeometry(w, h, d), color);
  mesh.position.set(x, y, z);
  group2.add(mesh);
  return mesh;
};
const ball = (group2, { T, geo }, r, x, y, z, color) => {
  const mesh = geo(new T.SphereGeometry(r, 20, 16), color);
  mesh.position.set(x, y, z);
  group2.add(mesh);
  return mesh;
};
const extraScenes = {
  projectile(group2, tools) {
    const fixed = box(group2, tools, 5.9, 0.12, 0.7, 0, 0.12, 0, dark);
    const launch = box(group2, tools, 0.31, 0.16, 0.62, -2.6, 0.24, 0, steel);
    const target = box(group2, tools, 0.27, 0.12, 0.66, 2.6, 0.23, 0, steel);
    const simulation = ball(group2, tools, 0.17, -2.6, 0.43, 0, orange);
    group2.userData.traceTarget = simulation;
    const path = trace(group2, tools, blue, 65, 0.58);
    return (p, vals) => {
      const vy = p.speed * Math.sin(deg(p.angle)),
        vx = p.speed * Math.cos(deg(p.angle));
      const g = { earth: 10, moon: 1.62, mars: 3.71, jupiter: 24.79 }[p.planet] ?? 10;
      const range2 = (2 * vx * vy) / g,
        height = (vy * vy) / (2 * g),
        scale = Math.min(5.2 / range2, 3.05 / height, 2.2);
      target.position.x = -2.6 + range2 * scale;
      fixed.scale.x = Math.max(0.15, (range2 * scale + 0.55) / 5.9);
      fixed.position.x = (target.position.x + launch.position.x) / 2;
      simulation.position.set(-2.6 + scale * vals[1], 0.43 + scale * vals[0], 0);
      path((s) => [-2.6 + range2 * scale * s, 0.43 + scale * 4 * height * s * (1 - s), 0]);
    };
  },
  incline(group2, tools) {
    const slope = box(group2, tools, 4.35, 0.13, 1.55, 0, 0, 0, steel);
    const stripe = box(group2, tools, 0.11, 0.025, 1.48, 0, 0, 0, orange);
    const b = box(group2, tools, 0.46, 0.39, 0.62, 0, 0, 0, orange);
    group2.userData.traceTarget = b;
    const support = rod(group2, tools, steel, 0.1),
      normal2 = arrow(group2, tools, blue),
      gravity = arrow(group2, tools, orange);
    return (p, vals, _t, instruments2) => {
      const angle = deg(p.angle),
        c = Math.cos(angle),
        s = Math.sin(angle);
      const x = (u2) => -2 * c + u2 * c,
        y = (u2) => 0.23 + (4 - u2) * s;
      slope.position.set(x(2), y(2), 0);
      slope.rotation.z = -angle;
      stripe.position.set(x(3.84) + s * 0.08, y(3.84) + c * 0.08, 0);
      stripe.rotation.z = -angle;
      support([x(0.16), 0.14, 0], [x(0.16), y(0.16), 0]);
      const u = 0.19 + (vals[0] / 3) * 3.54;
      const px2 = x(u) + s * 0.27,
        py2 = y(u) + c * 0.27;
      b.position.set(px2, py2, 0);
      b.rotation.z = -angle;
      normal2([px2, py2, 0.45], [px2 + s * 0.86, py2 + c * 0.86, 0.45], instruments2?.vectors !== false);
      gravity([px2, py2, 0.82], [px2, py2 - 0.73, 0.82], instruments2?.vectors !== false);
    };
  },
  spring(group2, tools) {
    box(group2, tools, 5.4, 0.15, 1.4, 0, 0.2, 0, dark);
    box(group2, tools, 4.8, 0.09, 0.16, 0, 0.35, 0, steel);
    box(group2, tools, 0.12, 0.94, 0.9, -2.5, 0.7, 0, steel);
    box(group2, tools, 0.06, 0.02, 1.12, 1.22, 0.3, 0, teal);
    const block = box(group2, tools, 0.62, 0.64, 0.65, 0, 0.72, 0, orange);
    group2.userData.traceTarget = block;

    block.userData.softwareTint = true;
    const { T, geo } = tools;
    const points = Array.from({ length: 241 }, (_, i) => {
      const u = i / 240,
        angle = 20 * Math.PI * u;
      return new T.Vector3(3.34 * u, 0.22 * Math.sin(angle), 0.22 * Math.cos(angle));
    });
    const helix = geo(new T.TubeGeometry(new T.CatmullRomCurve3(points), 240, 0.026, 8, false), blue);
    helix.position.set(-2.44, 0.72, 0);
    group2.add(helix);
    return (_p, vals) => {
      const x = 1.22 + vals[0] * 5.4;
      block.position.x = x;
      helix.scale.x = (x - 0.31 - helix.position.x) / 3.34;
    };
  },
  buoyancy(group2, tools) {
    glass(group2, tools, [4.1, 2.5, 2.6], [0, 1.32, 0], "#9ddce8", 0.052);
    glass(group2, tools, [4, 1.49, 2.52], [0, 0.83, 0], "#269ddd", 0.27);
    const cube = box(group2, tools, 0.77, 0.77, 0.77, 0, 3.36, 0, orange);
    group2.userData.traceTarget = cube;
    const weight = arrow(group2, tools, orange),
      force = arrow(group2, tools, teal);
    const legendA = label(group2, tools, -1.49, 2.74, 0.65, "↓ Сила тяжести", orange);
    const legendB = label(group2, tools, 1.39, 2.74, 0.65, "↑ Сила Архимеда", teal);
    return (p, vals) => {
      const f = Math.min(p.density / 1e3, 1),
        start = 3.36,
        target = p.density > 1e3 ? 0.48 : p.density === 1e3 ? 1.18 : 1.6 + 0.77 * (0.5 - f);
      const u = vals[0],
        blend = u * u * (3 - 2 * u),
        y = start + (target - start) * blend;
      cube.position.y = y;
      weight([-0.57, y, 0.2], [-0.57, y - 0.4 - (0.4 * p.density) / 1400, 0.2]);
      const immersion = Math.max(0, Math.min(1, (1.6 - y + 0.385) / 0.77));
      force([0.57, y, 0.2], [0.57, y + 0.84 * immersion, 0.2]);
      legendA("↓ Сила тяжести");
      legendB("↑ Сила Архимеда");
    };
  },
  reflection(group2, tools) {
    return optics(group2, tools, false);
  },
  refraction(group2, tools) {
    return optics(group2, tools, true);
  },
  ohm(group2, tools) {
    const { body, progress } = stageCircuit(group2, tools, "ohm");
    const heat = label(group2, tools, 0, 1.55, 0, "Q = 0 Дж", orange);
    return (p, vals, t2) => {
      const current2 = vals[1];
      progress(t2 * Math.sqrt(current2) * 0.17, Math.min(1, current2), t2 > 0);
      body.material.emissive.set(orange);
      body.material.emissiveIntensity = Math.min(0.68, vals[0] / 130);
      heat("Q = " + vals[0].toLocaleString("ru-RU", { maximumFractionDigits: 1 }) + " Дж");
    };
  },
  capacitor(group2, tools) {
    const { plates, progress } = stageCircuit(group2, tools, "capacitor");
    const { T } = tools,
      pale = new T.Color(steel),
      chargeColors = [new T.Color(orange), new T.Color(blue)];
    const voltage = label(group2, tools, 0, 1.25, 0, "0,00 В", blue);
    const current2 = label(group2, tools, 0, 1.86, 0, "Ток после запуска", teal);
    return (p, vals, t2) => {
      const q = lim(vals[0] / 12, 1),
        relative = lim((vals[1] * p.resistance) / 12, 1);
      const ended = q >= 1 - Math.exp(-5) - 1e-10;
      plates.forEach((plate, i) => {
        plate.scale.x = q;
        plate.material.color.copy(pale).lerp(chargeColors[i], q);
        plate.material.emissive.copy(chargeColors[i]);
        plate.material.emissiveIntensity = q * 0.55;
      });
      progress(q * 1.3, relative, t2 > 0);
      current2(
        t2 > 0
          ? (ended ? "Ток ≈ " : "Ток ") +
              vals[1].toLocaleString("ru-RU", { minimumFractionDigits: 3, maximumFractionDigits: 3 }) +
              " мА"
          : "Ток после запуска",
      );
      voltage(
        vals[0].toLocaleString("ru-RU", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + " В",
      );
    };
  },
  lc(group2, tools) {
    const { plates, progress } = stageCircuit(group2, tools, "lc");
    const voltage = label(group2, tools, 0, 1.25, 0, "6,00 В");
    const current2 = label(group2, tools, 0, 1.86, 0, "Ток: 0 мА", teal);
    return (p, vals, t2) => {
      const pos2 = vals[0] >= 0;
      const peak = 6 * Math.sqrt((p.capacitance * 1e-6) / (p.inductance * 1e-3)),
        relative = Math.abs(vals[1]) / peak;
      plates.forEach((plate, i) => {
        plate.scale.x = Math.abs(vals[0]) / 6;
        const color = (i === 0) === pos2 ? orange : blue;
        plate.material.color.set(color);
        plate.material.emissive.set(color);
        plate.material.emissiveIntensity = (0.58 * Math.abs(vals[0])) / 6;
      });
      progress((1 - vals[0] / 6) * -0.28, relative, t2 > 0);
      current2(
        relative < 1e-6
          ? "Ток: 0 мА"
          : "Ток " +
              (vals[1] > 0 ? "+" : "−") +
              (1e3 * Math.abs(vals[1])).toLocaleString("ru-RU", { maximumFractionDigits: 2 }) +
              " мА",
      );
      voltage(
        vals[0].toLocaleString("ru-RU", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + " В",
      );
    };
  },
  "standing-wave"(group2, tools) {
    const baseline = rod(group2, tools, steel, 0.018),
      wave = trace(group2, tools, blue, 145),
      envelope = trace(group2, tools, white, 145, 0.38);
    const left = box(group2, tools, 0.12, 1.4, 0.42, 0, 0.78, 0, steel),
      right = box(group2, tools, 0.12, 1.4, 0.42, 0, 0.78, 0, steel);
    const nodes = Array.from({ length: 6 }, () => ball(group2, tools, 0.09, 0, 1.44, 0.012, orange));
    return (p, vals) => {
      const span = p.length * 2.75,
        x = (s) => span * (s - 0.5);
      left.position.x = x(0);
      right.position.x = x(1);
      baseline([x(0), 1.44, 0], [x(1), 1.44, 0]);
      for (const [i, node2] of nodes.entries()) {
        node2.visible = i <= p.harmonic;
        node2.position.x = x(i / p.harmonic);
      }
      envelope((s) => [x(s), 1.44 - 0.63 * Math.sin(Math.PI * p.harmonic * s), 0]);
      wave((s) => [x(s), 1.44 + (vals[0] / 0.08) * 0.63 * Math.sin(Math.PI * p.harmonic * s), 0.026]);
    };
  },
};
export { extraScenes, extraSpecs, extraModels };
