const visible = new Set();
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
let timer;
function sync() {
  clearInterval(timer);
  if (
    !visible.size ||
    document.hidden ||
    reduced.matches ||
    document.documentElement.dataset.motion === "off"
  )
    return;
  draw();
  timer = setInterval(draw, 1000 / 9);
}
function draw() {
  const tick = Math.floor(performance.now() * 0.009);
  for (const canvas of visible) {
    const index = Number(canvas.dataset.index);
    if (!canvas.atlas) {
      canvas.atlas = new Image();
      canvas.atlas.src = "./img/motion/Motion" + index + ".png";
    }
    if (!canvas.atlas.naturalWidth || !canvas.atlas.complete) continue;
    const k = Math.min(15, (tick + index * 3) % 20);
    if (canvas.frame === k) continue;
    canvas.frame = k;
    canvas
      .getContext("2d")
      .drawImage(canvas.atlas, (k % 4) * 256, (3 - Math.floor(k / 4)) * 160, 256, 160, 0, 0, 256, 160);
  }
}
const observer = new IntersectionObserver((entries) => {
  for (const { target, isIntersecting } of entries) {
    if (isIntersecting && target.isConnected) visible.add(target);
    else visible.delete(target);
  }
  sync();
});
document.addEventListener("visibilitychange", sync);
reduced.addEventListener("change", sync);
new MutationObserver(sync).observe(document.documentElement, {
  attributes: true,
  attributeFilter: ["data-motion"],
});
export function clearPreviews() {
  observer.disconnect();
  visible.clear();
  sync();
}
export function preview(host, index) {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 160;
  canvas.dataset.index = index;
  canvas.setAttribute("aria-hidden", "true");
  host.append(canvas);
  observer.observe(canvas);
}
