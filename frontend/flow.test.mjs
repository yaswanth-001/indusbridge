import test from 'node:test'
import assert from 'node:assert/strict'
import {compatible} from './intelligence.mjs'
import {seed,change} from './demo.mjs'
test('award once, progress in order, isolate visitors, reset',()=>{
 const initial=seed()
 let rows=change(initial,{type:'award',id:3,index:2,price:465})
 assert.equal(rows[0].winner,2)
 assert.equal(initial[0].stage,0)
 assert.throws(()=>change(rows,{type:'award',id:3,index:0}))
 assert.throws(()=>change(rows,{type:'advance',id:3,index:3}))
 for(let index=1;index<5;index++)rows=change(rows,{type:'advance',id:3,index})
 assert.equal(rows[0].stage,5)
 assert.deepEqual(change(rows,{type:'reset'}),initial)
})
test('quote must meet lead time and be unique',()=>{
 const rows=change(seed(),{type:'create',title:'Spindle',quantity:20,material:'Steel',process:'Turning',days:15})
 const bid={type:'bid',price:300,id:4,days:10}
 assert.throws(()=>change(rows,{...bid,days:16}))
 const next=change(rows,bid)
 assert.equal(next[0].bids[0].price,300)
 assert.throws(()=>change(next,bid))
})

test('a pending counter blocks awards and an accepted price invalidates an old award',()=>{
 const action={id:3,index:0,price:420}
 const pending=change(seed(),{...action,type:'counter'})
 assert.throws(()=>change(pending,{type:'award',id:3,index:1,price:520}))
 const updated=change(pending,{...action,type:'accept'})
 assert.throws(()=>change(updated,{...action,type:'award',price:485}))
 assert.equal(change(updated,{...action,type:'award'})[0].bids[0].price,420)
})
test('decline keeps original price and cannot be reversed',()=>{
 const action={id:3,index:0,price:420}
 const rows=change(change(seed(),{...action,type:'counter'}),{...action,type:'decline'})
 assert.equal(rows[0].bids[0].price,485)
 assert.throws(()=>change(rows,{...action,type:'accept'}))
})
test('supplier must match process and material, ignoring case',()=>{
 const item=seed()[0]
 assert.ok(compatible(item,'Turning, CNC machining','ss 304'))
 assert.ok(!compatible(item,'Turning','SS 304'))
 assert.ok(!compatible(item,'CNC machining','SS 304L'))
})
