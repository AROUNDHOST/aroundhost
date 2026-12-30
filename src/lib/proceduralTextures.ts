export function createCardTexture(flip = false): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 1434;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;

  ctx.fillStyle = flip ? "#111111" : "#F4F3EF";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.strokeStyle = flip ? "#F4F3EF" : "#111111";
  ctx.lineWidth = 18;
  ctx.strokeRect(55, 55, 914, 1324);
  ctx.lineWidth = 3;
  ctx.strokeRect(82, 82, 860, 1270);

  ctx.save();
  ctx.translate(512, 717);
  ctx.rotate(Math.PI / 4);
  for (let i = -700; i < 900; i += 82) {
    ctx.fillStyle = i % 164 === 0 ? "#FF3B00" : flip ? "#F4F3EF" : "#111111";
    ctx.fillRect(i, -650, 34, 1300);
  }
  ctx.restore();

  ctx.globalCompositeOperation = "difference";
  ctx.fillStyle = "#FFFFFF";
  ctx.beginPath();
  ctx.arc(512, 717, 170, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalCompositeOperation = "source-over";

  ctx.fillStyle = flip ? "#111111" : "#F4F3EF";
  ctx.font = "700 72px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("AROUND", 512, 690);
  ctx.font = "700 38px monospace";
  ctx.fillText("OBJECTS // 01", 512, 750);
  return canvas;
}

export function createTuckTexture(): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 1434;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;
  ctx.fillStyle = "#EAE8E1";
  ctx.fillRect(0, 0, 1024, 1434);
  ctx.fillStyle = "#111111";
  ctx.fillRect(0, 0, 1024, 240);
  ctx.fillStyle = "#F4F3EF";
  ctx.font = "800 116px sans-serif";
  ctx.fillText("AROUND", 68, 155);
  ctx.fillStyle = "#FF3B00";
  ctx.fillRect(68, 330, 888, 36);
  ctx.strokeStyle = "#111111";
  ctx.lineWidth = 8;
  ctx.strokeRect(68, 430, 888, 760);
  ctx.fillStyle = "#111111";
  ctx.font = "700 56px monospace";
  ctx.fillText("KINETIC GEOMETRY", 112, 520);
  ctx.font = "26px monospace";
  ctx.fillText("CRUSHED PREMIUM STOCK", 112, 575);
  ctx.fillText("TRADITIONALLY CUT // EDITION 01", 112, 620);
  ctx.fillStyle = "#111111";
  for (let y = 1070; y < 1140; y += 18) {
    for (let x = 170; x < 854; x += 14) ctx.fillRect(x, y + ((x / 14) % 2) * 4, 7, 7);
  }
  ctx.fillStyle = "#111111";
  ctx.font = "700 42px monospace";
  ctx.fillText("CUSTOM SEAL // 0001 OF 2500", 68, 1310);
  return canvas;
}
