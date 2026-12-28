# Kujo AI SDK · 75 provider integrations

[Watch the film and search the registry](https://kujo-providers-53e0b38.devio-digital.workers.dev/).

The [source setup guide](../../docs/PROVIDER_SETUP.md) covers prerequisites. SDK package 1.2.0 predates this registry. Snapshot at 53e0b38 includes 57 hosted, 11 local, 4 cloud, 2 media and 1 search integration. The CLI reports partial live coverage for Ollama and llama.cpp and no live tests for the other 73. Capability labels and live status are separate fields.

## Verify

From this directory run `node check.mjs` with Kujo, Node, FFmpeg and ffprobe installed. It runs the registry list command and every inspect and setup command, compares the selected fields with proof.json, and checks the media streams and captions. The recorded Ollama walkthrough uses this output. No packages are installed or live inference requests made by the replay. The code shown in the film is an excerpt. The player offers complete starters, including placeholders a developer must configure.

Run `node replay.mjs --record` only when refreshing the snapshot. Review counts, labels, install commands and live evidence before re-rendering. Run `kujo test-run tests/provider_ecosystem_tests.kujo` from the repo root for SDK coverage.

## Production

The [SiteKit Bloodshot matrix](https://github.com/kujolang/site-kit/tree/main/docs/media/components) opens into a grid of provider IDs and a rotating catalog, followed by CLI output in Departure Mono. Install dependencies with npm ci and run bash render.sh preview for keyframes. Restore private ElevenLabs Siren v4 takes for bash render.sh. The mix uses the original Sound instrumental in score.flac. Verify before publishing the static page with bash share/deploy.sh.
