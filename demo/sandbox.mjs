import { mkdtempSync, rmSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { catalog, dataPaths, desk, record } from '../index.mjs'
import { sqliteAvailable } from '../engine/storage.mjs'
import { readLearningEvents } from '../engine/store.mjs'
import { rebuildSemantic } from '../engine/semantic.mjs'
import { learningOperation } from '../engine/store.mjs'

export function notes({file,research}) {
  const ledger=readFileSync(join(catalog.root,research),'utf8')
  const skill=readFileSync(join(catalog.root,file),'utf8')
  const board=skill.split('## At the board')[1]?.split('\n###')[0] || ''
  const samples=[]
  for(const [,id,date,url,quote,reading] of ledger.matchAll(/^### ([\w-]+)\n\nCURRENT \| VOICE \| \[([\d-]+)\]\((https?:\/\/[^)]+)\).*\n\n> (.+)\n\n(.+)/gm)){
    const cue=board.split(/(?<=[.?!])\s+/).find(s=>s.includes('RESEARCH.md#'+id+')'))
    samples.push({id,date,url,quote,reading,cue:cue?.replace(/\[([^\]]+)\]\([^)]+\)/g,'$1')})
  }
  const runs=[...ledger.matchAll(/^- ([\d-]+) \| (UPDATED|NO UPDATE) \|/gm)].map(m=>m.slice(1,3))
  return {samples,runs}
}

// Only synthetic examples enter this short-lived store.
export function experiment(win) {
  if(!sqliteAvailable) return {unavailable:true}
  const root=mkdtempSync(join(tmpdir(),'dream-demo-'))
  try {
    const paths=dataPaths(root,{adapter:'sqlite',publicEvents:join(root,'empty.jsonl')})
    const task='Nobody answers when leads call'
    const sandbox={...catalog}
    const {chunks}=learningOperation(paths,store=>rebuildSemantic(sandbox,store))
    const route=()=>desk(task,undefined,paths,{...catalog}).decision
    const before=route()
    record({task,win},undefined,paths,sandbox)
    const events=readLearningEvents(paths)
    const after=route()
    return {chunks,events:events.length,prior:before.ordered,next:after.ordered,
      scores:before.ordered.map(id=>({id,from:before.scores[id],to:after.scores[id]}))}
  } finally {rmSync(root,{recursive:true,force:true})}
}
