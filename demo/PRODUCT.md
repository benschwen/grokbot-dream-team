# Dream Team explorer

The unlisted Schwen Scalability demo runs in the separate schwen-dream-team Vercel project. An unlisted URL is public. The site requests no indexing and has no homepage navigation link.

Choosing a preset routes the request and shows a written example. Submitting the form on the hosted site runs the router again with an empty learning overlay and sends only the prompt and selected guidance to Claude Sonnet 5 via Vercel AI Gateway. The function uses its Vercel OIDC identity. No homepage keys, customer records, outreach tools or learning database are required. Requests can incur inference charges. The function limits generation to 900 output tokens and makes a best-effort allowance of four requests per visitor IP and twenty total per minute per warm instance. This is not a global billing cap.

## Preview and release

Use Node 24 to match the hosted runtime. From the repository root, run `node demo/server.mjs` and open http://127.0.0.1:4173/dream-team. Local preview shows the worksheet for custom tasks. No inference service runs locally.

Run `npm run demo:check` (or `node demo/hosted/check.mjs`) against the [public demo](https://schwenscalability.com/dream-team). It compares the page, JavaScript, specialist metadata, research evidence and playbook count to this checkout. It checks the two examples from Ben’s video. A missed call selects three specialists and invented testimonials select none. The check uses the public catalog and routing endpoints only, with no paid inference. It exits nonzero on a mismatch. A GitHub update alone does not refresh the hosted copy.

### Check the public rewrite

Inspect the existing **Dream Team demo** route in the main website project before releasing.

```sh
npx vercel routes inspect 'Dream Team demo' --project schwenscalability.com --scope schwen-scalability
```

The enabled, published rewrite maps `^/dream-team(?:/(.*))?$` to `https://schwen-dream-team.vercel.app/$1`. It strips the incoming `cookie` and `authorization` headers and sets `X-Robots-Tag: noindex, nofollow, noarchive` on responses. Keep this route in place. The demo ships separately from the main website.

### Release the demo

From the reviewed repository root, check the tests, record the current demo deployment ID for rollback, then stage an isolated copy in a new temporary directory. Only link the staged copy to Vercel. Keep private learning data and site credentials out of the deployment.

```sh
set -e
npm run docs:check
npm test
npx vercel inspect https://schwen-dream-team.vercel.app --scope schwen-scalability
out="$(mktemp -d)"
sh demo/hosted/stage.sh "$out"
(
  cd "$out"
  npx vercel link --project schwen-dream-team --scope schwen-scalability --yes
  npx vercel deploy --prod --scope schwen-scalability --yes
)
npm run demo:check
```

Confirm the public page loads on mobile and desktop. Try a preset, the win and loss controls and a research link. Testing a custom answer is a separate, billable check. Use fictional input only. If the release breaks the demo, run `npx vercel rollback <previous-deployment-id> --scope schwen-scalability` from the linked staging directory and verify the previous version.

Use **View response** to jump ahead or **Stop generation** to cancel. A new run cancels the previous one. Review output before use. The router checks the incoming request, and generated text can contain mistakes.

## Design

Use the Schwen Scalability mark, Space Grotesk and JetBrains Mono from schwenscalability.com. Preserve the near-black canvas and cyan, mint and pink accents. Visitors can pause animation or navigate the steps directly. Honor reduced motion.

The two fonts are bundled with their respective OFL licenses. The mark is from https://schwenscalability.com/icon.svg.

## Interactive examples

Use a Node build with node:sqlite for the win and loss controls. Each run creates a temporary database, indexes the catalog, records one synthetic outcome, reads it back and reroutes the same request before removing the database. The table explorer describes the schema without reading private records.

The research studio reads dated voice samples, linked board cues and log entries from the member files at startup. Restart after a manual weekly review to see new evidence. The demo schedules no jobs.
