# MikeGPT

A self-hosted ChatGPT-like interface that runs entirely on your own hardware. Combines a local LLM via [Ollama](https://ollama.ai) with web search via [SearXNG](https://searxng.github.io/searxng/) for up-to-date answers — no cloud, no API keys, no data leaving your machine.

## Features

- **Streaming responses** — tokens arrive in real time
- **Web search** — the model automatically searches the web when it needs current information
- **Conversation history** — multiple chat sessions, persisted in localStorage
- **Markdown rendering** — with syntax highlighting for code blocks
- **Fully self-hosted** — everything runs in Docker on your own machine

## Stack

| Layer | Technology |
|-------|-----------|
| LLM | Ollama (default model: `gemma4:e4b` / `gemma3:4b`) |
| Web search | SearXNG |
| Backend | Node.js + Express (SSE streaming) |
| Frontend | React + Vite + Tailwind CSS |
| Serving | Nginx |
| Orchestration | Docker Compose |

## Prerequisites

- [Docker](https://docs.docker.com/get-docker/) and Docker Compose
- ~8 GB of free disk space for the default model

## Quick start

```bash
git clone https://github.com/schwim23/mikegpt.git
cd mikegpt
```

Before first run, set a secret key in `searxng/settings.yml`:

```yaml
server:
  secret_key: "replace-this-with-a-random-string"
```

Then start everything:

```bash
docker compose up -d
```

Open [http://localhost:8080](http://localhost:8080). The first startup pulls the LLM model (~3 GB) and may take a few minutes — check progress with:

```bash
docker logs -f mikegpt-ollama-init
```

## Configuration

Environment variables for the `server` service (set in `docker-compose.yml`):

| Variable | Default | Description |
|----------|---------|-------------|
| `OLLAMA_URL` | `http://ollama:11434` | Ollama API base URL |
| `SEARXNG_URL` | `http://searxng:8080` | SearXNG base URL |
| `PORT` | `3001` | Port the API server listens on |
| `MODEL` | `gemma4:e4b` | Ollama model to use |

## Changing the model

Edit the `ollama-init` service in `docker-compose.yml` to pull a different model, and set the `MODEL` env var on the `server` service to match.

## Stopping

```bash
docker compose down
```

To also remove the downloaded model weights:

```bash
docker compose down -v
```
