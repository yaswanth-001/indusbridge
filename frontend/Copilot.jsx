import React,{useEffect,useState} from 'react'
import {ArrowRight,ArrowUpRight,Bot,CheckCircle2,Clock3,FileSearch,AlertTriangle,BriefcaseBusiness,Search,SlidersHorizontal,ShieldCheck,Sparkles,TrendingUp,X,RefreshCw,FileText,ChartNoAxesCombined,SendHorizontal,Info} from 'lucide-react'
import {exchange} from './Exchange.jsx'
import {sourceSearch,quoteAnalytics,riskSignals,rfqAudit,currency,marketNames} from './copilot.mjs'
import './copilot.css'

const examples=['Rent a forklift for 3 days under ₹10,000','Buy 100 kg aluminium sheet in Pune','Quote flanged coupling under ₹250,000','Recycle 200 kg cardboard']
const names={title:'Part name',material:'Material & grade',process:'Manufacturing process',quantity:'Quantity (pcs)',days:'Maximum lead time (days)'}
const tools=[
 ['search','Sourcing assistant',Search],
 ['quotes','Quote intelligence',ChartNoAxesCombined],
 ['draft','RFQ analysis',FileSearch],
 ['risk','Risk radar',ShieldCheck]
]
function Badge({children}){return <span className="aiBadge"><Sparkles size={14}/>{children}</span>}
function Empty({children}){return <div className="aiEmpty"><Info/>{children}</div>}

function Sourcing({items,listings,loading,failed,openResult}){
 const [query,setQuery]=useState('')
 const [turns,setTurns]=useState([])
 const [intent,setIntent]=useState(null)
 const last=turns.at(-1)
 function run(value){
  if(!value.trim())return
  const result=sourceSearch(value,items,listings,intent)
  setIntent(result.intent)
  setTurns(history=>[...history,{query:value,...result}].slice(-5))
  setQuery('')
 }
 const filters=intent?[
  intent.kind&&marketNames[intent.kind],intent.city,intent.quantity&&intent.quantity+' '+(intent.unit||'units'),
  intent.days&&intent.days+' days',intent.budget&&'Budget '+currency(intent.budget),
  intent.sort==='cost'?'Lowest cost':intent.sort==='fast'?'Fastest':null,
  intent.dates?.length&&intent.dates.join(' to ')
 ].filter(Boolean):[]
 return <div className="aiCard sourcing">
  <div className="aiCardHead"><div><h2>Find the right industrial partner</h2><p>Search your live demo catalog with a natural-language requirement.</p></div>
  <button className="aiQuiet" aria-label="Clear conversation" title="Clear conversation" onClick={()=>{setIntent(null);setTurns([]);setQuery('')}}><RefreshCw/> Clear</button></div>
  {failed&&<Empty>Marketplace records could not be loaded. Manufacturing requests are still available; results are incomplete.</Empty>}
  {loading&&<p role="status">Loading marketplace records…</p>}
  {!turns.length?<div className="aiWelcome">
    <div className="aiBot"><Bot size={25}/></div><div><h3>What are you sourcing today?</h3><p>Try a material, manufacturing request, rental or reusable by-product. Then refine by city, quantity, budget or lead time.</p></div>
    <div className="aiExamples">{examples.map(x=><button key={x} type="button" disabled={loading} onClick={()=>run(x)}>{x}<ArrowUpRight/></button>)}</div>
  </div>:<div className="aiTurns" aria-live="polite">
   {turns.map((turn,i)=><div className="aiTurn" key={i}>
     <div className="aiUser">{turn.query}</div>
     <div className="aiReply"><Bot/><div><b>IndusBridge Copilot</b><p>{turn.message}</p>
      {turn.excluded?.length>0&&turn.results.length>0&&<small>Excluded: {turn.excluded.join(' · ')}</small>}
      {(i===turns.length-1)&&turn.results.map(result=><div key={result.kind+result.id} className="aiResult">
       <div className="aiResultTop"><span className="aiChip">{marketNames[result.kind]}</span><span>{result.matched.length?Math.round(result.relevance*100)+'% text relevance':'Market match'}</span></div>
       <h3>{result.title}</h3><p>{result.detail}</p><p>{result.explanation}</p>
       {result.matched.length>0&&<small>Matched: {result.matched.join(', ')}</small>}
       <div className="aiResultAction"><strong>{result.total===null?'Request quote':currency(result.total)}</strong><button type="button" onClick={()=>openResult(result.kind,result.id)}>Open record <ArrowRight/></button></div>
      </div>)}</div>
     </div>
    </div>)}
  </div>}
  <div className="aiFilters">{filters.map(f=><span key={String(f)}>{f}</span>)}</div>
  {last&&<div className="aiExamples aiRefine">{['Cheapest','Any city','Any budget','In Pune'].map(x=><button key={x} disabled={loading} type="button" onClick={()=>run(x)}>{x}</button>)}</div>}
  <form className="aiComposer" onSubmit={e=>{e.preventDefault();run(query)}}>
   <input aria-label="Ask sourcing assistant" placeholder={turns.length?'Refine, e.g. “under ₹20,000”':'Describe your industrial sourcing need…'} value={query} maxLength={350} onChange={e=>setQuery(e.target.value)}/>
   <button type="submit" className="primary" disabled={!query.trim()||loading} aria-label="Send sourcing query"><SendHorizontal/></button>
  </form>
  <p className="aiNote">Text similarity is not a probability. Prices use current sample records; rental deposits are separate. No orders are placed by the assistant.</p>
 </div>
}

function QuotesLab({items,suppliers,openResult}){
 const requests=items.filter(r=>!r.stage)
 const [selected,setSelected]=useState(requests[0]?.id)
 const [daily,setDaily]=useState('0')
 const [budget,setBudget]=useState('')
 const r=requests.find(x=>x.id===selected)||requests[0]
 if(!r)return <div className="aiCard"><h2>Quote intelligence</h2><Empty>No open manufacturing requests to compare.</Empty></div>
 const a=quoteAnalytics(r,suppliers,daily,budget)
 const maxTotal=Math.max(...a.eligible.map(q=>q.total),1)
 const maxDays=Math.max(...a.eligible.map(q=>q.days),1)
 const labels=[['Best adjusted cost',a.best],['Lowest order total',a.cheapest],['Fastest delivery',a.fastest]]
 return <div className="aiCard quoteLab">
  <div className="aiCardHead"><div><h2>Procurement decision lab</h2><p>Compare real session quotes with budget and time-cost constraints.</p></div><Badge>Explainable ranking</Badge></div>
  <div className="aiControls">
   <label>Manufacturing request<select value={r.id} onChange={e=>setSelected(+e.target.value)}>{requests.map(x=><option key={x.id} value={x.id}>{x.title} · {x.quantity} pcs</option>)}</select></label>
   <label>Order budget (₹)<input type="number" min="0" max="1000000000000" value={budget} placeholder="No limit" onChange={e=>setBudget(e.target.value)}/></label>
   <label>Cost of waiting / day (₹)<input type="number" min="0" max="1000000000" value={daily} onChange={e=>setDaily(e.target.value)}/></label>
  </div>
  <div className="aiQuoteCards">{labels.map(([label,q])=><div key={label}><small>{label}</small><b>{q?.company||'No eligible quote'}</b>{q&&<><strong>{currency(label==='Best adjusted cost'?q.adjusted:q.total)}</strong><span>{q.days} days · {label==='Best adjusted cost'?'Including time cost':'Order total'}</span></>}</div>)}</div>
  {a.pending&&<Empty>At least one counteroffer is pending. Current prices may change; awarding remains blocked by the order workflow.</Empty>}
  <div className="aiChart">
   <h3>Cost and lead-time comparison</h3>
   {a.eligible.length?a.eligible.map(q=><div className="aiChartRow" key={q.company}>
    <b>{q.company}</b><div><span>Total {currency(q.total)}</span><div className="aiTrack"><i style={{width:100*q.total/maxTotal+'%'}}/></div></div>
    <div><span>{q.days} days</span><div className="aiTrack aiTime"><i style={{width:100*q.days/maxDays+'%'}}/></div></div>
    {q.unusual&&<span className="aiWarn">Price review</span>}
   </div>):<Empty>No current quote meets this budget and lead time.</Empty>}
  </div>
  <div className="aiExplain">
   <h3>Evidence & capability check</h3>
   <div>{a.quoteCount} current quote{a.quoteCount===1?'':'s'} · {a.evidence}</div>
   {a.median!==null&&<div>Median unit price: <b>{currency(a.median)}</b>{a.priceSpread!==null?' · Spread '+currency(a.priceSpread):''}</div>}
   <div>Qualified on listed material/process: <b>{a.shortlisted.join(', ')||'None in directory'}</b>. Production capacity is not verified.</div>
   {a.best&&a.cheapest&&a.fastest&&<div>{a.fastest.company} is {a.cheapest.days-a.fastest.days} day(s) faster than the least-expensive option at a {currency(a.fastest.total-a.cheapest.total)} difference.</div>}
   {a.negotiation.length>0&&<div><b>Negotiation benchmark:</b> The lowest eligible current quote is {currency(a.negotiation[0].target)} per piece. {a.negotiation.map(q=>q.company+' could match it for a potential order reduction of '+currency(q.difference)).join('; ')}. Benchmark only; do not assume the supplier will accept.</div>}
   {a.unusual.length>0&&<div className="aiWarn">Review {a.unusual.map(x=>x.company).join(', ')} — ≥25% from median; not proof of misconduct.</div>}
  </div>
  <button className="aiOutline" onClick={()=>openResult('make',r.id)}>Review request and negotiate <ArrowRight/></button>
 </div>
}

function DraftLab({createDraft}){
 const [value,setValue]=useState('500 SS 304 flanged couplings, CNC machining, 30 days')
 const [report,setReport]=useState(null)
 return <div className="aiCard">
  <div className="aiCardHead"><div><h2>Convert requirements into a structured RFQ</h2><p>Extract fields from pasted specifications and flag incomplete or ambiguous details.</p></div><Badge>Local NLP</Badge></div>
  <label className="aiTextLabel">Requirement text<textarea rows={6} maxLength={3000} value={value} onChange={e=>{setValue(e.target.value);setReport(null)}} placeholder="Part: mounting bracket, aluminium, CNC machining, 120 pieces, 14 days"/></label>
  <button className="primary" disabled={!value.trim()} onClick={()=>setReport(rfqAudit(value))}><FileSearch/> Analyze requirement</button>
  {report&&<>
   <div className="aiCompletion"><b>{report.complete}/5 fields extracted</b><div className="aiTrack"><i style={{width:report.complete*20+'%'}}/></div></div>
   <div className="aiExtract">{Object.entries(report.fields).map(([k,v])=><div key={k}><small>{names[k]}</small><b>{v||'Needs review'}</b>{v?<CheckCircle2/>:<AlertTriangle/>}</div>)}</div>
   {report.problems.map(x=><p className="aiWarn" key={x}>{x}</p>)}
   {report.missing.length>0&&<Empty>Missing or ambiguous: {report.missing.map(x=>names[x]).join(', ')}.</Empty>}
   {report.notes.map(x=><p key={x} className="aiNote">{x}</p>)}
   <button className="aiOutline" disabled={report.problems.length>0} onClick={()=>createDraft(report.fields)}>Review and create RFQ <ArrowRight/></button>
  </>}
 </div>
}
function RiskRadar({items,listings,suppliers,loading,failed,openResult}){
 const risks=riskSignals(items,listings,suppliers),high=risks.filter(r=>r.level==='high')
 return <div className="aiCard">
  <div className="aiCardHead"><div><h2>Operational risk radar</h2><p>Review explainable procurement and material-hold signals from current data.</p></div><Badge>Evidence-based</Badge></div>
  {loading&&<p role="status">Checking exchange records…</p>}
  {failed&&<Empty>Exchange records unavailable. The risk radar currently covers manufacturing only.</Empty>}
  <div className="aiQuoteCards"><div><small>Priority review</small><strong className="aiWarn">{high.length}</strong></div><div><small>Advisory signals</small><strong>{risks.length-high.length}</strong></div><div><small>Open RFQs</small><strong>{items.filter(x=>!x.stage).length}</strong></div></div>
  {!risks.length&&!loading&&<Empty>No current signals detected. This does not guarantee supplier reliability or compliance.</Empty>}
  {risks.map((risk,i)=><div className="aiRisk" key={risk.kind+risk.id+'-'+i}>
    <span className={'aiRiskIcon '+risk.level}><AlertTriangle/></span><div><small>{marketNames[risk.kind]} · {risk.level==='high'?'Priority review':'Advisory'}</small><h3>{risk.title}</h3><p>{risk.reason}</p><p><b>Next step:</b> {risk.action}</p></div>
    {openResult&&<button type="button" aria-label={'Open '+risk.title} onClick={()=>openResult(risk.kind,risk.id)}><ArrowRight/></button>}
   </div>)}
  <p className="aiNote">Signals are deterministic checks, not forecasts, fraud determinations, or material approvals.</p>
 </div>
}

export default function Copilot({actor,items,suppliers,local,close,openResult,createDraft}){
 const buyer=actor==='buyer'
 const [tab,setTab]=useState(buyer?'search':'risk')
 const [listings,setListings]=useState([])
 const canReadExchanges=buyer||actor==='admin'
 const [loading,setLoading]=useState(canReadExchanges)
 const [failed,setFailed]=useState(false)
 useEffect(()=>{
  if(!canReadExchanges)return
  let active=true
  exchange(local).then(rows=>{if(active){if(!Array.isArray(rows))throw Error('Invalid catalog');setListings(rows)}}).catch(()=>active&&setFailed(true)).finally(()=>active&&setLoading(false))
  return ()=>{active=false}
 },[local,canReadExchanges])
 return <main className="aiWorkspace">
  <div className="aiHeader"><div><Badge>IndusBridge intelligence</Badge><h1>AI Procurement Copilot</h1><p>Intelligent sourcing, quote evaluation and procurement checks.</p></div><button className="aiOutline" onClick={close}><X/> Back to workspace</button></div>
  <div className="aiTabs" aria-label="Intelligence tools">
    {tools.filter(([key])=>buyer||key==='risk'||(key==='quotes'&&actor==='supplier')).map(([key,label,Icon])=><button key={key} aria-pressed={key===tab} onClick={()=>setTab(key)}><Icon/>{label}</button>)}
  </div>
  <div className="aiGrid"><div>
   {tab==='search'&&<Sourcing items={items} listings={listings} loading={loading} failed={failed} openResult={openResult}/>}
   {tab==='quotes'&&<QuotesLab items={items} suppliers={suppliers} openResult={openResult}/>}
   {tab==='draft'&&<DraftLab createDraft={createDraft}/>}
   {tab==='risk'&&<RiskRadar items={items} listings={listings} suppliers={suppliers} loading={loading} failed={failed} openResult={buyer?openResult:null}/>}
  </div><aside className="aiSide">
   <div className="aiCard"><h3><Bot/> How it works</h3><p>TF-IDF retrieval ranks actual catalog descriptions. A lightweight local NLP parser extracts budget, location, quantity and time constraints. Quote analysis uses current prices and lead times.</p><div className="aiEngine"><span/> Local engine · no API key needed</div></div>
   <div className="aiCard"><h3><ShieldCheck/> Decision controls</h3><p>Recommendations are read-only. Transactions, counteroffers and material approvals stay in the authorized workspace. Always verify specifications and supplier capacity.</p></div>
   <div className="aiCard"><h3><TrendingUp/> Current session</h3><p><b>{items.filter(r=>!r.stage).length}</b> open requests</p>{canReadExchanges&&<p><b>{loading?'…':failed?'Unavailable':listings.length}</b> exchange listings</p>}<p>{local?'Browser demo · simulated data':'Connected demo · session data'}</p></div>
  </aside></div>
  <footer>Local decision support · Sample companies and transactions · No real purchases</footer>
 </main>
}
