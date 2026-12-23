# AI SDK 1.3.0

This release adds forty provider registrations and unifies setup for provider packages and presets. See the [setup guide](PROVIDER_SETUP.md) for capabilities and fixtures. The response, model catalog and driver contracts stay at 1.0.0.

## Compatibility

Use Kujo 1.6.0 or later. The release gate passed 211 tests on the official Kujo 1.11.0 macOS x64 runtime, including contract schemas and the benchmark gate. Offline provider fixtures do not establish live service availability.

## Upgrade

Install the tagged source with Kennel and review the resulting lockfile.

```sh
kennel add github:kujolang/ai-sdk@v1.3.0 --alias ai-sdk
kennel install
kennel validate
```

Fallback routes now resolve their own credentials and custom headers. Configure each route explicitly. A custom transport must provide a valid HTTP status. Retry handling respects provider delay guidance and preserves request identity.

## Live-provider waiver

On December 23, 2026, the maintainer approved offline verification for v1.3.0 only. No live-provider success is claimed. All other checks remain required. Future tags still require live-provider evidence unless separately approved.
