let supported = new Set(["free-fall", "projectile", "incline", "pendulum", "spring"]);
let decimals = new Intl.NumberFormat("ru-RU", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
let signed = new Intl.NumberFormat("ru-RU", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
  signDisplay: "exceptZero",
});
function hasRuler(id) {
  return supported.has(id);
}
function rulerText(id, parameters, values) {
  if (!hasRuler(id) || !Array.isArray(values)) return "";
  const metre = (value, showSign = false) => {
    if (!Number.isFinite(value)) return null;
    const normalized = Math.abs(value) < 5e-3 ? 0 : value;
    return (showSign ? signed : decimals).format(normalized) + " м";
  };
  if (id === "free-fall") {
    if (
      !Number.isFinite(parameters?.height) ||
      !Number.isFinite(values[0]) ||
      !Number.isFinite(values[1])
    )
      return "";
    const path = (h) => Math.max(0, Math.min(parameters.height, parameters.height - h));
    return "Путь: синий " + metre(path(values[0])) + " / оранжевый " + metre(path(values[1]));
  }
  const measurement = {
    projectile: ["Дальность", values[1]],
    incline: ["Путь", values[0]],
    pendulum: ["Длина нити", parameters?.length],
    spring: ["Смещение", values[0]],
  }[id];
  const displayed = metre(measurement[1], id === "spring");
  return displayed ? measurement[0] + ": " + displayed : "";
}
export { hasRuler, rulerText };
