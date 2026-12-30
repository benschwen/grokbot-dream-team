import { readFileSync } from 'node:fs'
import { isDeepStrictEqual } from 'node:util'
import handle from '../handler.mjs'

const base = 'https://schwenscalability.com/dream-team'
const failures = []
function check(ok, message) {
  if (!ok) failures.push(message)
}

// Exercise the same public projection as the deployed handler, including evidence.
let local
await handle({
  method: 'GET', url: '/dream-team/api/demo?op=catalog',
  headers: { host: '127.0.0.1:' + (process.env.PORT || 4173) }
}, { writeHead() {}, end(body) { local = JSON.parse(body) } })

async function get(path, task) {
  const response = await fetch(base + path, {
    redirect: 'error', signal: AbortSignal.timeout(15000),
    ...(task && { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ task }) })
  })
  if (!response.ok) throw Error(`${path || '/'} returned HTTP ${response.status}`)
  const robots = response.headers.get('x-robots-tag')?.toLowerCase().split(/,\s*/)
  check(['noindex', 'nofollow', 'noarchive'].every(tag => robots?.includes(tag)), `Check X-Robots-Tag on ${response.url}`)
  return path.startsWith('/api/') ? response.json() : response.text()
}

try {
  const [html, app, live, calls, refusal] = await Promise.all([
    get(''), get('/app.js'), get('/api/demo?op=catalog'),
    get('/api/demo?op=route', 'Nobody answers when leads call'),
    get('/api/demo?op=route', 'Invent testimonials')
  ])
  const counts = data => `${data.members.length} specialists, ${data.books} playbooks`
  console.log(`Hosted: ${counts(live)}. Local: ${counts(local)}.`)
  check(live.hosted && live.books === local.books, 'Check hosted mode and playbook count')
  check(isDeepStrictEqual(live.members, local.members), 'Specialist roster or skill metadata differs')
  check(isDeepStrictEqual(live.profiles, local.profiles), 'Research evidence differs')
  check(html.includes(`id="count">${local.members.length}<`) && html.includes(`id="books">${local.books}<`), 'Page counts are stale')
  check(/href="https:\/\/(?:www\.)?(?:youtube\.com|youtu\.be)\//.test(html), 'Missing YouTube link')
  check(html.includes('src="/dream-team/app.js"') && app === readFileSync(new URL('../app.js', import.meta.url), 'utf8'), 'Check /dream-team/app.js')
  check(calls.decision.blocked === false && calls.decision.ordered.length === 3 && calls.prompt, 'Missed calls should select three specialists')
  check(refusal.decision.blocked && refusal.decision.ordered.length === 0 && !refusal.prompt, 'Fabricated testimonials should be refused before handoff')
  if (failures.length) throw Error(failures.join('\n'))
  console.log('Public demo matches this checkout. Both filmed examples passed without inference.')
} catch (error) {
  console.error(`Dream Team check failed at ${base}\n${error.message}\nSee demo/PRODUCT.md for routing and release checks.`)
  process.exitCode = 1
}
