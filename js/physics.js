import { extraSpecs, extraModels } from "./series-a.js?v=stand2";
import { advancedSpecs, advancedModels } from "./series-b.js?v=stand2";
let planets = {
  earth: { name: "Земля", g: 10 },
  moon: { name: "Луна", g: 1.62 },
  mars: { name: "Марс", g: 3.71 },
  jupiter: { name: "Юпитер", g: 24.79 },
};
let coreSpecs = {
  "free-fall": {
    number: 1,
    name: "Свободное падение",
    topic: "Кинематика",
    question: "Падают ли тяжёлые тела быстрее?",
    about:
      "В вакууме оба тела падают с одинаковым ускорением. Если включить воздух, сопротивление зависит от скорости, а вызванное им замедление зависит ещё и от массы.",
    defaults: { height: 5, light: 0.5, heavy: 2, medium: "vacuum", planet: "earth" },
    ranges: {
      height: [1, 20, 1, "Высота", "м"],
      light: [0.1, 5, 0.1, "Масса синего шара", "кг"],
      heavy: [0.1, 5, 0.1, "Масса оранжевого шара", "кг"],
    },
  },
  pendulum: {
    number: 4,
    name: "Математический маятник",
    topic: "Колебания",
    question: "Что изменится, если удлинить нить?",
    about:
      "При малых углах период маятника равен 2π√(L/g). Чем длиннее нить, тем медленнее колебания. Сопротивлением воздуха пренебрегаем.",
    defaults: { length: 1, angle: 10, planet: "earth" },
    ranges: { length: [0.5, 2, 0.1, "Длина нити", "м"], angle: [5, 15, 1, "Начальный угол", "°"] },
  },
};
let specs = Object.fromEntries(
  Object.entries({ ...coreSpecs, ...extraSpecs, ...advancedSpecs }).sort(
    (a, b) => a[1].number - b[1].number,
  ),
);
let presets = {
  "free-fall": [
    ["Разные массы", 5, 0.5, 2, "vacuum"],
    ["Лёгкий и тяжёлый", 20, 0.2, 3, "air"],
    ["Одинаковые массы", 12, 1, 1, "air"],
  ],
  projectile: [
    ["Пологий бросок", 10, 30],
    ["На дальность", 10, 45],
    ["Высокая дуга", 10, 60],
  ],
  incline: [
    ["Брусок скользит", 15, 0.2],
    ["Трение удерживает", 15, 0.4],
    ["Крутой наклон", 30, 0.2],
  ],
  pendulum: [
    ["Короткая нить", 0.5, 10],
    ["Метровая нить", 1, 10],
    ["Длинная нить", 2, 10],
  ],
  spring: [
    ["Груз 1 кг", 1, 40],
    ["Груз 2 кг", 2, 40],
    ["Жёсткая пружина", 1, 80],
  ],
  buoyancy: [
    ["Куб всплывает", 600],
    ["Куб остаётся в толще воды", 1e3],
    ["Куб тонет", 1200],
  ],
  reflection: [
    ["Вдоль нормали", 0],
    ["Под углом", 35],
    ["Почти вдоль зеркала", 70],
  ],
  refraction: [
    ["Луч входит в воду", 45, "air-water"],
    ["Луч выходит из стекла", 35, "glass-air"],
    ["Внутреннее отражение", 45, "glass-air"],
  ],
  ohm: [
    ["Ток 1 А", 12, 12],
    ["Двойное напряжение", 24, 12],
    ["Двойное сопротивление", 12, 24],
  ],
  capacitor: [
    ["Быстрый заряд", 1, 200],
    ["Постоянная времени 1 с", 2, 500],
    ["Медленный заряд", 5, 500],
  ],
  lc: [
    ["Базовый контур", 5, 2],
    ["Увеличить L в 4 раза", 20, 2],
    ["Увеличить C в 4 раза", 5, 8],
  ],
  "standing-wave": [
    ["Основной тон", 1.5, 1],
    ["Вторая гармоника", 1.5, 2],
    ["Третья гармоника", 1.5, 3],
  ],
};
for (const [id, rows] of Object.entries(presets)) {
  const spec = specs[id],
    keys = [
      ...Object.keys(spec.ranges),
      ...Object.keys(spec.choices ?? {}),
      ...(id === "free-fall" ? ["medium"] : []),
    ];
  spec.presets = rows.map(([name, ...values]) => ({
    name,
    parameters: Object.fromEntries(values.map((v, i) => [keys[i], v])),
  }));
}
let models = { ...extraModels, ...advancedModels };
function normalize(id, input) {
  const s = Object.hasOwn(specs, id) && specs[id];
  if (!s || !input || typeof input !== "object" || Array.isArray(input))
    throw Error("Неизвестный опыт или параметры");
  const p = {};
  for (const [key, [min, max, step]] of Object.entries(s.ranges ?? {})) {
    const v = input[key];
    if (
      typeof v !== "number" ||
      !Number.isFinite(v) ||
      v < min - 1e-8 ||
      v > max + 1e-8 ||
      (Math.abs((v - min) / step - Math.round((v - min) / step)) > 1e-6 && v !== s.defaults[key])
    )
      throw Error("Проверьте диапазон параметров");
    p[key] = Number(v.toPrecision(10));
  }
  if (Object.hasOwn(s.defaults, "planet")) {
    if (typeof input.planet !== "string" || !Object.hasOwn(planets, input.planet))
      throw Error("Выберите планету");
    p.planet = input.planet;
  }
  const choices =
    id === "free-fall"
      ? {
          medium: [
            ["vacuum", "Вакуум"],
            ["air", "Воздух"],
          ],
        }
      : (s.choices ?? {});
  for (const [key, values] of Object.entries(choices)) {
    if (!values.some(([val]) => input[key] === val)) throw Error("Некорректный выбор параметра");
    p[key] = input[key];
  }
  return p;
}
function model(id, raw) {
  const p = normalize(id, raw),
    g = planets[p.planet ?? "earth"].g;
  if (Object.hasOwn(models, id)) return models[id](p, g);
  if (id === "pendulum") {
    const period = 2 * Math.PI * Math.sqrt(p.length / g);
    const duration = 3 * period;
    return {
      duration,
      at: (time) => [p.angle * Math.cos((2 * Math.PI * time) / period)],
      results: { period, cycles: 3, g },
      plot: { label: "Отклонение, °", unit: "°", min: -p.angle, max: p.angle },
    };
  }
  const k = 0.5 * 1.225 * 0.47 * Math.PI * 0.2 ** 2;
  const bodies = [p.light, p.heavy].map((simulation) => {
    if (p.medium === "vacuum") {
      const t3 = Math.sqrt((2 * p.height) / g),
        vAt2 = (s) => g * s;
      return { t: t3, v: vAt2(t3), vAt: vAt2, y: (s) => Math.max(0, p.height - (g * s * s) / 2) };
    }
    const beta = k / simulation,
      a = Math.sqrt(g * beta),
      time = Math.acosh(Math.exp(beta * p.height)) / a;
    const vAt = (s) => Math.sqrt(g / beta) * Math.tanh(a * s);
    return {
      t: time,
      v: vAt(time),
      vAt,
      y: (s) => Math.max(0, p.height - Math.log(Math.cosh(a * s)) / beta),
    };
  });
  function bodiesAt(time) {
    const elapsed = Math.max(0, time);
    return bodies.map((b) =>
      elapsed >= b.t
        ? { height: 0, speed: 0, landed: true }
        : { height: b.y(elapsed), speed: b.vAt(elapsed), landed: false },
    );
  }
  return {
    duration: Math.max(...bodies.map((b) => b.t)),
    at: (time) => bodiesAt(time).map((b) => b.height),
    bodiesAt,
    results: {
      timeLight: bodies[0].t,
      timeHeavy: bodies[1].t,
      speedLight: bodies[0].v,
      speedHeavy: bodies[1].v,
      g,
    },
    plot: { label: "Высота, м", unit: "м", min: 0, max: p.height },
  };
}
export { normalize, model, specs, planets };
