import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import assert from "node:assert/strict";
const rows = execFileSync(
  process.env.KUJO_BIN || "kujo",
  [
    "run",
    "media/ai-sdk/budget.kujo",
    "--untrusted",
    "--allow-clock",
    "--allow-random",
  ],
  { cwd: "../..", encoding: "utf8", timeout: 20000 },
)
  .trim()
  .split("\n")
  .map((row) => JSON.parse(row));
assert.equal(rows.length, 5);
const [first, blocked, second, transport, reply] = rows;
assert.equal(blocked.error.code, "governance_budget_exceeded");
assert.equal(blocked.ok, false);
assert.deepEqual(transport, { fixture_received: second.max_tokens });
assert.equal(reply.ok, true);
const prompt = blocked.raw.planned_tokens - first.max_tokens;
const proof = {
  Request: first,
  Blocked: {
    ...blocked.raw,
    code: blocked.error.code,
    status_code: blocked.status_code,
  },
  Revised: {
    ...second,
    estimated_prompt_tokens: prompt,
    estimated_total: prompt + second.max_tokens,
  },
  Transport: transport,
  Reply: { status_code: reply.status_code, output_text: reply.output_text },
};
assert.ok(
  proof.Revised.estimated_total <= blocked.raw.max_total_tokens_per_request,
);
if (process.argv.includes("--record"))
  writeFileSync("proof.json", JSON.stringify(proof, null, 2) + "\n");
else assert.deepEqual(proof, JSON.parse(readFileSync("proof.json")));
console.log(
  "Verified rejection, revised limit, single fixture invocation and response",
);
