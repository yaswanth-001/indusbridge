import React,{useEffect,useState} from 'react'
import {ShoppingBag,Factory,Boxes,Warehouse,Recycle,ShieldCheck} from 'lucide-react'
import {exchange} from './Exchange.jsx'
import {markets} from './exchange.mjs'
import './roles.css'

export const roles={
 buyer:['Buyer','make',ShoppingBag,'Request quotes, award orders, reserve stock and book equipment.'],
 supplier:['Supplier','make',Factory,'Submit quotes, respond to offers and move orders through production.'],
 inventory:['Inventory Manager','stock',Boxes,'List surplus inventory and dispatch reserved stock.'],
 equipment:['Equipment Owner','equipment',Warehouse,'Publish equipment, record deposits and inspect returns.'],
 recycling:['Recycling Partner','reuse',Recycle,'List reusable materials and confirm approved collections.'],
 admin:['Admin','overview',ShieldCheck,'Review orders, transactions and material holds across all markets.']
}

export function Admin({items,local,reset,busy,error}){
 const [rows,set]=useState(null)
 const [failed,fail]=useState(false)
 useEffect(()=>{exchange(local).then(set).catch(()=>fail(true))},[])
 const orders=items.filter(x=>x.stage)
 const pending=items.flatMap(x=>x.bids).filter(b=>b.response==='pending')
 return <main className="lobby"><div className="kicker">ADMIN / CURRENT DEMO SESSION</div><h1>Exchange overview</h1>
 <div className="metrics">{[['Open requests',items.length-orders.length],['Pending counters',pending.length],['Orders',orders.length],['Material holds',rows?.filter(x=>!x.approved).length??'…']].map(([k,n])=><article key={k}>{k}<h2>{n}</h2></article>)}</div>
 <article><h2>Market activity</h2>
 {failed&&<p role="alert">Could not load listings. Reopen Admin to retry.</p>}
 {rows?.map(x=><div className="auditRow" key={x.id}><b>{x.title}</b><span>{markets[x.kind].name}</span><span>{x.approved?x.deals.filter(d=>!d.cancelled).length+' transactions':'On hold'}</span></div>)}
 <h3>Reset manufacturing examples</h3>
 <p>Restores the original requests and clears MakeMatch orders in this session only.</p>
 {error&&<p role="alert">{error}</p>}
 <button className="primary" disabled={busy} onClick={()=>{if(confirm('Replace all MakeMatch requests and orders in this session?'))reset()}}>Reset MakeMatch</button>
 </article></main>
}
