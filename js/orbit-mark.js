let orbitLoopMs = 18e3;
let tau = Math.PI * 2;
function mountOrbitMark(canvas) {
  const ctx = canvas?.getContext("2d");
  if (!ctx) return { restart() {}, destroy() {} };
  const colors2 = ["#ff9a3a", "#60d8ef", "#ffd394"],
    positions = [3.72, 5.67, 1.04];
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let raf = null,
    elapsed = 0,
    last2 = null,
    motion = false,
    inView = true,
    destroyed = false;
  const paint = () => {
    if (destroyed || document.hidden || !inView) return;
    const phase = elapsed / orbitLoopMs;
    const width = canvas.clientWidth,
      height = canvas.clientHeight;
    if (!width || !height) return;
    const ratio = Math.min(2, window.devicePixelRatio || 1),
      w = Math.round(width * ratio),
      h = Math.round(height * ratio);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    ctx.setTransform(ratio, 0, 0, ratio, w / 2, h / 2);
    ctx.clearRect(-width / 2, -height / 2, width, height);
    const size = Math.min(width, height) * 0.45;
    function orb(x, y, r, color) {
      const glow = ctx.createRadialGradient(x, y, 0, x, y, r * 1.9);
      glow.addColorStop(0, color + "65");
      glow.addColorStop(1, color + "00");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(x, y, r * 1.9, 0, 2 * Math.PI);
      ctx.fill();
      const g = ctx.createRadialGradient(x - r * 0.32, y - r * 0.35, r * 0.06, x, y, r);
      g.addColorStop(0, "#fff6df");
      g.addColorStop(0.48, color);
      g.addColorStop(1, color + "a0");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, 2 * Math.PI);
      ctx.fill();
    }
    const ambient = ctx.createRadialGradient(0, 0, 0, 0, 0, size * 1.13);
    ambient.addColorStop(0, "#ff641437");
    ambient.addColorStop(1, "#ff641400");
    ctx.fillStyle = ambient;
    ctx.beginPath();
    ctx.arc(0, 0, size * 1.13, 0, 2 * Math.PI);
    ctx.fill();
    for (let layer = 0; layer < 2; layer++) {
      if (layer) orb(0, 0, size * 0.245, colors2[0]);
      for (let n = 0; n < 3; n++) {
        const a = ((n * 60 - 14) * Math.PI) / 180 + tau * phase,
          c = Math.cos(a),
          s = Math.sin(a);
        const point = (time) => [
          size * (c * Math.cos(time) - s * 0.36 * Math.sin(time)),
          -size * (s * Math.cos(time) + c * 0.36 * Math.sin(time)),
        ];
        ctx.beginPath();
        for (let i = 0; i <= 36; i++) {
          const [x, y] = point(((i + layer * 36) * Math.PI) / 36);
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = colors2[n] + (layer ? "eb" : "54");
        ctx.lineWidth = ((layer ? 1.8 : 1.04) * size) / 30;
        ctx.stroke();
        const theta = positions[n] + tau * phase * (4 + n);
        if (Math.sin(theta) < 0 === Boolean(layer)) orb(...point(theta), size * 0.088, colors2[n]);
      }
    }
  };
  const shouldAnimate = () => !destroyed && motion && !reduced.matches && !document.hidden && inView;
  function stop2() {
    if (raf !== null) {
      cancelAnimationFrame(raf);
      raf = null;
    }
    last2 = null;
  }
  function queue() {
    if (raf === null && shouldAnimate()) raf = requestAnimationFrame(tick);
  }
  function tick(now) {
    raf = null;
    if (!shouldAnimate()) {
      last2 = null;
      return;
    }
    if (last2 !== null) elapsed = (elapsed + Math.max(0, now - last2)) % orbitLoopMs;
    last2 = now;
    paint();
    queue();
  }
  function sync() {
    if (!shouldAnimate()) stop2();
    if (!motion || reduced.matches) elapsed = 0;
    paint();
    queue();
  }
  const resize = new ResizeObserver(paint);
  resize.observe(canvas);
  const intersect2 =
    typeof IntersectionObserver === "function"
      ? new IntersectionObserver((entries) => {
          const entry = entries.find((x) => x.target === canvas);
          if (!entry) return;
          inView = entry.isIntersecting;
          sync();
        })
      : null;
  intersect2?.observe(canvas);
  document.addEventListener("visibilitychange", sync);
  if (reduced.addEventListener) reduced.addEventListener("change", sync);
  else reduced.addListener?.(sync);
  return {
    restart(next = true) {
      if (destroyed) return;
      motion = next;
      sync();
    },
    destroy() {
      if (destroyed) return;
      destroyed = true;
      stop2();
      resize.disconnect();
      intersect2?.disconnect();
      document.removeEventListener("visibilitychange", sync);
      if (reduced.removeEventListener) reduced.removeEventListener("change", sync);
      else reduced.removeListener?.(sync);
    },
  };
}
export { mountOrbitMark };
