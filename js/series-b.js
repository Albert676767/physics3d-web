function sceneKit(group2, { T, geo }) {
  const add2 = (g, c, x = 0, y = 0, z = 0) => {
    const a = geo(g, c);
    a.position.set(x, y, z);
    group2.add(a);
    return a;
  };
  const box2 = (w, h, d, c, x, y, z) => add2(new T.BoxGeometry(w, h, d), c, x, y, z);
  const sphere = (radius, c, x, y, z) => add2(new T.SphereGeometry(radius, 16, 10), c, x, y, z);
  const glass2 = (g, c, opacity, x, y, z) => {
    const a = new T.Mesh(
      g,
      new T.MeshStandardMaterial({
        color: c,
        transparent: true,
        opacity,
        depthWrite: false,
        roughness: 0.55,
        side: T.DoubleSide,
      }),
    );
    a.position.set(x, y, z);
    group2.add(a);
    return a;
  };
  const v = (x, y, z = 0) => new T.Vector3(x, y, z);
  const beam = (color, width = 0.04) => {
    const geometry = new T.CylinderGeometry(1, 1, 1, 8);
    const a = add2(geometry, color);
    a.material.emissive = new T.Color(color);
    a.material.emissiveIntensity = 0.2;
    const up = v(0, 1);
    return {
      mesh: a,
      set: (start, end, show = true, w = width) => {
        const u = v(...end).sub(v(...start)),
          len = u.length();
        a.visible = show && len > 1e-5;
        if (!a.visible) return;
        a.position.copy(v(...start).addScaledVector(u, 0.5));
        a.quaternion.setFromUnitVectors(up, u.divideScalar(len));
        a.scale.set(w, len, w);
      },
    };
  };
  const fixed = (start, end, color = colors.grid, w = 0.025) => {
    const b = beam(color, w);
    b.set(start, end);
    return b;
  };
  const arrow2 = (color, width = 0.04) => {
    const stem = beam(color, width),
      tip = add2(new T.ConeGeometry(1, 1, 12), color),
      up = v(0, 1);
    return (start, end, show = true) => {
      const diff = v(...end).sub(v(...start)),
        len = diff.length();
      const h = Math.min(0.18, len * 0.4);
      tip.visible = show && h > 0.01;
      if (!tip.visible) {
        stem.set(start, end, false);
        return;
      }
      const u = diff.divideScalar(len);
      tip.position.copy(v(...end).addScaledVector(u, -h / 2));
      tip.quaternion.setFromUnitVectors(up, u);
      tip.scale.set(width * 2.7, h, width * 2.7);
      stem.set(
        start,
        v(...end)
          .addScaledVector(u, -h * 0.8)
          .toArray(),
      );
    };
  };
  const edges = (w, h, d, x, y, z, color = colors.grid) => {
    const a = new T.LineSegments(
      new T.EdgesGeometry(new T.BoxGeometry(w, h, d)),
      new T.LineBasicMaterial({ color }),
    );
    a.position.set(x, y, z);
    group2.add(a);
    return a;
  };
  return { T, box: box2, sphere, glass: glass2, v, beam, fixed, arrow: arrow2, edges, add: add2 };
}
function lightColor(T, nm) {
  const lambda = bounds(nm, 400, 700),
    i = hueStops.findIndex(([limit]) => lambda <= limit);
  const [lo, loHue] = hueStops[Math.max(0, i - 1)],
    [hi, hiHue] = hueStops[i];
  const hue = lo === hi ? hiHue : loHue + ((hiHue - loHue) * (lambda - lo)) / (hi - lo);
  return new T.Color().setHSL(hue / 360, 0.9, 0.61);
}

const TAU = 2 * Math.PI;
const range = (min, max, step, label3, unit = "") => [min, max, step, label3, unit];
const label2 = (key, name, unit = "", digits = 2) => [key, name, unit, digits];
const preset = (name, parameters) => ({ name, parameters });
const bounds = (v, a, b) => Math.max(a, Math.min(v, b));
const fraction = (time, d) => bounds(time / d, 0, 1);
const defaultDuration = 4;
const charge = 1602176634e-28;
const proton = 167262192369e-38;
const molar = { helium: 4e-3, nitrogen: 0.028, oxygen: 0.032 };
const work = { sodium: 2.3, zinc: 4.3 };
const advancedSpecs = {
  diffraction: {
    number: 13,
    name: "Дифракция света",
    topic: "Оптика",
    question: "Как меняется расстояние между полосами?",
    about:
      "Свет падает перпендикулярно решётке. Первый максимум находится под углом θ: sin θ = λ/d. На экране на расстоянии D = 1 м смещение равно D·tan θ. Показаны порядки 0 и \xB11.",
    defaults: { wavelength: 520, spacing: 2 },
    ranges: {
      wavelength: range(400, 700, 10, "Длина волны λ", "нм"),
      spacing: range(1.5, 3, 0.1, "Период решётки d", "мкм"),
    },
    labels: [label2("angle", "Угол 1-го порядка", "°"), label2("offset", "Смещение от центра", "см")],
    presets: [
      preset("Синий свет", { wavelength: 450, spacing: 2 }),
      preset("Зелёный свет", { wavelength: 520, spacing: 2 }),
      preset("Красный свет", { wavelength: 650, spacing: 2 }),
    ],
  },
  isothermal: {
    number: 14,
    name: "Изотермический процесс",
    topic: "Термодинамика",
    question: "Как давление газа зависит от объёма?",
    about:
      "Закон Бойля — Мариотта: pV = p₀V₀. При неизменных температуре и количестве вещества уменьшение объёма увеличивает давление. Начальное давление 100 кПа, частицы показаны схематично.",
    defaults: { initial: 6, final: 3 },
    ranges: { initial: range(2, 8, 1, "Объём до", "л"), final: range(2, 8, 1, "Объём после", "л") },
    labels: [
      label2("volume", "Конечный объём", "л", 0),
      label2("pressure", "Конечное давление", "кПа", 1),
    ],
    presets: [
      preset("Сжатие вдвое", { initial: 6, final: 3 }),
      preset("Расширение вдвое", { initial: 3, final: 6 }),
      preset("Сжатие вчетверо", { initial: 8, final: 2 }),
    ],
  },
  lens: {
    number: 15,
    name: "Тонкая линза",
    topic: "Оптика",
    question: "Где появится изображение предмета?",
    about:
      "1/F = 1/d + 1/f. Фокусное расстояние F равно +10 или −10 см. Отрицательное f означает мнимое изображение; пунктир показывает продолжения лучей. Увеличение равно −f/d.",
    defaults: { distance: 20, lens: "convex" },
    ranges: { distance: range(15, 35, 5, "До предмета", "см") },
    choices: {
      lens: [
        ["convex", "Собирающая"],
        ["concave", "Рассеивающая"],
      ],
    },
    labels: [
      label2("image", "До изображения", "см"),
      label2("magnification", "Увеличение", "\xD7"),
      label2("kind", "Тип изображения"),
    ],
    presets: [
      preset("Двойной фокус", { distance: 20, lens: "convex" }),
      preset("Мнимая точка", { distance: 20, lens: "concave" }),
      preset("Близкий предмет", { distance: 15, lens: "convex" }),
    ],
  },
  "half-mirror": {
    number: 16,
    name: "Полупрозрачное зеркало",
    topic: "Оптика",
    question: "Как делится мощность пучка?",
    about:
      "В идеальном делителе нет поглощения: Pотр = P·R/100, Pпр = P − Pотр. При 100% это идеальное зеркало. Толщина линии условно передаёт мощность.",
    defaults: { reflectance: 50, power: 60 },
    ranges: {
      reflectance: range(0, 100, 10, "Отражение", "%"),
      power: range(10, 100, 10, "Мощность", "мВт"),
    },
    labels: [
      label2("reflected", "Отражённый пучок", "мВт", 0),
      label2("transmitted", "Прошедший пучок", "мВт", 0),
      label2("kind", "Результат"),
    ],
    presets: [
      preset("Поровну", { reflectance: 50, power: 60 }),
      preset("Полное отражение", { reflectance: 100, power: 60 }),
      preset("Прозрачное стекло", { reflectance: 0, power: 60 }),
    ],
  },
  coulomb: {
    number: 17,
    name: "Закон Кулона",
    topic: "Электродинамика",
    question: "Как расстояние влияет на силу?",
    about:
      "Первый закреплённый заряд +1 нКл; второй можно изменить. В вакууме модуль силы F = k·|q₁q₂|/r², где k ≈ 9·10⁹ Н·м²/Кл². Одноимённые заряды отталкиваются, разноимённые притягиваются.",
    defaults: { charge2: -2, distance: 10 },
    ranges: {
      charge2: range(-4, 4, 1, "Второй заряд", "нКл"),
      distance: range(5, 25, 5, "Расстояние", "см"),
    },
    labels: [
      label2("force", "Модуль силы", "мкН"),
      label2("distance", "Расстояние", "см", 0),
      label2("kind", "Взаимодействие"),
    ],
    presets: [
      preset("Притяжение", { charge2: -2, distance: 10 }),
      preset("Дальше вдвое", { charge2: -2, distance: 20 }),
      preset("Отталкивание", { charge2: 2, distance: 10 }),
    ],
  },
  lorentz: {
    number: 18,
    name: "Сила Лоренца",
    topic: "Электродинамика",
    question: "Как магнитное поле искривляет путь?",
    about:
      "Протон летит перпендикулярно полю, направленному от зрителя. F = qvB, r = mv/(qB), T = 2πm/(qB). Скорость по модулю постоянна, сила направлена к центру. Показ замедлен; масштаб одинаков при всех параметрах.",
    defaults: { speed: 200, field: 10 },
    ranges: {
      speed: range(100, 300, 50, "Скорость протона", "км/с"),
      field: range(10, 30, 5, "Магнитное поле B", "мТл"),
    },
    labels: [
      label2("radius", "Радиус траектории", "см"),
      label2("period", "Период", "мкс"),
      label2("force", "Модуль силы", "фН", 3),
    ],
    presets: [
      preset("Слабое поле", { speed: 200, field: 10 }),
      preset("Сильное поле", { speed: 200, field: 20 }),
      preset("Быстрый протон", { speed: 300, field: 10 }),
    ],
  },
  induction: {
    number: 19,
    name: "Индукция в катушке",
    topic: "Электродинамика",
    question: "Как получить большую ЭДС?",
    about:
      "Магнит проходит сквозь катушку. В учебной модели поток одного витка Φ = 0,001·exp(−x²/2), x меняется от −3 до 3. ЭДС = −N·dΦ/dt. В двух половинах пути знаки ЭДС противоположны.",
    defaults: { turns: 200, transit: 4 },
    ranges: { turns: range(100, 500, 100, "Витки"), transit: range(2, 6, 1, "Время прохода", "с") },
    labels: [
      label2("peak", "Пик ЭДС по модулю", "мВ", 1),
      label2("turns", "Число витков", "", 0),
      label2("transit", "Время прохода", "с", 0),
    ],
    presets: [
      preset("Медленно", { turns: 200, transit: 4 }),
      preset("Быстро", { turns: 200, transit: 2 }),
      preset("Больше витков", { turns: 400, transit: 4 }),
    ],
  },
  crane: {
    number: 20,
    name: "Равновесие крана",
    topic: "Механика",
    question: "Когда стрела крана в равновесии?",
    about:
      "Слева груз, справа противовес 2 т на плече 4 м. M = mgl; при равных моментах стрела в равновесии. Её массой пренебрегаем, g = 10 м/с². Поворот условно показывает направление перевеса.",
    defaults: { mass: 2, arm: 4 },
    ranges: { mass: range(1, 4, 1, "Груз", "т"), arm: range(2, 6, 1, "Плечо", "м") },
    labels: [
      label2("left", "Момент слева", "кН·м", 0),
      label2("right", "Момент справа", "кН·м", 0),
      label2("kind", "Равновесие"),
    ],
    presets: [
      preset("Равновесие", { mass: 2, arm: 4 }),
      preset("Длинное плечо", { mass: 2, arm: 6 }),
      preset("Малый груз", { mass: 1, arm: 4 }),
    ],
  },
  molecular: {
    number: 21,
    name: "Скорости молекул",
    topic: "Термодинамика",
    question: "Почему лёгкие молекулы быстрее?",
    about:
      "Для идеального газа vср.кв. = √(3RT/M), E = 3kT/2. Молярные массы гелия, азота и кислорода — 4, 28 и 32 г/моль. Молекулы на сцене движутся с общей среднеквадратичной скоростью, без столкновений друг с другом. Показ условный.",
    defaults: { temperature: 300, gas: "helium" },
    ranges: { temperature: range(100, 900, 100, "Температура", "К") },
    choices: {
      gas: [
        ["helium", "Гелий"],
        ["nitrogen", "Азот"],
        ["oxygen", "Кислород"],
      ],
    },
    labels: [
      label2("speed", "Среднеквадратичная скорость", "м/с", 0),
      label2("energy", "Энергия частицы", "зДж", 2),
    ],
    presets: [
      preset("Холодный гелий", { temperature: 100, gas: "helium" }),
      preset("Нагретый гелий", { temperature: 400, gas: "helium" }),
      preset("Азот", { temperature: 400, gas: "nitrogen" }),
    ],
  },
  photoelectric: {
    number: 22,
    name: "Внешний фотоэффект",
    topic: "Квантовая физика",
    question: "При каком свете вылетают электроны?",
    about:
      "Энергия фотона E = hc/λ. Если E > A, электроны могут покинуть пластину, максимальная кинетическая энергия равна E − A. Работа выхода натрия 2,3 эВ, цинка 4,3 эВ. Ультрафиолет показан условно.",
    defaults: { wavelength: 400, metal: "sodium" },
    ranges: { wavelength: range(200, 700, 25, "Длина волны λ", "нм") },
    choices: {
      metal: [
        ["sodium", "Натрий"],
        ["zinc", "Цинк"],
      ],
    },
    labels: [
      label2("photon", "Энергия фотона", "эВ"),
      label2("kinetic", "Макс. энергия электрона", "эВ"),
      label2("kind", "Результат"),
    ],
    presets: [
      preset("Синий свет", { wavelength: 400, metal: "sodium" }),
      preset("Красный свет", { wavelength: 650, metal: "sodium" }),
      preset("Ультрафиолет", { wavelength: 250, metal: "zinc" }),
    ],
  },
};
const advancedModels = {
  diffraction(p) {
    const radians = Math.asin(p.wavelength / (1e3 * p.spacing)),
      angle = (radians * 180) / Math.PI,
      offset = 100 * Math.tan(radians);
    return { duration: 2, at: (time) => [fraction(time, 2), angle, offset], results: { angle, offset } };
  },
  isothermal(p) {
    const duration = 4,
      pressure = (100 * p.initial) / p.final;
    return {
      duration,
      at: (time) => {
        const v = p.initial + (p.final - p.initial) * fraction(time, duration);
        return [(100 * p.initial) / v, v];
      },
      results: { volume: p.final, pressure },
      plot: { label: "Давление", min: 0, max: Math.max(100, pressure) * 1.12, unit: "кПа" },
    };
  },
  lens(p) {
    const f = p.lens === "convex" ? 10 : -10,
      image = (f * p.distance) / (p.distance - f),
      magnification = -image / p.distance;
    return {
      duration: defaultDuration,
      at: (time) => [fraction(time, defaultDuration), image, magnification],
      results: {
        image,
        magnification,
        kind: image > 0 ? "Действительное, перевёрнутое" : "Мнимое, прямое",
      },
    };
  },
  "half-mirror"(p) {
    const reflected = (p.power * p.reflectance) / 100,
      transmitted = p.power - reflected;
    return {
      duration: defaultDuration,
      at: (time) => [fraction(time, defaultDuration), reflected, transmitted],
      results: {
        reflected,
        transmitted,
        kind: !transmitted
          ? "Полное отражение"
          : !reflected
            ? "Весь свет прошёл"
            : "Мощность разделилась",
      },
    };
  },
  coulomb(p) {
    const force = (90 * Math.abs(p.charge2)) / p.distance ** 2;
    return {
      duration: defaultDuration,
      at: (time) => [fraction(time, defaultDuration), force],
      results: {
        force,
        distance: p.distance,
        kind: p.charge2 < 0 ? "Притяжение" : p.charge2 > 0 ? "Отталкивание" : "Сила равна нулю",
      },
    };
  },
  lorentz(p) {
    const v = p.speed * 1e3,
      B = p.field / 1e3,
      radius = (100 * proton * v) / (charge * B),
      period = ((TAU * proton) / (charge * B)) * 1e6,
      force = charge * v * B * 1e15;
    const duration = defaultDuration,
      angle = (time) => (TAU * fraction(time, duration) * p.field) / 10;
    return {
      duration,
      at: (time) => [radius * Math.sin(angle(time)), angle(time), radius],
      results: { radius, period, force },
      plot: {
        label: "Координата x",
        min: -radius,
        max: radius,
        unit: "см",
        timeUnit: "мкс",
        timeScale: (period * 1e-6 * p.field) / 10 / duration,
      },
    };
  },
  induction(p) {
    const peak = ((p.turns * 6) / p.transit) * Math.exp(-0.5);
    return {
      duration: p.transit,
      at: (time) => {
        const x = 6 * fraction(time, p.transit) - 3;
        return [((p.turns * 6) / p.transit) * x * Math.exp((-x * x) / 2), x];
      },
      results: { peak, turns: p.turns, transit: p.transit },
      plot: { label: "ЭДС", min: -peak * 1.1, max: peak * 1.1, unit: "мВ", timeScale: 1 },
    };
  },
  crane(p) {
    const left = 10 * p.mass * p.arm,
      right = 80,
      tilt = bounds((p.mass * p.arm - 8) * 3, -18, 18);
    return {
      duration: defaultDuration,
      at: (time) => [
        tilt *
          Number(time > 0) *
          fraction(time, defaultDuration) ** 2 *
          (3 - 2 * fraction(time, defaultDuration)),
      ],
      results: {
        left,
        right,
        kind: left === right ? "Моменты равны" : left > right ? "Перевес слева" : "Перевес справа",
      },
    };
  },
  molecular(p) {
    const speed = Math.sqrt((3 * 8.314462618 * p.temperature) / molar[p.gas]),
      energy = 1.5 * 0.01380649 * p.temperature;
    return {
      duration: defaultDuration,
      at: (time) => [speed * 18e-4 * time],
      results: { speed, energy },
    };
  },
  photoelectric(p) {
    const photon = 1239.841984 / p.wavelength,
      kinetic = Math.max(0, photon - work[p.metal]);
    return {
      duration: defaultDuration,
      at: (time) => [fraction(time, defaultDuration), kinetic],
      results: {
        photon,
        kinetic,
        kind: kinetic > 0 ? "Электроны покидают пластину" : "Электроны не покидают пластину",
      },
    };
  },
};
const colors = {
  steel: 6849428,
  grid: 4613493,
  cyan: 5624310,
  mint: 8579782,
  amber: 16751175,
  white: 15333374,
  dark: 2309450,
};
const mix = (a, b, time) => a.map((v, i) => v + (b[i] - v) * time);
const fract = (x) => x - Math.floor(x);
const ping = (x, span) => span - Math.abs((((x % (2 * span)) + 2 * span) % (2 * span)) - span);
const hueStops = [
  [400, 275],
  [450, 236],
  [480, 195],
  [500, 155],
  [520, 128],
  [560, 77],
  [580, 56],
  [600, 29],
  [650, 4],
  [700, 0],
];
const setColor = (mesh, c) => {
  mesh.material.color.set(c);
  if (mesh.material.emissive) mesh.material.emissive.set(c);
};
const advancedScenes = {
  diffraction(group2, h) {
    const k = sceneKit(group2, h);
    k.box(0.62, 0.31, 0.39, colors.steel, -2.62, 1.93, 0);
    k.box(0.1, 1.8, 0.1, colors.white, -2.62, 0.9, 0);
    k.box(0.56, 0.12, 0.46, colors.steel, -2.62, 0.06, 0);
    k.box(0.08, 0.14, 0.14, colors.cyan, -2.29, 1.93, 0);
    k.glass(new k.T.BoxGeometry(0.045, 2.7, 1.46), colors.steel, 0.28, -0.38, 1.93, 0);
    for (let i = 0; i < 13; i++)
      k.fixed(
        [-0.31, 1.93 + (i - 6) * 0.2, -0.7],
        [-0.31, 1.93 + (i - 6) * 0.2, 0.7],
        colors.steel,
        0.014,
      );
    const screen = k.glass(new k.T.BoxGeometry(0.075, 3.78, 1.76), colors.steel, 0.24, 2.61, 1.93, 0);
    screen.name = "diffraction-screen";
    k.edges(0.09, 3.82, 1.8, 2.58, 1.93, 0, colors.steel);
    k.fixed([2.53, 1.93, -0.9], [2.53, 1.93, 0.9], colors.steel, 0.012);
    const rays = Array.from({ length: 4 }, () => k.beam(colors.cyan, 0.02));
    const dots = Array.from({ length: 3 }, (_, i) => {
      const dot = k.sphere(0.1, colors.cyan);
      dot.name = "diffraction-maximum-" + (i - 1);
      dot.material.emissiveIntensity = 0.33;
      return dot;
    });
    const a = [-2.28, 1.93, 0],
      b = [-0.38, 1.93, 0];
    return (p, values) => {
      const [q, , offset] = values,
        c = lightColor(k.T, p.wavelength);
      rays.forEach((r) => setColor(r.mesh, c));
      dots.forEach((d) => setColor(d, c));
      const u = bounds(q * 2, 0, 1);
      rays[0].set(a, mix(a, b, u), q > 0);
      for (let i = 0; i < 3; i++) {
        const end = [2.49, 1.93 + (i - 1) * offset * 0.0287, 0],
          progress = bounds(q * 2 - 1, 0, 1);
        rays[i + 1].set(b, mix(b, end, progress), q > 0.5);
        dots[i].position.set(...end);
        dots[i].visible = q >= 0.99;
      }
    };
  },
  isothermal(group2, h) {
    const k = sceneKit(group2, h);
    const floor = -2.18,
      y = 1.7,
      scale = 0.48,
      span = scale * 8;
    k.edges(4.05, 2.43, 1.74, floor + 2.025, y, 0, colors.steel);
    k.box(0.12, 2.36, 1.7, colors.steel, floor - 0.06, y, 0);
    for (let i = 1; i <= 8; i++)
      k.fixed(
        [floor + i * scale, 2.8, 0.87],
        [floor + i * scale, 2.8 + (i % 2) * 0.075 + 0.088, 0.87],
        colors.amber,
        0.013,
      );
    const gas = k.glass(new k.T.BoxGeometry(1, 2.25, 1.62), colors.cyan, 0.09, floor, y, 0);
    const piston = k.box(0.18, 2.35, 1.7, colors.amber, floor, y, 0);
    const rod2 = k.beam(colors.steel, 0.085),
      support = k.box(0.37, 0.56, 0.47, colors.steel, floor + span + 0.83, y, 0);
    const dots = Array.from({ length: 36 }, (_, i) =>
      k.sphere(0.05 + (i % 3) * 8e-3, i % 4 ? colors.cyan : colors.mint),
    );
    const force = k.arrow(colors.amber);
    return (p, [pressure, volume], time) => {
      const width = volume * scale,
        face = floor + width;
      piston.position.x = face + 0.09;
      gas.position.x = floor + width / 2;
      gas.scale.x = width;
      rod2.set([face + 0.18, y, 0], [support.position.x - 0.18, y, 0]);
      const length = bounds(pressure * 4e-3, 0.3, 1),
        point = Math.min(2.83, face + length + 0.2);
      force([point, 3.01, 0.26], [point - length, 3.01, 0.26]);
      const delta = p.final - p.initial,
        phase = delta === 0 ? time / p.initial : (4 * Math.log(volume / p.initial)) / delta;
      dots.forEach((sphere, i) =>
        sphere.position.set(
          floor + 0.066 + (width - 0.132) * ping(i * 0.713 + phase * (3 + (i % 5) * 0.44), 1),
          0.61 + ping(i * 0.51 + time * (0.63 + (i % 7) * 0.09), 2.16),
          ping(i * 0.57 + time * (0.57 + (i % 3) * 0.11), 1.46) - 0.73,
        ),
      );
    };
  },
  lens(group2, h) {
    const k = sceneKit(group2, h);
    const y = 1.94,
      z = 0.18,
      H = 0.67;
    k.fixed([-2.9, y, z], [2.9, y, z], colors.steel, 0.014);
    k.box(0.14, 0.66, 0.42, colors.steel, 0, 0.33, 0);
    const slats = Array.from({ length: 23 }, (_, i) =>
      k.glass(new k.T.BoxGeometry(1, 0.119, 0.67), colors.cyan, 0.28, 0, y + (i - 11) * 0.119, 0),
    );
    const foci = [k.sphere(0.05, colors.amber), k.sphere(0.05, colors.amber)];
    const object = k.arrow(colors.amber),
      image = k.arrow(colors.mint);
    const main = [k.beam(colors.cyan, 0.021), k.beam(colors.cyan, 0.021), k.beam(colors.amber, 0.017)];
    const dashed = Array.from({ length: 16 }, () => k.beam(colors.mint, 0.014));
    return (p, [q, b, simulation]) => {
      const convex = p.lens === "convex",
        F = convex ? 10 : -10,
        d = p.distance;
      const scale = 2.57 / Math.max(d, Math.abs(b)),
        ox = -d * scale,
        ix = b * scale,
        iy = y + H * simulation;
      slats.forEach((s, i) => {
        const u = (i - 11) / 11;
        s.scale.x = 0.08 + 0.27 * (convex ? 1 - u * u : u * u);
      });
      foci.forEach((f, i) => f.position.set((i ? 1 : -1) * 10 * scale, y, z));
      const a = [ox, y + H, z],
        C = [0, y + H, z],
        O = [0, y, z],
        I = [ix, iy, z];
      object([ox, y, z], a);
      image([ix, y, z], I, q > 0.56);
      const pEnd = convex ? I : [2.6, y + H - (H * 2.6) / (F * scale), z];
      const rEnd = convex ? I : [2.6, y - (H * 2.6) / (d * scale), z];
      const pOut = convex ? pEnd : mix(C, pEnd, Math.min(1, 1.92 / (pEnd[1] - C[1])));
      const rOut = convex ? rEnd : mix(O, rEnd, Math.min(1, 1.78 / (O[1] - rEnd[1])));
      main[0].set(a, C, q > 0);
      main[1].set(C, pOut, q > 0.13);
      main[2].set(a, rOut, q > 0.13);
      dashed.forEach((ray, i) => {
        const origin = i < 8 ? C : O,
          u = (i % 8) / 8;
        ray.set(mix(origin, I, u), mix(origin, I, u + 0.075), !convex && q > 0.48);
      });
    };
  },
  "half-mirror"(group2, h) {
    const k = sceneKit(group2, h),
      plane = [0, 2, 0],
      source = [-2.3, 3.61, 0];
    k.glass(new k.T.BoxGeometry(3.9, 0.064, 1.55), colors.steel, 0.44, ...plane);
    k.edges(3.9, 0.064, 1.55, ...plane, colors.steel);
    const light = k.box(0.53, 0.32, 0.39, colors.steel, -2.42, 3.71, 0);
    light.rotation.z = -0.61;
    k.sphere(0.098, colors.cyan).position.set(-2.2, 3.55, 0);
    k.fixed([0, 0.27, 0], [0, 3.72, 0], colors.grid, 0.014);
    const rays = [k.beam(colors.cyan), k.beam(colors.amber), k.beam(colors.mint)];
    const dots = [
      k.sphere(0.065, colors.cyan),
      k.sphere(0.065, colors.amber),
      k.sphere(0.065, colors.mint),
    ];
    return (p, [q, reflected, transmitted]) => {
      const starts = [source, plane, plane],
        ends = [plane, [2.32, 3.624, 0], [2.32, 0.376, 0]],
        powers = [p.power, reflected, transmitted];
      rays.forEach((r, i) => {
        const expose = i ? q > 0.25 : q > 0;
        r.set(starts[i], ends[i], expose && powers[i] > 0, 9e-3 + powers[i] * 58e-5);
        dots[i].visible = expose && powers[i] > 0;
        dots[i].position.set(...mix(starts[i], ends[i], fract(q * 5 + i * 0.31)));
      });
    };
  },
  coulomb(group2, h) {
    const k = sceneKit(group2, h),
      y = 1.86;
    const a = k.sphere(0.31, colors.amber),
      b = k.sphere(0.31, colors.cyan),
      positions = [a, b];
    const stands = Array.from({ length: 2 }, () => k.box(0.12, 1.56, 0.12, colors.steel, 0, 0.78, 0));
    const plus = Array.from({ length: 2 }, () => [
      k.box(0.24, 0.044, 0.035, colors.white),
      k.box(0.044, 0.24, 0.035, colors.white),
    ]);
    const forces = [k.arrow(colors.mint), k.arrow(colors.mint)];
    return (p, [q, force]) => {
      const space = 0.52 + p.distance * 0.067;
      setColor(b, p.charge2 < 0 ? colors.cyan : p.charge2 > 0 ? colors.amber : colors.steel);
      positions.forEach((s, i) => {
        const sign2 = i ? 1 : -1,
          x = sign2 * space;
        s.position.set(x, y, 0);
        stands[i].position.x = x;
        plus[i].forEach((simulation, j) => {
          simulation.position.set(x, y, 0.32);
          simulation.material.color.set("#14232e");
          simulation.visible = !i || (p.charge2 !== 0 && (!j || p.charge2 > 0));
        });
        const direction = sign2 * Math.sign(p.charge2);
        const length = Math.min(p.charge2 < 0 ? space - 0.34 : 0.9, 0.22 + 0.23 * Math.sqrt(force));
        forces[i](
          [x + 0.35 * direction, y, 0.25],
          [x + (0.35 + length) * direction, y, 0.25],
          q > 0 && force > 0,
        );
      });
    };
  },
  lorentz(group2, h) {
    const k = sceneKit(group2, h),
      center = [0, 1.93, 0.26];
    const marks = [];
    for (let x = -3; x <= 3; x++)
      for (let y = -2; y <= 2; y++) {
        const a = x * 0.75,
          b = 1.93 + y * 0.69;
        marks.push(
          k.fixed([a - 0.07, b - 0.07, -0.19], [a + 0.07, b + 0.07, -0.19], colors.steel, 0.011),
        );
        marks.push(
          k.fixed([a - 0.07, b + 0.07, -0.19], [a + 0.07, b - 0.07, -0.19], colors.steel, 0.011),
        );
      }
    const dot = k.sphere(0.095, colors.amber);
    const circle = new k.T.BufferGeometry(),
      verts = new Float32Array(65 * 3);
    circle.setAttribute("position", new k.T.BufferAttribute(verts, 3));
    const trace2 = new k.T.Line(circle, new k.T.LineBasicMaterial({ color: colors.cyan }));
    trace2.frustumCulled = false;
    group2.add(trace2);
    const vel = k.arrow(colors.mint, 0.028),
      force = k.arrow(colors.amber, 0.029);
    return (p, [, angle, r]) => {
      const rad = r * 0.054,
        orbit2 = (ph) => [rad * Math.sin(ph), center[1] - rad * Math.cos(ph), center[2]];
      const pos2 = orbit2(angle);
      for (let i = 0; i < 65; i++) {
        const xyz = orbit2((Math.min(angle, TAU) * i) / 64);
        verts.set(xyz, i * 3);
      }
      circle.attributes.position.needsUpdate = true;
      trace2.visible = angle > 0;
      dot.position.set(...pos2);
      vel(pos2, [pos2[0] + Math.cos(angle) * 0.55, pos2[1] + Math.sin(angle) * 0.55, pos2[2]]);
      force(pos2, [pos2[0] - Math.sin(angle) * 0.46, pos2[1] + Math.cos(angle) * 0.46, pos2[2]]);
    };
  },
  induction(group2, h) {
    const k = sceneKit(group2, h);
    const loops = Array.from({ length: 13 }, (_, i) => {
      const ring = k.add(
        new k.T.TorusGeometry(0.78, 0.024, 8, 36),
        colors.amber,
        (i - 6) * 0.116,
        1.72,
        0,
      );
      ring.rotation.y = Math.PI / 2;
      return ring;
    });
    const a = k.box(0.48, 0.43, 0.45, colors.amber),
      b = k.box(0.48, 0.43, 0.45, colors.cyan);
    k.fixed([-1.9, 3.1, 0], [1.9, 3.1, 0], colors.steel, 0.018);
    k.fixed([0, 2.98, 0], [0, 3.22, 0], colors.white, 0.018);
    const meter = k.arrow(colors.mint, 0.042);
    const marker = k.sphere(0.053, colors.mint);
    marker.name = "induction-meter-marker";
    return (p, [emf, x], time) => {
      a.position.set(x * 0.78 + 0.23, 1.72, 0);
      b.position.set(x * 0.78 - 0.23, 1.72, 0);
      loops.forEach((ring, i) => (ring.visible = Math.abs(i - 6) < p.turns / 100 + 1));
      const reading = time > 0 ? bounds(emf * 2e-3, -1.84, 1.84) : 0;
      marker.position.set(reading, 3.1, 0.1);
      meter([0, 3.1, 0.1], [reading, 3.1, 0.1], time > 0);
    };
  },
  crane(group2, h) {
    const k = sceneKit(group2, h),
      y = 2.65;
    k.fixed([0, 0.05, 0], [0, y, 0], colors.steel, 0.13);
    k.fixed([-0.8, 0, 0], [0, y - 0.18, 0], colors.grid, 0.052);
    k.fixed([0.8, 0, 0], [0, y - 0.18, 0], colors.grid, 0.052);
    k.sphere(0.16, colors.steel, 0, y, 0.1);
    const arm = k.box(5.58, 0.15, 0.23, colors.amber, 0, y, 0);
    const weights = [k.box(0.58, 1, 0.62, colors.cyan), k.box(0.58, 1, 0.62, colors.mint)];
    const ropes = [k.beam(colors.steel, 0.025), k.beam(colors.steel, 0.025)];
    const vectors = [k.arrow(colors.amber, 0.033), k.arrow(colors.amber, 0.033)];
    return (p, [tilt]) => {
      const phi = (tilt * Math.PI) / 180;
      arm.rotation.z = phi;
      weights.forEach((c, i) => {
        const s = i ? 1.64 : -p.arm * 0.41,
          x = s * Math.cos(phi),
          endY = y + s * Math.sin(phi),
          mass = i ? 2 : p.mass;
        c.position.set(x, endY - 0.82, 0);
        c.scale.y = mass * 0.17;
        ropes[i].set([x, endY, 0], [x, endY - 0.82, 0]);
        vectors[i](
          [x, endY - 0.82 - mass * 0.085, 0.15],
          [x, endY - 0.82 - mass * 0.085 - mass * 0.11, 0.15],
        );
      });
    };
  },
  molecular(group2, h) {
    const k = sceneKit(group2, h);
    k.edges(4.78, 3.28, 2.12, 0, 1.73, 0, colors.steel);
    const dots = Array.from({ length: 40 }, (_, i) =>
      k.sphere(0.063, i % 4 ? colors.cyan : colors.mint),
    );
    return (p, [travel]) => {
      dots.forEach((s, i) => {
        const z = (2 * (i + 0.5)) / dots.length - 1,
          rad = Math.sqrt(1 - z * z),
          u = i * 2.399963;
        const hue = p.gas === "helium" ? colors.cyan : p.gas === "nitrogen" ? 11192063 : colors.mint;
        s.material.color.set(i % 4 ? hue : colors.white);
        s.position.set(
          ping(i * 3.21 + Math.cos(u) * rad * travel, 4.52) - 2.26,
          0.19 + ping(i * 4.312 + Math.sin(u) * rad * travel, 2.99),
          ping(i * 7.21 + z * travel, 1.89) - 0.945,
        );
      });
    };
  },
  photoelectric(group2, h) {
    const k = sceneKit(group2, h);
    const cathode = k.box(0.12, 2.56, 1.39, colors.steel, -1.35, 1.94, 0);
    k.box(0.12, 2.56, 1.39, colors.amber, 2.26, 1.94, 0);
    k.fixed([-1.35, 0, 0], [-1.35, 0.67, 0], colors.steel, 0.1);
    k.fixed([2.26, 0, 0], [2.26, 0.67, 0], colors.steel, 0.1);
    const source = k.box(0.53, 0.34, 1.15, colors.steel, 0.62, 3.82, 0);
    source.rotation.z = 0.6;
    k.sphere(0.11, colors.white).position.set(0.4, 3.66, 0);
    const photons = Array.from({ length: 9 }, () => k.sphere(0.069, colors.amber));
    const electrons = Array.from({ length: 9 }, () => k.sphere(0.056, colors.cyan));
    return (p, [q, kinetic]) => {
      cathode.material.color.set(p.metal === "sodium" ? 10998236 : 7506587);
      const c = lightColor(k.T, p.wavelength);
      photons.forEach((dot, i) => {
        const s = q * 3 + i / 9,
          u = fract(s),
          z = 0.32 * (Math.floor(i / 3) - 1),
          y = 1.64 + 0.29 * (i % 3);
        dot.visible = q > 0;
        setColor(dot, c);
        dot.position.set(...mix([0.62, 3.82, z], [-1.27, y, z], u));
        const electron = electrons[i],
          distance = 4 * u * Math.sqrt(kinetic);
        electron.visible = kinetic > 0 && s >= 1 && q > 0 && distance < 3.41;
        electron.position.set(-1.27 + Math.min(3.41, distance), y + 0.16 * u * ((i % 3) - 1), z);
      });
    };
  },
};
export { advancedScenes, advancedSpecs, advancedModels };
