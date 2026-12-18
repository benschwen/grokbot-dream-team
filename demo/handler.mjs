import { instructions } from './inference.mjs'
import { notes, experiment } from './sandbox.mjs'
import {hostedAnswer, model as cloudModel} from './hosted/answer.mjs'
import { readFileSync } from 'node:fs'
import { catalog, desk, emptyOverlay } from '../index.mjs'

const read = name => readFileSync(new URL(name, import.meta.url))
const members = catalog.skills.map(({id,name,role,stage,revenueJob,moves,file}) => ({
  id,name,role,stage,revenueJob,moves,chars:read('../'+file).toString().length
}))
const profiles=catalog.skills.map(notes)
const assets = {'/stream.mjs':'stream.mjs','/visuals.js':'visuals.js','/visuals.css':'visuals.css','/':'index.html','/style.css':'style.css','/app.js':'app.js','/space.woff2':'space.woff2','/mono.woff2':'mono.woff2','/mark.svg':'mark.svg'}
const mime = {mjs:'text/javascript',html:'text/html',css:'text/css',js:'text/javascript',woff2:'font/woff2',svg:'image/svg+xml'}
const port = Number(process.env.PORT || 4173)
export default async function handle(req,res){
  const hosted=process.env.VERCEL==='1'
  const url=new URL(req.url,'https://demo.invalid')
  const path=hosted||url.pathname==='/dream-team/api/demo'?'/'+url.searchParams.get('op'):url.pathname.replace(/^\/dream-team(\/|$)/,'/')
  function send(code,type,content){
    res.writeHead(code,{'Content-Type':type,'Cache-Control':'no-store','Content-Security-Policy':"default-src 'self'; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'"})
    res.end(content)
  }
  const json = data => send(200,'application/json',JSON.stringify(data))
  const fail = () => send(400,'text/plain','Invalid request')
  try {
    if(!hosted&& !['localhost:'+port,'127.0.0.1:'+port].includes(req.headers.host)) return fail()
    if(!hosted && req.method==='GET' && Object.hasOwn(assets,path)){
      const file=assets[path]
      return send(200,mime[file.split('.').pop()],read(file))
    }
    if(req.method==='GET' && path==='/catalog') return json({hosted,members,profiles,books:catalog.playbooks.length})
    if(req.method==='POST' && ['/win','/loss'].includes(path) && req.headers['content-type']==='application/json')
      return json(experiment(path==='/win'))
    if(req.method==='POST' && ['/route','/answer'].includes(path) && req.headers['content-type']==='application/json'){
      let body=''
      if(!hosted)req.setEncoding('utf8')
      if(!hosted)for await(const chunk of req){body+=chunk;if(body.length>12000)return fail()}
      const task=(hosted?req.body:JSON.parse(body)).task.trim()
      if(!task || task.length>1500)return fail()
      const {decision,brief,prompt}=desk(task,emptyOverlay())
      const system=brief.blocked?'':instructions(decision,brief)
      if(path==='/answer'){
        if(!hosted || brief.blocked || !decision.ordered.length || !prompt)return fail()
        return hostedAnswer(req,res,task,system)
      }
      const lead=brief.sections.find(section=>section.id===decision.primary)
      return json({model:hosted?cloudModel:null,system,decision,summary:brief.summary,actions:brief.today,worksheet:lead?.artifact,prompt})
    }
    send(404,'text/plain','Not found')
  } catch {fail()}
}
