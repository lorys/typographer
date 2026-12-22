# CLAUDE.md

Typographer is a Node.js + TypeScript + MongoDB process (run in Docker) that writes articles with three LLM agents and POSTs them to a webhook per profile. There is no website.

## Commands

- `npm run build`: compile to `dist/`
- `npm run typecheck`: type-check only
- `npm run dev`: run from sources with tsx (needs `MONGO_URI`)
- `node dist/index.js --add-profile`: interactive setup of a new profile
- `node dist/index.js --cancel <articleId>`: cancel a scheduled article

## Layout (`src/`)

| Folder | Responsibility |
|---|---|
| `config/` | Reading environment variables (`env.ts`), LLM config types (`llmConfig.ts`) |
| `db/` | Mongo client, collections and indexes, types, one repository per collection |
| `cli/` | Argument parsing and prompt validators |
| `setup/` | Interactive profile setup (one file per question group) |
| `llm/` | `TextGenerator` for Anthropic, OpenAI and local servers, `createAgentGenerators` (which model plays which agent), `generateJson` (zod plus one retry), image generation |
| `agents/` | Prompts and calls for the editor-in-chief, writer and copy editor, plus the shared style guide |
| `pipeline/` | `runEditorialMeeting` (agent conversation) and `writeArticle` (persist, image, schedule, notify) |
| `publishing/` | Webhook payload, HMAC signature, HTTP send, publish/retry logic |
| `notifications/` | SMTP email (nodemailer), message templates, `notifyProfile` (never throws) |
| `scheduler/` | 1-minute non-overlapping loop: start due writing slots, publish due articles |
| `utils/` | Small pure helpers: logger, slugify, JSON extraction, markdown, time |

## Key behaviours

- First run with no profile starts the setup when a TTY is available.
- LLM provider: `cloud` (Claude + OpenAI) or `local`, chosen once at setup for all profiles and stored in `settings`; `LLM_PROVIDER` wins. Never chosen means `cloud`. Only `createAgentGenerators` maps providers to agents.
- `local`: any OpenAI-compatible server (`LOCAL_LLM_URL`, `LOCAL_LLM_MODEL`), one model for every agent, streamed, one request at a time, no images.
- `cloud`: both API keys are mandatory. Claude (default `claude-haiku-5-5`) is the editor-in-chief and the copy editor. OpenAI (default `gpt-6-luna`, images `gpt-image-2.6-flare` at low quality) is the writer and draws the images. Defaults are the cheapest models of each provider.
- API keys: env (`ANTHROPIC_KEY`, `OPENAI_KEY`) always wins over keys stored in the `settings` collection.
- Article status: `drafting → scheduled → publishing → published | failed | cancelled`.
- Schedule slots are claimed atomically (`profiles.lastRunSlot`). Slots missed while the process was down are not caught up.
- Articles are published 2h after drafting. A webhook succeeds on a 2xx. On failure it retries every 15 min, up to 10 attempts.
- Webhook headers: `X-Typographer-Delivery` (article id, stable across retries), `X-Typographer-Timestamp`, and `X-Typographer-Signature = sha256=HMAC(secret, "${timestamp}.${body}")`.
- On startup, `publishing` articles go back to `scheduled` and `drafting` ones become `failed` (single process assumed).
- Without a TTY and no profile, the process keeps running and waits for `--add-profile` (run via `docker compose run --rm typographer node dist/index.js --add-profile`).

## Coding rules

- Single responsibility: small, well-named helpers, reused rather than duplicated. Keep the code simple.
- ESM with `.js` import suffixes (NodeNext).
- No tests (by project decision). Verify with `npm run typecheck`.
- Do not run Docker. Only maintain the `Dockerfile` and `docker-compose.yml`.
- MongoDB is provided by the user through `MONGO_URI`. Do not add a Mongo container to the compose file.
- Commit along the way.
