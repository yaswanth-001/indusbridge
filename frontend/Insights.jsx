import React,{useState} from 'react'
import {Compass,ArrowRight,Scale} from 'lucide-react'
import {markets} from './exchange.mjs'
import {compare,extract,shortlist,suggestMarket} from './intelligence.mjs'
import {currency} from './copilot.mjs'
import './insights.css'

const money=currency

export function Finder({choose}){
 const [query,set]=useState('')
 const result=suggestMarket(query)
 return <details className="finder">
  <summary><Compass/> Find the right market</summary>
  <input aria-label="Describe a sourcing need" maxLength={250} value={query} onChange={e=>set(e.target.value)} placeholder="Try rent a forklift or recycle cardboard"/>
  {query.trim()&&(result?<button onClick={e=>{
   e.currentTarget.closest('details').open=false
   choose(result.kind)
  }}>Open {markets[result.kind]?.name||'MakeMatch'} <ArrowRight/> <small>Matched {result.terms.join(', ')}</small></button>:<p>Try adding a product and an action, such as “buy steel”.</p>)}
 </details>
}

export function Draft(){
 const [text,set]=useState(''),[note,notify]=useState('')
 return <div className="draft">
  <label>Paste a requirement<textarea rows={2} maxLength={3000} value={text} onChange={e=>set(e.target.value)} placeholder="500 SS 304 flanged couplings, CNC machining, 30 days"/></label>
  <button type="button" disabled={!text.trim()} onClick={e=>{
   const form=e.currentTarget.form
   let count=0
   for(const [key,value] of Object.entries(extract(text))){
    const input=form.elements.namedItem(key)
    if(value&&!input.value){input.value=value;count++}
   }
   notify(count+' fields filled. Verify all specifications before publishing.')
  }}>Fill empty fields</button>
  <span role="status">{note}</span>
 </div>
}

export function Insights({request,suppliers}){
 const [delay,setDelay]=useState(''),[limit,setLimit]=useState('')
 const compatible=shortlist(request,suppliers)
 const options=compare(request,Number(delay),limit)
 const best=options[0]
 const flagged=options.filter(b=>b.unusual)
 const cheapest=Math.min(...options.map(b=>b.total))
 return <div className="insights">
  <strong><Scale/> Sourcing guidance</strong>
  <p>{compatible.length?'Process and material match · '+compatible.map(s=>s[0]).join(', '):'No listed supplier matches both process and material.'}</p>
  {request.bids.length>0&&<>
   <div className="criteria">
    <label>Order budget (₹)<input type="number" min="0" placeholder="No cap" value={limit} onChange={e=>setLimit(e.target.value)}/></label>
    <label>Cost per day of waiting (₹)<input type="number" min="0" placeholder="0" value={delay} onChange={e=>setDelay(e.target.value)}/></label>
   </div>
   {Number(limit)<0||Number(delay)<0?<p>Use nonnegative amounts.</p>:!best?<p>No quote fits this budget.</p>:<>
    <p><b>{best.company} · {money(best.total)} · {best.days} days</b></p>
    {Number(delay)>0?'Lowest combined cost including wait time: '+money(best.adjusted)+'. Price premium over cheapest: '+money(best.total-cheapest)+'.':'Lowest order total within budget. Add a daily cost to weigh faster delivery.'}
    {flagged.length>0&&<p>Review {flagged.map(b=>b.company).join(', ')}. Unit price differs from the median by at least 25%.</p>}
    {request.bids.some(b=>b.response==='pending')&&<p>Based on current prices. Pending offers may change the ranking.</p>}
   </>}
  </>}
 </div>
}
