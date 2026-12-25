import test from 'node:test'
import assert from 'node:assert/strict'
import {seed} from './demo.mjs'
import {compare,extract,matches,shortlist,suggestMarket} from './intelligence.mjs'

test('market routing and unknown requests',()=>{
 for(const [phrase,key] of [['rent a forklift','equipment'],['recycle cardboard','reuse'],['buy steel','stock'],['custom shaft quote','make']])
  assert.equal(suggestMarket(phrase)?.kind,key)
 assert.equal(suggestMarket('hello'),null)
})
test('draft fields and ambiguous materials',()=>{
 assert.deepEqual(extract('500 stainless steel 304 flanged couplings, CNC machining, 30 days'),{
  quantity:'500',material:'SS 304',title:'flanged couplings',process:'CNC machining',days:'30'
 })
 assert.equal(extract('SS304 or bronze').material,'')
})
test('synonym search preserves exact capability constraints',()=>{
 assert.ok(matches('Aluminium sheet Pune','pune aluminum'))
 assert.equal(shortlist({material:'stainless steel 304',process:'lathe'},[['a','b','Turning','SS 304'],['x','y','Turning','SS 304L']]).length,1)
})
test('rank price vs lead time without changing original offer indices',()=>{
 const r=seed()[0]
 assert.equal(compare(r,0)[0].company,'Axis Engineering')
 assert.equal(compare(r,5000)[0].company,'Delta Toolworks')
 assert.equal(compare(r,5000,245000)[0].company,'Vertex Precision')
 assert.equal(compare(r,0,500).length,0)
 assert.equal(r.bids[0].company,'Vertex Precision')
 r.bids[0].price=1200
 assert.ok(compare(r,0).at(-1).unusual)
})
