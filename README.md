# AI SDK

[![Version](https://img.shields.io/badge/version-1.3.0-black)](https://github.com/kujolang/ai-sdk/releases/tag/v1.3.0)
[![License](https://img.shields.io/badge/license-MIT-lightgrey)](LICENSE)
[![built with Kujo](https://img.shields.io/badge/built%20with-Kujo-white.svg)](https://github.com/kujolang/kujo)

Call chat and embedding models from Kujo through one response contract. AI SDK handles provider requests, retries, timeouts, streaming events, usage accounting, and offline fixtures.

Use the OpenAI, OpenRouter, or DeepSeek presets, a custom OpenAI-compatible endpoint, or a native provider driver. Existing provider dictionaries work without a `driver` field. Native drivers encode requests and decode responses; the SDK owns network I/O, security checks, retries, and accounting.

## Provider registry

Run `examples/provider_quickstart.kujo -- PROVIDER setup` to get install steps and starter code for any registered integration. Use `configure_provider` for built-in presets, installed package drivers, and native cloud or job clients. See [provider setup](docs/PROVIDER_SETUP.md) and the [certification manifest](providers/certification.json) for individual capability evidence and live verification status.

## Install

AI SDK 1.3.0 requires Kujo 1.6.0 or newer. Install with Kennel 1.1.0 or newer:

```bash
kennel add github:kujolang/ai-sdk@v1.3.0 --alias ai-sdk
kennel install
```

The response, provider-driver, and model-catalog contracts remain at 1.0.0. The full local release gates also pass on Kujo 1.5.0, though the declared minimum remains 1.6.0. Offline fixtures need no provider key.

Version 1.3.0 adds forty provider registrations and unifies setup for presets and packages. It is verified on Kujo 1.11.0.

Version 1.2.0 added persistent process-local state, optional strict concurrent accounting, and native redirect/download controls. Incremental transport callbacks require a runtime with `http_stream_collect`; published Kujo 1.5.0 and 1.6.0 reject that option before network I/O. Existing buffered streaming still works. See [the release notes](docs/RELEASE_1_2_0.md) for compatibility and verification details.

## Start here

Import `src/ai_sdk.kujo` and `src/providers.kujo` into your application, or run the bundled example below. AI SDK is a library and has no separate CLI. The `driver` and `openai_compatible_driver` exports support provider extensions.

The source registry provides 75 integrations with copyable setup instructions. See the [provider setup guide](docs/PROVIDER_SETUP.md).

Read the [adoption guide](docs/ADOPTION_GUIDE.md) for operational controls or [build your first provider](docs/BUILD_YOUR_FIRST_PROVIDER.md) for a custom endpoint.

Before deployment, test your chosen provider, pin package and runtime versions, set endpoint and usage policies, and connect observability hooks. Offline tests verify SDK behavior; they do not certify a provider or deployment environment.

## Highlights

- Provider presets with capability metadata.
- Shared request payload builder.
- Normalized response contract (success + error).
- Retry/backoff for retryable transport and HTTP failures.
- Streaming callback API (`delta`, `done`, `error`).
- Timeout, circuit-breaker, fallback-provider, and governance budget controls.
- Endpoint allowlist and protected-header policy controls.
- Deterministic fixture mode for offline development.
- Contract schemas, release checks, benchmarks, and a stress harness.

## Requirements

- Kujo CLI/runtime available on your machine.
- API key only if you want live provider calls.

## Runtime Command Setup

Use the installed Kujo command for the examples in this README:

```bash
kujo --version
kujo test-run --help >/dev/null
```

If `kujo` does not resolve, install Kujo or fix your `PATH` before continuing.

## Quick Start

```bash
cd ai-sdk
kujo run examples/main.kujo
```

If `OPENAI_API_KEY` is missing, the example automatically falls back to fixture mode.

Expected fixture-mode output begins with:

```text
AI SDK Example App
-----------------------
No OPENAI_API_KEY found. Running fixture mode so this project works offline.

Mode: fixture
OK: true
Provider: openai
Status: 200
```

## Opt-In Live Provider Calls

OpenAI:

```bash
export OPENAI_API_KEY="your_api_key"
kujo run examples/main.kujo
```

DeepSeek:

```bash
export DEEPSEEK_API_KEY="your_api_key"
kujo run examples/main.kujo
```

The provider preset defines which environment variable is read for credentials.

## Operational Quickstart Profile

Start with these request limits for chat and embeddings, then adjust them for your workload:

```kujo
from src.providers import openai_provider
from src.ai_sdk import create_client, create_message, chat_completion, embeddings

provider := openai_provider()
client := create_client(provider, env("OPENAI_API_KEY"))

chat_options := {
	"model": "gpt-4.1-mini",
	"max_retries": 2,
	"retry_budget": 2,
	"retry_delay_ms": 200,
	"max_retry_delay_ms": 1500,
	"retry_jitter_ms": 25,
	"timeout": 20.0,
	"connect_timeout": 5.0,
	"read_timeout": 20.0,
	"overall_timeout_ms": 25000,
	"deadline_ms": 0,
	"max_prompt_characters": 12000,
	"max_tools_per_request": 16,
	"max_total_tokens_per_request": 4000,
	"max_in_flight_requests": 8,
	"queue_wait_timeout_ms": 2000,
	"queue_poll_interval_ms": 25,
	"endpoint_allowlist_enabled": true,
	"endpoint_allowlist_hosts": ["api.openai.com"],
	"trace_id": ""
}

embedding_options := {
	"model": "text-embedding-3-small",
	"max_retries": 2,
	"retry_budget": 2,
	"retry_delay_ms": 150,
	"max_retry_delay_ms": 1200,
	"retry_jitter_ms": 25,
	"timeout": 15.0,
	"connect_timeout": 5.0,
	"read_timeout": 15.0,
	"overall_timeout_ms": 15000,
	"deadline_ms": 0,
	"max_prompt_characters": 12000,
	"endpoint_allowlist_enabled": true,
	"endpoint_allowlist_hosts": ["api.openai.com"],
	"trace_id": ""
}

messages := [create_message("user", "Summarize retry budgets in one sentence.")]
chat_result := chat_completion(client, messages, chat_options)
embedding_result := embeddings(client, "Observability and retry budgets", embedding_options)
```

Profile notes:

- Keep `endpoint_allowlist_enabled` on in deployed environments and pin explicit hosts.
- Use `overall_timeout_ms` for bounded request latency.
- Keep `retry_budget` small to avoid retry amplification under provider incidents.
- Apply prompt/tool/token budgets to control cost and blast radius.

## API Surface

From [src/ai_sdk.kujo](src/ai_sdk.kujo):

- `create_client(provider, api_key_override)`
- `create_message(role, content)`
- `build_chat_payload(client, messages, options)`
- `provider_supports(provider, capability_key)`
- `provider_metadata(provider)`
- `resolve_model_preference(provider, preference)`
- `sdk_default_limits()`
- `sdk_contract_version()`
- `chat_completion(client, messages, options)`
- `chat_completion_stream(client, messages, options, on_event)`
- `embeddings(client, input, options)`

From [src/model_catalog.kujo](src/model_catalog.kujo):

- `create_model_metadata(provider_id, model_id, options)`
- `create_model_catalog(catalog_id, version, models, metadata)`
- `provider_model_catalog(catalog_id, version, providers)`
- `validate_model_catalog(catalog)`
- `model_catalog_hash(catalog)`
- `resolve_model_catalog_entry(catalog, provider_id, model_id)`
- `model_catalog_contract_version()`

From [src/providers.kujo](src/providers.kujo):

- `openai_provider()`
- `openrouter_provider()`
- `deepseek_provider()`
- `custom_openai_compatible_provider(base_url, api_key_env, default_model)`
- `custom_openai_compatible_provider_with_options(base_url, api_key_env, default_model, allow_insecure_localhost)`

## Model Preference Resolution

Applications can pass provider-neutral intent to `resolve_model_preference(...)` instead of choosing a provider model themselves:

```kujo
from src.providers import openai_provider
from src.ai_sdk import resolve_model_preference

resolution := resolve_model_preference(openai_provider(), {
	"class": "frontier_reasoning",
	"preferred": ["team-frontier-model"],
	"fallback": "local-reasoning"
})
```

Resolution precedence is explicit `resolved_model_id`, a `provider_overrides` entry, the provider's class mapping, a compatible preferred/fallback model, then the provider default. The result records `provider`, `model`, `preference_class`, and `source` so callers can persist routing evidence without secrets. Provider presets own the class-to-model mapping; downstream orchestrators should not duplicate it. See [examples/model_preferences.kujo](examples/model_preferences.kujo).

## Versioned Model Catalogs

`src/model_catalog.kujo` is the provider-owned metadata boundary for deterministic orchestrators such as Dispatch. A catalog records a stable `id`, `version`, canonical `catalog_hash`, and sorted model entries. Entries may describe quality tiers, context capacity, tools, structured output, cost, latency, and reliability. Operational values remain `null` when they are not known; the SDK never fabricates prices, token limits, or measurements.

Provider presets expose safe model entries and capabilities, while deployments can build a versioned catalog containing approved models and measured metadata:

```kujo
from src.model_catalog import create_model_metadata, create_model_catalog

catalog := create_model_catalog("production", "2026-08-24", [
	create_model_metadata("openai", "approved-model", {
		"quality_tier": "frontier",
		"supports_tools": true,
		"supports_structured_output": true,
		"source": "platform-policy"
	})
], {"owner": "ai-platform"})
```

The hash covers normalized catalog content, not timestamps generated by consumers. Persist the catalog ID, version, and hash with every route decision so resume can reject silent metadata drift.

For JSON-first authoring, generate and validate a Dispatch-ready catalog from a config file:

```bash
kujo run scripts/generate_model_catalog.kujo -- \
  examples/dispatch-model-catalog.config.json --output dispatch-model-catalog.json
```

The script uses `create_model_catalog_from_config`, calculates the canonical hash, and exits nonzero when the config is invalid. Authoring configs require nonempty `id` and `version`; `models` must be an array and `metadata` an object when supplied. The lower-level constructor retains its existing defaults.

## Minimal Usage

```kujo
from src.providers import openai_provider
from src.ai_sdk import create_client, create_message, chat_completion

provider := openai_provider()
client := create_client(provider, env("OPENAI_API_KEY"))
messages := [
	create_message("system", "You are concise and helpful."),
	create_message("user", "Explain why normalized AI response contracts are useful.")
]

result := chat_completion(client, messages, {
	"temperature": 0.2,
	"max_tokens": 160,
	"max_retries": 2
})

if result["ok"] {
	print(result["output_text"])
} else {
	print(result["error"]["code"], result["error"]["message"])
}
```

## Streaming Usage

```kujo
from src.providers import openai_provider
from src.ai_sdk import create_client, create_message, chat_completion_stream

provider := openai_provider()
client := create_client(provider, env("OPENAI_API_KEY"))
messages := [create_message("user", "Stream a short response.")]

handler := func(event) {
	if event["type"] == "delta" {
		print(event["delta"])
	}
	if event["type"] == "done" {
		print("[stream complete]")
	}
	if event["type"] == "error" {
		print("[stream error]", event["error"])
	}
}

result := chat_completion_stream(client, messages, null, handler)
```

`chat_completion_stream(...)` emits callback events and also returns the final normalized response with `emitted_events` attached for validation.

The existing normalized stream callbacks are emitted after the complete response. For incremental network chunks, supply the additive `on_transport_chunk` option on a runtime with the stream-consumer API described below. `max_raw_response_bytes` now also bounds native downloads, before parsing. Custom transports remain responsible for enforcing the supplied download limit.

Pass `null` to collect `emitted_events` in the result without invoking a callback. If a supplied callback throws, the stream call returns a normalized `stream_callback_error` response.

## Normalized Contract

Success response includes:

- `ok`, `provider`, `contract_version`, `request_id`, `model`
- `output_text`, `finish_reason`, `tool_calls`
- `usage.input_tokens`, `usage.output_tokens`, `usage.total_tokens`
- `status_code`, `normalized_at`, `raw`

`output_text` normalization supports common non-stream variants, including string message content, structured content arrays, and choice-level text fallback fields.

`usage` normalization accepts either `prompt_tokens`/`completion_tokens` or `input_tokens`/`output_tokens`, with `total_tokens` computed when absent.

Error response includes:

- `ok`, `provider`, `contract_version`, `status_code`, `normalized_at`, `raw`
- `error.code`, `error.message`, `error.retryable`

For provider-originated errors, optional metadata fields may also be present:

- `error.type`
- `error.param`
- `error.provider_code`

Embeddings response includes:

- `ok`, `provider`, `contract_version`, `model`
- `embeddings[]` entries with `index` and `vector`
- `usage.input_tokens`, `usage.total_tokens`
- `status_code`, `normalized_at`, `raw`

Thrown transport callbacks return a terminal `transport_error`; exception text is withheld because it may contain credentials. Custom transports should return `Ok(response)` or `Err(message)`. Error messages, provider error metadata, and raw error payloads redact the configured credential as well as recognized secret patterns.

## Retry Policy

`chat_completion(...)` retries only retryable failures:

- `network_error`
- `http_error` with status `429`
- `http_error` with status `>= 500`

Other HTTP failures (for example `400`, `401`, `404`, `409`) return immediately without retry.

`embeddings(...)` follows the same retry policy and honors `max_retries`, `retry_budget`, `retry_delay_ms`, `max_retry_delay_ms`, and `retry_jitter_ms`.

`embeddings(...)` also honors `overall_timeout_ms` and `deadline_ms`, returning deterministic `deadline_exceeded` errors when request-level deadlines are breached.

Default limits are centralized in `sdk_default_limits()`:

- `temperature`: `0.2`
- `max_tokens`: `400`
- `max_retries`: `2`
- `retry_budget`: `2`
- `retry_jitter_ms`: `0` (set >0 to enable bounded deterministic jitter)
- `retry_delay_ms`: `300`
- `max_retry_delay_ms`: `4000`
- `timeout`: `45.0`
- `connect_timeout`: `10.0`
- `read_timeout`: `45.0`
- `overall_timeout_ms`: `0` (disabled unless set)
- `deadline_ms`: `0` (disabled unless set)
- `circuit_breaker_enabled`: `false`
- `circuit_breaker_error_threshold`: `5`
- `circuit_breaker_cooldown_ms`: `15000`
- `circuit_breaker_half_open_enabled`: `true`
- `circuit_breaker_half_open_max_retries`: `0`
- `structured_output_schema`: `null`
- `structured_output_retryable`: `true`
- `fallback_providers`: `[]`
- `state_backend`: `null`
- `state_namespace`: `""`
- `max_prompt_characters`: `20000`
- `max_tools_per_request`: `32`
- `max_in_flight_requests`: `4`
- `queue_wait_timeout_ms`: `0`
- `queue_poll_interval_ms`: `25`
- `max_total_tokens_per_request`: `0`
- `rolling_token_budget_tokens`: `0`
- `rolling_cost_budget_cents`: `0.0`
- `estimated_cost_per_1k_tokens_cents`: `0.0`
- `trace_id`: `""`
- `endpoint_allowlist_enabled`: `false`
- `endpoint_allowlist_hosts`: `[]`
- `max_raw_response_bytes`: `0` (disabled unless set)

## Operational Safety Controls

The SDK includes operational safety knobs in request options:

- `retry_budget`: hard ceiling on retry attempts, even when `max_retries` is larger.
- `retry_jitter_ms`: adds bounded jitter to retry delay to reduce synchronized retry spikes.
- `connect_timeout` / `read_timeout` / `overall_timeout_ms` / `deadline_ms`: layered timeout and deadline controls with deterministic `deadline_exceeded` behavior.
- `circuit_breaker_enabled`: enables fail-fast mode after consecutive retryable failures in a request retry loop.
- `circuit_breaker_error_threshold`: number of consecutive retryable failures before opening the breaker.
- `circuit_breaker_cooldown_ms`: cooldown window before retry attempts are allowed again.
- `circuit_breaker_half_open_enabled`: after cooldown, allow a probe request before returning to closed state.
- `circuit_breaker_half_open_max_retries`: retry ceiling used only during half-open probe requests.
- `state_backend` + `state_namespace`: optional shared state backend hooks for breaker and governance budgets across instances.
- `endpoint_allowlist_enabled` + `endpoint_allowlist_hosts`: optional outbound host policy mode that blocks requests when provider host is not explicitly allowlisted.
- `structured_output_schema`: enforce JSON object outputs with required fields (`structured_output_invalid` on violations). When set (or when a JSON `response_format` is requested) against a provider that does not advertise `json_mode`, the request fails fast with `unsupported_feature` before any transport call.
- `max_raw_response_bytes`: optional guardrail that rejects oversized provider responses with a deterministic, redacted `response_too_large` error before the body is parsed or retained.
- `fallback_providers`: fail over to alternate provider configs for both chat and embeddings when primary failures remain retryable.
- `max_prompt_characters`: fails fast with `request_budget_exceeded` when chat prompt or embeddings input content is too large.
- `max_tools_per_request`: fails fast when tools exceed configured request budget.
- `max_in_flight_requests`: returns `concurrency_limit_exceeded` when client in-flight slot budget is saturated.
- `queue_wait_timeout_ms` + `queue_poll_interval_ms`: optional queue-wait admission control before returning `concurrency_queue_timeout`.
- `max_total_tokens_per_request`: per-request token governance cap.
- `rolling_token_budget_tokens` / `rolling_cost_budget_cents` / `estimated_cost_per_1k_tokens_cents`: rolling governance budgets for chat and embeddings returning `governance_budget_exceeded` on exceedance.

## Header Override Policy

Request options can include `headers`, but the SDK protects `Authorization` and `Content-Type` by default.

- Default behavior: protected headers cannot be overridden.
- Protected header matching treats common casing variants (`Authorization`, `authorization`, `AUTHORIZATION`, `Content-Type`, `content-type`, `CONTENT-TYPE`) as the same header.
- Explicit opt-in: set `allow_unsafe_header_override: true` to allow overriding protected headers.

Custom non-protected headers (for example `X-Trace`) are always merged.

Any custom header whose name or value contains a carriage return or line feed is dropped during the merge, even when protected-header override is enabled. This prevents header injection and request smuggling through newline-bearing custom headers.

## Transport Hook

`chat_completion(...)` and streaming calls can use an injected transport for testing or alternative HTTP stacks.

- Pass `transport` in options as a function with signature `(url, request_options) -> Ok(response) | Err(error)`.
- If no transport is provided, SDK falls back to `http_request`.

## Observability Hooks

You can instrument request lifecycle events through options:

- `on_request_start(event)` for request-start metadata
- `on_request_complete(event)` for request completion status/error metadata
- `on_retry(event)` for retry timing and retry reason metadata

Hook errors are safely ignored so instrumentation does not break SDK request flow.

Network-path responses for both chat and embeddings include an `observability` object with `start_count`, `complete_count`, and `retry_count` counters for deterministic metrics in tests and telemetry adapters.

Observability payloads also include correlation and timing metadata (`trace_id`, `request_id`, `started_at`, `finished_at`, `duration_ms`).

Raw success/error payloads are recursively redacted for common and alias secret-bearing keys (for example `api-key`, `clientSecret`, `private_key`, credential/token variants) plus bearer/private-key/token-like value patterns before returning normalized contracts. Token-count governance fields such as `used_tokens`, `request_tokens`, and `rolling_token_budget_tokens` remain visible because they are operational counters, not credentials.

OpenTelemetry-style mapping guidance and a runnable bridge example are available in [docs/TELEMETRY_INTEROPERABILITY.md](docs/TELEMETRY_INTEROPERABILITY.md).

For Watchdog, import `src/watchdog_telemetry.kujo` and map normalized results
with `watchdog_model_event`. The adapter is provider-neutral and metadata-only:
it never accepts prompts, responses, raw provider payloads, headers, or
credentials. It preserves cache, cache-write, reasoning, and provider-native
usage distinctions through the normalized usage contract.

Production defaults and incident procedures are documented in [docs/PRODUCTION_PROFILE_AND_RUNBOOK.md](docs/PRODUCTION_PROFILE_AND_RUNBOOK.md).

## Custom Provider Endpoint Validation

`custom_openai_compatible_provider(...)` validates `base_url` at creation time:

- `https://...` endpoints are accepted by default.
- `http://localhost...` and `http://127.0.0.1...` require explicit local-dev opt-in.
- Other `http://...` endpoints are rejected.
- URLs with embedded credentials (for example `https://user:pass@example.com/...`) are rejected.
- Query-string and fragment URL forms are rejected; use `https://host[/optional-path]` (or opted-in localhost HTTP) without `?query` or `#fragment` suffixes.

When `endpoint_allowlist_enabled` is on, provider hosts are normalized before comparison: matching is case-insensitive and tolerates a fully-qualified trailing dot, so `https://API.OpenAI.Com/v1` and an allowlist entry of `api.openai.com.` both resolve to `api.openai.com`. Lookalike hosts (for example `api.openai.com.evil.test`) are still rejected.

`provider_metadata(provider)` returns a safe-to-log view of provider identity — `name`, `base_url`, `host`, `chat_path`, `embeddings_path`, `default_model`, `api_key_env`, `capabilities`, and `validation_error` — and never includes a resolved API key.

Local-dev opt-in options:

- Set environment variable `KUJO_AI_SDK_ALLOW_INSECURE_LOCALHOST=1` and call `custom_openai_compatible_provider(...)`.
- Or call `custom_openai_compatible_provider_with_options(..., true)` explicitly.

## Project Structure

The root directory intentionally contains only package metadata, license/changelog/readme files, and organized project folders. SDK implementation lives under `src/`; examples, scripts, tests, schemas, docs, and workflows stay in their own directories.

- [src/ai_sdk.kujo](src/ai_sdk.kujo): Core SDK behavior (normalization, retries, streaming, fixture mode)
- [src/providers.kujo](src/providers.kujo): Provider presets/capabilities
- [examples/main.kujo](examples/main.kujo): Runnable example
- [examples/telemetry_bridge.kujo](examples/telemetry_bridge.kujo): Telemetry hook bridge example
- [examples/production_profile.kujo](examples/production_profile.kujo): Operational defaults example
- [examples/model_preferences.kujo](examples/model_preferences.kujo): Provider-owned model preference resolution example
- [.github/workflows/ci.yml](.github/workflows/ci.yml): Pinned-runtime CI checks and release-gate execution
- [.github/workflows/release-validation.yml](.github/workflows/release-validation.yml): Release validation, live-provider evidence, SBOM, and provenance workflow
- [.github/workflows/compatibility-matrix.yml](.github/workflows/compatibility-matrix.yml): Runtime compatibility checks across pinned runtime refs
- [scripts/stress_harness.kujo](scripts/stress_harness.kujo): High-iteration fixture stability runner
- [scripts/release_quality_gates.sh](scripts/release_quality_gates.sh): Aggregate local/release validation gate
- [scripts/supply_chain_policy_check.sh](scripts/supply_chain_policy_check.sh): Workflow pinning and supply-chain policy checks
- [tests/sdk_contract_tests.kujo](tests/sdk_contract_tests.kujo): Core contract tests
- [tests/sdk_contract_resilience_tests.kujo](tests/sdk_contract_resilience_tests.kujo): Resilience, governance, and fallback contract tests
- [tests/sdk_contract_embeddings_tests.kujo](tests/sdk_contract_embeddings_tests.kujo): Embeddings contract and governance tests
- [tests/security_redaction_tests.kujo](tests/security_redaction_tests.kujo): Redaction/security regression tests
- [tests/reliability_failure_modes_tests.kujo](tests/reliability_failure_modes_tests.kujo): Retry, malformed response, and failure-mode tests
- [tests/parser_fuzz_smoke_tests.kujo](tests/parser_fuzz_smoke_tests.kujo): Parser fuzz/smoke tests
- [tests/feature_smoke_tests.kujo](tests/feature_smoke_tests.kujo): End-to-end feature smoke tests
- [tests/live_provider_smoke_tests.kujo](tests/live_provider_smoke_tests.kujo): Opt-in live-provider smoke test
- [schemas/contracts/1.0.0](schemas/contracts/1.0.0): Machine-readable response contract schemas for `contract_version` `1.0.0`
- [docs/ADOPTION_GUIDE.md](docs/ADOPTION_GUIDE.md): Feature-to-enterprise-concern map, including provider-key and secret hygiene guidance
- [docs/BUILD_YOUR_FIRST_PROVIDER.md](docs/BUILD_YOUR_FIRST_PROVIDER.md): One-page walkthrough from custom provider to fixture/live validation
- [docs/PROVIDER_EXTENSION_GUIDE.md](docs/PROVIDER_EXTENSION_GUIDE.md): How to add provider presets and validate capabilities
- [docs/API_CONTRACT_POLICY.md](docs/API_CONTRACT_POLICY.md): Contract versioning and deprecation policy
- [docs/TELEMETRY_INTEROPERABILITY.md](docs/TELEMETRY_INTEROPERABILITY.md): Hook/event mapping to observability backends
- [docs/PRODUCTION_PROFILE_AND_RUNBOOK.md](docs/PRODUCTION_PROFILE_AND_RUNBOOK.md): Recommended operational defaults and incident playbooks
- [docs/ARCHITECTURE_DATA_FLOW.md](docs/ARCHITECTURE_DATA_FLOW.md): Request lifecycle diagram and reliability/safety data-flow narrative
- [docs/PROVIDER_COMPATIBILITY_MATRIX.md](docs/PROVIDER_COMPATIBILITY_MATRIX.md): Provider capability matrix with caveats for chat/streaming/tool-calls/embeddings
- [CHANGELOG.md](CHANGELOG.md): Versioned release history and notable changes
- [LICENSE](LICENSE): Project license text (MIT)
- [kujo.toml](kujo.toml): Package metadata

## Agent and Contributor Search Hygiene

- Treat [examples/main.kujo](examples/main.kujo), [examples/telemetry_bridge.kujo](examples/telemetry_bridge.kujo), [examples/production_profile.kujo](examples/production_profile.kujo), and the README snippets as canonical copyable examples.
- Treat `tests/` as behavior contracts and regression fixtures; keep explicit payloads and expected shapes when they clarify edge cases.
- See `docs/audits/repository-hardening.md` for the current hardening receipt and remaining work; use the examples above for canonical usage.
- Exclude generated/bulk paths from the main sweep unless the task explicitly targets them; for this repo, start searches with `rg --glob '!artifacts/**' --glob '!schemas/contracts/**' ...`.
- Keep example helpers local and boring (`kv`, `section`, `print_lines`) so agents can copy the demonstrated SDK call without importing extra abstractions.

## Metadata Ownership

- [kennel.toml](kennel.toml) is the source of truth for package metadata, entry points, scripts, exports, and build settings.
- [kujo.toml](kujo.toml) is a lightweight compatibility manifest and should keep only aligned package identity fields.

## Testing

Core contract suite:

```bash
kujo test-run tests/sdk_contract_tests.kujo
```

Contract resilience suite:

```bash
kujo test-run tests/sdk_contract_resilience_tests.kujo
```

Contract embeddings suite:

```bash
kujo test-run tests/sdk_contract_embeddings_tests.kujo
```

Security redaction suite:

```bash
kujo test-run tests/security_redaction_tests.kujo
```

Reliability failure-mode suite:

```bash
kujo test-run tests/reliability_failure_modes_tests.kujo
```

Parser fuzz/smoke suite:

```bash
kujo test-run tests/parser_fuzz_smoke_tests.kujo
```

Feature smoke suite:

```bash
kujo test-run tests/feature_smoke_tests.kujo
```

Telemetry bridge example:

```bash
kujo run examples/telemetry_bridge.kujo
```

Production profile example:

```bash
kujo run examples/production_profile.kujo
```

Live-provider smoke test (used by release validation workflow):

```bash
kujo test-run tests/live_provider_smoke_tests.kujo
```

If no provider key is configured (`OPENAI_API_KEY`, `DEEPSEEK_API_KEY`, `OPENROUTER_API_KEY`), the live smoke test exits as a documented skip path.

Release workflow policy:
- Release/prerelease validation requires at least one configured provider secret for live-provider smoke evidence.
- Manual `workflow_dispatch` runs may set `allow_live_provider_skip=true` when explicitly testing non-release paths without provider keys.

Release quality-gate script:

```bash
KUJO_BIN="$(command -v kujo)" bash scripts/release_quality_gates.sh
```

The script enforces minimum test-floor thresholds across contract/security/reliability/parser/feature/live suites and runs a final feature smoke command.
Per-suite and aggregate test floors are defined in `scripts/release_quality_gates.sh`; additions must raise the relevant floor so missing regressions fail CI.
The script also runs the benchmark quality gate (`scripts/benchmark_quality_gate.kujo`).
Benchmark guardrails cover chat and embeddings normalization paths plus retry-delay micro-bench cases with explicit latency and throughput thresholds.
The gate fails if runtime smoke or benchmark commands emit type-checking warnings.

Supply-chain policy check:

```bash
bash scripts/supply_chain_policy_check.sh
```

Contract schema verification:

```bash
bash scripts/verify_contract_schemas.sh
```

Integrity manifest generation (expects SBOM path when used in CI/release):

```bash
bash scripts/generate_integrity_manifest.sh artifacts/security
```

Release validation publishes SBOM and integrity manifest artifacts and attaches build-provenance attestation for SBOM output.

## Release and Versioning Process

For each release candidate, run the commands under [Repository verification](#repository-verification), then:

1. Update package version fields in `kennel.toml` and `kujo.toml`.
2. Add release notes under the matching version heading in `CHANGELOG.md`.
3. If response contracts changed, apply `docs/API_CONTRACT_POLICY.md` rules and update contract tests accordingly.
4. Run `bash scripts/supply_chain_policy_check.sh` and `bash scripts/release_quality_gates.sh`.
5. Publish a GitHub release after CI/release workflows pass.

## Stress Harness

```bash
kujo run scripts/stress_harness.kujo
```

## GitHub Readiness Checklist

- Ensure Kujo CLI/runtime is available in your environment.
- Run contract tests before pushing.
- Keep response-contract changes backward-compatible whenever possible.
- Document any breaking contract changes in this README.
- CI installs the published Kujo 1.11.0 runtime through an immutable checksum-verifying setup action.
- Runtime compatibility checks also run through .github/workflows/compatibility-matrix.yml for Kujo 1.5.0, 1.6.0, and 1.11.0.
- `.github/workflows/release-validation.yml` runs contract checks and requires live-provider smoke evidence for published releases.
- Release/prerelease events require live-provider smoke evidence (provider secret required), with manual-only override on `workflow_dispatch`.
- Release quality thresholds are enforced via scripts/release_quality_gates.sh.

## Contributing

Contributions are welcome through issues and pull requests.

## Repository verification

Run `KUJO_BIN="$(command -v kujo)" bash scripts/release_quality_gates.sh` for all offline contract suites, wrapper cleanup regressions, documentation checks, schemas, examples, and benchmark gates. Live-provider smoke skips when credentials are absent; release validation still requires live evidence. Use `kujo run scripts/benchmark_model_catalog.kujo` for an advisory catalog lookup measurement; compare on the same runtime and machine.

The `./kujo` compatibility wrapper stages execution into a temporary repository copy and removes it on normal success/failure. Generated files in that copy are temporary; use the installed `kujo` command to keep generated outputs in this checkout.

## State and accounting

Legacy `best_effort` `state_backend` hooks fall back to client-local state when reads fail and ignore write-hook exceptions. Their read/modify/write sequence is not atomic across processes. Treat these controls as best-effort accounting, not a strict distributed spending limit; use external serialized admission when strict enforcement is required.

Completed provider usage is charged through the configured state backend before rolling-budget rejection or structured-output validation. Structured-output retries recheck rolling budgets before sending another request. Native embedding encoders receive the original `input` value. Streaming usage metadata is retained across frames that omit usage or report `null`.

On Kujo 1.5.0 and 1.6.0, SDK counters persist in process-local shared storage. Each `create_client` allocates a private `_state_id`; copies of that client share counters, while independently created clients remain isolated. Treat `_state_id` as opaque and do not serialize clients as a persistence mechanism. Client dictionaries retain their configured seeds; use `client_state(client)` to read current local counters. Changing a seed overrides the retained value; use reset when restoring an identical seed.

A `{state: {...}}` backend supplies seeds and retains writes per client and namespace without mutating the caller's dictionary. Use `{registry_id: "my-service"}` to share backend counters across clients in this process; namespaces isolate stored keys. Existing `get`/`set` hooks and backend precedence are unchanged. Shared storage holds counters only, never credentials or request payloads. Manually assembled clients without `_state_id` retain legacy seed behavior; use `create_client` for persistence.

Import `client_state`, `reset_client_state`, and `reset_memory_state_backend` from `ai_sdk` for inspection and lifecycle cleanup. `reset_client_state(client)` releases that client's stored counters and dictionary-backend state, restoring configured seeds; it returns false while requests are active or when no bucket exists. It does not clear a shared registry. `reset_memory_state_backend({registry_id: "my-service"})` clears that registry across namespaces; call it only after all participating requests stop, and reset participating clients too if their local fallback counters should start over. Storage lasts until explicit cleanup or process exit, with no automatic eviction that could silently reset budgets.

These legacy memory operations fix sequential persistence, including reentrant admission checks. Their compound read/modify/write operations remain non-atomic. Use strict mode below for concurrent accounting, with a durable, fenced backend when sharing budgets across processes. They do not provide disk persistence.

### Atomic concurrent accounting

Use `governance_mode: "strict"` with an atomic backend when concurrent requests share a budget. The existing default, `"best_effort"`, preserves legacy hooks and their failure behavior. Merely selecting an old `state` or `registry_id` backend does not enable atomic accounting.

```kujo
from src.ai_sdk import atomic_memory_backend, create_client, chat_completion
from src.providers import openai_provider

backend := atomic_memory_backend()
client := create_client(openai_provider(), "fixture-key")
options := {
    "governance_mode": "strict",
    "state_backend": backend,
    "state_namespace": "service-budget",
    "rolling_token_budget_tokens": 10000,
    "offline_fixture": true
}
result := chat_completion(client, [], options)
```

Create the backend once and share copies with every participating client. The SDK holds its exclusive lock through preflight, provider execution, retries, and token/cost accounting. A competing or reentrant request fails immediately with non-retryable `state_backend_error`; it never reaches transport. This closes the concurrent preflight and lost-update races. Chat, embeddings, and buffered streaming use the same guard. Independent backend handles remain independent budgets. Do not mix guarded requests with direct backend mutations or legacy requests against the same state.

The built-in backend uses Kujo atomic integer operations, works on 1.5.0 and 1.6.0, and serializes the whole handle (including different namespaces). Its data is process-local. Spawn workers must import the SDK themselves and retrieve a deliberately shared handle through Kujo shared storage; closures are not implicitly transferable in Kujo 1.6. It requires strict mode and refuses accidental use in best-effort mode. Backend state is authoritative in strict mode: missing counters start at zero, independently of client dictionary seeds.

After a read/write exception, malformed counter, or unsuccessful write, strict mode returns a redacted `state_backend_error`. The memory backend is quarantined and rejects new acquisitions after uncertain accounting. Inspect and reconcile consumed usage before calling `backend["reset"]()` to start a new budget; reset clears all namespaces and quarantine, and refuses while locked. It must not be used as an automatic retry. Client cleanup does not clear this backend. The handle keeps four small shared-storage entries until process exit; reset releases accumulated counter data. Lock release failures also return `state_backend_error` rather than a successful result.

External persistent backends can implement the same contract:

| Hook | Required strict behavior |
| --- | --- |
| `acquire(scope, owner)` | Atomically take exclusive ownership; return exactly `true` only once acquired. Return `false` when busy/unavailable. Scope is `ai_sdk:<namespace>:governance`; owner is a fresh request UUID. |
| `get(key, fallback)` | Read authoritative state under ownership; return a nonnegative finite number (integer for token counts). Missing counters use the supplied zero fallback. Throw on outages. |
| `set(key, value)` | Persist under ownership; return exactly `true` after success. Throw or return another value on failure. |
| `release(scope, owner, healthy)` | Verify ownership. When healthy, release only after writes are durable. When false, persist quarantine before unlocking; future acquisitions must fail until reconciliation. Return exactly `true` only on successful completion. |

The backend must fence stale owners and maintain exclusion for the entire request, including retries. Do not use an expiring lease that can silently admit another owner while transport is still running. An acquire exception must leave no usable ambiguous ownership. A release failure must retain exclusion/quarantine. All processes using a shared budget must use the same lock and state contract. The SDK cannot make an arbitrary external hook implementation atomic; the built-in backend demonstrates the contract within one process, not distributed durability.

Strict mode rejects mixed `state`/`registry_id` backends and nonempty `fallback_providers` before any provider call, preventing a fallback from silently changing the protected budget. Fallback entry overrides are validated again: they cannot enable strict mode, select an atomic-only backend in best-effort mode, or supply an unknown governance mode. Rejection is terminal before the fallback provider runs; ordinary best-effort fallback remains supported. Other existing request options and response contract 1.0.0 are preserved. There are no new environment variables. One completed request may still exceed the remaining budget and is charged before rejection, as before; serialization is not a provider-side hard spending cap. Unknown provider completion after a transport failure and recovery after process loss still require external reconciliation.

### Native transport controls and incremental chunks

The SDK passes `max_raw_response_bytes` to native HTTP as `max_response_bytes`. Positive limits are capped at the existing Kujo 1.5/1.6 ceiling of 8 MiB; zero retains the runtime default. Native size-limit failures return terminal `response_too_large`, including responses without Content-Length, rather than retrying an oversized download. Non-JSON HTTP error envelopes omit the native byte-buffer field so normalized errors remain JSON-serializable.

`redirects` accepts `"follow"` (the compatible default) or `"none"`. The SDK forces `"none"` with endpoint allowlists, registered or package providers, and custom credential headers. A redirect then returns its HTTP error response. Configure the final provider endpoint directly. Injected transports keep their two-argument signature and receive these policy options; they must honor them to enforce equivalent controls.

On a runtime containing `http_stream_collect` (including the explicit 1.5/1.6 backports), use:

```kujo
options := {
    "stream": true,
    "max_raw_response_bytes": 1048576,
    "on_transport_chunk": func(event) {
        print(event["text"])
        return true
    }
}
result := chat_completion(client, messages, options)
```

`on_transport_chunk` receives `{type: "chunk", text, observed_at_ms, status_code}` for successful HTTP response bytes as they arrive. Text preserves split UTF-8 code points. Chunk boundaries are transport boundaries, not SSE messages or semantic token boundaries: callers needing parsed deltas must frame SSE themselves. The final normalized result and existing `chat_completion_stream` callbacks remain unchanged and still run after completion. The collector retains the bounded full body for that final result. HTTP error bodies are not emitted to the chunk hook.

Return `false` or throw to stop consumption. Cancellation/read failures are terminal and never automatically retried after partial delivery. Structured-output validation failures are also terminal with this hook, avoiding replay of already observed text. The hook requires the native transport; custom two-argument adapters are rejected when it is selected. On unpatched published Kujo 1.5/1.6, opting in returns `unsupported_feature` before network I/O; ordinary calls and the redirect/download fixes work on those published binaries. For streaming chat, a trusted package can declare one fixed non-secret `static_stream_query` pair. The same-origin driver URL must use the exact declaration. Credentials belong in protected headers.

The runtime source backports are available on [Kujo 1.5](https://github.com/kujolang/kujo/tree/codex/http-stream-consumer-1.5) and [Kujo 1.6](https://github.com/kujolang/kujo/tree/codex/http-stream-consumer-1.6). See the [transport verification record](docs/audits/repository-hardening.md) for source revisions, build settings, and published-binary compatibility results.

### Provisional live SSE

Pass `{"live_sse": true}` to `chat_completion_stream` with a callback, an
OpenAI-compatible driver and a native runtime with the HTTP stream collector.
The default remains buffered. A live delta has `provisional: true`. Display
only, never authorize or execute tools from a delta. Require the successful
final result and normal policy checks. Returning false from a delta callback
cancels the request. Live calls disable SDK retries and fallback. Reconcile
uncertain billing or effects before making another call.

The SDK retains the existing collected response and body limits. It requires
a finish reason, limits SSE frames to 64 KiB and accepts up to 4096 JSON
events. Do not log raw transport chunks. Older SDKs can ignore the option,
so pin a version with this capability when early delivery is required.

Live SSE accepts a single choice at index zero. A usage-only event can
follow its finish marker. Multiple choices, malformed choice lists and
further choice data after finish terminate delivery with an error.

A native live request refused by the runtime's `deny_private` destination
policy returns nonretryable `endpoint_policy_violation`. This is a local
policy decision. No provider response is required.

When a live stream stops after reporting usage or an indexed embedding
response fails validation with reported usage, the error carries the
normalized token counts in `usage`. This lets an enclosing agent account for
the failed attempt even without SDK rolling budgets. The error omits raw
provider usage metadata. Do not add the same attempt twice to a shared ledger.
If a live `done` or `error` callback throws, `stream_callback_error` retains
the settled positive token counts. The SDK does not recharge the attempt.

### Input-order embeddings

For OpenAI-compatible drivers whose endpoint supports indexed lists and
returns the exact requested model identifier, opt in per call.

```kujo
result := embeddings(client, ["alpha", "beta", "alpha"], {
    "model": "text-embedding-3-small", "indexed_embeddings": true
})
```

Supply one to 1000 nonempty texts. Existing input and response limits also
apply. A successful response has one numeric vector per input in input order.
Every row must carry a unique in-range integer index. Vector widths must agree
and match any requested dimensions. Missing or different model names,
including aliases, fail validation. The raw response retains provider order.
This option disables fallback to other providers and rejects the single-vector
offline fixture. Use injected transports for deterministic offline indexed tests.
Default ordering and the public result fields are unchanged. Remove the option
to restore the legacy wire-order behavior.

### Local vLLM pressure snapshots

`vllm_model_pressure(sample, model, engine, observed_ms, now_ms, ttl_ms)`
in `src.provider_operations` projects one authorized, complete Prometheus
text sample. It performs no discovery, I/O, authentication or polling.
The caller scopes the sample to its own endpoint and permission context.
Use the same monotonic clock for both timestamps, starting before the
request. Discard expired samples. The maximum TTL is 30 seconds.

```kujo
from src.provider_operations import vllm_model_pressure
let facts := vllm_model_pressure(sample, "org/model", "0", observed_ms, now_ms, 5000)
```

The [vLLM metrics](https://docs.vllm.ai/en/stable/design/metrics/) used are
`vllm:num_requests_waiting`, `vllm:num_requests_running` and
`vllm:kv_cache_usage_perc`. Results have `waiting_requests`,
`running_requests` and `kv_cache_fraction` (0 through 1), plus source,
age and availability. Missing or ambiguous readings return null metrics
and a reason. A quiet queue cannot prove free device memory or reserve a slot.

Supported input is a newline-terminated sample up to 256 KiB and 4096 lines,
with vLLM lines at most 2048 bytes. Use a simple model identifier and a
decimal engine string, or null for model-only gauges. Only exact label
sets with compact separators and ordinary decimal numbers are accepted.
Other labels and model names are never aggregated. Scientific notation,
timestamps and escaped model identifiers are outside this subset.
