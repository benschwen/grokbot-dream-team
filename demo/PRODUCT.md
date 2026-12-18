# Dream Team local explorer

## Platform

Responsive web app for local use. Run `node demo/server.mjs` from the repository root and open http://127.0.0.1:4173. Set PORT to use a different port. Restart after editing the catalog or engine.

## Audience and purpose

Assumption from the brief: operators and developers want to test their own requests and explain why specific profiles were chosen. Show the real cold-start decision, the agent prompt and a streaming local answer. The initial preview is illustrative. The demo runs independently of private learning.

## Local inference

Install Ollama. Start it in one terminal with `OLLAMA_NO_CLOUD=1 ollama serve` unless already running. In another terminal, run `ollama pull qwen3:1.7b` once and start the website with `node demo/server.mjs`. On subsequent starts the model stays installed.

Submit a prompt or choose a preset. The browser requests a route, then requests an answer. The server independently verifies the route with an empty learning overlay before sending the request and selected specialist guidance to Ollama on 127.0.0.1:11434. The CLI brief remains available separately. No tools or private learning records are exposed to the model. The preview, refusals and repeatability checks do not generate answers.

Use **View response** to jump ahead or **Stop generation** to cancel. A new run cancels the previous one. Review output before use. The router checks the incoming request, and generated text can contain mistakes.

## Design

Use the Schwen Scalability mark, Space Grotesk and JetBrains Mono from schwenscalability.com. Preserve the near-black canvas and cyan, mint and pink accents. Visitors can pause animation or navigate the steps directly. Honor reduced motion.

The two fonts are bundled with their respective OFL licenses. The mark is from https://schwenscalability.com/icon.svg.

## Interactive examples

Use a Node build with node:sqlite for the win and loss controls. Each run creates a temporary database, indexes the catalog, records one synthetic outcome, reads it back and reroutes the same request before removing the database. The table explorer describes the schema without reading private records.

The research studio reads dated voice samples, linked board cues and log entries from the member files at startup. Restart after a manual weekly review to see new evidence. The demo schedules no jobs.
