import Login,{Logo} from './Login.jsx'
import {checkDemo,sessionCommand} from './session.mjs'
import {Admin,roles} from "./Roles.jsx"
import {Draft,Finder,Insights} from './Insights.jsx'
import Copilot from './Copilot.jsx'
import {currency} from './copilot.mjs'
import {matches as matchText,compatible} from './intelligence.mjs'
import Exchange,{MarketBar} from './Exchange.jsx'
import {Quotes,PurchaseOrder} from './Quotes.jsx'
import React,{useState} from 'react'
import {createRoot} from 'react-dom/client'
import {Factory,Boxes,ClipboardList,Search,Plus,Building2,ArrowRight,X,Check,Clock3,ChevronRight,Layers,MapPin,LogOut,Sparkles} from 'lucide-react'
import {seed,stages,change} from './demo.mjs'
import './style.css'

const money=currency
const suppliers=[['Vertex Precision','Pune','CNC machining','SS 304, aluminium'],['Delta Toolworks','Chennai','Turning, CNC machining','Bronze, SS 304'],['Axis Engineering','Hyderabad','CNC machining','SS 304, EN8 steel'],['Forge Works','Bengaluru','Turning, CNC machining','EN8 steel, bronze, SS 304']]
const tabs=['Requests','Suppliers','Orders']
let temporary
const local=typeof document==='undefined'||document.body.hasAttribute('data-static')
let token
async function data(action,items){
 if(local){
  if(!action){
   try{return JSON.parse(sessionStorage.getItem('ib2')||'null')||seed()}catch{return temporary||seed()}
  }
  const next=change(items,action);temporary=next;try{sessionStorage.setItem('ib2',JSON.stringify(next))}catch{}return next
 }
 const result=await fetch('/api/demo',action?{method:'POST',headers:{'Content-Type':'application/json','X-CSRF-TOKEN':token},body:JSON.stringify(action)}:{signal:AbortSignal.timeout(35000),cache:'no-store'})
 if(!result.ok)throw Error()
 const value=await result.json()
 if(action)return value
 token=value.token;return value.items
}
function Part({name}){
 const shaft=name==='Drive shaft', flange=name==='Flanged coupling', sleeve=name==='Bearing sleeve'
 if(!shaft&&!flange&&!sleeve)return <Layers size={36}/>
 const size=flange?54:32
 return <svg viewBox="0 0 180 132" aria-hidden="true" fill="#e5eff5" stroke="currentColor" strokeWidth="1.3">
 <g transform="translate(83 72) rotate(-34) scale(1 .65)">
 {Array.from({length:shaft?54:16},(_,i)=><circle key={i} cy={8-i} r={shaft?19:size} strokeWidth=".8"/>)}
 {flange&&Array.from({length:8},(_,i)=><circle key={i} transform={'rotate('+i*45+')'} cy="-49" r="4.7" fill="white"/>)}
 {Array.from({length:shaft?12:30},(_,i)=><circle key={i} cy={-8-i} r={shaft?26:29} strokeWidth=".75"/>)}
 <circle cy={shaft?-19:-37} r={shaft?12:18} fill="#91adc3"/>
 <path d="M-76 -20H76 M0 -100V78" strokeDasharray="8 3 2 3" strokeWidth=".8"/>
 </g></svg>
}
function Field({label,name,max=80,value}){
 const numeric=['days','quantity','price'].includes(name)
 return <label>{label}<input name={name} defaultValue={value} required {...(numeric?{type:'number',min:1,max}:{maxLength:80,pattern:'.*\\S.*'})}/></label>
}
export function App(){
 const [session,setSession]=useState(null)
 const [initial,prefill]=useState('')
 const [pending,wait]=useState(false)
 const [error,fail]=useState('')
 const [message,inform]=useState('')
 async function login(username,password){
  if(pending)return
  fail('')
  if(!checkDemo(username,password)){
   fail('Incorrect username or password. Select a demo account below to try again.')
   return
  }
  wait(true)
  const timer=setTimeout(()=>inform('The server is waking up. This can take about a minute. We will retry automatically.'),2500)
  try{
   const end=Date.now()+90000
   while(true){
    try{
     const actor=local?username:await sessionCommand({username,password})
     if(!actor){fail('Sign-in failed. Check the demo credentials.');return}
     const rows=await data()
     if(!Array.isArray(rows))throw Error()
     setSession({actor,rows})
     return
    }catch{
     if(local||Date.now()>=end)throw Error()
     await new Promise(resolve=>setTimeout(resolve,4000))
    }
   }
  }catch{fail('Could not open the demo. Check your connection and try again.')}
  finally{clearTimeout(timer);inform('');wait(false)}
 }
 async function logout(next=''){
  if(pending)return
  wait(true);fail('')
  try{
   if(!local)await sessionCommand({logout:true})
   token=undefined
   prefill(next);setSession(null)
  }catch{fail('Could not sign out. Please retry when connected.')}
  finally{wait(false)}
 }
 if(!session)return <Login local={local} initial={initial} submit={login} busy={pending} error={error} message={message}/>
 return <Workspace actor={session.actor} initialRows={session.rows} logout={logout} pending={pending} logoutError={error}/>
}

export function Workspace({actor,initialRows,logout,pending,logoutError}){
 const [market,choose]=useState(roles[actor][1])
 const make=market==='make'
 const [copilot,setCopilot]=useState(false),[listingId,setListingId]=useState(null),[draft,setDraft]=useState(null)
 const [items,set]=useState(initialRows),[id,pick]=useState(null),[page,go]=useState(0),[term,search]=useState(''),[modal,open]=useState(''),[saving,wait]=useState(false),[error,fail]=useState('')
 const buyer=actor==='buyer'
 const busy=saving||pending
 const matches=s=>matchText(s,term)
 const rows=items.filter(r=>Boolean(r.stage)===(page===2)&&matches([r.title,r.material,r.process,'RFQ-'+(1045+r.id)].join(' ')))
 const r=rows.find(x=>x.id===id)||rows[0]
 const winner=r?.bids[r.winner]
 function nav(n){go(n);search('');pick(null);fail('');setCopilot(false)}
 function selectMarket(kind){choose(kind);nav(0);setListingId(null)}
 function openResult(kind,id){choose(kind);nav(0);if(kind==='make')pick(id);else setListingId(id)}
 function createDraft(fields){selectMarket('make');setDraft(fields);open('create')}
 async function act(type,values={}){
  if(busy)return
  wait(true);fail('')
  try{
   const next=await data({type,id:r?.id||0,...values},items)
   set(next);open('')
   if(type==='award'){nav(2);pick(r.id)}
   if(type==='create'){nav(0);pick(next[0].id)}
   
  }catch{fail('Could not save this change. Reload to refresh your demo session.')}finally{wait(false)}
 }
 function submit(e){
  e.preventDefault()
  const v=Object.fromEntries(new FormData(e.target))
  for(const k in v)v[k]=['days','quantity','price'].includes(k)?Number(v[k]):v[k].trim()
  act(modal,v)
 }
 const label=page===2?'Production orders':page===1?'Supplier directory':'Manufacturing requests'
 const list=suppliers.filter(s=>matches(s.join(' ')))
 return <>
 <header><div className="bar">
 <Logo/>
 {make&&!copilot&&<nav>{tabs.map((t,i)=>{const Icon=[ClipboardList,Factory,Boxes][i];return <button key={t} className={page===i?'active':''} onClick={()=>nav(i)}><Icon/>{t}</button>})}</nav>}
 <div className="roles">{['buyer','supplier','admin'].includes(actor)&&<button className="aiLaunch" aria-pressed={copilot} onClick={()=>setCopilot(v=>!v)}><Sparkles/> AI Copilot</button>}<span className="accountName">{roles[actor][0]}</span>
 <button disabled={busy} onClick={()=>logout()}><LogOut/>Sign out</button></div>
 </div></header>
 {logoutError&&<p role="alert">{logoutError}</p>}
 {copilot?<Copilot actor={actor} items={items} suppliers={suppliers} local={local} close={()=>setCopilot(false)} openResult={openResult} createDraft={createDraft}/>:actor==='admin'?<Admin local={local} items={items} busy={busy} error={error} reset={()=>act('reset')}/>:<>
 {buyer&&<>
 <MarketBar market={market} choose={selectMarket}/>
 <Finder choose={selectMarket}/></>}
 {!make?<Exchange actor={actor} key={actor+market} kind={market} local={local} initialSelected={listingId}/>:<>
 <main><div className="heading"><div><div className="kicker">MAKEMATCH &nbsp; / &nbsp; {buyer?'NOVA MOTORS':'SUPPLIER VIEW'}</div><h1>{label}</h1></div>
 {buyer&&page===0&&<button className="primary" onClick={()=>{setDraft(null);open('create')}}><Plus/>New request</button>}</div>
 {error&&!modal&&<p role="alert">{error}</p>}
 <div className={page===1?'':'layout'}><aside>
 <div className="search"><Search/><input aria-label="Search" placeholder={page===1?'Search suppliers, cities or materials':'Search by part or material'} value={term} onChange={e=>search(e.target.value)}/></div>
 {page!==1&&<div className="stack">{rows.map(x=><button key={x.id} onClick={()=>pick(x.id)} className={'row '+(r===x?'selected':'')}>
 <div className="spread"><small>{page===2?'PO':'RFQ'}-{1045+x.id}</small><span className={x.stage||x.bids.length?'tag':'tag idle'}>{x.stage?stages[x.stage]:x.bids.length+' quote'+(x.bids.length===1?'':'s')}</span></div>
 <strong>{x.title}</strong><div className="spread">{x.material} · {x.quantity} pcs<ChevronRight/></div></button>)}</div>}
 </aside>
 {page===1?<div className="directory">{list.map(([name,city,process,material])=><article key={name}><Building2/><h2>{name}</h2><p><MapPin/> {city}</p><b>{process}</b><p>{material}</p><small>Matching open requests</small>
 {items.some(item=>!item.stage&&compatible(item,process,material))?
 items.filter(item=>!item.stage&&compatible(item,process,material)).map(item=>
 <button key={item.id} onClick={()=>{nav(0);pick(item.id)}}>{item.title}<ArrowRight/></button>):<p>No matching material and process.</p>}</article>)}{!list.length&&<p>No matching suppliers.</p>}</div>:
 !r?<article><h2>{term?'No matches':page===2?'No orders yet':items.length?'No open requests':'Opening workspace…'}</h2><p>{term?'Try another search.':page===2?'Award a quote in Requests to start production.':''}</p></article>:
 <article className="detail"><div className="spec">
 <div><small>{winner?'PO':'RFQ'}-{1045+r.id} &nbsp; / &nbsp; {r.process}</small><h2>{r.title}</h2>
 <div className="facts">{[['Material',r.material],['Quantity',r.quantity+' pcs'],['Lead time',r.days+' days']].map(([k,v])=><div key={k}>{k}<b>{v}</b></div>)}</div></div>
 <div className="drawing" title="Illustration only"><Part name={r.title}/></div></div>
 {winner?<section><PurchaseOrder request={r}/><h3>{winner.company} · {money(winner.price*r.quantity)}</h3><p>{money(winner.price)} per piece · {winner.days} days</p>
 {stages.slice(1).map((s,i)=><p key={s} className={i<r.stage?'done':''}>{i<r.stage?<Check/>:<Clock3/>}{s}</p>)}
 {r.stage===5?<b>Delivery confirmed</b>:buyer===(r.stage===4)?<button className="primary" disabled={busy} onClick={()=>act('advance',{index:r.stage})}>{buyer?'Confirm delivery':'Move to '+stages[r.stage+1]}<ArrowRight/></button>:<p>Switch to {buyer?'Supplier':'Buyer'} to {buyer?'update production for '+winner.company:'confirm delivery'}.</p>}</section>:
 <section>{buyer?<Insights key={r.id} request={r} suppliers={suppliers}/>:<div className="aiSupplierHint"><b><Sparkles/> Capability match</b><p>{compatible(r,suppliers[3][2],suppliers[3][3])?'Forge Works lists both the requested grade and process. Verify actual capacity before quoting.':'Forge Works does not list an exact process and grade match. Confirm capability before submitting a quote.'}</p></div>}<div className="spread"><h3>Supplier quotes ({r.bids.length})</h3>{!buyer&&!r.bids.some(b=>b.company==='Forge Works')&&<button className="primary" onClick={()=>open('bid')}>Quote as Forge Works</button>}</div>
 {!r.bids.length?(buyer?<button onClick={()=>logout('supplier')}>Sign in as Supplier to submit a quote <ArrowRight/></button>:<p>Be the first to quote.</p>):
 <Quotes key={r.id} request={r} act={act} open={open} busy={busy} buyer={buyer} switchRole={()=>logout(buyer?'supplier':'buyer')}/>}
 </section>}</article>}
 </div><footer>Sample companies and transactions · {local?'Browser demo':'Temporary server session'} · No real purchases</footer></main>
 {modal!==''&&<div className="overlay" onKeyDown={e=>{if(e.key==='Escape')open('')}}><article role="dialog" aria-modal="true"><button aria-label="Close" className="close" onClick={()=>open('')}><X/></button>
 <h2>{modal==='create'?'New request':modal==='bid'?'Quote as Forge Works':'Award order?'}</h2>
 {error&&<p role="alert">{error}</p>}
 {typeof modal==='number'?<><p>{r.quantity} × {r.title} from {r.bids[modal-1].company} for {money(r.quantity*r.bids[modal-1].price)}. This closes the request.</p><button disabled={busy} className="primary" onClick={()=>act('award',{index:modal-1,price:r.bids[modal-1].price})}>Confirm award</button></>:
 <form onSubmit={submit}>{modal==='create'?<><Draft/><Field label="Part name" name="title" value={draft?.title}/><Field label="Material and grade" name="material" value={draft?.material}/><Field label="Process" name="process" value={draft?.process}/><Field label="Quantity" name="quantity" max={1000000} value={draft?.quantity}/></>:<Field label="Unit price (₹)" name="price" max={10000000}/>}
 <Field label={modal==='create'?'Maximum lead time (days)':'Lead time in days (max '+r.days+')'} name="days" max={modal==='create'?365:r.days} value={modal==='create'?draft?.days:undefined}/>
 <button disabled={busy} className="primary">{modal==='create'?'Publish request':'Submit quote'}</button></form>}
 </article></div>}</>}</>}
 </>
}
if(typeof document!=='undefined')createRoot(document.getElementById('root')).render(<App/>)
