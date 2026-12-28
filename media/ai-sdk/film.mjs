import { createCanvas, loadImage } from "@napi-rs/canvas";
import { readFileSync, writeFileSync } from "node:fs";
import { once } from "node:events";
import { logo } from "./brand.mjs";

const W = 1920,
  H = 1080,
  canvas = createCanvas(W, H),
  c = canvas.getContext("2d");
const hero = await loadImage("hero.webp");
const proof = JSON.parse(readFileSync("proof.json", "utf8"));
const black = "#080808",
  white = "#fff";
const ease = (x) => 1 - (1 - Math.max(0, Math.min(1, x))) ** 4;
const { Request, Blocked, Revised, Transport, Reply } = proof;
const comma = (n) => n.toLocaleString("en-US");
function rect(x, y, w, h, col) {
  c.fillStyle = col;
  c.fillRect(x, y, w, h);
}
function text(s, x, y, z, col, align = "left") {
  c.font = z + 'px "Departure Mono"';
  c.fillStyle = col;
  c.textAlign = align;
  c.fillText(String(s), x, y);
}
function barcode(x, y, w, h, col) {
  for (let i = 0; i < w - 15; ) {
    const a = 3 + ((i * 7 + 4) % 12);
    rect(x + i, y, a, h, col);
    i += a + 4 + (i % 7);
  }
}
async function draw(t) {
  const n = Math.floor(t / 4),
    u = t % 4,
    dark = [1, 2, 4, 6].includes(n),
    fg = dark ? white : black,
    bg = dark ? black : white;
  rect(0, 0, W, H, bg);
  const line = (s, x, y, z, d = 0, col = fg, align = "left") => {
    const p = ease((u - d) * 1.9);
    c.save();
    c.globalAlpha = p;
    text(s, x, y + (1 - p) * 79, z, col, align);
    c.restore();
  };
  const mid = (s, y, z, d = 0, col = fg) =>
    line(s, 960, y, z, d, col, "center");
  function tag(s, x, y, z = 49) {
    c.font = z + 'px "Departure Mono"';
    rect(x, y - z - 17, c.measureText(s).width + 52, z + 42, fg);
    text(s, x + 25, y, z, bg);
  }
  if (n === 0) {
    const f = await loadImage("frames/" + Math.floor(12 * u) + ".png");
    c.drawImage(f, 50, 64, 864, 288, 884, 243, 984, 328);
    line("Stop oversized", 87, 444, 92);
    line("AI requests", 83, 599, 115, 0.06);
    if (u > 0.44) tag("before they go out.", 94, 766, 53);
    const p = ease((u - 1.5) * 2.8);
    if (p > 0) {
      c.save();
      c.translate(1374, 710);
      c.rotate(-0.105);
      c.scale(1.6 - 0.6 * p, 1.6 - 0.6 * p);
      c.globalAlpha = p;
      rect(-313, -83, 626, 168, black);
      text("OVER LIMIT", 0, 34, 88, white, "center");
      c.restore();
    }
  } else if (n === 1) {
    line("The assignment", 97, 273, 88);
    const y = 392 + (1 - ease((u - 0.2) * 2)) * 800;
    rect(99, y, 1710, 522, white);
    text("USER", 160, y + 105, 48, black);
    barcode(1460, y + 50, 285, 69, black);
    text("Write a one-line release note.", 153, y + 252, 74, black);
    text("The app now saves drafts offline", 158, y + 385, 54, black);
    text("and syncs when you reconnect.", 158, y + 453, 54, black);
  } else if (n === 2) {
    for (let i = 10; i >= 0; i--) {
      const p = ease((u - i * 0.04) * 2);
      const x = 1080 + 32 * i + (1 - p) * 1100,
        y = 248 + 37 * i;
      rect(x, y, 394, 319, fg);
      rect(x + 6, y + 6, 382, 307, bg);
      for (let k = 0; k < 7; k++) rect(x + 36 + 48 * k, y + 42, 20, 235, fg);
    }

    line("max_tokens", 104, 305, 85);
    line(comma(Request.max_tokens), 75, 695, 292, 0.15);
    line("Output limit", 103, 862, 76, 0.35);
  } else if (n === 3) {
    c.drawImage(hero, 0, 0, 1920 + u * 12, 1080 + u * 6.75);
    line("Kujo AI SDK", 91, 323, 119);
    line("Per-request cap", 99, 475, 69, 0.1);
    line(Blocked.max_total_tokens_per_request, 77, 815, 302, 0.28);
    if (u > 0.42) tag("tokens", 672, 796, 55);
  } else if (n === 4) {
    line("Planned tokens", 105, 294, 75);
    line(comma(Blocked.planned_tokens), 75, 646, 259, 0.06);
    line("24 prompt estimate + 4,096 output limit", 110, 771, 47, 0.21);
    const p = ease((u - 0.34) * 2);
    c.save();
    c.translate(1520, 466);
    c.rotate(Math.PI / 4 + 0.6 * (1 - p));
    c.scale(p, p);
    rect(-279, -61, 558, 122, white);
    rect(-61, -279, 122, 558, white);
    c.restore();
    if (u > 0.58) tag(Blocked.code, 106, 939, 58);
  } else if (n === 5) {
    line("Agent edit", 92, 265, 108);
    line("Same prompt. Same budget.", 100, 392, 60, 0.13);
    line('"max_tokens"', 95, 657, 96, 0.24);
    const p = ease((u - 0.66) * 2);
    line(Request.max_tokens, 958, 659, 99, 0.22);
    if (p > 0) {
      c.save();
      c.translate(1097, 614);
      c.rotate(-0.19);
      rect(-177, -7, 354 * p, 14, black);
      c.restore();
    }
    if (u > 1.04) tag("96", 1397, 678, 172);
    line('"max_total_tokens_per_request": 512', 106, 925, 54, 0.54);
  } else if (n === 6) {
    mid("Estimated request", 264, 84);
    mid(
      Revised.estimated_prompt_tokens +
        " + " +
        Transport.fixture_received +
        " = " +
        Revised.estimated_total,
      566,
      164,
      0.12,
    );
    mid("prompt        output limit        planned", 703, 46, 0.22);
    if (u > 0.79) tag("Within the 512-token cap", 525, 903, 55);
  } else if (n === 7) {
    const frame = await loadImage(
      "frames/" + Math.min(100, Math.floor(15 * u + 41)) + ".png",
    );
    c.drawImage(frame, 50, 60, 860, 384, 75, 238, 758, 339);
    line("1 call", 450, 752, 110, 0.06, fg, "center");
    line("Local test provider", 450, 847, 49, 0.18, fg, "center");
    const x = 895 + 1120 * (1 - ease((u - 0.35) * 1.7));
    rect(x, 188, 939, 703, black);
    text("STATUS  " + Reply.status_code, x + 57, 315, 52, white);
    const words = Reply.output_text.split(" ");
    for (const [i, s] of [
      words.slice(0, 3),
      words.slice(3, 6),
      words.slice(6),
    ].entries())
      text(s.join(" "), x + 53, 474 + i * 109, 64, white);
    barcode(x + 54, 768, 350, 61, white);
  } else {
    logo(c, 559, 245, 245);
    text("Kujo", 864, 460, 220, black);
    mid("AI SDK", 691, 116, 0.04);
    mid("kujolang.ai/ecosystem/ai-sdk/", 824, 56, 0.16);
  }
  if (n !== 8) {
    text("KUJO   /   AI SDK", 98, 81, 34, fg);
    if (n !== 3)
      text(
        [
          "OFFLINE DEMO",
          "AGENT TASK",
          "CHAT REQUEST",
          "",
          "SDK PREFLIGHT",
          "SECOND REQUEST",
          "TOKEN PLAN",
          "FIXTURE RESPONSE",
        ][n],
        1812,
        81,
        34,
        fg,
        "right",
      );
  }
  if (n && u < 0.25) {
    for (let x = 0; x < 24; x++)
      for (let y = 0; y < 14; y++)
        if ((x * 43 + y * 17) % 97 > u * 395)
          rect(80 * x, 80 * y, 81, 81, (x + y) % 2 ? fg : bg);
  }
}
if (process.argv.includes("preview")) {
  for (let i = 0; i < 9; i++) {
    await draw(i * 4 + 2.7);
    writeFileSync("shot" + i + ".png", canvas.toBuffer("image/png"));
  }
} else
  for (let i = 0; i < 864; i++) {
    await draw(i / 24);
    if (!process.stdout.write(canvas.data()))
      await once(process.stdout, "drain");
  }
