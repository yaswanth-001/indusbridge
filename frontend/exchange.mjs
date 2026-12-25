export const markets = {
  stock: {name:'StockExchange', title:'Surplus inventory', action:'Reserve stock', steps:['Reserved','Dispatched','Delivered']},
  equipment: {name:'EquipShare', title:'Equipment rentals', action:'Book equipment', steps:['Booked','Deposit recorded','Handed over','Returned']},
  reuse: {name:'WasteTrade', title:'Reusable by-products', action:'Request collection', steps:['Requested','Collected','Accepted']}
}

export function fixtures(){
  return [
    [6,'reuse','Clean cardboard offcuts','Pune','Dry corrugated board, segregated, baled','Vertex Precision',650,9],
    [5,'reuse','Unclassified residues','Chennai','Composition and handling documents missing','Delta Toolworks',500,0,0,false],
    [4,'equipment','CNC milling centre','Pune','3 axes, 800 mm travel, on site','Vertex Precision',1,6500,20000],
    [3,'equipment','Electric forklift','Hyderabad','2.5 tonne capacity, inspected','Axis Engineering',1,2800,8000],
    [2,'stock','Cold rolled steel','Chennai','CR4, 2 mm, dry storage','Delta Toolworks',2400,68],
    [1,'stock','Aluminium sheet','Pune','6061-T6, 3 mm, unused','Vertex Precision',900,245]
  ].map(([id,kind,title,location,details,owner,quantity,price,deposit=0,approved=true])=>
    ({id,kind,title,location,details,owner,quantity,price,deposit,approved,deals:[]}))
}

export function today(){
  return new Date(Date.now()+330*60000).toISOString().slice(0,10)
}
export function duration(start,end){
  return 1+(Date.parse(end)-Date.parse(start))/86400000
}
function check(ok,message){
  if(!ok)throw Error(message)
}
const amount=(n,max)=>Number.isInteger(n)&&n>0&&n<=max
const valid=s=>typeof s==='string'&&s.trim()&&s.length<=80

export function transact(state,a){
  const rows=structuredClone(state)
  if(a.type==='publish'){
    const {kind,title,location,details,quantity,price,deposit}=a
    check(Object.hasOwn(markets,kind)&&[title,location,details].every(valid),'Check listing details.')
    check(amount(quantity,1e6)&&amount(price,1e7)&&(deposit===0||amount(deposit,1e7)),'Check rate, quantity and deposit.')
    return [{id:rows[0].id+1,kind,title,location,details,owner:'Nova Motors',quantity:kind==='equipment'?1:quantity,
      price,deposit:kind==='equipment'?deposit:0,approved:kind!=='reuse',deals:[]},...rows]
  }
  const item=rows.find(r=>r.id===a.id)
  check(item?.approved,'Material review is required.')
  const rental=item.kind==='equipment'
  if(a.type==='reserve'){
    let units=a.quantity
    const {starts,ends}=a
    if(rental){
      units=duration(starts,ends)
      const cutoff=new Date(today())
      cutoff.setUTCFullYear(cutoff.getUTCFullYear()+2)
      check(Number.isInteger(units)&&units>0&&starts>=today()&&ends<cutoff.toISOString().slice(0,10),'Check rental dates.')
      check(item.deals.every(d=>d.cancelled||ends<d.starts||starts>d.ends),'Those dates overlap another booking.')
    }else{
      check(amount(units,item.quantity),'Quantity exceeds available stock.')
      item.quantity-=units
    }
    item.deals.push({units,starts,ends,step:0,total:units*item.price,cancelled:false})
  }else{
    const deal=item.deals[a.index]
    check(deal&&!deal.cancelled&&a.step===deal.step,'Transaction already changed.')
    if(a.type==='cancel'){
      check(!deal.step,'Only new reservations can be cancelled.')
      deal.cancelled=true
      if(!rental)item.quantity+=deal.units
    }else{
      check(a.type==='advance'&&deal.step<markets[item.kind].steps.length-1,'Invalid step.')
      if(rental&&deal.step===2){
        check(valid(a.note),'Enter a return inspection note.')
        deal.note=a.note
      }
      deal.step++
    }
  }
  return rows
}
