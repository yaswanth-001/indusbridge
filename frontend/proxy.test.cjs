const test=require('node:test')
const assert=require('node:assert/strict')
const demo=require('./api/demo.js')
const sessionApi=require('./api/demo/session.js')
const exchanges=require('./api/demo/exchanges.js')
test('forwards only session and CSRF data on fixed routes',async t=>{
 process.env.RENDER_ORIGIN='https://example.invalid'
 const reply={headers:{},setHeader(k,v){this.headers[k]=v},status(n){this.code=n;return this},json(v){this.value=v},end(){}}
 const calls=[]
 t.mock.method(global,'fetch',async (url,options)=>{
  calls.push({url:url.href,...options})
  return Response.json({items:[]},{headers:{'Set-Cookie':'JSESSIONID=abc; HttpOnly; Secure'}})
 })
 await demo({method:'GET',headers:{}},reply)
 assert.equal(reply.code,200)
 assert.equal(reply.headers['Set-Cookie'],'JSESSIONID=abc; HttpOnly; Secure')
 assert.equal(calls[0].url,'https://example.invalid/api/demo')
 await exchanges({method:'POST',headers:{}},reply)
 assert.equal(reply.code,403)
 await exchanges({method:'POST',headers:{cookie:'other=secret; JSESSIONID=abc','x-csrf-token':'sample'},body:{type:'reserve'}},reply)
 assert.equal(calls[1].url,'https://example.invalid/api/demo/exchanges')
 assert.equal(calls[1].headers.cookie,'JSESSIONID=abc')
 assert.equal(calls[1].headers['x-csrf-token'],'sample')
 await sessionApi({method:'POST',headers:{'x-csrf-token':'sample','x-demo-role':'admin'},body:{username:'buyer'}},reply)
 assert.equal(calls[2].url,'https://example.invalid/api/demo/session')
 assert.equal(calls[2].headers['x-demo-role'],undefined)
 assert.equal(calls[1].body,'{"type":"reserve"}')
})
