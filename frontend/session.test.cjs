const test = require('node:test')
const assert = require('node:assert/strict')
const React = require('react')
const {renderToStaticMarkup} = require('react-dom/server')
const {buildSync} = require('esbuild')
const bundle = buildSync({
  entryPoints:['app.jsx'],platform:'node',bundle:true,packages:'external',
  loader:{'.css':'empty','.jpg':'dataurl'},write:false,format:'cjs'
})
const entry={exports:{}}
new Function('module','require',bundle.outputFiles[0].text)(entry,require)
const {App,Workspace}=entry.exports
const render=(component,props)=>renderToStaticMarkup(React.createElement(component,props))

test('sign-in form comes before all public demo credentials',async()=>{
 const {accounts,demoPassword,checkDemo}=await import('./session.mjs')
 const html=render(App)
 assert.match(html,/type="password"/)
 assert.ok(html.indexOf('Demo credentials')>html.indexOf('</form>'))
 assert.ok(html.includes(demoPassword))
 for(const actor of accounts){
  assert.ok(html.includes('>'+actor+'</code>'))
  assert.equal(checkDemo(actor,demoPassword),actor)
  assert.equal(checkDemo(actor,'bad'),null)
 }
 assert.equal(checkDemo('root',demoPassword),null)
})
test('all six workspaces render with role-specific controls',async()=>{
 const {seed}=await import('./demo.mjs')
 const headings={buyer:'New request',supplier:'Quote as Forge Works',inventory:'Surplus inventory',equipment:'Equipment rentals',recycling:'Reusable by-products',admin:'Exchange overview'}
 for(const [actor,label] of Object.entries(headings)){
  const html=render(Workspace,{actor,initialRows:seed()})
  assert.ok(html.includes(label),actor+' missing '+label)
  assert.equal(html.includes('New request'),actor==='buyer')
  assert.equal(html.includes('Reset MakeMatch'),actor==='admin')
  assert.ok(html.includes('Sign out'))
 }
})
test('connected sign-in sends the CSRF token and reads the session role',async t=>{
 const {sessionCommand}=await import('./session.mjs')
 const calls=[]
 t.mock.method(global,'fetch',async(url,opts)=>{
  calls.push({url,opts})
  return Response.json(opts.method?{role:'supplier'}:{token:'test-token'})
 })
 assert.equal(await sessionCommand({username:'supplier',password:'example'}),'supplier')
 assert.equal(calls[1].url,'/api/demo/session')
 assert.equal(calls[1].opts.headers['X-CSRF-TOKEN'],'test-token')
})
