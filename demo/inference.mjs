import { deliveryRules } from '../engine/brief.mjs'
import { records } from './stream.mjs'

export const model='qwen3:1.7b'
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
    'For SMS or a short text, write one conversational sentence only. No greeting, signature, promises or commitments. If the user says what to ask, reuse their exact question including all specific details.'
  ].join('\n')
}
export async function answer(res,task,system){
  const controller=new AbortController()
  res.once('close',()=>controller.abort())
  const signal=AbortSignal.any([controller.signal,AbortSignal.timeout(180000)])
  const emit=event=>res.write(JSON.stringify(event)+'\n')
  res.writeHead(200,{'Content-Type':'application/x-ndjson','Cache-Control':'no-store'})
  try{
    const response=await fetch('http://127.0.0.1:11434/api/chat',{
      method:'POST',signal,redirect:'error',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({model,stream:true,think:false,keep_alive:'3m',
        options:{num_ctx:8192,num_predict:1200,temperature:0.2,seed:42},
        messages:[
          {role:'system',content:system},
          {role:'user',content:task}
        ]})
    })
    if(!response.ok)throw Error()
    let content=false
    for await(const row of records(response.body)){
      if(row.error)throw Error()
      if(row.message?.content){
        if(row.message.content.trim())content=true
        emit({text:row.message.content})
      }
      if(row.done && content){
        emit({done:true,limited:row.done_reason==='length',input:row.prompt_eval_count,output:row.eval_count})
        return
      }
    }
    throw Error()
  }catch{
    if(!res.destroyed)emit({error:signal.aborted?'Model timed out. Try a shorter prompt.':'Check that Ollama is running and qwen3:1.7b is installed, then retry.'})
  }finally{res.end()}
}
