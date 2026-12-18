# Dream Team explorer

The unlisted Schwen Scalability demo runs in the separate schwen-dream-team Vercel project. An unlisted URL is public. The site requests no indexing and has no homepage navigation link.

Choosing a preset routes the request and shows a written example. Submitting the form on the hosted site runs the router again with an empty learning overlay and sends only the prompt and selected guidance to Claude Sonnet 5 via Vercel AI Gateway. The function uses its Vercel OIDC identity. No homepage keys, customer records, outreach tools or learning database are required. Requests can incur inference charges. The function limits generation to 900 output tokens and makes a best-effort allowance of four requests per visitor IP and twenty total per minute per warm instance. This is not a global billing cap.

## Preview and release

Run `node demo/server.mjs` and open http://127.0.0.1:4173. Local preview shows the worksheet for custom tasks. No inference service runs locally.

To update the hosted site, run `sh demo/hosted/stage.sh "$out"` from the repository root with an empty temporary directory as out. Link that directory to schwen-dream-team under the schwen-scalability team, then deploy it with Vercel CLI. Keep the homepage deployment separate. The website project rewrites the demo path and its children to the demo project's production alias, stripping cookies and authorization. Check the public route, preset and custom answer after release.

Use **View response** to jump ahead or **Stop generation** to cancel. A new run cancels the previous one. Review output before use. The router checks the incoming request, and generated text can contain mistakes.

## Design

Use the Schwen Scalability mark, Space Grotesk and JetBrains Mono from schwenscalability.com. Preserve the near-black canvas and cyan, mint and pink accents. Visitors can pause animation or navigate the steps directly. Honor reduced motion.

The two fonts are bundled with their respective OFL licenses. The mark is from https://schwenscalability.com/icon.svg.

## Interactive examples

Use a Node build with node:sqlite for the win and loss controls. Each run creates a temporary database, indexes the catalog, records one synthetic outcome, reads it back and reroutes the same request before removing the database. The table explorer describes the schema without reading private records.

The research studio reads dated voice samples, linked board cues and log entries from the member files at startup. Restart after a manual weekly review to see new evidence. The demo schedules no jobs.
