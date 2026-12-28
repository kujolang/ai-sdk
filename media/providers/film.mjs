import { createCanvas, loadImage } from "@napi-rs/canvas";
import { readFileSync, writeFileSync } from "node:fs";
import { once } from "node:events";
import { logo } from "./brand.mjs";
const canvas = createCanvas(1920, 1080),
  c = canvas.getContext("2d");
const B = "#090909",
  W = "#fff",
  ease = (t) => 1 - (1 - Math.max(0, Math.min(1, t))) ** 4;
function box(x, y, w, h, f) {
  c.fillStyle = f;
  c.fillRect(x, y, w, h);
}
function txt(s, x, y, z, f = B, a = "left", max = 1760) {
  c.font = z + 'px "Departure Mono"';
  c.textAlign = a;
  c.textBaseline = "middle";
  c.fillStyle = f;
  c.fillText(s, x, y, max);
}
const data = JSON.parse(readFileSync("proof.json"));
const by = (id) => data.find((x) => x.id === id),
  o = by("ollama");
const local = data.filter((x) => x.category === "Local"),
  host = data.filter((x) => x.category === "Hosted");
const matrix = await Promise.all(
  Array.from({ length: 48 }, (_, i) => loadImage("frames/" + i + ".png")),
);
function draw(t) {
  const i = Math.floor(t / 4),
    u = t % 4,
    black = [1, 3, 5, 7].includes(i),
    f = black ? W : B,
    b = black ? B : W;
  box(0, 0, 1920, 1080, b);
  const enter = (d = 0) => 1 - ease((u - d) * 2);
  const line = (s, x, y, z, delay = 0, max = 1740) => {
    c.globalAlpha = 1 - enter(delay);
    txt(s, x, y + enter(delay) * 50, z, f, "left", max);
    c.globalAlpha = 1;
  };
  if (i < 8) {
    txt("KUJO   /   AI SDK", 90, 69, 35, f);
    txt("SOURCE REGISTRY", 1830, 69, 35, f, "right");
  }
  if (i === 0) {
    let frame = matrix[Math.min(47, Math.floor(Math.min(u, 4 - u) * 10))];
    c.drawImage(frame, 0, 165, 960, 210, 0, 339, 1920, 420);
    line("Skip the setup hunt.", 90, 226, 122);
    line("Find your provider. Get starter code.", 96, 881, 66, 1.45);
  } else if (i === 1) {
    const n = data.length;
    for (let j = 0; j < n; j++) {
      let x = 845 + (j % 5) * 197,
        y = 161 + Math.floor(j / 5) * 56;
      c.globalAlpha = ease((u - j * 0.016) * 2);
      box(x, y, 187, 47, "#262626");
      txt(data[j].id, x + 93, y + 23, 24, W, "center", 170);
    }
    c.globalAlpha = 1;
    txt(String(Math.round(n * ease(u / 1.45))), 53, 430, 449, W);
    line("provider", 88, 747, 103, 0.25);
    line("integrations", 88, 865, 95, 0.38, 700);
    line(
      "11 local + 57 hosted + 4 cloud + 2 media + 1 search",
      90,
      978,
      36,
      1.35,
      700,
    );
  } else if (i === 2 || i === 3) {
    const list = i === 2 ? local : host;
    line(list.length + " " + (i === 2 ? "local" : "hosted"), 85, 240, 116);
    const rows =
      i === 2
        ? local.map((x) => x.name)
        : [
            "Anthropic",
            "OpenAI",
            "Gemini",
            ...host
              .map((x) => x.name)
              .filter((v) => !["Anthropic", "OpenAI", "Gemini"].includes(v)),
          ];
    for (let k = 0; k < 12; k++) {
      let col = k % 3,
        row = Math.floor(k / 3),
        x = 90 + col * 583,
        y = 380 + row * 151;
      let scale = ease((u - 0.055 * k) * 2.8);
      let name = rows[k];
      if (i === 3 && k > 2)
        name =
          rows[
            3 +
              ((k - 3 + Math.max(0, Math.floor((u - 1.4) * 2)) * 9) %
                (rows.length - 3))
          ];
      if (i === 2 && k === 11) continue;
      c.save();
      c.translate(x + 280, y + 68);
      c.scale(1, scale + 0.0001);
      if (k < 3) box(-280, -68, 560, 136, f);
      else {
        c.strokeStyle = f;
        c.lineWidth = 3;
        c.strokeRect(-280, -68, 560, 136);
      }
      txt(name, 0, 0, 54, k < 3 ? b : f, "center", 510);
      c.restore();
    }
  } else if (i === 4) {
    line("Beyond chat", 86, 242, 113);
    [
      ["elevenlabs", "audio_generation"],
      ["stability-ai", "image_generation"],
      ["runway", "video_generation"],
    ].forEach(([id, cap], k) => {
      let y = 453 + k * 177,
        q = by(id),
        d = 0.16 + k * 0.39;
      line(q.name, 95, y, 64, d, 564);
      line(cap, 710, y, 48, d + 0.15, 585);
      c.globalAlpha = 1 - enter(d + 0.25);
      box(1334, y - 52, 490, 104, B);
      txt(q.capabilities[cap], 1579, y, 49, W, "center");
      c.globalAlpha = 1;
    });
  } else if (i === 5 || i === 6) {
    line(i === 5 ? "Check streaming." : "Get the package.", 86, 232, 102);
    const cmd =
      "kujo run examples/provider_quickstart.kujo -- ollama " +
      (i === 5 ? "inspect" : "setup");
    txt("$ " + cmd.slice(0, Math.ceil(u * 65)), 90, 421, 43, f);
    if (i === 5) {
      [
        ["category", o.category],
        ["streaming", o.capabilities.streaming],
        ["live_status", o.live_status],
      ].forEach(([k, v], j) => {
        line(k, 96, 600 + j * 134, 59, 0.8 + j * 0.26);
        line(v, 945, 600 + j * 134, 59, 1 + j * 0.26);
      });
    } else {
      line(o.install[0].split("github:")[0], 90, 613, 53, 0.95);
      line("github:" + o.install[0].split("github:")[1], 152, 715, 52, 1.15);
      line(o.install[1], 90, 882, 51, 1.45);
    }
  } else if (i === 7) {
    line("Get starter code.", 89, 235, 90);
    const code = o.starter.split("\n");
    const lines = [
      code[1],
      code[4],
      ...code[5].replace("model, {", "model,\n  {").split("\n"),
      code.find((s) => s.startsWith("client :=")),
      code.find((s) => s.startsWith("result :=")),
    ];
    lines.forEach((s, k) =>
      line(s, 95, 442 + k * 94, 44, 0.1 + 0.21 * k, 1715),
    );
    line(
      "Starter excerpt   /   Set your model before running.",
      95,
      992,
      34,
      1.6,
    );
  } else {
    logo(c, 502, 250, 251);
    txt("Kujo", 813, 375, 250);
    txt("AI SDK   /   75 integrations", 960, 657, 66, B, "center");
    txt("github.com/kujolang/ai-sdk", 960, 812, 49, B, "center");
  }
  if (i && u < 0.24)
    for (let j = 0; j < 12; j++)
      for (let k = 0; k < 7; k++) {
        let size = 161 * enter((j + k) * 0.004 + u * -1.6);
        if (size > 1) box(160 * j, 160 * k, size, size, f);
      }
}
if (process.argv.includes("preview")) {
  for (let i = 0; i < 9; i++) {
    draw(i * 4 + 2.6);
    writeFileSync("shot" + i + ".png", canvas.toBuffer("image/png"));
  }
} else
  for (let i = 0; i < 864; i++) {
    draw(i / 24);
    if (!process.stdout.write(canvas.data()))
      await once(process.stdout, "drain");
  }
