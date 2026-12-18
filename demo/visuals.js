const $=s=>document.querySelector(s)
const icons={
 request:'M-19 -14H19V10H-4L-14 19V10H-19Z M-10 -5H10M-10 2H3',
 check:'M0 -21L17 -14V-2Q17 12 0 21Q-17 12 -17 -2V-14Z M-8 -1L-2 5L9 -7',
 stop:'M-9 -20H9L20 -9V9L9 20H-9L-20 9V-9Z M-7 -7L7 7M-7 7L7 -7',
 match:'M-20 -13H-7L7 13H20M-20 13H-7L7 -13H20M14 -19L20 -13L14 -7M14 7L20 13L14 19',
 team:'M-7 7a7 7 0 1 0 14 0a7 7 0 1 0 -14 0 M-12 22Q0 7 12 22 M-19 -10a6 6 0 1 0 12 0a6 6 0 1 0 -12 0 M7 -10a6 6 0 1 0 12 0a6 6 0 1 0 -12 0M-22 5Q-21 0 -13 0M22 5Q21 0 13 0',
 file:'M-15 -20H5L15 -10V20H-15Z M5 -20V-10H15M-7 -3H7M-7 4H7M-7 11H1',
 db:'M-19 -13a19 7 0 1 0 38 0a19 7 0 1 0 -38 0V13a19 7 0 0 0 38 0V-13M-19 0a19 7 0 0 0 38 0',
 chart:'M-18 17V2H-11V17Z M-4 17V-8H3V17Z M10 17V-18H17V17Z',
 loop:'M-17 0A17 17 0 0 1 15 -8L17 -17M15 -8L6 -9M17 0A17 17 0 0 1 -15 8L-17 17M-15 8L-6 9',
 search:'M-19 -5a14 14 0 1 0 28 0a14 14 0 1 0 -28 0M5 5L19 19',
 voice:'M-20 -4V4M-13 -12V12M-6 -19V19M1 -8V8M8 -15V15M15 -7V7M22 -3V3'
}
function icon(id){
 return `<svg viewBox="-28 -28 56 56" aria-hidden="true"><path d="${icons[id]}" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"/></svg>`
}
function diagram(nodes,progress=nodes.length-1){
 return '<div class="wire">'+nodes.map(([type,title,sub],i)=>`<div class="station ${i>progress?'waiting':i===progress?'here':''} ${type}" style="--delay:${i*.23}s"><div class="socket">${icon(type)}</div><strong>${title}</strong><small>${sub}</small></div>`).join('')+'</div>'
}
export function visuals(members,profiles,esc){
 const name=id=>esc(members.find(m=>m.id===id)?.name||id)
 const order=ids=>ids.map(name).join(' → ')
 const opts=['Catalog','Search','Outcomes','Lessons']
 const data=[
 ['members · playbooks','Reindexing copies member cards and playbooks into SQLite. The catalog reads the source files when the app starts. The member row points to the skill and research files.'],
 ['embeddings · settings','Reindexing stores text chunks and their numeric vectors. A matching signature lets a new process reuse them. A changed index is rebuilt. Matching uses the in-memory vectors. Board guidance and research are excluded.'],
 ['events · outcomes · pair_stats','Recorded feedback adds an event. Replay reconstructs member results and pair history. Older results carry less weight. Tracking and measuring work also populate artifacts.'],
 ['lessons · rules · settings','Lessons can adjust a later match. A proposed rule needs acceptance before it applies. For eligible histories, a saved replay can be reused while its inputs match.']
 ]
 function inspect(i){
   $('#tables').innerHTML=opts.map((o,j)=>`<button aria-pressed="${i===j}">${o}</button>`).join('')
   $('#tables').querySelectorAll('button').forEach((b,j)=>b.onclick=()=>inspect(j))
   $('#schema').innerHTML=`<div class="stack">${data[i][0].split(' · ').map((t,j)=>`<div style="--delay:${j*.12}s">${icon('db')}${t}<b>▥</b></div>`).join('')}</div><p>${data[i][1]}</p>`
 }
 inspect(0)
 let attempt=0
 async function learn(mode){
   const ticket=++attempt
   const reset=mode==='reset'
   const win=mode==='win'
   $('#choices').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.run===mode))
   const nodes=[['request','Missed calls','First route'],[win?'check':reset?'chart':'stop',reset?'Feedback':win?'Win':'Loss','Outcome'],['db','desk.db','Write event'],['loop','Replay','Read history'],['chart','Re-score','Next route']]
   $('#dbmap').innerHTML=diagram(nodes,reset?0:2)
   const area=$('#outcome')
   area.innerHTML=reset?'<p>Choose a result above. Each run uses a fresh temporary database that is deleted after replay. Your private history stays separate.</p>':'<p>Recording the example and reopening SQLite…</p>'
   if(reset)return
   try{
     const r=await fetch('/dream-team/api/demo?op='+mode,{method:'POST',headers:{'Content-Type':'application/json'}})
     const result=await r.json()
     if(ticket!==attempt)return
     if(result.unavailable){area.textContent='This experiment needs Node with SQLite enabled.';return}
     const {events,chunks,scores,prior,next}=result
     $('#dbmap').innerHTML=diagram(nodes)
     area.innerHTML=`<small>${events} event read back · ${chunks} chunks indexed · Temporary database removed</small>
     ${scores.map(({id,from,to})=>`<div class="delta"><strong>${name(id)}</strong><div><div style="width:${from*12}%"></div><div style="width:${to*12}%;background:var(--${win?'m':'p'})"></div></div><code>${from} → ${to}</code></div>`).join('')}
     <p>Gray shows the original score. The colored bar shows the score after one ${mode}. ${prior.join()===next.join()?'The order held.':'The order changed.'}</p><small>Before · ${order(prior)}<br>After · ${order(next)}</small>`
   }catch{if(ticket===attempt)area.textContent='SQLite replay failed. Please retry.'}
 }
 $('#choices').onclick=e=>{if(e.target.dataset.run)learn(e.target.dataset.run)}
 learn('reset')
 const select=$('#person')
 select.innerHTML=members.map(m=>`<option value="${m.id}">${esc(m.name)}</option>`).join('')
 function research(n=0){
   const {runs,samples}=profiles[members.findIndex(m=>m.id===select.value)]
   const s=samples[n]
   $('#samples').innerHTML=samples.map((_,i)=>`<button aria-pressed="${i===n}">Quote ${i+1}</button>`).join('')
   $('#samples').querySelectorAll('button').forEach((b,i)=>b.onclick=()=>research(i))
   $('#researchmap').innerHTML=diagram([['search','Public work','Source'],['check','Verify','Date & speaker'],['file','Evidence','Research.md'],['voice','Board cue','Skill.md'],['team','Internal use','After selection']],s?4:0)
   $('#evidence').innerHTML=s?`<div><small>Source excerpt · <a href="${esc(s.url).replaceAll('"','%22')}" target="_blank" rel="noopener">${esc(s.date)} ↗</a></small><blockquote>“${esc(s.quote)}”</blockquote><p>${esc(s.reading)}</p></div><div><small>At the board · ${esc(s.id)}</small><p>${esc(s.cue||'No linked cue yet.')}</p></div>`:'<p>No current VOICE sample is recorded. A method alone cannot establish how someone speaks.</p>'
   $('#calendar').innerHTML=`<h3>Weekly review</h3><p>The documented review is manual. Each check appends a dated result, even when nothing changes. A revised position links back through the older record’s supersession marker. These dates come from the member’s research log.</p><div class="dates">${runs.map(([date,status],i)=>`<div style="--delay:${i*.12}s"><strong>${date}</strong><small>${status}</small></div>`).join('')}</div>`
 }
 select.onchange=()=>research()
 select.value='hormozi'
 research()
 $('#members').addEventListener('click',e=>{
   if(!e.target.dataset.voice)return
   select.value=e.target.dataset.voice;research();location.hash='voice';select.focus({preventScroll:true})
 })
 return (d,step,pause)=>{
   const blocked=d.blocked
   const nodes=[['request','Prompt','Input'],blocked?['stop','Refused',esc(d.blockMatch)]:['check','Ethics','Passed']]
   if(!blocked)nodes.push(['match','Playbook',esc(d.playbook?.id||'None')],['team','Specialists',d.ordered.length+' selected'],['file','Brief','Agent input'])
   $('#pipeline').innerHTML=diagram(nodes,blocked?1:step+1)+(blocked?'<p>The rule matched <strong>'+esc(d.blockMatch)+'</strong>. Scoring stops here. No agent prompt is sent.</p>':`<div class="seats">${members.map(({id,name},i)=>{
     const seat=d.ordered.indexOf(id)
     return `<button data-id="${id}" ${step<2?"disabled":""} style="--delay:${i*.04}s" class="${step<2?'':id===d.primary?'leader':seat>=0?'picked':''}" title="${esc(name)}">${esc(name.split(' ').at(-1))}<b>${step<2?'·':id===d.primary?'Lead':seat>=0?'#'+(seat+1):'—'}</b></button>`
   }).join('')}</div><div id="factor"></div>`)+'<p>Ethics checks use text patterns for issues including fake proof, ignored opt-outs and false attribution. Passing this check still requires human judgment.</p>'

   if(blocked||step<2)return
   function focus(id){
     const why=d.why[id]
     const reasons={ratio:'cleared both score thresholds',coverage:'covers a required stage',lead:'playbook lead',top:'top remaining score',explorer:'exploration seat',minimum:'minimum team size',diagnose:'diagnostic role'}
     const parts=Object.entries(why?.contributions||{}).filter(([,v])=>v)
     const peak=Math.max(1,...parts.map(([,v])=>Math.abs(v)))
     const ranked=Object.values(d.scores).filter(score=>score>d.scores[id]).length+1
     $('#factor').innerHTML=`<small>Inspect a member above · Rank ${ranked} of ${members.length}</small>
     <h3>${name(id)} · ${d.scores[id]}</h3>
     <p>${why?esc(why.picked.map(r=>reasons[r]||r).join(' · ')):'Outside this team. The engine returns a total score for this member and detailed factors only for selected members.'}</p>
     ${parts.map(([key,value])=>`<div class="row"><label>${key}</label><div><div style="width:${Math.abs(value)/peak*100}%;background:var(--${value<0?'p':'c'})"></div></div>${value}</div>`).join('')}
     <p>Scores combine text matches, prior fit, lead bonuses and learning signals. Stage coverage and exploration can add a lower scorer. Pipeline order sets the handoff unless the playbook puts its lead first.</p>`
     for(const button of $('#pipeline').querySelectorAll('button'))button.setAttribute('aria-pressed',button.dataset.id===id)
   }
   for(const button of $('#pipeline').querySelectorAll('button'))button.onclick=()=>{pause();focus(button.dataset.id)}
   focus(d.primary||d.ordered[0])
 }
}
