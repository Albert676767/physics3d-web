import { normalize, model } from "./physics.js?v=stand2";
let assignments = {
  "free-fall": {
    question: "Как воздух влияет на время падения двух шаров одинакового размера, но разной массы?",
    law: "Без воздуха h = gt²/2. Сила сопротивления пропорциональна квадрату скорости.",
    values: [
      [12, 0.2, 3],
      [12, 0.2, 3],
    ],
  },
  projectile: {
    question: "При каком из двух углов мяч улетит дальше с одинаковой начальной скоростью?",
    law: "Дальность L = v² sin(2α) / g",
    values: [
      [10, 30],
      [10, 45],
    ],
  },
  incline: {
    question: "Сравни ускорения. При каком трении брусок остаётся на месте?",
    law: "a = g (sin α − μ cos α). Если μ ≥ tg α, брусок остаётся в покое.",
    values: [
      [15, 0.2],
      [15, 0.4],
    ],
  },
  pendulum: {
    question: "Как изменится период, если увеличить длину нити в четыре раза?",
    law: "Для малых углов T = 2π√(L/g)",
    values: [
      [0.5, 10],
      [2, 10],
    ],
  },
  spring: {
    question: "Как изменится период при увеличении массы в четыре раза?",
    law: "Период пружинного маятника T = 2π√(m/k)",
    values: [
      [0.5, 40],
      [2, 40],
    ],
  },
  buoyancy: {
    question: "При какой плотности куб опустится на дно? Сравни силу Архимеда и вес вытесненной воды.",
    law: "Сила Архимеда равна ρ воды \xD7 g \xD7 погружённый объём.",
    values: [[600], [1200]],
  },
  reflection: {
    question: "Проверь равенство углов падения и отражения для двух положений источника.",
    law: "Угол падения равен углу отражения. Оба отсчитываются от нормали.",
    values: [[20], [60]],
  },
  refraction: {
    question: "В какой среде луч сильнее отклоняется от исходного направления при входе из воздуха?",
    law: "Закон Снеллиуса n₁ sin α = n₂ sin β",
    values: [
      [45, 0],
      [45, 1],
    ],
  },
  ohm: {
    question: "Удвой напряжение при том же сопротивлении. Во сколько раз изменятся ток и мощность?",
    law: "I = U/R, P = UI, Q = Pt",
    values: [
      [12, 12],
      [24, 12],
    ],
  },
  capacitor: {
    question: "Как сопротивление влияет на время заряда до 99,3% напряжения источника?",
    law: "τ = RC, U(t) = 12(1 − exp(−t/τ))",
    values: [
      [1, 500],
      [2, 500],
    ],
  },
  lc: {
    question: "Как изменятся период и частота, если увеличить индуктивность в четыре раза?",
    law: "Формула Томсона T = 2π√(LC), f = 1/T",
    values: [
      [5, 5],
      [20, 5],
    ],
  },
  "standing-wave": {
    question: "Сравни число узлов и частоту основной и второй гармоник при той же длине струны.",
    law: "Длина волны λ = 2L/n, f = v/λ",
    values: [
      [1.5, 1],
      [1.5, 2],
    ],
  },
  diffraction: {
    question: "Сравни положения первых максимумов синего и красного света при одном периоде решётки.",
    law: "Для первого порядка d sin θ = λ, x = D tg θ",
    values: [
      [450, 2],
      [650, 2],
    ],
  },
  isothermal: {
    question: "Как изменится давление, если сжать газ вдвое или вчетверо при той же температуре?",
    law: "Изотермический процесс pV = const",
    values: [
      [8, 4],
      [8, 2],
    ],
  },
  lens: {
    question: "Что изменится при замене собирающей линзы рассеивающей?",
    law: "1/F = 1/d + 1/f. Фокусное расстояние F равно +10 или −10 см",
    values: [
      [20, 0],
      [20, 1],
    ],
  },
  "half-mirror": {
    question: "Сравни мощности пучков при отражении 50% и 100%.",
    law: "В идеальном делителе нет поглощения. Доля отражения R задаётся в процентах",
    values: [
      [50, 60],
      [100, 60],
    ],
  },
  coulomb: {
    question: "Во сколько раз ослабевает взаимодействие при удвоении расстояния?",
    law: "Два закреплённых заряда в вакууме. Первый +1 нКл, второй от −4 до +4 нКл",
    values: [
      [-2, 10],
      [-2, 20],
    ],
  },
  lorentz: {
    question: "Как удвоение магнитной индукции изменит радиус и период?",
    law: "Протон летит перпендикулярно магнитному полю. B направлено от зрителя",
    values: [
      [200, 10],
      [200, 20],
    ],
  },
  induction: {
    question: "Что происходит с пиковой ЭДС при сокращении времени прохода вдвое?",
    law: "Магнит проходит сквозь катушку. В учебной модели поток одного витка Φ = 0,001·exp(−x²/2), x меняется от −3 до 3",
    values: [
      [200, 4],
      [200, 2],
    ],
  },
  crane: {
    question: "Как увеличение плеча при том же грузе меняет равновесие крана?",
    law: "Груз в тоннах на левом плече. Справа противовес 2 т на плече 4 м",
    values: [
      [2, 4],
      [2, 6],
    ],
  },
  molecular: {
    question: "Во сколько раз меняется скорость при увеличении температуры в четыре раза?",
    law: "Модель идеального газа. vкв = √(3RT/M), E = 3kT/2",
    values: [
      [100, 0],
      [400, 0],
    ],
  },
  photoelectric: {
    question: "Сравни действие синего и красного света на натрий.",
    law: "Свет падает на металлическую пластину в вакууме. E = hc/λ",
    values: [
      [400, 0],
      [650, 0],
    ],
  },
};
let PLACES = { earth: "Земля", moon: "Луна", mars: "Марс", jupiter: "Юпитер" };
let METRICS = {
  "free-fall": [
    ["timeLight", "Время · синий шар", "с", 3],
    ["timeHeavy", "Время · оранжевый шар", "с", 3],
    ["speedLight", "Скорость · синий шар", "м/с", 2],
    ["speedHeavy", "Скорость · оранжевый шар", "м/с", 2],
  ],
  pendulum: [
    ["period", "Период", "с", 3],
    ["cycles", "Число колебаний", "", 0],
  ],
};
let format = (v, d = 4) => {
  if (v === null || v === undefined) return "—";
  if (typeof v !== "number") return String(v);
  if (!Number.isFinite(v)) return "—";
  if (v !== 0 && (Math.abs(v) < 10 ** -d || Math.abs(v) >= 1e7))
    return v.toExponential(Math.min(d, 3)).replace(".", ",");
  return new Intl.NumberFormat("ru-RU", { maximumFractionDigits: d }).format(v);
};
let same = (a, b) =>
  a === b || (typeof a === "number" && typeof b === "number" && Math.abs(a - b) < 1e-8);
function makeTrialParameters(id, spec2, index) {
  const values = Object.hasOwn(assignments, id) ? assignments[id].values[index] : null;
  if (!values || !spec2?.defaults) return null;
  const output = { ...spec2.defaults };
  const keys = Object.keys(spec2.defaults).filter((k) => k !== "planet" && k !== "medium");
  const chosen = keys.length
    ? keys
    : [...Object.keys(spec2.ranges ?? {}), ...Object.keys(spec2.choices ?? {})];
  for (let i = 0; i < values.length; i++) {
    const key = chosen[i];
    if (!key) continue;
    const setup = spec2.choices?.[key],
      selected = setup?.[values[i]];
    output[key] = selected ? selected[0] : values[i];
  }
  if ("planet" in output) output.planet = "earth";
  if (id === "free-fall") output.medium = index === 0 ? "vacuum" : "air";
  return output;
}
function matchesTrial(parameters, trial) {
  if (!plain(parameters) || !plain(trial)) return false;
  const keys = Object.keys(trial);
  return (
    keys.length > 0 &&
    keys.length === Object.keys(parameters).length &&
    keys.every((k) => Object.hasOwn(parameters, k) && same(parameters[k], trial[k]))
  );
}
function node(tag, text, cls) {
  const a = document.createElement(tag);
  if (text != null) a.textContent = text;
  if (cls) a.className = cls;
  return a;
}
function action(text, fn, { primary = false, disabled = false } = {}) {
  const b = node("button", text, primary ? "primary" : null);
  b.type = "button";
  b.disabled = disabled;
  b.addEventListener("click", fn);
  return b;
}
function parameterLabel(spec2, k) {
  return (
    spec2?.ranges?.[k]?.[3] ??
    spec2?.choiceLabels?.[k] ??
    spec2?.parameterLabels?.[k] ??
    {
      planet: "Планета",
      medium: "Среда",
      lens: "Тип линзы",
      glass: "Среда",
      material: "Материал",
      media: "Среды",
      metal: "Металл",
      gas: "Газ",
    }[k] ??
    k
  );
}
function parameterValue(spec2, k, v) {
  if (k === "planet") return PLACES[v] ?? String(v);
  if (k === "medium" && v === "air") return "Воздух";
  if (k === "medium" && v === "vacuum") return "Вакуум";
  const choice2 = spec2?.choices?.[k]?.find(([id]) => id === v);
  const unit = spec2?.ranges?.[k]?.[4];
  return choice2?.[1] ?? format(v) + (unit ? (unit === "°" ? unit : " " + unit) : "");
}
function conditions(params2, spec2) {
  return Object.entries(params2 ?? {})
    .map(([k, v]) => parameterLabel(spec2, k) + ": " + parameterValue(spec2, k, v))
    .join(" · ");
}
function resultFields(run, spec2) {
  const results = run?.results ?? {};
  const labels = spec2?.labels ?? METRICS[run?.experiment];
  if (!labels)
    return Object.entries(results)
      .filter(([k]) => k !== "g")
      .map(([k, v]) => [k, format(v)]);
  return labels.flatMap(([k, label3, unit, digits]) => {
    if (!Object.hasOwn(results, k)) return [];
    const v = results[k];
    return [
      [
        label3,
        format(v, digits ?? 4) +
          (unit && typeof v === "number" ? (unit === "°" ? unit : " " + unit) : ""),
      ],
    ];
  });
}
function stamp(run) {
  if (!run?.createdAt) return "";
  const d = new Date(run.createdAt);
  return Number.isNaN(d.getTime())
    ? ""
    : d.toLocaleString("ru-RU", { dateStyle: "short", timeStyle: "short" });
}
function list(fields, cls) {
  const dl = node("dl", null, cls);
  for (const [label3, value] of fields) dl.append(node("dt", label3), node("dd", value));
  if (!fields.length) dl.append(node("dt", "Результат"), node("dd", "—"));
  return dl;
}
let plain = (value) => value !== null && typeof value === "object" && !Array.isArray(value);
let validTime = (value) =>
  typeof value === "string" && value.length <= 40 && Number.isFinite(Date.parse(value));
let legacy = (run) => Boolean(run?.legacyGravity ?? run?.LegacyGravity);
let metricMatches = (actual, expected) => {
  if (typeof expected === "number")
    return (
      typeof actual === "number" &&
      Number.isFinite(actual) &&
      Math.abs(actual - expected) <= Math.max(1e-10, Math.abs(expected) * 1e-8)
    );
  return actual === expected;
};
function cleanRun(run, id, { verifyCurrent = false } = {}) {
  if (
    !plain(run) ||
    typeof id !== "string" ||
    !Object.hasOwn(assignments, id) ||
    run.experiment !== id ||
    !plain(run.parameters) ||
    !plain(run.results)
  )
    return null;
  try {
    const parameters = normalize(id, run.parameters);
    const expected = model(id, parameters).results;
    const results = {};
    for (const name of Object.keys(expected)) {
      if (!Object.hasOwn(run.results, name)) continue;
      const value = run.results[name];
      if (
        (typeof value === "number" && Number.isFinite(value)) ||
        (typeof value === "string" && value.length <= 160) ||
        (value === null && expected[name] === null)
      )
        results[name] = value;
    }
    if (
      !Object.keys(results).length ||
      (verifyCurrent &&
        (!validTime(run.createdAt) ||
          legacy(run) ||
          Object.keys(expected).some(
            (k) => !Object.hasOwn(results, k) || !metricMatches(results[k], expected[k]),
          )))
    )
      return null;
    return {
      experiment: id,
      parameters,
      results,
      createdAt: validTime(run.createdAt) ? new Date(run.createdAt).toISOString() : undefined,
      ...(Number.isSafeInteger(run.id) && run.id > 0 ? { id: run.id } : {}),
      ...(legacy(run) ? { legacyGravity: true } : {}),
    };
  } catch {
    return null;
  }
}
let validateCompletedRun = (run, id = run?.experiment) => cleanRun(run, id, { verifyCurrent: true });
function readDraft(id, spec2) {
  const draft2 = { conclusion: "", trials: [null, null], last: null };
  try {
    const raw =
      sessionStorage.getItem("physics3d-lab-v2:" + id) ??
      sessionStorage.getItem("physics3d-lab-v1:" + id);
    if (!raw || raw.length > 2e5) return draft2;
    const read = JSON.parse(raw);
    if (!plain(read)) return draft2;
    if (typeof read.conclusion === "string") draft2.conclusion = read.conclusion.slice(0, 180);
    if (Array.isArray(read.trials) && read.trials.length === 2) {
      for (let i = 0; i < 2; i++) {
        const run = cleanRun(read.trials[i], id, { verifyCurrent: true });
        if (run && matchesTrial(run.parameters, makeTrialParameters(id, spec2, i)))
          draft2.trials[i] = run;
      }
    }
    draft2.last = cleanRun(read.last, id, { verifyCurrent: true });
  } catch {}
  return draft2;
}
function saveDraft(id, draft2) {
  try {
    sessionStorage.setItem("physics3d-lab-v2:" + id, JSON.stringify(draft2));
  } catch {}
}
function buildChart(run) {
  const samples = run.series;
  if (!Array.isArray(samples)) return null;
  const data = samples
    .slice(0, 200)
    .filter((p) => Number.isFinite(p?.time) && Array.isArray(p.values) && Number.isFinite(p.values[0]));
  if (data.length < 2) return null;
  const ys = data.flatMap((p) => p.values.filter(Number.isFinite));
  const first = data[0].time,
    last2 = data.at(-1).time;
  if (last2 <= first) return null;
  const lo = Math.min(...ys),
    hi = Math.max(...ys);
  const label3 = run.seriesLabel || "График опыта",
    timeUnit = run.seriesTimeUnit || "с";
  const width = 690,
    height = 202,
    offset = 100,
    right = 672,
    top = 21,
    bottom = 162;
  const x = (t2) => offset + ((right - offset) * (t2 - first)) / (last2 - first);
  const y = (v) => (hi === lo ? (top + bottom) / 2 : bottom - ((bottom - top) * (v - lo)) / (hi - lo));
  const svg = (tag, attrs, text) => {
    const a = document.createElementNS("http://www.w3.org/2000/svg", tag);
    for (const [k, v] of Object.entries(attrs)) a.setAttribute(k, v);
    if (text != null) a.textContent = text;
    return a;
  };
  const fig = node("figure", null, "p3d-lab-chart");
  fig.append(node("figcaption", label3));
  const chart = svg("svg", {
    viewBox: "0 0 " + width + " " + height,
    role: "img",
    "aria-label": label3,
  });
  for (let i = 0; i <= 4; i++) {
    const gy = top + ((bottom - top) * i) / 4,
      value = hi - ((hi - lo) * i) / 4;
    chart.append(svg("line", { x1: offset, x2: right, y1: gy, y2: gy, stroke: "#d7dbe0" }));
    if (hi !== lo || i === 2)
      chart.append(
        svg(
          "text",
          { x: offset - 7, y: gy + 4, "text-anchor": "end", fill: "#26343e", "font-size": 14 },
          format(value),
        ),
      );
  }
  for (let i = 0; i <= 4; i++) {
    const t2 = first + ((last2 - first) * i) / 4;
    chart.append(
      svg(
        "text",
        { x: x(t2), y: bottom + 24, "text-anchor": "middle", fill: "#26343e", "font-size": 14 },
        format(t2 * ({ мс: 1e3, мкс: 1e6 }[timeUnit] ?? 1), 4) + (i === 4 ? " " + timeUnit : ""),
      ),
    );
  }
  const palette = ["#126b93", "#ae4603", "#385998"];
  for (let i = 0; i < Math.min(3, data[0].values.length); i++) {
    const points = data
      .filter((d) => Number.isFinite(d.values[i]))
      .map((d) => x(d.time).toFixed(2) + "," + y(d.values[i]).toFixed(2));
    if (points.length >= 2)
      chart.append(
        svg("polyline", {
          points: points.join(" "),
          fill: "none",
          stroke: palette[i],
          "stroke-width": 2.4,
        }),
      );
  }
  fig.append(chart);
  return fig;
}
function mountWorkflows({ getCurrent, openExperiment, notify, lookupSpec, makeRunSeries }) {
  if (typeof getCurrent !== "function" || typeof openExperiment !== "function")
    throw new Error("Для лабораторных нужны данные опыта.");
  const dialog = node("dialog", null, "p3d-workflow"),
    title = node("h2", "Лабораторная работа"),
    body = node("div", null, "p3d-workflow-body");
  title.id = "p3d-workflow-title";
  dialog.setAttribute("aria-labelledby", title.id);
  const header = node("header", null, "p3d-workflow-head");
  const close = action("\xD7", () => dialog.close());
  close.setAttribute("aria-label", "Закрыть");
  header.append(title, close);
  dialog.append(header, body);
  document.body.append(dialog);
  const printable = node("section", null, "p3d-print-only");
  printable.id = "p3d-lab-print";
  printable.setAttribute("aria-hidden", "true");
  document.body.append(printable);
  window.addEventListener("afterprint", () => {
    document.body.classList.remove("p3d-print-mode");
  });
  const message2 = node("p", "", "p3d-workflow-feedback");
  message2.setAttribute("role", "status");
  const feedback = (text) => {
    if (dialog.open) message2.textContent = text;
    else notify?.(text);
  };
  const clearPrint = () => document.body.classList.remove("p3d-print-mode");
  dialog.addEventListener("close", clearPrint);
  const show = (label3, ...children) => {
    clearPrint();
    title.textContent = label3;
    message2.textContent = "";
    body.replaceChildren(...children, message2);
    dialog.scrollTop = 0;
    if (!dialog.open) dialog.showModal();
  };
  const specFor = (id) => {
    const current2 = getCurrent() ?? {};
    return lookupSpec?.(id) ?? (current2.experiment === id ? current2.spec : null);
  };
  const drafts = new Map();
  function getDraft(id) {
    if (!drafts.has(id)) drafts.set(id, readDraft(id, specFor(id)));
    return drafts.get(id);
  }
  const done = (run) => validateCompletedRun(run);
  function enriched(run) {
    let series = [];
    try {
      const lab = model(run.experiment, run.parameters),
        plot2 = lab.plot;
      if (plot2 && !legacy(run)) {
        const possible = makeRunSeries?.(run.experiment, run.parameters);
        const points = Array.isArray(possible) ? possible : possible?.series;
        const raw =
          Array.isArray(points) && points.length >= 2
            ? points
            : Array.from({ length: 61 }, (_, i) => {
                const t2 = (lab.duration * i) / 60;
                return { time: t2 * (plot2.timeScale ?? 1), values: lab.at(t2) };
              });
        const dimensions = run.experiment === "free-fall" ? 2 : 1;
        series = raw
          .slice(0, 200)
          .filter(
            (p) =>
              Number.isFinite(p?.time) &&
              p.time >= 0 &&
              Array.isArray(p.values) &&
              Number.isFinite(p.values[0]),
          )
          .map((p) => ({ time: p.time, values: p.values.slice(0, dimensions) }));
        const label3 = plot2.label,
          unit = plot2.unit;
        return {
          ...run,
          series,
          seriesLabel:
            label3 +
            (unit && !label3.endsWith(", " + unit) && !label3.endsWith(" (" + unit + ")")
              ? ", " + unit
              : ""),
          seriesTimeUnit: plot2.timeUnit ?? "с",
        };
      }
    } catch {}
    return run;
  }
  function onCompleted(run) {
    if (run?.experiment !== getCurrent()?.experiment) return;
    const copy = done(run);
    if (!copy) return;
    const id = copy.experiment,
      draft2 = getDraft(id),
      spec2 = specFor(id);
    const newer = (old) => !old || Date.parse(copy.createdAt) >= Date.parse(old.createdAt);
    let changed = false;
    if (newer(draft2.last)) {
      draft2.last = copy;
      changed = true;
    }
    for (let i = 0; i < 2; i++)
      if (newer(draft2.trials[i]) && matchesTrial(copy.parameters, makeTrialParameters(id, spec2, i))) {
        draft2.trials[i] = copy;
        changed = true;
      }
    if (changed) saveDraft(id, draft2);
  }
  function printRuns(runs, headings, conclusion) {
    const clean = runs.map(done);
    if (!clean.length || clean.some((run) => !run || run.experiment !== clean[0].experiment))
      return feedback("Сначала заверши опыт.");
    if (typeof window.print !== "function") return feedback("Печать недоступна в этом браузере.");
    const id = runs[0].experiment,
      assignment = assignments[id],
      spec2 = specFor(id);
    printable.replaceChildren(
      node("p", "ФИЗИКА В 3D · ЛАБОРАТОРНАЯ РАБОТА", "p3d-report-kicker"),
      node("h1", spec2?.name ?? id),
    );
    if (assignment) {
      printable.append(
        node("p", "Вопрос: " + assignment.question),
        node("p", "Формула: " + assignment.law),
      );
    }
    clean.forEach((value, i) => {
      const run = enriched(value),
        block = node("section", null, "p3d-report-block");
      block.append(node("h2", headings[i]), node("p", conditions(run.parameters, spec2)));
      if (stamp(run)) block.append(node("p", stamp(run), "p3d-report-date"));
      block.append(list(resultFields(run, spec2), "p3d-metrics"));
      const graph = buildChart(run);
      if (graph) block.append(graph);
      printable.append(block);
    });
    const concl = node("section");
    concl.append(
      node("h2", "Вывод"),
      node(
        "p",
        conclusion || "___________________________________________________",
        "p3d-report-conclusion",
      ),
    );
    printable.append(concl);
    document.body.classList.add("p3d-print-mode");
    try {
      window.print();
    } catch {
      document.body.classList.remove("p3d-print-mode");
      feedback("Не удалось открыть печать. Попробуй ещё раз.");
    }
  }
  function printCurrent(run) {
    const current2 = getCurrent() ?? {},
      id = run?.experiment ?? current2.experiment,
      draft2 = id ? getDraft(id) : null;
    const value = done(run) ?? draft2?.last;
    if (!value) return feedback("Сначала заверши опыт.");
    printRuns([value], ["Последний завершённый опыт"], draft2?.conclusion ?? "");
  }
  function openLab() {
    const current2 = getCurrent() ?? {},
      id = current2.experiment;
    const assignment = assignments[id],
      spec2 = current2.spec ?? specFor(id);
    if (!assignment || !spec2) return notify?.("Сначала выбери опыт.");
    const draft2 = getDraft(id);
    const number = Object.keys(assignments).indexOf(id) + 1;
    const kicker = node(
      "p",
      "ОПЫТ " + String(number).padStart(2, "0") + " / " + String(Object.keys(assignments).length),
      "p3d-workflow-kicker",
    );
    const question = node("h3", assignment.question),
      hint = node(
        "p",
        "Выбери серию и нажми «Старт». В опытах с выбором планеты обе серии проходят на Земле.",
        "p3d-workflow-muted",
      );
    const trialGrid = node("div", null, "p3d-trials");
    ["А", "Б"].forEach((letter, i) => {
      const params2 = makeTrialParameters(id, spec2, i),
        observed = draft2.trials[i],
        trial = node("article", null, "p3d-trial");
      const head = node("header");
      head.append(
        node("h3", "Серия " + letter),
        node("span", observed ? "Готово" : "Не выполнена", observed ? "p3d-flag p3d-good" : "p3d-flag"),
      );
      trial.append(head, node("p", conditions(params2, spec2)));
      if (observed) trial.append(list(resultFields(observed, spec2), "p3d-metrics"));
      trial.append(
        action(
          observed ? "Повторить серию " + letter : "Выбрать серию " + letter,
          () => {
            dialog.close();
            openExperiment(id, params2);
            notify?.("Серия " + letter + " готова. Нажми «Старт».");
          },
          { primary: !observed, disabled: !params2 },
        ),
      );
      trialGrid.append(trial);
    });
    const conclusion = node("label", "Вывод", "p3d-conclusion"),
      area2 = node("textarea");
    area2.value = draft2.conclusion || "";
    area2.maxLength = 180;
    area2.rows = 3;
    area2.placeholder = "Запиши свой вывод для отчёта";
    area2.addEventListener("input", () => {
      draft2.conclusion = area2.value;
      saveDraft(id, draft2);
    });
    conclusion.append(area2);
    const actions = node("div", null, "p3d-workflow-actions");
    actions.append(
      action("PDF последнего опыта", () => printCurrent(), { disabled: !draft2.last }),
      action(
        "PDF серий А и Б",
        () => printRuns(draft2.trials, ["Серия А", "Серия Б"], draft2.conclusion),
        { primary: true, disabled: !draft2.trials.every(Boolean) },
      ),
    );
    show(
      "Лабораторная работа",
      kicker,
      question,
      hint,
      trialGrid,
      conclusion,
      actions,
      node("p", "В окне печати выбери «Сохранить как PDF».", "p3d-workflow-muted"),
    );
  }
  function openCompare(records) {
    const rows = Array.isArray(records)
      ? records.map((run) => cleanRun(run, run?.experiment)).filter(Boolean)
      : [];
    const first = rows[0];
    if (!first) {
      show("Сравнение", node("p", "Нужны два завершённых запуска одного опыта."));
      return;
    }
    const { experiment: id } = first,
      spec2 = specFor(id);
    const ids2 = new Set(),
      settings2 = new Set([JSON.stringify(first.parameters)]);
    if (first.id != null) ids2.add(first.id);
    const candidates = rows.slice(1).filter((r) => {
      if (r.experiment !== id || legacy(r) !== legacy(first)) return false;
      const key = JSON.stringify(r.parameters);
      if (settings2.has(key) || (r.id != null && ids2.has(r.id))) return false;
      settings2.add(key);
      if (r.id != null) ids2.add(r.id);
      return true;
    });
    if (!candidates.length) {
      show(
        "Сравнение",
        node("h3", "Нужен ещё один результат"),
        node(
          "p",
          legacy(first)
            ? "Для сравнения нужны два архивных запуска с прежним g."
            : "Повтори этот опыт, измени хотя бы один параметр, среду или планету и заверши запуск.",
        ),
      );
      return;
    }
    const heading2 = node("h3", spec2?.name ?? id),
      difference = node("p", null, "p3d-workflow-kicker");
    const cards = node("div", null, "p3d-trials");
    const describe = (run, letter) => {
      const card = node("article", null, "p3d-trial"),
        head = node("header");
      head.append(node("h3", "Результат " + letter), node("span", stamp(run), "p3d-flag"));
      card.append(
        head,
        node("p", conditions(run.parameters, spec2)),
        list(resultFields(run, spec2), "p3d-metrics"),
      );
      return card;
    };
    const chooser = node("label", "Сравнить с запуском", "p3d-compare-select"),
      select = node("select");
    candidates.forEach((row, i) => {
      const o = node(
        "option",
        (stamp(row) || "Результат " + (i + 1)) + " · " + conditions(row.parameters, spec2),
      );
      o.value = String(i);
      select.append(o);
    });
    chooser.append(select);
    const update = () => {
      const candidate = candidates[Number(select.value)],
        keys = new Set([...Object.keys(first.parameters), ...Object.keys(candidate.parameters)]);
      const diff = [...keys]
        .filter((k) => !same(first.parameters[k], candidate.parameters[k]))
        .map((k) => parameterLabel(spec2, k));
      difference.textContent =
        "Отличия: " + (diff.length ? diff.join(", ") : "исходные условия совпадают");
      cards.replaceChildren(describe(first, "А"), describe(candidate, "Б"));
    };
    select.addEventListener("change", update);
    update();
    show("Сравнение", heading2, ...(candidates.length > 1 ? [chooser] : []), difference, cards);
  }
  return { openLab, onCompleted, openCompare, printCurrent };
}
export { conditions, resultFields, mountWorkflows, makeTrialParameters, matchesTrial };
