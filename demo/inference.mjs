import { deliveryRules } from '../engine/brief.mjs'

// The CLI brief contains a separate playbook output format for agents.
// Use structured routing data so it cannot override the requested deliverable.
export function instructions(decision,brief){
  const principles=new Map((decision.principles||[]).map(item=>[item.id,item.line]))
  const guidance=brief.sections.map(s=>
    (s.primary?'Lead · ':'')+s.role+' — '+(principles.get(s.id)||s.moves[0])
  )
  return [
    'You are a business writing and decision assistant. Use these internal specialist notes only where relevant.',
    ...guidance,
    'Never fabricate facts, proof, testimonials, endorsements, pricing, availability or promises. Respect opt-outs. Do not impersonate anyone. Mark missing facts UNKNOWN when needed.',
    ...deliveryRules,
    'Return ONLY the requested deliverable in plain text. Match the requested length and format exactly. No commentary, analysis or extra sections. For an advice request, give specific next steps.',
    'For SMS or a short text, write one conversational sentence only. No greeting, signature, promises or commitments. Never suggest specific days or times without supplied options. If the user says what to ask, reuse their exact question including all specific details.'
  ].join('\n')
}
