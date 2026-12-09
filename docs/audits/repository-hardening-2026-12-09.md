# AI SDK repository hardening

The AI SDK normalizes chat, streaming, embeddings and direct provider operations over built-in or injected transports. Baseline was `main` at `f3126dded28102f40d0ddecd50a559105c66f905` and the verified code commit is `984d2d957800d8aa977a910dc3b9b5446fcc2061`. Verification used Kujo 1.10.0 and offline fixtures.

| ID | Priority | Area | Finding | Status |
| --- | --- | --- | --- | --- |
| SDK-01 | P1 | Request reliability | A callback could return a successful transport Result with a nonnumeric HTTP status. Chat and embeddings threw on the comparison, bypassing normal error handling and finalization. Other invalid numbers reached general provider error handling. The same unchecked comparison existed in direct provider operations. | Fixed |

The same status validator now covers chat, streaming, embeddings, and direct provider operation responses. It rejects malformed transport statuses before consulting response bodies or provider hooks. Rejected requests finish once with an existing non-retryable transport error shape. Tests establish the failure against the starting code and cover all four paths. The status alias remains supported. Valid HTTP outcomes, schemas, exports, environment variables, and provider driver contracts are unchanged. No coordinated provider package releases are needed.

The review traced the transport boundary, request finalization, retries, normalization and provider hooks for this finding. The change adds zero network calls and leaves the existing response size guards, credential policy and accounting behavior in place. The existing benchmark gate passed before and after. Its thresholds are a regression check, not a measured speedup. No live-provider result was collected for this audit.

| Command | Before | After |
| --- | --- | --- |
| `KUJO_BIN=$(command -v kujo) bash scripts/release_quality_gates.sh` | 206 tests and ancillary checks passed | 208 tests and ancillary checks passed |
| `kujo test-run -v tests/transport_policy_tests.kujo` | Regression reproduced a type error | 6 passed |
| `kujo test-run -v tests/provider_ecosystem_tests.kujo` | Existing gate passed | 13 passed |
| `bash scripts/supply_chain_policy_check.sh`, `git diff --check` | Clean baseline | Passed |
