# Dream Team local explorer

## Platform

Responsive web app for local use. Run `node demo/server.mjs` from the repository root and open http://127.0.0.1:4173. Set PORT to use a different port. Restart after editing the catalog or engine.

## Audience and purpose

Assumption from the brief: operators and developers want to test their own requests and explain why specific profiles were chosen. Show the real cold-start decision, the agent prompt and an illustrative answer where available. Keep the demo independent of private learning and external inference.

## Design

Use the Schwen Scalability mark, Space Grotesk and JetBrains Mono from schwenscalability.com. Preserve the near-black canvas and cyan, mint and pink accents. Visitors can pause animation or navigate the steps directly. Honor reduced motion.

The two fonts are bundled with their respective OFL licenses. The mark is from https://schwenscalability.com/icon.svg.

## Interactive examples

Use a Node build with node:sqlite for the win and loss controls. Each run creates a temporary database, indexes the catalog, records one synthetic outcome, reads it back and reroutes the same request before removing the database. The table explorer describes the schema without reading private records.

The research studio reads dated voice samples, linked board cues and log entries from the member files at startup. Restart after a manual weekly review to see new evidence. The demo schedules no jobs.
