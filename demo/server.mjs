import { answer, instructions, model } from './inference.mjs'
import { notes, experiment } from './sandbox.mjs'
import { createServer } from 'node:http'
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
createServer(async (req,res)=>{
  function send(code,type,content){
    res.writeHead(code,{'Content-Type':type,'Cache-Control':'no-store','Content-Security-Policy':"default-src 'self'; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'"})
    res.end(content)
  }
  const json = data => send(200,'application/json',JSON.stringify(data))
  const fail = () => send(400,'text/plain','Invalid request')
  try {
    if(!['localhost:'+port,'127.0.0.1:'+port].includes(req.headers.host)) return fail()
    if(req.method==='GET' && Object.hasOwn(assets,req.url)){
      const file=assets[req.url]
      return send(200,mime[file.split('.').pop()],read(file))
    }
    if(req.method==='GET' && req.url==='/catalog') return json({members,profiles,books:catalog.playbooks.length})
    if(req.method==='POST' && ['/win','/loss'].includes(req.url) && req.headers['content-type']==='application/json')
      return json(experiment(req.url==='/win'))
    if(req.method==='POST' && ['/route','/answer'].includes(req.url) && req.headers['content-type']==='application/json'){
      let body=''
      req.setEncoding('utf8')
      for await(const chunk of req){body+=chunk;if(body.length>12000)return fail()}
      const task=JSON.parse(body).task.trim()
      if(!task || task.length>1500)return fail()
      const {decision,brief,prompt}=desk(task,emptyOverlay())
      const system=brief.blocked?'':instructions(decision,brief)
      if(req.url==='/answer'){
        if(brief.blocked || !decision.ordered.length || !prompt)return fail()
        return answer(res,task,system)
      }
      const lead=brief.sections.find(section=>section.id===decision.primary)
      return json({model,system,decision,summary:brief.summary,actions:brief.today,worksheet:lead?.artifact,prompt})
    }
    send(404,'text/plain','Not found')
  } catch {fail()}
}).listen(port,'127.0.0.1',()=>console.log('Dream Team • http://127.0.0.1:'+port))
