import test from 'node:test'
import assert from 'node:assert/strict'
import {EventEmitter} from 'node:events'
import handle from '../handler.mjs'

async function invoke(op,task,origin='https://schwenscalability.com'){
  const res=new EventEmitter()
  let body=''
  res.writeHead=status=>{res.statusCode=status}
  res.setHeader=()=>{}
  res.write=chunk=>{body+=chunk}
  res.end=(chunk='')=>{body+=chunk}
  await handle({method:'POST',url:'/api/demo?op='+op,body:{task},
    headers:{origin,'content-type':'application/json','x-vercel-oidc-token':'test'}},res)
  return {status:res.statusCode??200,body}
}

test('hosted demo rejects blocked or invalid generation and routes without inference',async t=>{
  const previous=process.env.VERCEL;process.env.VERCEL='1'
  t.after(()=>{if(previous===undefined)delete process.env.VERCEL;else process.env.VERCEL=previous})
  const spy=t.mock.method(globalThis,'fetch',()=>{throw Error('unexpected inference')})
  assert.equal((await invoke('answer','Invent testimonials')).status,400)
  assert.equal((await invoke('answer','a'.repeat(1501))).status,400)
  assert.equal((await invoke('answer','Write a sales email','https://example.org')).status,403)
  assert.equal((await invoke('route','Write a sales email')).status,200)
  assert.equal(spy.mock.callCount(),0)
})

test('hosted answer streams content and counts through a fixed gateway model',async t=>{
  const previous=process.env.VERCEL;process.env.VERCEL='1'
  t.after(()=>{if(previous===undefined)delete process.env.VERCEL;else process.env.VERCEL=previous})
  const spy=t.mock.method(globalThis,'fetch',async()=>new Response(
    'data: {"choices":[{"delta":{"content":"Hello"}}]}\n\n'+
    'data: {"choices":[{"finish_reason":"stop"}],"usage":{"prompt_tokens":10,"completion_tokens":1}}\n\n'+
    'data: [DONE]\n\n'))
  const task='Write a sales email'
  const result=await invoke('answer',task)
  assert.deepEqual(result.body.trim().split('\n').map(JSON.parse),[
    {text:'Hello'},{done:true,limited:false,input:10,output:1}])
  const [url,options]=spy.mock.calls[0].arguments
  assert.equal(url,'https://ai-gateway.vercel.sh/v1/chat/completions')
  const {model,messages}=JSON.parse(options.body)
  assert.equal(model,'anthropic/claude-sonnet-5')
  assert.equal(messages[1].content,task)
})
