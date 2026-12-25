import test from 'node:test'
import assert from 'node:assert/strict'
import {fixtures,transact,today} from './exchange.mjs'

test('partial reservation and single cancellation restore the exact stock',()=>{
  const action={type:'reserve',id:2,quantity:300}
  const rows=transact(fixtures(),action)
  const stock=rows.find(x=>x.id===2)
  assert.equal(stock.quantity,2100)
  assert.equal(stock.deals[0].total,20400)
  assert.throws(()=>transact(rows,{...action,quantity:2101}))
  const cancel={type:'cancel',id:2,index:0,step:0}
  const restored=transact(rows,cancel)
  assert.equal(restored.find(x=>x.id===2).quantity,2400)
  assert.throws(()=>transact(restored,cancel))
})
test('rental dates are inclusive and occupied until cancellation',()=>{
  const action={type:'reserve',id:4,starts:today(),ends:today()}
  const rows=transact(fixtures(),action)
  assert.equal(rows.find(x=>x.id===4).deals[0].total,6500)
  assert.throws(()=>transact(rows,action))
  const restored=transact(rows,{type:'cancel',id:4,index:0,step:0})
  assert.doesNotThrow(()=>transact(restored,action))
})
test('handover, return notes and stale updates',()=>{
  const action={type:'advance',id:3,index:0,step:0}
  let rows=transact(fixtures(),{id:3,type:'reserve',starts:today(),ends:today()})
  rows=transact(rows,action)
  assert.throws(()=>transact(rows,action))
  rows=transact(rows,{...action,step:1})
  assert.throws(()=>transact(rows,{...action,step:2}))
  rows=transact(rows,{...action,step:2,note:'Inspection complete'})
  assert.equal(rows.find(x=>x.id===3).deals[0].step,3)
})
test('all user-submitted by-products are held, including approval spoofing',()=>{
  const rows=transact(fixtures(),{type:'publish',kind:'reuse',title:'Unknown',location:'Pune',details:'Sample',deposit:0,price:10,quantity:100,approved:true})
  assert.equal(rows[0].approved,false)
  for(const id of [5,rows[0].id])assert.throws(()=>transact(rows,{type:'reserve',id,quantity:1}))
  assert.doesNotThrow(()=>transact(rows,{type:'reserve',id:6,quantity:1}))
})
