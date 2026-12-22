<div align="center">

# ✒️ Typographer

**A small AI newsroom that writes articles on your schedule and delivers them to your webhook.**

[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Node](https://img.shields.io/badge/node-%E2%89%A520-339933?logo=node.js&logoColor=white)](https://nodejs.org)
[![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![MongoDB](https://img.shields.io/badge/MongoDB-47A248?logo=mongodb&logoColor=white)](https://www.mongodb.com)
[![Docker](https://img.shields.io/badge/Docker-2496ED?logo=docker&logoColor=white)](https://www.docker.com)

</div>

---

## What it does

Typographer is a headless Node.js process (no website, no UI) that runs in Docker:

- 🗂️ **Profiles.** Set up one profile per website, each with its own subject, style, schedule and webhook.
- 🧑‍💼 **Three AI agents.** An editor-in-chief, a writer and a copy editor work together on every article.
- 🧠 **Claude and OpenAI together.** Claude (Haiku) decides what to write and reviews it. OpenAI (GPT-6 Luna) writes the articles and draws the optional cover images. Both default to each provider's cheapest models.
- 🏠 **Or a local LLM.** One model on your own server (Ollama, LM Studio, llama.cpp, vLLM) plays all three agents, with no API key. Cover images are not available in this mode.
- ⏰ **Scheduled.** Pick the days of the week and the hour.
- 📬 **Email alerts (optional).** You get an email when an article is ready and another when it is published.
- 🔏 **Signed webhooks.** Articles arrive as Markdown and HTML, signed with HMAC-SHA256, and failed deliveries are retried.

## How it works

```mermaid
flowchart TD
    S([⏰ Scheduled slot<br/>day + hour]) --> E[🧑‍💼 Editor-in-chief · Claude<br/>picks topic, angle, outline]
    E --> W[✍️ Writer · OpenAI<br/>drafts the article]
    W --> C{🔍 Copy editor · Claude<br/>reviews}
    C -- "changes requested<br/>(max 3 rounds)" --> W
    C -- approved --> P[🔍 Copy editor<br/>final proofread]
    P --> M[🧑‍💼 Editor-in-chief<br/>title, summary, tags]
    M --> I[🖼️ Cover image · OpenAI<br/>optional]
    I --> Q[(📅 Scheduled<br/>publish in 2h)]
    Q -. "📧 'About to publish' email" .-> U((You))
    Q -- "2 hours later" --> H[🌐 POST to your webhook]
    H -- "2xx" --> D([✅ Published])
    D -. "📧 'Published' email" .-> U
    H -- "error / timeout<br/>retry every 15 min, max 10 attempts" --> H
```

The diagram and steps show the Claude + ChatGPT setup. With a local LLM, your model plays every agent and there is no cover image.

1. Every minute the scheduler checks whether any profile has a writing slot due.
2. The **editor-in-chief** (Claude) reads the profile's subject and recent titles, then writes a brief.
3. The **writer** (OpenAI) drafts the article from that brief. The **copy editor** (Claude) reviews it against the house style, and the two go back and forth for up to 3 rounds. The copy editor then does a final proofreading pass.
4. The editor-in-chief writes the title, summary and tags. If images are enabled, it also writes a prompt, and OpenAI draws the cover image.
5. Publication is scheduled for **2 hours later**. If alerts are enabled, you get an email that says what the article is about and how to cancel it.
6. When those 2 hours are up, the article is POSTed to your webhook. It counts as **published** once the webhook answers with a 2xx, and a second email confirms it.

### Article styles

| Style | What you get |
|---|---|
| 🔬 **Scientific** | Built on facts and reasoned step by step, with clear, well-argued conclusions. It never makes up statistics or sources. |
| 💬 **Personal** | A first-person story or experience, warm and concrete, with a lesson the reader can take away. |
| 🗡️ **Critic** | A blunt opinion on the subject, defended with cold, sharp arguments. No hedging, but still fair and factual. |

## Quick start

You need Docker with Compose, and a MongoDB instance that the container can reach.

```bash
git clone https://github.com/lorys/typographer.git
cd typographer
cp .env.example .env        # then set MONGO_URI and the rest (see Configuration)

# Create your first profile (interactive)
docker compose run --rm typographer node dist/index.js --add-profile

# Start the newsroom in the background
docker compose up -d
```

The `docker-compose.yml` file starts only the app. MongoDB is not included: point `MONGO_URI` at your own instance. Inside Docker, `localhost` is the container itself, so use `host.docker.internal` for a MongoDB running on your machine. On Linux, that MongoDB must also accept connections from Docker.

> If the process starts without a terminal and has no profile yet, it keeps running and waits. A profile you add later with `--add-profile` is picked up within a minute.

At the end of setup, Typographer prints the profile's **webhook secret**. Keep it, because your receiver needs it to verify signatures.

### Setup questions

`--add-profile` (or the first run in an interactive terminal) asks for:

1. **Profile name**, e.g. the website name. Each name must be unique.
2. **Which AI to use**: Claude + ChatGPT, or a local LLM. It is asked once and applies to all profiles.
3. For Claude + ChatGPT, the **API keys**, but only if `ANTHROPIC_KEY` / `OPENAI_KEY` are not in the environment or already stored. **Both are required.** Setup shows the warning *"Make sure to have a spending limit on each api keys."* For a local LLM, the **server URL** and **model name** instead.
4. **Subject.** A full description of the subject and the goals of the articles.
5. **Webhook URL** that will receive the articles.
6. **Images** (not with a local LLM). Whether to generate a cover image for each article. This costs more.
7. **Schedule.** One or more days of the week, plus an hour (0–23, in the container's `TZ`).
8. **Email alerts.** Whether to get emails, and the address to send them to.
9. **Style**: Scientific, Personal or Critic.

## Configuration

All settings are environment variables, usually set in `.env`:

| Variable | Required | Default | Description |
|---|---|---|---|
| `MONGO_URI` | ✅ | — | Connection string of your own MongoDB, e.g. `mongodb://host.docker.internal:27017`. |
| `MONGO_DB_NAME` | | `typographer` | Database name. |
| `TZ` | | `UTC` | Timezone for schedules, e.g. `Europe/Paris`. |
| `LLM_PROVIDER` | | asked at setup | `cloud` (Claude + ChatGPT) or `local`. Wins over the choice made during setup. |
| `LOCAL_LLM_URL` | with `local` | — | Base URL of an OpenAI-compatible server. If unset, setup asks for it. |
| `LOCAL_LLM_MODEL` | with `local` | — | Model name on that server. If unset, setup asks for it. |
| `LOCAL_LLM_KEY` | | — | API key for that server, if it needs one. |
| `ANTHROPIC_KEY` | with `cloud` | — | Anthropic API key (editor-in-chief and copy editor). If unset, setup asks for it and stores it in MongoDB. |
| `OPENAI_KEY` | with `cloud` | — | OpenAI API key (writer and cover images). If unset, setup asks for it and stores it in MongoDB. |
| `ANTHROPIC_MODEL` | | `claude-haiku-5-5` | Claude model for the editor-in-chief and the copy editor. |
| `OPENAI_MODEL` | | `gpt-6-luna` | OpenAI model for the writer. |
| `OPENAI_IMAGE_MODEL` | | `gpt-image-2.6-flare` | OpenAI model for cover images. |
| `OPENAI_IMAGE_QUALITY` | | `low` | Cover image quality: `low`, `medium` or `high`. |
| `SMTP_HOST` | for alerts | — | SMTP server. Emails are skipped unless both `SMTP_HOST` and `SMTP_FROM` are set. |
| `SMTP_PORT` | | `587` | SMTP port. |
| `SMTP_SECURE` | | `false` | Set to `true` for implicit TLS (usually port 465). |
| `SMTP_USER` | | — | SMTP username. Leave empty if your server needs no authentication. |
| `SMTP_PASS` | | — | SMTP password. Required when `SMTP_USER` is set. |
| `SMTP_FROM` | for alerts | — | Sender address. |

### Using a local LLM

- **URL.** Give the OpenAI-compatible base URL, e.g. `http://host.docker.internal:11434/v1` for Ollama. Inside Docker, `localhost` is the container itself, not your machine. On Linux, the server must also accept connections from Docker (for Ollama, set `OLLAMA_HOST=0.0.0.0` and keep the port firewalled from the outside).
- **Context window.** Set it on the server to hold the whole conversation: a brief, a full draft and its rewrite. 16k tokens or more is a good start. Some servers default to much less and silently cut the prompt.
- **Speed.** Requests are sent one at a time, and each answer can take up to an hour.
- **Switching later.** Set `LLM_PROVIDER` (and the variables that provider needs) and restart. Profiles with images enabled get articles without images while the provider is `local`.

## CLI

| Command | What it does |
|---|---|
| `node dist/index.js` | Runs the scheduler. On first run in an interactive terminal with no profile, it starts the setup first. |
| `node dist/index.js --add-profile` | Adds a new profile interactively. |
| `node dist/index.js --cancel <articleId>` | Cancels an article that is still `scheduled`. The id is in the "about to publish" email. |

With Docker:

```bash
docker compose run --rm typographer node dist/index.js --add-profile
docker compose run --rm typographer node dist/index.js --cancel 6766a1f0c2b3d4e5f6a7b8c9
```

## Webhook contract

Each article is sent as a `POST` with a JSON body:

```json
{
  "event": "article.published",
  "profile": "my-blog",
  "article": {
    "id": "6766a1f0c2b3d4e5f6a7b8c9",
    "title": "Why Sourdough Needs Patience",
    "slug": "why-sourdough-needs-patience",
    "summary": "A look at the slow fermentation behind great sourdough. What the science says, and why rushing it fails.",
    "tags": ["baking", "fermentation", "sourdough"],
    "style": "scientific",
    "markdown": "Sourdough is a living system...\n\n## The role of time\n...",
    "html": "<p>Sourdough is a living system...</p>\n<h2>The role of time</h2>\n...",
    "image": {
      "base64": "UklGRl4AAABXRUJQVlA4...",
      "mimeType": "image/webp",
      "alt": "A rustic sourdough loaf on a wooden board"
    },
    "createdAt": "2026-12-21T09:00:12.000Z",
    "publishAt": "2026-12-21T11:03:40.000Z"
  }
}
```

The title is sent only in `title`. It is removed from `markdown` and `html`. `image` is `null` when images are disabled or when image generation failed.

### Headers

| Header | Value |
|---|---|
| `Content-Type` | `application/json` |
| `User-Agent` | `Typographer` |
| `X-Typographer-Event` | `article.published` |
| `X-Typographer-Delivery` | The article id. It stays the same on every retry. |
| `X-Typographer-Timestamp` | Unix time in seconds when the request was sent |
| `X-Typographer-Signature` | `sha256=` followed by the hex HMAC-SHA256 of `${timestamp}.${rawBody}`, keyed with the profile's webhook secret |

### Verifying the signature (Node.js)

```js
import { createHmac, timingSafeEqual } from "node:crypto";

export function isValidSignature(rawBody, headers, secret) {
  const timestamp = headers["x-typographer-timestamp"];
  const signature = headers["x-typographer-signature"] ?? "";

  // Optional: reject stale requests (replay protection)
  if (Math.abs(Date.now() / 1000 - Number(timestamp)) > 300) return false;

  const expected = "sha256=" + createHmac("sha256", secret).update(`${timestamp}.${rawBody}`).digest("hex");
  const a = Buffer.from(signature);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}
```

> Compute the HMAC over the **raw** request body, exactly as received. Do not parse the JSON and serialize it again first.

### Delivery and retries

- **Success** means your endpoint answers with any **2xx** status within **30 seconds**.
- Any other response, a network error or a timeout counts as a failure. Typographer retries **every 15 minutes**, for **up to 10 attempts** in total. After that the article is marked `failed`, and you get an email if alerts are enabled.

### Receiver notes

- **Dedupe on `article.id`** (also sent as `X-Typographer-Delivery`). A retry can deliver an article you already stored.
- **Raise your body size limit.** Images come inline as base64 WebP and are often a few hundred KB, which is more than many frameworks accept by default.
- **Sanitize the HTML before rendering it.** `article.html` is generated from LLM output and is **not** sanitized.

## Article lifecycle

```
drafting ──► scheduled ──► publishing ──► published
   │             │  ▲           │
   │             │  └─ retry ───┤
   ▼             ▼              ▼
 failed      cancelled        failed
```

| Status | Meaning |
|---|---|
| `drafting` | The agents are writing it. |
| `scheduled` | Ready, and waiting for its publish time or its next retry. |
| `publishing` | It is being sent to the webhook right now. |
| `published` | The webhook answered with a 2xx. |
| `failed` | Writing failed, or the webhook still failed after 10 attempts. |
| `cancelled` | Cancelled with `--cancel` before it was published. |

On startup, articles left in `publishing` go back to `scheduled`, and articles left in `drafting` are marked `failed`. Writing slots missed while the process was down are skipped, not caught up.

## Security notes

- ⚠️ **Make sure to have a spending limit on each api keys.** Typographer calls paid APIs on a schedule without anyone watching.
- 🔑 API keys entered during setup are stored in MongoDB **in plaintext**, in the `settings` collection. **Never expose your MongoDB instance** to the internet.
- 🥇 **Environment variables win.** If `ANTHROPIC_KEY` or `OPENAI_KEY` is set, it is used instead of any key stored in MongoDB.
- 🔏 Verify `X-Typographer-Signature` on every request, and treat `article.html` as untrusted.

## Local development

You need Node.js ≥ 20 and a reachable MongoDB.

```bash
npm install
export MONGO_URI=mongodb://localhost:27017

npm run dev          # run from sources with tsx
npm run typecheck    # type-check only
npm run build        # compile to dist/
npm start            # run the compiled build
npm run add-profile  # add a profile using the compiled build
```

## Project structure

```
src/
├── index.ts         # Entry point: CLI commands, first-run setup, scheduler start
├── config/          # Environment variables
├── db/              # Mongo client, collections, types, one repository per collection
├── cli/             # Argument parsing and prompt validators
├── setup/           # Interactive profile setup
├── llm/             # Anthropic, OpenAI and local text generators, JSON helper, image generation
├── agents/          # Editor-in-chief, writer, copy editor and the style guide
├── pipeline/        # Editorial meeting and article writing
├── publishing/      # Webhook payload, HMAC signature, delivery and retries
├── notifications/   # SMTP emails and message templates
├── scheduler/       # One-minute loop: start writing, publish due articles
└── utils/           # Logger, slugify, JSON parsing, markdown, time helpers
```

## Contributing

Contributions are welcome! A few house rules (see [`CLAUDE.md`](CLAUDE.md)):

- Keep it simple. Prefer small, well-named, single-responsibility helpers, and reuse them instead of duplicating code.
- Use ESM with `.js` import suffixes (NodeNext).
- Run `npm run typecheck` before you open a pull request.
- For anything significant, open an issue first so we can discuss the approach.

## License

[MIT](LICENSE)
