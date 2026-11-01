# Zex — terminal coding assistant

[![CI](https://github.com/GodWar9/zex-cli_1/actions/workflows/ci.yml/badge.svg)](https://github.com/GodWar9/zex-cli_1/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-green)](LICENSE)

Zex is an AI coding assistant for the terminal built around three ideas: **send less repeated context**, **coordinate model requests across providers**, and **check proposed file changes before they land**. It pairs a React/Ink terminal UI with a TypeScript orchestration library and an authenticated Node HTTP/WebSocket API.

> **Pre-release.** `@sahil/zex` and `@sahil/zex-core` are not yet published to npm. See [release readiness](RELEASE_READINESS.md).

## Try it without an API key

Requires Node.js 24.12+ and Bun 1.3.12 (development only).

```bash
git clone https://github.com/GodWar9/zex-cli_1.git
cd zex-cli_1
bun install --frozen-lockfile
npm run demo
npm run ci
```

`demo` runs the real prompt pruner and security scanner locally: token counts for a first turn vs. a tool-result turn, then a scan of a deliberately unsafe snippet. No provider calls, no model output.

`ci` checks types, tools, SDK transports, HTTP/WebSocket behaviour and npm tarballs installed into an isolated consumer outside the repo. Provider tests use explicit test-only mocks.

## Run the assistant

Set one of `GEMINI_API_KEY`, `OPENAI_API_KEY`, `ANTHROPIC_API_KEY`, then:

```bash
bun dev
```

Live calls can cost money. Terminal tool calls work with Gemini, OpenAI, Anthropic and OpenAI-compatible adapters (OpenRouter, Ollama, custom endpoints). Choose a function-calling model, or set `"tools": false` for text-only models.

> ⚠️ The assistant can edit files and run shell commands — use trusted projects. Pattern scanning is a heuristic, **not a sandbox**. Plan mode is advisory, **not an enforced approval boundary**.

## Architecture

| Component | Responsibility |
|---|---|
| `packages/core/src/agent` | Tool loop, prompt selection, context management |
| `packages/core/src/llm` | Provider adapters, key pooling, request queue, budget accounting |
| `packages/core/src/security` | Pattern scanning before supported file writes |
| `packages/cli/src/tui` | Interactive React/Ink terminal UI |
| `packages/cli/src/api` | Authenticated HTTP + WebSocket access |
| `scripts/check-packages.mjs` | Build, pack, isolated install, runtime checks |

The terminal agent and headless API are separate entrypoints. HTTP chat queues model prompts; it does not expose every terminal tool.

## Headless API

```bash
npm run build:packages
export ZEX_AUTH_TOKEN=$(node -e "console.log(require('crypto').randomBytes(32).toString('hex'))")
node packages/cli/dist/cli.js --serve
```

- Default listener: `127.0.0.1:3000` (override with `ZEX_HOST`, `PORT`). Bun is not needed at runtime.
- A token of **32+ characters is required, even on loopback**.
- Endpoints: `GET /v1/health`, `GET /v1/budget`, `POST /v1/chat` with `{"prompt":"Explain event loops"}`, all with `Authorization: Bearer <token>`.
- `DAILY_BUDGET_USD` defaults to 10. Accounting is **process-local**, resets on restart, and is not a provider billing limit.
- Single trusted operator only. Put public hosting behind TLS.

## Evidence and limitations

- Offline checks cover tools, pruning, SDK error handling, auth, validation and WebSocket communication.
- `npm run test:package` tests built tarballs under plain Node; `npm run build:ci` produces an OS/arch-specific standalone binary.
- Live provider integration tests are opt-in — a skipped test does not prove provider availability.
- [Benchmarks](BENCHMARKS.md) use a synthetic workload and estimated prices; savings are not measurements of real paid traffic.
- [Release evidence](RELEASE_EVIDENCE.md) has the verified code walkthrough; [build plan](BUILD_PLAN.md) lists the remaining account, live-provider and platform gates.

## Native distribution

From a clean committed checkout:

```bash
npm run release:prepare
```

Produces `.release/zex-0.1.0-<platform>-<arch>.tar.gz`, a checksum and a manifest, and tests both the compiled executable and an extracted consumer copy. See [release installation](RELEASE_INSTALL.md). npm publication and live-provider verification remain separate gates.

After publication: `npm i -g @sahil/zex` (CLI) or `npm i @sahil/zex-core` (library); both need Node 24.12+.

## Docs

[CLI usage](packages/cli/README.md) · [Library API](packages/core/README.md) · [User guide](packages/cli/USER_GUIDE.md) · [Changelog](CHANGELOG.md) · [NPM release](NPM_RELEASE.md)

## License

MIT
