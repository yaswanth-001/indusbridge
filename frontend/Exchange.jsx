import {matches} from './intelligence.mjs'
import {currency,listingAudit} from './copilot.mjs'
import React, {useEffect,useState} from 'react'
import {Boxes,CalendarDays,ChevronRight,Factory,Plus,Recycle,Search,Truck,Warehouse,X} from 'lucide-react'
import {markets,fixtures,transact,today,duration} from './exchange.mjs'
import './exchange.css'

const money=currency
const icons={make:Factory,stock:Boxes,equipment:Warehouse,reuse:Recycle}
const endpoint='/api/demo/exchanges'
let cache,csrf

export function MarketBar({market,choose}){
  return <div className="marketBar"><div>
    {Object.entries({make:{name:'MakeMatch'},...markets}).map(([key,item])=>{
      const Icon=icons[key]
      return <button key={key} aria-pressed={market===key} onClick={()=>choose(key)}><Icon/>{item.name}</button>
    })}
  </div></div>
}

export async function exchange(local,action){
  if(local){
    if(!cache){
      try{cache=JSON.parse(sessionStorage.getItem('market-v1'))}catch{}
      cache ||= fixtures()
    }
    if(action){
      cache=transact(cache,action)
      try{sessionStorage.setItem('market-v1',JSON.stringify(cache))}catch{}
    }
    return cache
  }
  const res=await fetch(endpoint,action?{method:'POST',headers:{'Content-Type':'application/json','X-CSRF-TOKEN':csrf},body:JSON.stringify(action)}:{})
  const data=await res.json()
  if(!res.ok)throw Error(data.message||'Session expired or invalid input. Refresh and retry.')
  if(action)return data
  csrf=data.token
  return data.items
}

function Publish({kind,close,save,busy,error}){
  const rental=kind==='equipment'
  function submit(event){
    event.preventDefault()
    const values=Object.fromEntries(new FormData(event.currentTarget))
    save({type:'publish',kind,...values,quantity:rental?1:+values.quantity,price:+values.price,deposit:rental?+values.deposit:0})
  }
  return <div className="overlay"><article role="dialog" aria-modal="true" aria-label="New listing">
    <button aria-label="Close" className="close" onClick={close}><X/></button>
    <h2>New listing</h2>
    <form onSubmit={submit}>
      <label>{rental?'Machine':'Material'}<input autoFocus required name="title" maxLength="80"/></label>
      <label>Location<input required name="location" maxLength="80"/></label>
      <label>{kind==='reuse'?'Composition and handling':'Grade, capacity or condition'}<input required name="details" maxLength="80"/></label>
      {!rental&&<label>Quantity (kg)<input required type="number" name="quantity" min="1" max="1000000"/></label>}
      <label>Rate per {rental?'day':'kg'} (₹)<input required type="number" name="price" min="1" max="10000000"/></label>
      {rental&&<label>Deposit (₹)<input required type="number" name="deposit" min="0" max="10000000"/></label>}
      {kind==='reuse'&&<p>New materials stay on hold. This demo cannot approve a real transfer.</p>}
      {error&&<p role="alert">{error}</p>}
      <button className="primary" disabled={busy}>{kind==='reuse'?'Submit for review':'Publish listing'}</button>
    </form>
  </article></div>
}

function Reserve({row,busy,save}){
  const [quantity,setQty]=useState(1)
  const [starts,start]=useState(today)
  const [ends,end]=useState(today)
  const rental=row.kind==='equipment'
  const units=rental?duration(starts,ends):quantity
  const overlap=rental&&row.deals.some(d=>!d.cancelled&&starts<=d.ends&&ends>=d.starts)
  if(!row.approved)return <div className="hold"><b>Transfer blocked</b><p>Review required for classification, handling documents and recipient eligibility. No collection or payment is available.</p></div>
  if(!rental&&!row.quantity)return <p>Fully reserved. Check transaction history below.</p>
  return <form className="reserve" onSubmit={e=>{
    e.preventDefault()
    save({type:'reserve',id:row.id,...(rental?{starts,ends}:{quantity})})
  }}>
    {rental?<><div className="dates">
      <label>Start date<input required type="date" min={today()} value={starts} onChange={e=>{start(e.target.value);if(e.target.value>ends)end(e.target.value)}}/></label>
      <label>Last day<input required type="date" min={starts} value={ends} onChange={e=>end(e.target.value)}/></label>
    </div><p><CalendarDays/>Both dates count towards rent. Deposit {money(row.deposit)} recorded separately.</p>
    {overlap&&<p role="alert">Those dates overlap another booking.</p>}</>:
    <label>Quantity (kg)<input required type="number" min="1" max={row.quantity} value={quantity||''} onChange={e=>setQty(+e.target.value)}/></label>}
    <div className="spread"><b>{units>0?money(units*row.price):'—'} {rental?'rent':'subtotal'}</b>
      <button className="primary" disabled={busy||overlap||!(units>0)}>{markets[row.kind].action}</button>
    </div>
  </form>
}

function Record({row,index,save,busy,buyer}){
  const deal=row.deals[index]
  const rental=row.kind==='equipment'
  const canAdvance=buyer===(!rental&&deal.step>0)
  const stages=markets[row.kind].steps
  const [note,write]=useState('')
  const action={index,id:row.id,step:deal.step}
  const labels={stock:['Dispatch','Confirm delivery'],equipment:['Record deposit','Confirm handover','Confirm return'],reuse:['Confirm collection','Accept transfer']}
  return <div className="record">
    <div className="spread"><strong>{rental?deal.starts+' to '+deal.ends:deal.units+' kg'} · {money(deal.total)}</strong>
      <span className={deal.cancelled?'tag idle':'tag'}>{deal.cancelled?'Cancelled':stages[deal.step]}</span></div>
    {rental&&deal.step>=1&&<p>Deposit {money(row.deposit)} · {deal.step===3?'Return inspection recorded. Refund pending review.':'Recorded'}</p>}
    {deal.note&&<p>Inspection · {deal.note}</p>}
    {!deal.cancelled&&deal.step<stages.length-1&&<form onSubmit={e=>{e.preventDefault();save({...action,type:'advance',note})}}>
      {canAdvance&&rental&&deal.step===2&&<label>Return inspection and damage notes<input required maxLength={80} value={note} onChange={e=>write(e.target.value)}/></label>}
      <div className="actions">
        {buyer&&!deal.step&&<button type="button" disabled={busy} onClick={()=>save({...action,type:'cancel'})}>Cancel reservation</button>}
        {canAdvance?<button className="solid" disabled={busy}>{labels[row.kind][deal.step]}<ChevronRight/></button>:<p>Waiting for {buyer?({stock:'Inventory Manager',equipment:'Equipment Owner',reuse:'Recycling Partner'})[row.kind]:'Buyer'} to complete the next step.</p>}
      </div>
    </form>}
  </div>
}

export default function Exchange({kind,local,actor,initialSelected}){
  const buyer=actor==='buyer'
  const [rows,set]=useState([])
  const [selected,pick]=useState(initialSelected)
  const [term,search]=useState('')
  const [modal,open]=useState(false)
  const [busy,wait]=useState(true)
  const [error,fail]=useState('')
  const market=markets[kind],Icon=icons[kind]
  const rental=kind==='equipment'
  useEffect(()=>{exchange(local).then(set).catch(()=>fail('Could not load this workspace. Refresh to retry.')).finally(()=>wait(false))},[])
  const pool=rows.filter(x=>x.kind===kind)
  const filtered=pool.filter(x=>matches([x.title,x.owner,x.location,x.details].join(' '),term))
  const row=filtered.find(x=>x.id===selected)||filtered[0]
  async function save(action){
    if(busy)return
    wait(true);fail('')
    try{
      const next=await exchange(local,action)
      set(next)
      if(action.type==='publish'){open(false);search('');pick(next[0].id)}
    }catch(e){fail(e.message)}finally{wait(false)}
  }
  return <main className="market">
    <div className="heading"><div><div className="kicker">{market.name.toUpperCase()} &nbsp; / &nbsp; {buyer?'BUYER':'LISTING MANAGEMENT'}</div><h1>{market.title}</h1></div>
      {!buyer&&<button className="primary" disabled={busy} onClick={()=>{fail('');open(true)}}><Plus/>New listing</button>}
    </div>
    {kind==='reuse'&&<div className="review">Only the pre-reviewed cardboard example can be transferred. All new by-products require review. Hazardous and regulated materials are excluded.</div>}
    <div className="layout"><aside>
      <div className="search"><Search/><input aria-label="Search listings" placeholder="Search listings or cities" value={term} onChange={e=>{search(e.target.value);fail('')}}/></div>
      <div className="stack">{filtered.map(x=><button key={x.id} className={'row '+(x===row?'selected':'')} onClick={()=>{pick(x.id);fail('')}}>
        <div className="spread"><small>{x.location}</small><span className={x.approved?'tag':'tag idle'}>{!x.approved?'On hold':rental?'Rental':x.quantity+' kg'}</span></div>
        <strong>{x.title}</strong><div className="spread">{x.owner}<ChevronRight/></div>
      </button>)}</div>
    </aside>
    <article>
      {!modal&&error&&<p role="alert">{error}</p>}
      {row?<div key={row.id}>
        <div className="spread"><small>{row.owner} · {row.location}</small><Icon/></div>
        <h2>{row.title}</h2><p>{row.details}</p>
        {row.approved&&<div className="rate">{money(row.price)} / {rental?'day':'kg'} <span>{rental?'Equipment rental':row.quantity+' kg available'}</span></div>}
        {(buyer||!row.approved)&&<Reserve row={row} busy={busy} save={save}/>}
        <div className="aiSupplierHint"><b>Listing intelligence</b>{listingAudit(row).map(note=><p key={note}>{note}</p>)}</div>
        <h3><Truck/> {rental?'Bookings':'Transactions'} ({row.deals.length})</h3>
        {!row.deals.length&&<p>No transactions for this listing yet.</p>}
        {row.deals.map((_,i)=><Record buyer={buyer} key={i} index={i} row={row} save={save} busy={busy}/>).reverse()}
      </div>:<p>{busy?'Loading listings…':'No matching listings.'}</p>}
    </article></div>
    <footer>Demo workspace · Simulate both sides of a transaction. No real transfers or payments.</footer>
    {modal&&<Publish kind={kind} close={()=>{open(false);fail('')}} busy={busy} save={save} error={error}/>}
  </main>
}
