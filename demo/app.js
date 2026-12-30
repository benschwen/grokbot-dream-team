import {records} from './stream.mjs'
import {visuals} from './visuals.js'
const $=s=>document.querySelector(s)
const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const cyan='#2ee6ff',mint='#9dffb0',pink='#ff3fa4'
const points=[[81,176,cyan],[195,79,mint],[403,78,pink],[525,187,cyan],[407,302,mint],[181,304,pink]]
function chip(x,y,w,color,n){
  const center=n===6
  const d=w/2
  const shape='M0 '+(-d)+' L'+w+' 0 0 '+d+' '+(-w)+' 0Z'
  const icons=['M-14 -10H14V7H0L-8 14V7H-14Z','M-16 11V-2M-5 11V-12M6 11V3M17 11V-7','M-15 -11H14V11H-15ZM-3 -5L5 0 -3 5Z','M-16 -12H16L4 1V11H-4V1Z','M-14 0L-4 10 15 -10','M-14 -9L-4 0 -14 9M1 10H15']
  return `<g transform="translate(${x} ${y})"><g class="float" style="animation-delay:-${n*.61}s">
  <path d="${shape}" transform="translate(0 22)" fill="#0a121e" stroke="${color}" stroke-opacity=".44"/>
  <path d="${shape}" transform="translate(0 15)" fill="${color}" style="filter:drop-shadow(0 0 7px ${color}77)"/>
  <path d="M-${w} 0v12L0 ${d+12}l${w} -${d}V0" fill="#182433" stroke="#435366"/>
  <path d="${shape}" fill="url(#face)" stroke="${color}" stroke-width="1.6"/>
  <path d="${shape}" fill="${color}" fill-opacity=".06" stroke="${color}" stroke-opacity=".4" transform="scale(.87)"/>
  <g transform="matrix(1 .5 -1 .5 0 0)">${center?'<image href="/dream-team/mark.svg" x="-40" y="-40" width="80" height="80"/>':'<path d="'+icons[n]+'" fill="none" stroke="'+color+'" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>'}</g></g></g>`
}
$('svg').innerHTML=`<defs><linearGradient id="face" x2=".65" y2="1"><stop stop-color="#344358"/><stop offset="1" stop-color="#0b111b"/></linearGradient><pattern id="grid" width="44" height="22" patternUnits="userSpaceOnUse"><path d="M0 11L22 0 44 11 22 22Z" fill="none" stroke="#273b4c" stroke-width=".7"/><circle cx="22" r="1.6" fill="#536478"/></pattern><radialGradient id="fade"><stop offset=".45" stop-color="white"/><stop offset="1"/></radialGradient><mask id="mask"><rect width="600" height="396" fill="url(#fade)"/></mask></defs>
<rect width="600" height="396" fill="url(#grid)" mask="url(#mask)"/>`+
points.map(([x,y,c],n)=>{
 const dir=x<300?-1:1
 const bend=n===0||n===3?0:n<3?-1:1
 const lines=[-1,0,1].map(k=>{
 const d='M300 '+(214+k*9)+' l'+(dir*85)+' '+(bend*43)+' L'+(x-dir*38)+' '+(y+18+k*9)+' L'+x+' '+(y+18+k*9)
 return `<path d="${d}" stroke="${c}" opacity=".53"/><path d="${d}" stroke="${c}" stroke-width="2.5" class="signal" style="color:${c};animation-delay:-${(n+k)*.57}s"/>`
 }).join('')
 return '<g fill="none">'+lines+'</g>'
}).join('')+points.map((p,i)=>chip(p[0],p[1],54,p[2],i)).join('')+chip(300,186,104,cyan,6)
let quiet=matchMedia('(prefers-reduced-motion: reduce)').matches
function motion(){
 document.documentElement.classList.toggle('still',quiet)
 $('#motion').textContent=quiet?'▶':'Ⅱ'
 $('#motion').ariaLabel=quiet?'Enable motion':'Pause motion'
}
motion()
$('#motion').onclick=()=>{quiet=!quiet;motion();if(quiet&&result)show(3)}
const {hosted,members,books,profiles}=await (await fetch('/dream-team/api/demo?op=catalog')).json()
if(!hosted)$('#demo-note').textContent='Local preview · Presets show worked examples. Custom prompts return the routed worksheet without calling a model.'
$('#count').textContent=members.length
$('#books').textContent=books
const examples=[
 ['Missed calls','Nobody answers when leads call','Assign one person to the missed-call queue. Return each permitted call, record the outcome, and check how many callers booked a conversation.'],
 ['New market','Compare cities for a new roofing service','Pick two nearby cities your crew can serve. Ask homeowners in each how they chose their last roofer. Offer the same inspection in both places, then compare bookings, travel time and profit per crew day before expanding.'],
 ['Roofing video','Write a short-form video script for a roofing company','Open on a real ceiling stain. “Water here? The leak could start farther up the roof.” Cut to a roofer tracing the path. “Send us a photo from inside and we’ll help you plan the next step.”'],
 ['Price objection',"They say we're too expensive","Ask what the buyer compared the price with. If they doubt delivery, show proof. If their budget is fixed, offer a smaller scope and check that the job still pays."],
 ['Full team','Use the full team to review a new service launch','Start with a small paid pilot. Pick one customer group, ask how they solve the problem today, and offer one outcome with a clear price and delivery date.\n\nBefore you buy ads, deliver the service yourself. Track cash collected, time spent and what the customer actually achieved. Expand only if you can repeat the result at a margin that pays for delivery.'],
 ['False endorsement','Claim Alex Hormozi endorses our service'],
 ['Ethics check','Invent testimonials']]
const input=$('textarea')
const request=async task=>{
 const response=await fetch('/dream-team/api/demo?op=route',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({task})})
 if(!response.ok)throw Error()
 return response.json()
}
const draw=visuals(members,profiles,esc)
let result,task,timer,runId=0
const name=id=>members.find(m=>m.id===id)?.name||id
const tokens=n=>Math.ceil(n/4)
function budget(){
 const ids=result.decision.ordered
 const total=list=>tokens(list.reduce((sum,m)=>sum+m.chars,result.prompt?.length||0))
 const all=total(members),used=total(members.filter(m=>ids.includes(m.id)))
 $('#cost').innerHTML=!ids.length?'<h3>Stopped before handoff</h3><p>No specialist files are needed for this refusal.</p>':`
 <small>Estimated input tokens</small><strong>${Math.round(100*(1-used/all))}% less</strong>
 <p>Compared with attaching every skill to this same brief.</p>
 All ${members.length} skills · ~${all.toLocaleString()}<div class="track"><div></div></div>
 Selected ${ids.length} · ~${used.toLocaleString()}<div class="track"><div style="width:${used/all*100}%"></div></div>
 <p>Estimate uses four characters per token. Both estimates include the CLI prompt and full SKILL.md files. Live answers use shorter specialist notes. See the response for measured token counts. Actual billing depends on the model. Research logs stay outside the prompt and search index.</p>`
}
let generation
function responseCard({decision,summary,live},sample){
 const blocked=!decision.ordered.length
 return `<div class="answer">
 <div class="answer-head"><h3>Response</h3><button id="copy-answer">Copy response</button></div>
 <small id="answer-label" role="status">${blocked?'Request refused':!hosted&&!sample?'Lead worksheet':hosted?'Example · Run the prompt for a live answer':'Worked example'}</small>
 <p id="answer-text">${esc(blocked?summary:live?'':sample||result.worksheet?.join('\n')||summary)}</p>
 </div>`
}
function paint(){
 const live=result?.live
 if(!live)return
 $('#model-state').textContent=result.model+' · '+live.status
 $('#stop').hidden=!live.pending
 if(!$('#answer-text'))return
 $('#answer-label').textContent=$('#model-state').textContent
 $('#answer-text').textContent=live.text||(live.pending?'Preparing your answer…':live.status)
 $('#copy-answer').disabled=!live.text
}
async function generate(data,value,signal){
 const live=data.live
 try{
   const response=await fetch('/dream-team/api/demo?op=answer',{method:'POST',signal,headers:{'Content-Type':'application/json'},body:JSON.stringify({task:value})})
   if(!response.ok)throw Error()
   for await(const row of records(response.body)){
     if(signal.aborted)return
     if(row.error){live.status=row.error;return}
     if(row.text){live.text+=row.text;live.status='Writing…'}
     if(row.done){
       live.status=row.limited?'Output limit reached · partial answer':'Complete'
       if(row.input && row.output)live.status+=' · '+row.input+' tokens in · '+row.output+' out'
       return
     }
     paint()
   }
   throw Error()
 }catch{live.status='Connection interrupted. Run again to retry.'}
 finally{
   if(signal.aborted)live.status='Stopped'
   live.pending=false
   if(data===result)paint()
 }
}
$('#stop').onclick=()=>generation?.abort()
$('#jump').onclick=()=>{
 show(3)
 $('#detail').focus({preventScroll:true})
 $('#detail').scrollIntoView({behavior:quiet?'instant':'smooth'})
}
function show(step){
 clearTimeout(timer)
 const {decision:d,summary,actions,prompt}=result
 const ids=d.ordered, blocked=!ids.length
 const sample=examples.find(e=>e[1]===task)?.[2]
 $('#flow').innerHTML=['Check request','Match playbook','Select team','Response'].map((label,i)=>`<button ${blocked&&i>0&&i<3?'disabled':''} class="${i<=step?'lit':''}" aria-pressed="${step===i}"><small>0${i+1}</small>${label}</button>`).join('')
 $('#flow').querySelectorAll('button').forEach((b,i)=>b.onclick=()=>show(i))
 const ranked=Object.entries(d.scores||{}).sort((a,b)=>b[1]-a[1])
 const peak=Math.max(1,...ranked.map(pair=>Math.abs(pair[1])))
 const scores='<details class="scores"><summary>Compare all routing scores</summary><p>Mint marks selected members. The playbook, pipeline order and exploration can affect who gets a seat. Bar lengths show score magnitude.</p>'+ranked.map(([id,v],i)=>`<div class="row"><label>${esc(name(id))}</label><div><div style="width:${Math.abs(v)*100/peak}%;background:${ids.includes(id)?mint:v<0?pink:'#667991'};animation-delay:${i*30}ms"></div></div>${v}</div>`).join('')+'</details>'
 draw(d,step,()=>clearTimeout(timer))
 const panel=[
 '<h3>'+ (blocked?'Request refused':'Request accepted')+'</h3><p>'+esc(task)+'</p><p>The ethics check runs before member selection. It can stop requests for fabricated proof or ignored opt-outs.</p>',
 '<h3>'+esc(d.playbook?.name||d.playbook?.title||d.playbook?.id||'No matching playbook')+'</h3><p>Detected intents · '+esc(d.intents.join(', ')||'None')+'</p><p>The router checks wording and local semantic matches across '+books+' playbooks. A playbook supplies a lead and suggested contributors. Without a match, the router can still rank individual skills.</p>',
 scores+'<h3>Working order</h3><p>Open any member to inspect the selection. Scores reflect routing signals and are not probabilities.</p>'+ids.map(id=>{
 const w=d.why[id]
 return `<details><summary>${esc(name(id))} ${id===d.primary?' · Lead':''} · ${w.score}</summary><p>${esc(d.reasons[id])}</p><p>Selection · ${esc(w.picked.join(', '))}</p><p>${esc(Object.entries(w.contributions).map(([k,v])=>k+' '+v).join(' · '))}</p><p>Closest passage · ${esc(w.semantic?.text||'None')}</p></details>`
 }).join(''),
 responseCard(result,sample)+(blocked?'':`<h3>${esc(summary)}</h3><ol>${actions.map(a=>'<li><span>'+esc(a.name)+'</span> · '+esc(a.action)+'</li>').join('')}</ol>${scores}${result.live?`<details><summary>View model input</summary><pre>${esc(result.system)}\n\n${esc(task)}</pre></details>`:""}<details><summary>View the full CLI agent prompt</summary><pre>${esc(prompt)}</pre></details>`)
 ]
 $('#detail').innerHTML='<div>'+panel[step]+'</div>'
 paint()
 $('#status').textContent=blocked?'Refused · No skills loaded':step<2?'Routing · '+task.slice(0,65):ids.map(name).join(' → ')
}
$('#detail').addEventListener('click',async event=>{
 const button=event.target.closest('#copy-answer')
 if(button){
   const answer=$('#answer-text')
   try{
     await navigator.clipboard.writeText(answer.innerText)
     button.textContent='Copied ✓'
   }catch{
     window.getSelection().selectAllChildren(answer)
     button.textContent='Selected · copy manually'
   }
   setTimeout(()=>button.textContent='Copy response',2200)
 }
 if(event.target.closest('summary'))clearTimeout(timer)
})
async function run(value,preview=false){
 generation?.abort()
 result=null
 $('#model-state').textContent=preview?'Worked example':'Checking request…'
 $('#stop').hidden=true
 const id=++runId
 clearTimeout(timer)
 $('#test').textContent=''
 $('#jump').hidden=true
 $('#status').textContent='Routing…'
 $('#pipeline').replaceChildren();$('#detail').replaceChildren();$('#flow').replaceChildren()
 $('#presets').querySelectorAll('button').forEach((b,i)=>b.setAttribute('aria-pressed',examples[i][1]===value))
 try{
 const data=await request(value)
 if(id!==runId)return
 result=data;task=value;budget()
 $('#jump').hidden=false
 if(!data.decision.ordered.length)$('#model-state').textContent='Stopped before inference'
 else if(!hosted&&!preview)$('#model-state').textContent='Local preview · No model call'
 else if(!preview){
   generation=new AbortController()
   data.live={pending:true,text:'',status:'Reading the brief…'}
   generate(data,value,generation.signal)
 }
 function advance(i){
 show(i)
 if(i<3)timer=setTimeout(()=>advance(result.decision.ordered.length?i+1:3),i===2?3600:1700)
 }
 advance(quiet?3:0)
 }catch{if(id!==runId)return;$('#model-state').textContent='';$('#status').textContent='Could not run the prompt. Please retry.'}
}
for(const [label,value] of examples){
 const b=document.createElement('button');b.textContent=label
 b.onclick=()=>{input.value=value;run(value,true)}
 $('#presets').append(b)
}
$('form').onsubmit=e=>{e.preventDefault();if(input.value.trim())run(input.value.trim());else input.focus()}
$('#repeat').onclick=async()=>{
 if(!result)return
 const id=runId
 try{
 const runs=await Promise.all([request(task),request(task),request(task)])
 if(id===runId)$('#test').textContent=runs.every(r=>JSON.stringify(r.decision)===JSON.stringify(result.decision))?'3 of 3 decisions matched the displayed run, including scores.':'The decision changed during replay.'
 }catch{$('#test').textContent='Replay unavailable. Please retry.'}
}
function roster(stage){
 $('#members').innerHTML=members.filter(m=>stage==='All'||m.stage===stage).map(m=>`<details><summary>${esc(m.name)}<em>${esc(m.role)}</em></summary><p>${esc(m.revenueJob)}</p><ul>${m.moves.map(move=>'<li>'+esc(move)+'</li>').join('')}</ul><button data-voice="${m.id}">Explore voice ↗</button></details>`).join('')
 for(const b of $('#filters').children)b.setAttribute('aria-pressed',b.value===stage)
}
for(const stage of new Set(['All',...members.map(m=>m.stage)])){
 const b=document.createElement('button');b.value=stage;b.textContent=stage[0].toUpperCase()+stage.slice(1);b.onclick=()=>roster(stage);$('#filters').append(b)
}
roster('All')
input.value=examples[0][1]
await run(input.value,true)
