#!/bin/sh
# From the repository root, stage an isolated Vercel project in an empty folder.
set -eu
out=${1:?Provide an empty staging directory}
node scripts/sync-docs.mjs --check
mkdir -p "$out"
test -z "$(ls -A "$out")"
mkdir -p "$out"/api "$out"/public "$out"/demo/hosted "$out"/protocol "$out"/engine
cp catalog.mjs index.mjs "$out/"
cp engine/*.mjs "$out/engine/"
cp -R kernel skills playbooks "$out/"
cp protocol/doctrine.json "$out/protocol/"
cp demo/*.mjs "$out/demo/"
cp demo/hosted/answer.mjs "$out/demo/hosted/"
cp demo/*.woff2 demo/*.css demo/*.js demo/stream.mjs demo/index.html demo/mark.svg demo/*OFL.txt "$out/public/"
echo 'export { default } from "../demo/handler.mjs"' > "$out/api/demo.mjs"
echo '{"private":true,"type":"module","engines":{"node":"24.x"}}' > "$out/package.json"
cat > "$out/vercel.json" <<'JSON'
{
  "framework": null,
  "outputDirectory": "public",
  "functions": {"api/demo.mjs": {"includeFiles":"{skills/**,playbooks/**,protocol/doctrine.json}", "maxDuration":60}},
  "headers": [{"source":"/(.*)","headers":[
    {"key":"X-Robots-Tag","value":"noindex, nofollow, noarchive"},
    {"key":"Referrer-Policy","value":"no-referrer"},
    {"key":"Content-Security-Policy","value":"default-src 'self'; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'"}
  ]}]
}
JSON
