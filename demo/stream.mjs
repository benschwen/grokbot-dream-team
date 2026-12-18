// Network chunks can split a JSON record or even one UTF-8 character.
export async function* records(body){
  const reader=body.pipeThrough(new TextDecoderStream()).getReader()
  let pending=''
  try {
    while(true){
      const {done,value}=await reader.read()
      if(done)break
      const lines=(pending+value).split('\n')
      pending=lines.pop()
      for(const line of lines)if(line.trim())yield JSON.parse(line)
    }
    if(pending.trim())yield JSON.parse(pending)
  } finally {await reader.cancel()}
}
