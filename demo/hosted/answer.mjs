// Isolated from the main site's intake and CRM. Only use deployment identity.
export const model='Claude Sonnet 5'
const hits=new Map()
function limited(ip){
  const now=Date.now()
  for(const [key,item] of hits)if(item.until<=now)hits.delete(key)
  return [ip,'*'].some(key=>{
    const item=hits.get(key)??{count:0,until:now+60000}
    hits.set(key,item)
    return ++item.count>(key==='*'?20:4)
  })
}

export async function hostedAnswer(req,res,task,system){
  if(req.headers.origin!=='https://schwenscalability.com'){
    res.statusCode=403
    return res.end()
  }
  res.setHeader('Content-Type','application/x-ndjson')
  res.setHeader('Cache-Control','no-store')
  const emit=event=>res.write(JSON.stringify(event)+'\n')
  if(limited(req.headers['x-real-ip']||'visitor')){
    emit({error:'Demo limit reached. Try again in a minute or choose an example.'})
    return res.end()
  }
  const controller=new AbortController()
  res.once('close',()=>controller.abort())
  try{
    const token=req.headers['x-vercel-oidc-token']||process.env.VERCEL_OIDC_TOKEN
    if(!token)throw Error('Missing identity')
    const upstream=await fetch('https://ai-gateway.vercel.sh/v1/chat/completions',{
      method:'POST',redirect:'error',signal:AbortSignal.any([controller.signal,AbortSignal.timeout(50000)]),
      headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},
      body:JSON.stringify({model:'anthropic/claude-sonnet-5',max_tokens:900,stream:true,
        stream_options:{include_usage:true},messages:[{role:'system',content:system},{role:'user',content:task}]})
    })
    if(!upstream.ok){
      console.warn('Gateway status',upstream.status)
      throw Error('Gateway unavailable')
    }
    let pending='',usage,finish,content=false
    for await(const chunk of upstream.body.pipeThrough(new TextDecoderStream())){
      const lines=(pending+chunk).split('\n')
      pending=lines.pop()
      for(const line of lines){
        if(!line.startsWith('data:'))continue
        const data=line.slice(5).trim()
        if(data==='[DONE]')continue
        const event=JSON.parse(data)
        if(event.error)throw Error('Stream failed')
        const choice=event.choices?.[0]
        if(choice?.delta?.content){emit({text:choice.delta.content});content=true}
        if(choice?.finish_reason)finish=choice.finish_reason
        if(event.usage)usage=event.usage
      }
    }
    if(!content||!finish)throw Error('Incomplete answer')
    emit({done:true,limited:finish==='length',input:usage?.prompt_tokens,output:usage?.completion_tokens})
  }catch{
    if(!res.destroyed)emit({error:'Live answer unavailable. Try a preset or retry shortly.'})
  }finally{res.end()}
}
