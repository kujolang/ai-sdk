# Kujo AI SDK · Stop oversized requests

[Watch the 36-second film](https://kujo-ai-sdk-2c2442b.devio-digital.workers.dev/) and inspect the [recorded results](proof.json).

## Run the offline example

With Kujo 1.11 on PATH, from the repository root run

```sh
kujo run media/ai-sdk/budget.kujo --untrusted --allow-clock --allow-random
```

The scripted agent asks for one release note. The SDK adds its prompt estimate to the output limit. The initial plan of 4,120 tokens exceeds the configured 512-token cap. The SDK returns governance_budget_exceeded before invoking the transport. The example handles that specific error by changing max_tokens from 4,096 to 96. The SDK does not automatically resize requests.

Only the revised request reaches the local fixture, which prints the output limit it received and supplies a fixed response. The replay derives the 24-token estimate from the reported total minus the initial limit. The prompt stays constant, so the second plan totals 120. These are planning figures. This example measures neither billed tokens nor provider savings.

## Production

The film typesets selected fields from the replay. The [ShipCheck Bloodshot gantry](https://github.com/kujolang/shipcheck/tree/main/docs/media/shipcheck) stages the two requests. The [AI SDK hero](https://kujolang.ai/images/ai-sdk-provider-network-175c86bfdec2.webp), Departure Mono and Kujo mark come from the website. Nine ElevenLabs Siren v4 cues play over an original Sound instrumental.

From this directory use node check.mjs with Node, Kujo, FFmpeg and ffprobe to verify the SDK run, video, captions and transcript. Use npm ci and bash render.sh preview for stills. Restore the private takes directory before running bash render.sh for a full render. Verify the result before publishing with bash share/deploy.sh.
