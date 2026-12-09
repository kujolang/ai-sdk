# Configure a Kujo provider

Use the provider registry in this AI SDK source checkout with Kujo 1.10.0.
The registry contains 75 integrations. The published SDK 1.2.0 predates it.

From your application directory, point Kujo at the SDK checkout and your
project's installed packages:

```sh
export AI_SDK_ROOT=/path/to/ai-sdk
export KENNEL_SCRIPT=/path/to/kennel/kennel.kujo
export KUJO_MODULE_PATH="$AI_SDK_ROOT/src:$PWD/kennel_packages"
kujo run "$AI_SDK_ROOT/examples/provider_quickstart.kujo" -- list
kujo run "$AI_SDK_ROOT/examples/provider_quickstart.kujo" -- anthropic inspect
kujo run "$AI_SDK_ROOT/examples/provider_quickstart.kujo" -- anthropic setup
```

`setup` returns the pinned install commands, the package import if needed,
and starter code. Set the model from your deployment or account. For a
package-backed integration, run the returned Kennel commands in your project
directory. If the project has no Kennel manifest yet, initialize it first:

```sh
kujo run "$KENNEL_SCRIPT" -- init --name my-app
kujo run "$AI_SDK_ROOT/examples/provider_quickstart.kujo" -- anthropic setup | jq -r '.install[]'
kujo run "$AI_SDK_ROOT/examples/provider_quickstart.kujo" -- anthropic setup | jq -r '.starter' > first_provider.kujo
```

## Use the common configuration call

The built-in presets take `configure_provider(id, model, {})`. A packaged
driver adds one import and supplies its factory:

```kujo
from anthropic.src.provider import anthropic_provider
from provider_registry import configure_provider
from ai_sdk import create_client, create_message, chat_completion

configured := configure_provider("anthropic", "YOUR_MODEL_ID", {"package_factory": anthropic_provider})
if !configured["ok"] { print(configured["error"]); exit(1) }
client := create_client(configured["provider"], null)
result := chat_completion(client, [create_message("user", "Say hello.")], {"max_retries": 0})
if !result["ok"] { print(result["error"]["code"]); exit(1) }
print(result["output_text"])
```

The 20 packaged SDK drivers reuse their protocol-specific encoders and
decoders. Pass provider-specific settings through `package_options`, such as
Cloudflare's `account_id` or Ollama's `host`. Check
`require_provider_capabilities(configured["provider"], ["embeddings"])`
before choosing an operation. Use package-native APIs for features absent
from its normalized driver. The registry reports `kind: "sdk"` for both the
built-in presets and the package drivers.

## Use a native client

The same configuration call returns `kind: "native"` and `client` for these
packages. Pass the package's `create_client` as `package_factory` and use
`package_options` for its deployment and credential settings. The setup
command shows the qualified package import.

| Provider | Model argument to `configure_provider` | Package settings | Operations |
| --- | --- | --- | --- |
| Amazon Bedrock | Bedrock model ID | Region and request-specific SigV4 material | `converse`, `invoke_model` |
| Azure AI | Azure deployment name | Endpoint, API version and key or access token | `chat` |
| Vertex AI | Vertex model ID | Project, location and Google access token | `generate_content`, `predict` |
| Replicate | Prediction version ID | `REPLICATE_API_TOKEN` or explicit token | `create_prediction`, `get_prediction`, `cancel_prediction` |
| fal.ai | Queue model path | `FAL_KEY` or explicit key | `submit`, `status`, `result`, `cancel` |

For example, configure Replicate and submit an explicit prediction:

```kujo
from replicate.src.replicate import create_client, create_prediction
from provider_registry import configure_provider

configured := configure_provider("replicate", "YOUR_VERSION_ID", {"package_factory": create_client})
if !configured["ok"] { print(configured["error"]); exit(1) }
prediction := create_prediction(configured["client"], {"input": {"prompt": "Say hello."}})
if !prediction["ok"] { print("Prediction request failed."); exit(1) }
print(prediction["data"]["id"])
```

For Vertex `generate_content`, pass `configured["model"]` as the request's
`model` field. For fal.ai, pass the configured model and returned request ID
to the status, result, or cancel operation. Keep each native client in
memory and log only selected response fields. The native packages own
their HTTP and authorization behavior.

## Built-in preset defaults

Use the same provider quickstart to call a built-in preset directly:

```sh
kujo run "$AI_SDK_ROOT/examples/provider_quickstart.kujo" -- llama-cpp models YOUR_MODEL_ID
kujo run "$AI_SDK_ROOT/examples/provider_quickstart.kujo" -- llama-cpp chat YOUR_MODEL_ID
```

| Provider ID | Default base URL | Credential | Connectivity and optional operations |
| --- | --- | --- | --- |
| `lm-studio` | `http://127.0.0.1:1234/v1` | `LM_STUDIO_API_KEY` optional | `models`, `chat`, `stream`, `studio-models`. Enable embeddings for a suitable loaded model. |
| `vllm` | `http://127.0.0.1:8000/v1` | `VLLM_API_KEY` optional | `models`, `chat`, `stream`, `schema`, `tools`. Use the served alias and select the appropriate tool parser and runner. |
| `llama-cpp` | `http://127.0.0.1:8080/v1` | `LLAMA_CPP_API_KEY` optional | `models`, `chat`, `stream`, `schema`, `cancel`. For `embed`, enable embeddings with a supported pooling mode. Tools depend on the model and Jinja template. |
| `sglang` | `http://127.0.0.1:30000/v1` | `SGLANG_API_KEY` optional | `models`, `chat`, `stream`, `schema`, `tools`. Use the appropriate backend, tool parser and model. |
| `moonshot` | `https://api.moonshot.ai/v1` | `MOONSHOT_API_KEY` | `models`, `chat`, `stream`, `tools`. Thinking models may require retaining their assistant `reasoning_content` on tool turns. |
| `minimax` | `https://api.minimax.io/v1` | `MINIMAX_API_KEY` | `chat`, `stream`, `tools`, `speech`. Set `KUJO_PROVIDER_VOICE` for the speech example. |
| `siliconflow` | `https://api.siliconflow.com/v1` | `SILICONFLOW_API_KEY` | `models`, `chat`, `stream`, `tools`, `embed`. Account region and model determine supported features. |
| `novita` | `https://api.novita.ai/openai/v1` | `NOVITA_API_KEY` | `chat`, `stream`, `schema`, `tools`. Select a model with the requested capabilities. |
| `voyage` | `https://api.voyageai.com/v1` | `VOYAGE_API_KEY` | `embed`, `rerank`. Choose a separate model for each operation. |
| `jina` | `https://api.jina.ai/v1` | `JINA_API_KEY` | `embed`, `rerank`, `reader`. Reader uses `r.jina.ai` and accepts a key if anonymous access is unavailable. |

For a self-hosted override, use `KUJO_PROVIDER_BASE_URL` and optionally
`KUJO_PROVIDER_API_KEY` with the example. Trusted application code can set
`base_url` and `api_key_env` on `configure_provider`. These presets allow
HTTPS and explicit loopback HTTP. Hosted presets scope credentials to the
fixed official origin. An anonymous local request omits Authorization.

## Chat and required capabilities

```kujo
from provider_registry import configure_provider, require_provider_capabilities
from ai_sdk import create_client, create_message, chat_completion

configured := configure_provider("llama-cpp", "YOUR_MODEL_ID", {})
if !configured["ok"] { print(configured["error"]); exit(1) }
requirement := require_provider_capabilities(configured["provider"], ["chat"])
if !requirement["ok"] { print(requirement["missing"]); exit(1) }
client := create_client(configured["provider"], null)
result := chat_completion(client, [create_message("user", "Say hello.")], {"timeout": 30, "max_retries": 0})
if !result["ok"] { print(result["error"]["code"]); exit(1) }
print(result["output_text"])
```

Set `enable_capabilities` for deployment-specific tools, schema, embedding or
reasoning support after checking the chosen model. The certification manifest
distinguishes documented candidates from features observed live. A JSON schema
request needs the normal OpenAI-shaped `response_format`; the SDK also validates
the output with the Kujo JSON Schema subset. Named and required tool calls
require a valid tool envelope with JSON object arguments.

Set `stream_usage: true` in the provider options only for servers that accept
`stream_options.include_usage`. Check normalized `usage.usage_source` before
using counts for billing or reporting. For transport cancellation on supported
runtimes, return false from `on_transport_chunk`. The normalized SDK response
retains buffered stream events within the configured response bound.

## Embeddings and reranking

```sh
kujo run examples/provider_quickstart.kujo -- voyage embed YOUR_EMBEDDING_MODEL
kujo run examples/provider_quickstart.kujo -- jina rerank YOUR_RERANKING_MODEL
```

The `embeddings(client, texts, options)` contract accepts one string or a batch,
and validates row count, index uniqueness and vector dimensions. Use
`dimensions` for supported models, `input_type: "query"` or `"document"` for
Voyage, and an appropriate `task` for Jina. Keep embedding model, dimensions
and retrieval task consistent with the index. Choose the ranking provider
separately and call `rerank(client, model, query, documents, {"top_n": 3})`.
Ranking indices refer to the original input positions. Scores are specific
to the selected model.

`jina_read`, `minimax_speech`, and `lm_studio_models` are explicit operations
in `provider_operations`. Reader sends a public URL to Jina. Speech returns
hex MP3 bytes. LM Studio REST v1 manages model keys and loaded instance IDs.
Only invoke load or unload in code that owns the server lifecycle. Pass an
explicit fixture as `options.transport` when using `offline_fixture` for these
operations. The SDK will not fall back to a configured client transport.

## Troubleshooting

- Connection failure or timeout. Check server readiness, base URL, the
  requested model and the request timeout.
- Authentication error. Set the provider-specific key using a trusted secret
  source. For a fallback, set its own key or explicit `api_key`, and move
  custom headers into its own `options.headers`.
- Unsupported capability. Check the provider's model and server options.
  Enable the capability explicitly after verifying that deployment.
- Malformed response or interrupted stream. Check the server protocol
  version, model template and OpenAI-compatible endpoint.
- Private egress. Use Kujo's `--deny-private-net` or
  `KUJO_NET_DESTINATION_POLICY=deny_private` for managed workloads. Those
  controls intentionally disallow loopback. Configure an endpoint host
  allowlist in managed SDK calls as an additional control.

Run `bash scripts/verify_provider_live.sh` with only the model variables and
credentials you want exercised. Set `KUJO_BIN` for a pinned runtime. Missing
prerequisites produce `Not Tested` rows. Fixture contract tests use
`kujo test-run tests/provider_ecosystem_tests.kujo`.


Run the package consumer test with the 25 pinned package trees on one module
root. Name each directory after its `setup.alias` from the certification
manifest. Use the matching tag recorded in `setup.source`. The test uses
fixture transports for every request:

```sh
KUJO_MODULE_PATH="$PWD/src:/path/to/package-root" kujo run tests/provider_package_consumer.kujo
```

## Additional chat presets

Use the same `configure_provider(id, model, {})` and `chat_completion`
calls with the following presets. For deployment-specific presets, pass
`{"base_url": "https://YOUR_TRUSTED_DEPLOYMENT"}` to `configure_provider`.
The quickstart and generated starters read that URL from
`KUJO_PROVIDER_BASE_URL`. Use the credential named in the table for that
deployment. Gateway-backed SageMaker and SAP setups take the alias registered
in your LiteLLM deployment.

| Provider ID | Base URL | Credential | Setup notes |
| --- | --- | --- | --- |
| `alibaba-cloud` | `https://dashscope-intl.aliyuncs.com/compatible-mode/v1` | `DASHSCOPE_API_KEY` | Run Qwen and other Model Studio models through the international DashScope endpoint. Use a matching regional API key. |
| `volcengine` | `https://ark.cn-beijing.volces.com/api/v3` | `ARK_API_KEY` | Run Doubao or other Ark models using a model or inference endpoint ID from your account. |
| `tencent-tokenhub` | `https://tokenhub-intl.tencentcloudmaas.com/v1` | `TENCENT_TOKENHUB_API_KEY` | Use the international TokenHub endpoint with a matching account key and model ID. |
| `sambanova` | `https://api.sambanova.ai/v1` | `SAMBANOVA_API_KEY` | Run chat on SambaNova Cloud with a model available to your account. |
| `nebius` | `https://api.tokenfactory.nebius.com/v1` | `NEBIUS_API_KEY` | Run open models through Nebius Token Factory, formerly Nebius AI Studio. |
| `digitalocean` | `https://inference.do-ai.run/v1` | `DIGITALOCEAN_INFERENCE_API_KEY` | Call Gradient AI serverless models with a model access key. |
| `friendli` | `https://api.friendli.ai/serverless/v1` | `FRIENDLI_TOKEN` | Use the serverless Friendli Model API with a model available to your account. |
| `featherless` | `https://api.featherless.ai/v1` | `FEATHERLESS_API_KEY` | Chat with a hosted Featherless model using its full model ID. |
| `inference-net` | `https://api.inference.net/v1` | `INFERENCE_NET_API_KEY` | Run chat through Inference.net using a model ID from your account. |
| `sagemaker` | Deployment-specific HTTPS URL | `LITELLM_API_KEY` | Use a trusted LiteLLM deployment with a SageMaker model alias. The gateway handles AWS signing and model-specific payloads. |
| `databricks` | Deployment-specific HTTPS URL | `DATABRICKS_TOKEN` | Set the trusted workspace base ending in /serving-endpoints and use a serving endpoint name. |
| `snowflake-cortex` | Deployment-specific HTTPS URL | `SNOWFLAKE_TOKEN` | Set the trusted Snowflake account base ending in /api/v2/cortex/v1. Supply a supported bearer token. |
| `oracle-oci` | Deployment-specific HTTPS URL | `OCI_GENAI_API_KEY` | Set the OCI Generative AI OpenAI-compatible endpoint for your region and compartment, and supply an OCI Generative AI API key. |
| `sap-ai-core` | Deployment-specific HTTPS URL | `LITELLM_API_KEY` | Use a trusted LiteLLM deployment with an SAP Generative AI Hub model alias. The gateway handles SAP OAuth and deployment settings. |
| `vercel-ai-gateway` | `https://ai-gateway.vercel.sh/v1` | `AI_GATEWAY_API_KEY` | Route chat requests through Vercel with a provider/model identifier. |
| `litellm-proxy` | Deployment-specific HTTPS URL | `LITELLM_API_KEY` | Set the trusted proxy base URL and use a model alias configured on the proxy. |
| `portkey` | `https://api.portkey.ai/v1` | `PORTKEY_API_KEY` | Use a Portkey API key with an @provider-slug/model routing ID. |
| `opencode-go` | `https://opencode.ai/inference/go/openai/v1` | `OPENCODE_API_KEY` | Use an OpenCode Go model and send a stable x-opencode-session header for each conversation. |
| `docker-model-runner` | `http://127.0.0.1:12434/engines/v1` | `DOCKER_MODEL_RUNNER_API_KEY` optional | Connect to Docker Model Runner with host TCP access enabled. Supply the installed model ID. |
| `mlx-lm` | `http://127.0.0.1:8080/v1` | `MLX_LM_API_KEY` optional | Run chat against the MLX LM HTTP server on Apple Silicon. |
| `llamafile` | `http://127.0.0.1:8080/v1` | `LLAMAFILE_API_KEY` optional | Start a supported Llamafile with its OpenAI-compatible chat server. |
| `lemonade` | `http://127.0.0.1:13305/api/v1` | `LEMONADE_API_KEY` optional | Run a model downloaded into the Lemonade server. |
| `xinference` | `http://127.0.0.1:9997/v1` | `XINFERENCE_API_KEY` optional | Use the ID of a chat model launched on your Xinference instance. |
| `nvidia-triton` | `http://127.0.0.1:9000/v1` | `TRITON_API_KEY` optional | Run the OpenAI-compatible frontend and use its configured client-facing model name. |

## Built-in native operations

`configure_provider` returns `kind: "operation"` for these integrations.
Create an SDK client from its `provider` field, then call
`request_registered_provider(client, action, resource_id, payload, options)`.
Use a provider-defined JSON object for a POST and `null` for a GET. Pass
an ID only for operations with a resource in the path. Supply any provider
model, project or voice setting in the payload or resource ID where the
vendor API expects it. The configuration model label identifies the client
for observability.

```sh
export KUJO_PROVIDER_OPERATION=voices
KUJO_MODULE_PATH="$AI_SDK_ROOT/src" kujo run "$AI_SDK_ROOT/examples/provider_quickstart.kujo" -- elevenlabs request voices
```

Set the provider credential in your environment before running the command.
Set `KUJO_PROVIDER_PAYLOAD_FILE` for POST and `KUJO_PROVIDER_RESOURCE_ID`
for a route with an ID. Operations return the provider JSON in `data`.
Cartesia and Fish Audio synthesis returns `data.audio_base64`. A successful
job submission can still be pending. Poll the documented status endpoint
and review the provider's state before consuming the result.

| Provider ID | Credential | Operations |
| --- | --- | --- |
| [`ibm-watsonx`](https://cloud.ibm.com/apidocs/watsonx-ai#text-chat) | `WATSONX_ACCESS_TOKEN` | `chat` |
| [`elevenlabs`](https://elevenlabs.io/docs/api-reference/text-to-speech/convert-with-timestamps) | `ELEVENLABS_API_KEY` | `voices`, `speech` |
| [`deepgram`](https://developers.deepgram.com/reference/speech-to-text/listen-pre-recorded) | `DEEPGRAM_API_KEY` | `transcribe` |
| [`assemblyai`](https://www.assemblyai.com/docs/api-reference/transcripts/submit) | `ASSEMBLYAI_API_KEY` | `transcribe`, `status` |
| [`cartesia`](https://docs.cartesia.ai/api-reference/tts/bytes) | `CARTESIA_API_KEY` | `voices`, `speech` |
| [`gladia`](https://docs.gladia.io/api-reference/v2/pre-recorded/init) | `GLADIA_API_KEY` | `transcribe`, `status` |
| [`fish-audio`](https://docs.fish.audio/api-reference/endpoint/openapi-v1/text-to-speech) | `FISH_AUDIO_API_KEY` | `voices`, `speech` |
| [`hume`](https://dev.hume.ai/reference/text-to-speech/synthesize-json) | `HUME_API_KEY` | `speech` |
| [`black-forest-labs`](https://docs.bfl.ml/flux_2/flux2_text_to_image) | `BFL_API_KEY` | `generate` |
| [`stability-ai`](https://platform.stability.ai/docs/api-reference/) | `STABILITY_API_KEY` | `generate` |
| [`recraft`](https://www.recraft.ai/docs/api-reference/endpoints) | `RECRAFT_API_KEY` | `generate` |
| [`runway`](https://docs.dev.runwayml.com/api/) | `RUNWAYML_API_SECRET` | `generate`, `status` |
| [`luma`](https://docs.lumalabs.ai/reference/creategeneration) | `LUMAAI_API_KEY` | `generate`, `status` |
| [`kling`](https://klingai.com/global/dev/document-api/apiReference/model/textToVideo) | `KLING_ACCESS_TOKEN` | `generate`, `status` |
| [`heygen`](https://docs.heygen.com/reference/create-video) | `HEYGEN_API_KEY` | `generate` |
| [`prodia`](https://docs.prodia.com/reference/async/) | `PRODIA_TOKEN` | `generate`, `status` |

The 40 additions have offline request-contract coverage. Refer to the
[certification manifest](../providers/certification.json) for live evidence.
