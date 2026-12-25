import React, {useState} from 'react'
import {ArrowRight, BadgeCheck, Clock3, Printer} from 'lucide-react'
import {stages} from './demo.mjs'
import './quotes.css'

const money = value => '₹' + value.toLocaleString('en-IN')

export function Quotes({request, buyer, busy, act, open, switchRole}) {
  const [sort, setSort] = useState('price')
  const [editing, edit] = useState(null)
  const {bids, quantity} = request
  const pending = bids.some(b => b.response === 'pending')
  const cheapest = Math.min(...bids.map(b => b.price))
  const fastest = Math.min(...bids.map(b => b.days))
  const ordered = bids.map((bid, index) => ({bid, index})).sort((a, b) => a.bid[sort] - b.bid[sort])
  return <>
    <div className="compare">
      <span>Prices in INR · {quantity.toLocaleString('en-IN')} pieces</span>
      <select aria-label="Sort quotes" value={sort} onChange={e => setSort(e.target.value)}>
        <option value="price">Lowest total first</option>
        <option value="days">Fastest first</option>
      </select>
    </div>
    {pending && buyer && <div className="notice">Resolve the pending counteroffers before awarding this request.
      <button onClick={switchRole}>Sign in as supplier <ArrowRight/></button>
    </div>}
    {ordered.map(({bid, index}) => {
      const {company, price, days, counter, response} = bid
      return <div className="quote" key={company}>
        <div className="terms">
          <div><strong>{company}</strong>
            <div className="badges">
              {price === cheapest && bids.length > 1 && <em><BadgeCheck/>Lowest total</em>}
              {days === fastest && bids.length > 1 && <em><Clock3/>Fastest</em>}
            </div>
          </div>
          <div><small>Per piece</small>{money(price)}</div>
          <div><small>Lead time</small>{days} days</div>
          <div><small>Total</small><strong>{money(price * quantity)}</strong></div>
        </div>
        {response === 'accepted' && <p className="done">Agreed at {money(price)} per piece. You saved {money((bid.previousPrice-price)*quantity)} on this quote.</p>}
        {response === 'declined' && <p>Counteroffer of {money(counter)} declined. Original price stands.</p>}
        {response === 'pending' && <div className="notice"><div>Buyer proposed <b>{money(counter)} per piece</b> · {money(counter*quantity)} total</div>
          {!buyer && <div className="actions">
            <button disabled={busy} onClick={() => act('decline',{index,price:counter})}>Decline</button>
            <button disabled={busy} className="solid" onClick={() => act('accept',{index,price:counter})}>Accept for {company}</button>
          </div>}
        </div>}
        {buyer && response !== 'pending' && <div className="actions">
          {!counter && price>1 && <button onClick={() => edit(editing === index ? null : index)}>{editing === index?'Cancel':'Counteroffer'}</button>}
          <button disabled={busy || pending} className="solid" onClick={() => open(index+1)}>Award <ArrowRight/></button>
        </div>}
        {buyer && editing===index && !counter && <form className="offer" onSubmit={async e=>{
          e.preventDefault()
          const price=Number(new FormData(e.currentTarget).get('price'))
          await act('counter',{index,price})
          edit(null)
        }}>
          <label>Proposed price per piece (₹)<input autoFocus required type="number" name="price" min="1" max={price-1}/></label>
          <button className="primary" disabled={busy}>Send offer</button>
        </form>}
      </div>
    })}
    {!buyer && !pending && <button onClick={switchRole}>Sign in as buyer <ArrowRight/></button>}
  </>
}

export function PurchaseOrder({request}) {
  const {id,bids,winner,title,material,process,quantity,stage} = request
  const bid=bids[winner]
  return <>
    <button className="printButton" onClick={()=>window.print()}><Printer/>Print order / Save PDF</button>
    <div className="printOrder">
      <small>IndusBridge · Sample order · No payment due</small>
      <h1>Purchase order PO-{1045+id}</h1>
      <p>Buyer: Nova Motors · Supplier: {bid.company}</p>
      <p>Request RFQ-{1045+id} · {stages[stage]}</p>
      <h2>{title}</h2>
      <p>{material} · {process}</p>
      <p>{quantity} pieces × {money(bid.price)} per piece · {bid.days} days</p>
      <h2>Order subtotal {money(quantity * bid.price)}</h2>
      <p>Illustrative prices exclude tax and freight. This demo creates no contractual obligation.</p>
    </div>
  </>
}
