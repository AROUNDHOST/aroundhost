export function createCardTexture(flip = false): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 1434;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;

  ctx.fillStyle = flip ? "#171717" : "#F5F5F3";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.strokeStyle = flip ? "#F5F5F3" : "#171717";
  ctx.lineWidth = 18;
  ctx.strokeRect(55, 55, 914, 1324);
  ctx.lineWidth = 3;
  ctx.strokeRect(82, 82, 860, 1270);

  ctx.save();
  ctx.translate(512, 717);
  ctx.rotate(Math.PI / 4);
  for (let i = -700; i < 900; i += 82) {
    ctx.fillStyle = i % 164 === 0 ? "#A6A6A6" : flip ? "#F5F5F3" : "#171717";
    ctx.fillRect(i, -650, 34, 1300);
  }
  ctx.restore();

  ctx.globalCompositeOperation = "difference";
  ctx.fillStyle = "#FFFFFF";
  ctx.beginPath();
  ctx.arc(512, 717, 170, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalCompositeOperation = "source-over";

  ctx.fillStyle = flip ? "#171717" : "#F5F5F3";
  ctx.font = "700 72px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("AROUND", 512, 690);
  ctx.font = "700 38px monospace";
  ctx.fillText("EDITION // 01", 512, 750);
  return canvas;
}

export function createTuckTexture(): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 1434;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;
  ctx.fillStyle = "#E8E8E6";
  ctx.fillRect(0, 0, 1024, 1434);
  ctx.fillStyle = "#171717";
  ctx.fillRect(0, 0, 1024, 240);
  ctx.fillStyle = "#F5F5F3";
  ctx.font = "800 116px sans-serif";
  ctx.fillText("AROUND", 68, 155);
  ctx.fillStyle = "#A6A6A6";
  ctx.fillRect(68, 330, 888, 36);
  ctx.strokeStyle = "#171717";
  ctx.lineWidth = 8;
  ctx.strokeRect(68, 430, 888, 760);
  ctx.fillStyle = "#171717";
  ctx.font = "700 56px monospace";
  ctx.fillText("KINETIC GEOMETRY", 112, 520);
  ctx.font = "26px monospace";
  ctx.fillText("CRUSHED PREMIUM STOCK", 112, 575);
  ctx.fillText("TRADITIONALLY CUT // EDITION 01", 112, 620);
  ctx.fillStyle = "#171717";
  for (let y = 1070; y < 1140; y += 18) {
    for (let x = 170; x < 854; x += 14) ctx.fillRect(x, y + ((x / 14) % 2) * 4, 7, 7);
  }
  ctx.fillStyle = "#171717";
  ctx.font = "700 42px monospace";
  ctx.fillText("CUSTOM SEAL // 0001 OF 2500", 68, 1310);
  return canvas;
}

/**
 * Tileable linen air-cushion embossing normal map.
 * Simulates the cross-hatched micro-dimples pressed into crushed bee stock.
 */
export function createLinenNormalTexture(size = 256): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;

  const image = ctx.createImageData(size, size);
  const data = image.data;
  const freq = (Math.PI * 2 * 16) / size;

  const heightAt = (x: number, y: number) =>
    Math.sin(x * freq) * 0.5 +
    Math.sin(y * freq) * 0.5 +
    Math.sin((x + y) * freq * 0.5) * 0.35 +
    Math.sin((x - y) * freq * 0.5) * 0.35;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = heightAt(x + 1, y) - heightAt(x - 1, y);
      const dy = heightAt(x, y + 1) - heightAt(x, y - 1);
      const nx = -dx * 0.85;
      const ny = -dy * 0.85;
      const nz = 1;
      const len = Math.sqrt(nx * nx + ny * ny + nz * nz);
      const i = (y * size + x) * 4;
      data[i] = Math.round(((nx / len) * 0.5 + 0.5) * 255);
      data[i + 1] = Math.round(((ny / len) * 0.5 + 0.5) * 255);
      data[i + 2] = Math.round(((nz / len) * 0.5 + 0.5) * 255);
      data[i + 3] = 255;
    }
  }

  ctx.putImageData(image, 0, 0);
  return canvas;
}

export function createTuckFlapTexture(): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 300;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;

  ctx.fillStyle = "#E8E8E6";
  ctx.fillRect(0, 0, 1024, 300);
  ctx.fillStyle = "#171717";
  ctx.fillRect(0, 0, 1024, 120);
  ctx.fillStyle = "#F5F5F3";
  ctx.font = "800 78px sans-serif";
  ctx.fillText("AROUND", 56, 90);
  ctx.fillStyle = "#A6A6A6";
  ctx.fillRect(56, 160, 912, 24);
  ctx.fillStyle = "#171717";
  ctx.font = "700 34px monospace";
  ctx.fillText("EDITION 01 // 52 + 2", 56, 256);
  return canvas;
}
