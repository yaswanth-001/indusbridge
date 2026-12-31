const aliases = [
 [/\b(?:stainless steel|ss)\s*[- ]?304\b/g,'ss304'],
 [/\baluminum\b/g,'aluminium'],[/\blathe\b/g,'turning'],
 [/\b(?:lift truck|fork lift)\b/g,'forklift'],[/\b(?:cardboard|corrugated board)\b/g,'cardboard'],
 [/\ben[ -]?8\b/g,'en8'],[/\b(?:cnc machining|computer numerical control)\b/g,'cnc']
]
function normalize(text){
 return aliases.reduce((s,[pattern,replacement])=>s.replace(pattern,replacement),text.toLowerCase()).trim()
}
export function matches(text,query){
 const haystack=normalize(text)
 return normalize(query).split(/\s+/).every(word=>haystack.includes(word))
}
export function compatible(request,process,material){
 const includes=(list,value)=>list.split(',').some(x=>normalize(x)===normalize(value))
 return includes(process,request.process)&&includes(material,request.material)
}
export function shortlist(request,suppliers){
 return suppliers.filter(([, ,process,material])=>compatible(request,process,material))
}

// A small nearest-neighbour model. Fit inverse document frequencies once on labelled examples.
const examples={
 make:['manufacture custom parts supplier quote production machining cnc turning','fabricate components order flanges shaft coupling sleeve request quotation'],
 stock:['buy surplus steel aluminium sheet metal inventory stock material','purchase raw materials sheets plates coils warehouse surplus'],
 equipment:['rent forklift crane machinery equipment hire booking rental','lease cnc milling machine equipment for days booking'],
 reuse:['recycle scrap cardboard offcuts waste byproducts reuse','sell residues leftover waste recycling collection packaging']
}
const tokens=s=>normalize(s).match(/[a-z0-9]+/g)?.filter(t=>!['for','a','the','i','to','need'].includes(t))||[]
const corpus=Object.entries(examples).flatMap(([kind,lines])=>lines.map(line=>({kind,words:tokens(line)})))
const idf=new Map(corpus.flatMap(x=>x.words).map(w=>[w,Math.log((1+corpus.length)/(1+corpus.filter(x=>x.words.includes(w)).length))+1]))
function vector(words){
 const v=new Map()
 for(const w of words)if(idf.has(w))v.set(w,(v.get(w)||0)+idf.get(w))
 const length=Math.hypot(...v.values())
 return new Map([...v].map(([w,n])=>[w,n/length]))
}
const model=corpus.map(x=>({...x,v:vector(x.words)}))
export function suggestMarket(query){
 const q=vector(tokens(query))
 if(!q.size)return null
 const ranked=model.map(({kind,v})=>{
  const terms=[...q.keys()].filter(w=>v.has(w))
  return {kind,terms,score:terms.reduce((n,w)=>n+v.get(w)*q.get(w),0)}
 }).sort((a,b)=>b.score-a.score)
 const best=ranked[0]
 return best.score-ranked.find(x=>x.kind!==best.kind).score<0.035?null:best
}

export function extract(text){
 const s=normalize(text)
 const materialPatterns=[
  [/\bss304\b/,'SS 304'],[/\b(?:ss|stainless steel)\s*[- ]?304l\b/,'SS 304L'],
  [/\b(?:ss|stainless steel)\s*[- ]?316l\b/,'SS 316L'],[/\b(?:ss|stainless steel)\s*[- ]?316\b/,'SS 316'],
  [/\ben8(?: steel)?\b/,'EN8 steel'],[/\bbronze\b/,'Bronze'],
  [/\baluminium(?:\s+6061(?:[- ]t6)?)?\b/,'Aluminium'],[/\b(?:mild steel|ms steel)\b/,'Mild steel'],
  [/\bcopper\b/,'Copper'],[/\bbrass\b/,'Brass'],[/\btitanium\b/,'Titanium']
 ]
 const processPatterns=[
  [/\bcnc\b/,'CNC machining'],[/\bturning\b/,'Turning'],[/\bmilling\b/,'Milling'],
  [/\blaser cutting\b/,'Laser cutting'],[/\bwelding\b/,'Welding'],[/\bgrinding\b/,'Grinding'],
  [/\bcasting\b/,'Casting'],[/\bforging\b/,'Forging'],[/\binjection moulding\b|\binjection molding\b/,'Injection moulding']
 ]
 const material=materialPatterns.filter(([pattern])=>pattern.test(s))
 const process=processPatterns.filter(([pattern])=>pattern.test(s))
 const title=text.match(/(?:^|\n|;)\s*(?:part(?: name)?|title)\s*:\s*([^\n;,]+)/i)?.[1]||s.match(/\b(?:flanged coupling|drive shaft|bearing sleeve|mounting bracket|bracket|gear|bushing|housing|flange|plate|fastener|valve body)s?\b/)?.[0]
 const qty=s.match(/\b(\d[\d,]*)\s*(?:pcs|pieces|units)\b/)||s.match(/\b(?:qty|quantity)\s*[:=]\s*(\d[\d,]*)\b/)||s.match(/^(?:qty[: ]+)?(\d[\d,]*)\s+(?=ss304|en8|bronze|aluminium|flanged|drive|bearing|bracket|gear|bushing)/)
 const lead=s.match(/\b(\d+)\s*days?\b/)||s.match(/\b(?:lead time|delivery)\s*[:=]\s*(\d+)\b/)
 return {title:title?.trim().slice(0,80)||'',material:material.length===1?material[0][1]:'',
 process:process.length===1?process[0][1]:'',quantity:qty?.[1].replaceAll(',','')||'',days:lead?.[1]||''}
}

export function compare(request,dayCost,budget){
 const {quantity,bids}=request
 const prices=bids.map(b=>b.price).sort((a,b)=>a-b)
 const median=(prices[Math.floor((prices.length-1)/2)]+prices[Math.floor(prices.length/2)])/2
 return bids.map(b=>{
  const total=b.price*quantity
  return {...b,total,adjusted:total+b.days*dayCost,unusual:bids.length>=3&&Math.abs(b.price-median)/median>=0.25}
 }).filter(b=>budget==null||budget===''||b.total<=Number(budget)).sort((a,b)=>a.adjusted-b.adjusted||a.total-b.total||a.days-b.days)
}
