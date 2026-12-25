// Only forward the Spring session cookie and CSRF header to the configured service.
module.exports = path => async function handler(req,res){
 res.setHeader('Cache-Control','private, no-store')
 if(!process.env.RENDER_ORIGIN)return res.status(404).end()
 if(!['GET','POST'].includes(req.method))return res.status(405).end()
 const headers={accept:'application/json'}
 const session=req.headers.cookie?.split(/;\s*/).find(c=>c.startsWith('JSESSIONID='))
 if(session)headers.cookie=session
 let body
 if(req.method==='POST'){
  if(!req.headers['x-csrf-token'])return res.status(403).end()
  headers['x-csrf-token']=req.headers['x-csrf-token']
  headers['content-type']='application/json'
  body=JSON.stringify(req.body)
  if(!body||Buffer.byteLength(body)>32768)return res.status(400).end()
 }
 try{
  const origin=new URL(process.env.RENDER_ORIGIN)
  if(origin.protocol!=='https:')throw Error()
  const upstream=await fetch(new URL(path,origin.origin),{
   method:req.method,headers,body,redirect:'error',signal:AbortSignal.timeout(27000)
  })
  const cookie=upstream.headers.getSetCookie().find(c=>c.startsWith('JSESSIONID='))
  if(cookie)res.setHeader('Set-Cookie',cookie)
  res.setHeader('Content-Type','application/json')
  const content=await upstream.text()
  if(!upstream.ok)return res.status(upstream.status).json({message:'Request failed. Refresh your session and check the input.'})
  return res.status(200).json(JSON.parse(content))
 }catch{return res.status(502).json({message:'Cannot reach the industrial exchange.'})}
}
