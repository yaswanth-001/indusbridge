import {suggestMarket,shortlist,compare,extract} from './intelligence.mjs'
import {today} from './exchange.mjs'

const cities=['Pune','Chennai','Hyderabad','Bengaluru','Mumbai','Delhi','Kolkata','Ahmedabad','Coimbatore','Vijayawada','Surat','Nagpur','Noida','Gurugram']
const aliases=[
 [/\bstainless steel\s*[- ]?304\b|\bss\s*[- ]?304\b/g,'ss304'],
 [/\ben[ -]?8\b/g,'en8'],[/\baluminum\b/g,'aluminium'],
 [/\blift trucks?\b|\bfork lifts?\b/g,'forklift'],
 [/\bcorrugated (board|paper)\b/g,'cardboard'],
 [/\bcnc machining\b|\bcomputer numerical control\b/g,'cnc'],
 [/\blathe\b/g,'turning'],[/\bbangalore\b/g,'bengaluru'],
 [/\bsteel sheets?\b/g,'steel sheet'],[/\bflanges?\b/g,'flanged coupling'],
 [/\bshafts\b/g,'shaft'],[/\bsleeves\b/g,'sleeve'],
 [/\b(?:scrap|waste|offcuts|leftovers)\b/g,'offcuts']
]
const normalize=s=>aliases.reduce((out,[pattern,word])=>out.replace(pattern,word),String(s??'').toLowerCase())
const stop=new Set('i we me us our my a an the need want looking search find show suggest recommend please for in at from of to is are with and or buy purchase procure order rent hire lease book recycle sell manufacture make supplier suppliers quote quotes quotation stock equipment inventory material materials cheapest cheaper lowest best compare options fast fastest urgent budget price under below upto up maximum max less than within only around available need days day kg kilograms tonnes ton tons rupees rs inr per piece pieces pcs units quantity qty cost total k lakh lakhs l'.split(' '))
const words=s=>(normalize(s).match(/[a-z][a-z0-9-]*|\d+(?:\.\d+)?/g)||[]).filter(w=>!stop.has(w)&&!cities.some(c=>c.toLowerCase()===w))
const unique=arr=>[...new Set(arr)]
const numeric=(value,unit='')=>{
 const n=Number(String(value).replaceAll(',',''))*({k:1e3,l:1e5,lakh:1e5,lakhs:1e5}[unit]||1)
 return Number.isFinite(n)&&n>0?n:null
}
function marketIntent(text){
 const s=normalize(text)
 // Explicit verbs outrank the classifier, but ambiguous purchase language stays open.
 if (/\b(rent|rental|lease|hire|book)\b/.test(s))return 'equipment'
 if (/\b(recycle|reuse|recycling|offcuts|residue|residues|cardboard)\b/.test(s))return 'reuse'
 if (/\b(manufacture|fabricate|rfq|quote|quotation|custom|machining|turning)\b/.test(s))return 'make'
 if (/\b(stock|inventory|surplus|raw material|sheet|coil|plate)\b/.test(s))return 'stock'
 if (/\b(forklift|milling centre|crane|machine rental)\b/.test(s))return 'equipment'
 return null
}
function parse(text,catalogCities){
 const s=normalize(text)
 const allCities=unique([...cities,...catalogCities])
 const city=allCities.find(c=>c&&new RegExp('(?:^|[^a-z0-9])'+normalize(c).replace(/[.*+?^$\u007b\u007d()|[\]\\]/g,'\\$&')+'(?:$|[^a-z0-9])').test(s))
 const budgets=[...s.matchAll(/(?:budget(?:\s+of)?\s*(?::|=)?|under|below|up to|upto|at most|less than|within|maximum|max)\s*(?:₹|rs\.?|inr)?\s*(\d[\d,]*(?:\.\d+)?)\s*(k\b|lakhs?\b|l\b)?(?![\d,])/gi)]
 const budget=budgets.find(b=>!/^\s*(?:days?|kg|kilograms?|tons?|tonnes?|pieces?|pcs|units?)\b/.test(s.slice(b.index+b[0].length)))
 const money=s.match(/(?:₹|rs\.?\s*|inr\s*)(\d[\d,]*(?:\.\d+)?)\s*(k\b|lakhs?\b|l\b)?/i)
 const cap=budget||money
 const qty=s.match(/\b(\d[\d,]*(?:\.\d+)?)\s*(kg|kilograms?|tonnes?|tons?|pcs|pieces?|units?)\b/)
 const days=s.match(/\b(\d+)\s*days?\b/)
 const quantity=qty?(numeric(qty[1])??0)*(/^ton/.test(qty[2])?1000:1):null
 const unit=qty?(/^kg|^kilogram|^ton/.test(qty[2])?'kg':'pcs'):null
 const date=s.match(/\b(20\d{2}-\d{2}-\d{2})\b/g)||[]
 const sort=/\b(fastest|urgent|earliest)\b/.test(s)?'fast':/\b(cheapest|cheaper|lowest|least expensive)\b/.test(s)?'cost':null
 const kind=marketIntent(s)
 let stripped=s.replaceAll(/\b20\d{2}-\d{2}-\d{2}\b/g,'')
 for(const m of [cap,qty,days])if(m)stripped=stripped.replace(m[0],' ')
 stripped=stripped.replace(/₹/g,' ')
 let terms=words(stripped).filter(w=>!allCities.some(c=>normalize(c).split(' ').includes(w)))
 // Intent words used as a market selector cannot accidentally become a product match.
 terms=terms.filter(w=>!['rental','recycling','offcuts','fabricate','rfq','quotation','raw','surplus','centre','availability','including','expensive','earliest','cheaper','any','location','city','clear','filters','same','instead','actually'].includes(w))
 return {kind,terms:unique(terms),budget:cap?(numeric(cap[1],cap[2])??0):null,city:city||null,quantity,unit,days:days?(numeric(days[1])??0):null,sort,dates:date}
}

function dateValid(day){
 return /^\d{4}-\d{2}-\d{2}$/.test(day)&&!Number.isNaN(Date.parse(day))&&new Date(day).toISOString().slice(0,10)===day
}
function plusDays(date,days){return new Date(Date.parse(date)+(days-1)*86400000).toISOString().slice(0,10)}
function rentalWindow(intent,now){
 const dates=intent.dates
 if(dates.length>2||dates.some(d=>!dateValid(d)))return null
 const starts=dates[0]||now
 const ends=dates[1]||plusDays(starts,intent.days||1)
 const days=(Date.parse(ends)-Date.parse(starts))/86400000+1
 if(starts<now||days<1||days>730||!Number.isInteger(days))return null
 if(dates.length===2&&intent.days&&days!==intent.days)return null
 const cutoff=new Date(now);cutoff.setUTCFullYear(cutoff.getUTCFullYear()+2)
 if(ends>=cutoff.toISOString().slice(0,10))return null
 return {starts,ends,days,estimated:dates.length===0}
}

export const marketNames={make:'MakeMatch',stock:'StockExchange',equipment:'EquipShare',reuse:'WasteTrade'}
export const currency=n=>new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:2}).format(n)

// TF-IDF is fitted against the current session catalog. A title token has triple weight.
// Relevance is a cosine similarity, not a probability or an LLM confidence score.
function retrieval(docs,query){
 const tokenize=doc=>[...words(doc.title),...words(doc.title),...words(doc.title),...words(doc.details)]
 const sets=docs.map(tokenize)
 const idf=w=>Math.log((sets.length+1)/(sets.filter(t=>t.includes(w)).length+1))+1
 const vector=t=>new Map(unique(t).map(w=>[w,(1+Math.log(t.filter(x=>x===w).length))*idf(w)]))
 const q=vector(query),qNorm=Math.hypot(...q.values())
 return docs.map((doc,i)=>{
  const v=vector(sets[i]),matched=[...q.keys()].filter(w=>v.has(w))
  const denom=qNorm*Math.hypot(...v.values())
  const relevance=denom?matched.reduce((s,w)=>s+q.get(w)*v.get(w),0)/denom:0
  return {...doc,relevance,matched}
 })
}

export function sourceSearch(text,requests,rows,previous=null,now=today()){
 const trimmed=String(text??'').trim().slice(0,350)
 if(!trimmed)return {intent:null,results:[],message:'Describe a part, material or machine to start.'}
 const p=parse(trimmed,rows.map(r=>r.location))
 const clear=/^(?:clear|reset)(?: all)?(?: filters)?[.!]?$/i.test(trimmed)
 if(clear)return {intent:null,results:[],message:'Filters cleared. Enter a new sourcing request.'}
 const refinement=previous&&p.terms.length===0&&(!p.kind||p.kind===previous.kind)&&Boolean(p.city||p.quantity!==null||p.days!==null||p.budget!==null||p.sort||p.dates.length||/\bany (?:city|location|budget)\b/i.test(trimmed))
 const intent=refinement?{...previous,...Object.fromEntries(Object.entries(p).filter(([k,v])=>k!=='terms'&&v!=null&&(!Array.isArray(v)||v.length)))}:p
 if(refinement&&/\bany (?:city|location)\b/i.test(trimmed))intent.city=null
 if(refinement&&/\bany budget\b/i.test(trimmed))intent.budget=null
 if(!intent.kind&&intent.unit==='kg')intent.kind='stock'
 if(!intent.kind&&intent.unit==='pcs')intent.kind='make'
 if(!intent.kind&&!intent.terms.length)return {intent:null,results:[],message:'Try “rent forklift”, “buy aluminium sheet”, or “quote flanged coupling”.'}
 if(/\b(?:ignore|password|secret|delete|override|hack|approve|award|pay|transfer funds|book it|reserve it)\b/i.test(trimmed))return {intent:previous,results:[],message:'I only search and compare catalog records. Use the normal workspace controls for actions.'}
 if(intent.terms.some(t=>['not','without','except','exclude','excluding','avoid','non'].includes(t)))return {intent,results:[],message:'I cannot safely interpret exclusions yet. Please describe what you do want.'}
 if(intent.unit==='pcs'&&intent.kind&&intent.kind!=='make'||intent.unit==='kg'&&['make','equipment'].includes(intent.kind))return {intent,results:[],message:'The quantity unit does not match this market. Use pieces for manufacturing, kg for materials, or days for rentals.'}
 if(intent.budget!==null&&intent.budget<=0)return {intent,results:[],message:'Enter a budget greater than zero.'}
 if(intent.quantity!==null&&(intent.quantity<=0||!Number.isInteger(intent.quantity)||intent.quantity>1e6))return {intent,results:[],message:'Use a whole quantity from 1 to 1,000,000 units.'}
 if(intent.days!==null&&(intent.days<=0||!Number.isInteger(intent.days)||intent.days>730))return {intent,results:[],message:'Use a valid duration or lead time from 1 to 730 days.'}
 if(!intent.kind&&!intent.terms.length)return {intent,results:[],message:'Which material, machine or part are you looking for?'}
 const docs=[
  ...requests.filter(r=>!r.stage).map(r=>({kind:'make',id:r.id,title:r.title,details:[r.material,r.process].join(' '),row:r})),
  ...rows.map(r=>({kind:r.kind,id:r.id,title:r.title,details:[r.details,r.owner,r.location].join(' '),row:r}))
 ]
 const ranked=retrieval(docs,intent.terms)
 const blocked={hold:0,stock:0,budget:0,location:0,dates:0,spec:0,quote:0}
 const options=[]
 for(const d of ranked){
  if(intent.kind&&d.kind!==intent.kind)continue
  // Require every descriptive token to match. Never silently substitute a different grade or model.
  if(intent.terms.length&&d.matched.length!==intent.terms.length)continue
  const r=d.row
  if(d.kind==='make'){
   if(intent.quantity&&r.quantity!==intent.quantity){blocked.spec++;continue}
   // Existing manufacturing RFQs have no verified supplier location in the quote record.
   if(intent.city){blocked.location++;continue}
   const quotes=compare(r,0,intent.budget).filter(b=>b.days<=r.days&&(!intent.days||b.days<=intent.days))
   const quote=(intent.sort==='fast'?quotes.slice().sort((a,b)=>a.days-b.days||a.total-b.total):quotes)[0]
   if(!quote&&(intent.budget||intent.days)){blocked.quote++;continue}
   options.push({...d,total:quote?.total??null,eta:quote?.days??null,detail:r.quantity+' pcs · '+r.material+' · '+r.process,explanation:quote?'Current quote from '+quote.company+(quote.response==='pending'?' (counter pending)':''):'No quote yet; open this RFQ to review.'})
  }else{
   if(!r.approved){blocked.hold++;continue}
   if(intent.city&&normalize(r.location)!==normalize(intent.city)){blocked.location++;continue}
   let units=intent.quantity||1,window=null
   if(d.kind==='equipment'){
    window=rentalWindow(intent,now)
    if(!window||r.deals.some(b=>!b.cancelled&&b.starts<=window.ends&&b.ends>=window.starts)){blocked.dates++;continue}
    units=window.days
   }else if(r.quantity<units){blocked.stock++;continue}
   const total=units*r.price
   if(intent.budget&&total>intent.budget){blocked.budget++;continue}
   options.push({...d,total,eta:null,detail:d.kind==='equipment'?units+' day'+(units===1?'':'s')+' · '+window.starts+' to '+window.ends+(window.estimated?' (assumed from today)':'')+', deposit '+currency(r.deposit):units+' kg · '+r.quantity+' kg available',explanation:r.owner+' · '+r.location+' · '+currency(r.price)+(d.kind==='equipment'?'/day':'/kg')})
  }
 }
 const sorted=options.sort((a,b)=>{
  if(intent.sort==='cost')return (a.total??Infinity)-(b.total??Infinity)||b.relevance-a.relevance
  if(intent.sort==='fast')return (a.eta??Infinity)-(b.eta??Infinity)||b.relevance-a.relevance
  return b.relevance-a.relevance||(a.total??Infinity)-(b.total??Infinity)
 })
 const reasons=Object.entries(blocked).filter(([,n])=>n).map(([k,n])=>n+' '+({hold:'on material hold',stock:'with insufficient stock',budget:'over budget',location:'outside or missing city',dates:'with unavailable dates',spec:'with mismatched RFQ quantity',quote:'without quotes meeting constraints'}[k]))
 const route=suggestMarket(trimmed)
 return {intent,results:sorted.slice(0,8),message:sorted.length?sorted.length+' matching '+(sorted.length===1?'record':'records')+'. Review specifications and confirm in the workspace.':'No catalog records meet all of those requirements.'+(reasons.length?' Excluded '+reasons.join('; ')+'.':' Try a known part, material, or machine.'),route:route?.kind||null,excluded:reasons}
}

export function quoteAnalytics(request,suppliers,dayCost=0,budget=''){
 const raw=compare(request,Math.max(0,Number(dayCost)||0),budget)
 const eligible=raw.filter(q=>q.days<=request.days)
 const cheapest=[...eligible].sort((a,b)=>a.total-b.total)[0]||null
 const fastest=[...eligible].sort((a,b)=>a.days-b.days||a.total-b.total)[0]||null
 const best=eligible[0]||null
 const all=compare(request,0,'')
 const prices=all.map(q=>q.price).sort((a,b)=>a-b)
 const median=prices.length?(prices[Math.floor((prices.length-1)/2)]+prices[Math.floor(prices.length/2)])/2:null
 const pending=request.bids.some(b=>b.response==='pending')
 return {best,cheapest,fastest,median,eligible,shortlisted:shortlist(request,suppliers).map(s=>s[0]),unusual:all.filter(q=>q.unusual),pending,quoteCount:prices.length,priceSpread:prices.length>1?prices.at(-1)-prices[0]:null,
  negotiation:prices.length>=2&&!pending&&cheapest?eligible.filter(q=>q.price>cheapest.price).map(q=>({company:q.company,target:cheapest.price,difference:(q.price-cheapest.price)*request.quantity})):[],
  evidence:prices.length>=3?'Three or more current quotes':prices.length?'Limited current quote sample':'No market evidence'}
}

export function riskSignals(requests,rows,suppliers){
 const findings=[]
 const add=(level,kind,id,title,reason,action)=>findings.push({level,kind,id,title,reason,action})
 for(const r of requests.filter(x=>!x.stage)){
  const q=quoteAnalytics(r,suppliers)
  if(!q.shortlisted.length)add('high','make',r.id,r.title,'No directory supplier matches both material and process.','Check specifications and supplier capability.')
  if(!q.quoteCount)add('high','make',r.id,r.title,'No quotes received for '+r.quantity+' pieces.','Request more quotes; no price estimate is available.')
  else if(q.quoteCount===1)add('review','make',r.id,r.title,'Only one current quote; limited competition.','Compare against additional qualified suppliers.')
  if(q.pending)add('review','make',r.id,r.title,'A negotiation is pending.','Wait for a response before awarding.')
  if(q.fastest&&q.fastest.days>=r.days*.8)add('review','make',r.id,r.title,'Fastest current lead time leaves 20% or less schedule buffer.','Verify schedule and transport separately.')
  if(q.unusual.length)add('review','make',r.id,r.title,q.unusual.map(x=>x.company).join(', ')+' deviates from median price by at least 25%.','Review scope and specification; do not assume fraud.')
  if(q.quoteCount&&!q.best)add('high','make',r.id,r.title,'No quote meets the requested lead time.','Request a revised delivery schedule.')
 }
 for(const r of rows){
  if(!r.approved)add('high',r.kind,r.id,r.title,'Material is on hold; no transfer permitted.','Require authorized material review.')
  else if(r.kind!=='equipment'&&r.quantity===0)add('review',r.kind,r.id,r.title,'No available quantity remaining.','Check new stock or reservation status.')
 }
 return findings.sort((a,b)=>(a.level==='high'?0:1)-(b.level==='high'?0:1)||a.title.localeCompare(b.title))
}

export function rfqAudit(text){
 const fields=extract(String(text??'').slice(0,3000))
 const missing=Object.entries(fields).filter(([,v])=>!v).map(([k])=>k)
 const problems=[]
 if(fields.quantity&&(!Number.isInteger(+fields.quantity)||+fields.quantity<1||+fields.quantity>1e6))problems.push('Quantity must be between 1 and 1,000,000 pieces.')
 if(fields.days&&(!Number.isInteger(+fields.days)||+fields.days<1||+fields.days>365))problems.push('Lead time must be between 1 and 365 days.')
 return {fields,missing,problems,complete:5-missing.length,notes:['Verify tolerances, drawings and quality requirements with the supplier.','Ambiguous material or process is left blank.']}
}
export function listingAudit(row,now=today()){
 if(!row.approved)return ['Blocked: no recommendation to transfer. Classification, handling documentation and recipient eligibility require authorized review.']
 const notes=[]
 if(row.kind==='equipment'){
  const until=plusDays(now,30),booked=new Set()
  for(const deal of row.deals.filter(d=>!d.cancelled&&d.starts<=until&&d.ends>=now)){
   let day=deal.starts<now?now:deal.starts
   for(let i=0;i<30&&day<=deal.ends&&day<=until;i++,day=plusDays(day,2))booked.add(day)
  }
  notes.push(booked.size+' of the next 30 calendar days reserved ('+Math.round(booked.size/30*100)+'% booking utilization).')
  let first=now
  while(booked.has(first)&&first<=until)first=plusDays(first,2)
  notes.push(first>until?'No free date in the 30-day window.':'First unreserved day in this window: '+first+'. Check your full rental window before booking.')
  notes.push('Deposit '+currency(row.deposit)+' is separate from rental charges. Verify inspection and capacity.')
 }else{
  const active=row.deals.filter(d=>!d.cancelled).reduce((total,d)=>total+d.units,0)
  notes.push(row.quantity+' kg available · '+active+' kg committed in this session.')
  const delivered=row.deals.filter(d=>!d.cancelled&&d.step===2).reduce((total,d)=>total+d.units,0)
  if(delivered>0)notes.push(delivered+' kg '+(row.kind==='reuse'?'accepted for reuse':'confirmed delivered')+' in this simulated workspace.')
  if(active+row.quantity>0)notes.push(Math.round(100*active/(active+row.quantity))+'% of the recorded quantity is committed.')
  if(row.quantity===0)notes.push('No stock available. A new reservation will be rejected.')
  if(row.kind==='reuse')notes.push('Only this pre-reviewed sample is transferable. No real material approval is inferred.')
 }
 return notes
}
