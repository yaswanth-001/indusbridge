export const stages=['Open','Awarded','In production','Quality check','Dispatched','Delivered']
export function seed(){
 return [
 {id:3,title:'Flanged coupling',material:'SS 304',process:'CNC machining',quantity:500,days:30,bids:[{company:'Vertex Precision',price:485,days:18},{company:'Delta Toolworks',price:520,days:12},{company:'Axis Engineering',price:465,days:24}]},
 {id:2,title:'Bearing sleeve',material:'Bronze',process:'Turning',quantity:320,days:18,bids:[{company:'Delta Toolworks',price:290,days:12}]},
 {id:1,title:'Drive shaft',material:'EN8 steel',process:'Turning',quantity:80,days:21,bids:[]}
 ].map(x=>({...x,stage:0,winner:-1}))
}
export function change(items,a){
 const rows=structuredClone(items), r=rows.find(i=>i.id===a.id)
 if(a.type==='reset')return seed()
 if(a.type==='create'&&a.title&&a.material&&a.process&&a.quantity>0&&a.quantity<=1e6&&a.days>0&&a.days<=365)
 return [{id:rows[0].id+1,title:a.title,process:a.process,material:a.material,quantity:a.quantity,days:a.days,stage:0,winner:-1,bids:[]},...rows]
 if(a.type==='bid'&&!r.stage&&a.price>0&&a.price<=1e7&&a.days>0&&a.days<=r.days&&!r.bids.some(b=>b.company==='Forge Works'))
 r.bids.push({company:'Forge Works',price:a.price,days:a.days})
 else if(a.type==='counter'&&!r.stage&&r.bids[a.index]&&!r.bids[a.index].counter&&Number.isInteger(a.price)&&a.price>0&&a.price<r.bids[a.index].price){
  Object.assign(r.bids[a.index],{counter:a.price,response:'pending'})
 }
 else if(['accept','decline'].includes(a.type)&&!r.stage&&r.bids[a.index]?.response==='pending'&&r.bids[a.index].counter===a.price){
  const bid=r.bids[a.index]
  bid.previousPrice=bid.price
  if(a.type==='accept')bid.price=bid.counter
  bid.response=a.type==='accept'?'accepted':'declined'
 }
 else if(a.type==='award'&&!r.stage&&r.bids[a.index]&&r.bids[a.index].price===a.price&&!r.bids.some(b=>b.response==='pending')){r.winner=a.index;r.stage=1}
 else if(a.type==='advance'&&r.stage>0&&r.stage<5&&a.index===r.stage) r.stage++
 else throw Error('Invalid action')
 return rows
}
