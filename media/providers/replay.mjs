import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import assert from "node:assert/strict";
const run = (...args) =>
  JSON.parse(
    execFileSync(
      process.env.KUJO_BIN || "kujo",
      ["run", "examples/provider_quickstart.kujo", "--", ...args],
      {
        cwd: "../..",
        env: { ...process.env, KUJO_MODULE_PATH: resolve("../../src") },
      },
    ),
  );
const list = run("list");
assert.equal(new Set(list.map((r) => r.id)).size, 75);
assert.equal(list.length, 75);
const data = list.map(
  ({ id, name, category, capabilities, live_status, limitations }) => {
    const info = run(id, "inspect");
    assert.equal(info.id, id);
    assert.deepEqual(info.capabilities, capabilities);
    const { ok, install, starter, mode } = run(id, "setup");
    assert.ok(ok && starter && Array.isArray(install), id);
    return {
      id,
      name,
      category,
      live_status,
      limitations,
      capabilities,
      mode,
      install,
      starter,
    };
  },
);
assert.equal(
  data.find((x) => x.id === "ollama").capabilities.streaming,
  "verified",
);
if (process.argv.includes("--record"))
  writeFileSync("proof.json", JSON.stringify(data, null, 2) + "\n");
else assert.deepEqual(data, JSON.parse(readFileSync("proof.json")));
console.log("Verified list, inspect and setup for all 75 integrations");
