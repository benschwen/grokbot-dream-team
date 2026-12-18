import {createServer} from 'node:http'
import handle from './handler.mjs'
const port=Number(process.env.PORT||4173)
createServer(handle).listen(port,'127.0.0.1',()=>console.log('Dream Team • http://127.0.0.1:'+port))
