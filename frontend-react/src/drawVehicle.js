export function drawVehicle(ctx, x, y, w, h, color, dir) {
  const r = Math.min(w, h) * 0.25;
  ctx.fillStyle = color;
  if (ctx.roundRect) {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    ctx.fill();
  } else {
    ctx.fillRect(x, y, w, h);
  }

  if (Math.min(w, h) < 4) return;

  ctx.fillStyle = "rgba(255,255,255,0.55)";
  const horiz = dir === "east" || dir === "west";
  if (horiz) {
    const wsW = w * 0.3, wsH = h * 0.6;
    const wsY = y + (h - wsH) / 2;
    const wsX = dir === "east" ? x + w * 0.55 : x + w * 0.15;
    ctx.fillRect(wsX, wsY, wsW, wsH);
  } else {
    const wsW = w * 0.6, wsH = h * 0.3;
    const wsX = x + (w - wsW) / 2;
    const wsY = dir === "south" ? y + h * 0.55 : y + h * 0.15;
    ctx.fillRect(wsX, wsY, wsW, wsH);
  }

  if (Math.min(w, h) < 6) return;

  ctx.fillStyle = "#fffbe6";
  const hl = Math.max(1, Math.min(w, h) * 0.18);
  if (dir === "east") {
    ctx.fillRect(x + w - hl - 0.5, y + 1, hl, hl);
    ctx.fillRect(x + w - hl - 0.5, y + h - hl - 1, hl, hl);
  } else if (dir === "west") {
    ctx.fillRect(x + 0.5, y + 1, hl, hl);
    ctx.fillRect(x + 0.5, y + h - hl - 1, hl, hl);
  } else if (dir === "south") {
    ctx.fillRect(x + 1, y + h - hl - 0.5, hl, hl);
    ctx.fillRect(x + w - hl - 1, y + h - hl - 0.5, hl, hl);
  } else {
    ctx.fillRect(x + 1, y + 0.5, hl, hl);
    ctx.fillRect(x + w - hl - 1, y + 0.5, hl, hl);
  }
}
