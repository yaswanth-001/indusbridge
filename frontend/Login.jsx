import React,{useState} from 'react'
import {Eye,EyeOff,ArrowRight,UserRound,KeyRound,Check} from 'lucide-react'
import {roles} from './Roles.jsx'
import {demoPassword,accounts} from './session.mjs'
import './login.css'

export function Logo(){
 return <div className="logo"><svg width="35" height="32" viewBox="0 0 36 32" fill="none" stroke="#ff814d" strokeWidth="3.6" aria-hidden="true"><path d="M3 27V6M33 27V6M3 8Q18 32 33 8M0 23H36M10 16V23M26 16V23"/></svg>IndusBridge</div>
}

function Coupling(){
 const ring=(radius,i)=>[radius*Math.cos(i*Math.PI/4),radius*Math.sin(i*Math.PI/4)]
 return <svg className="blueprint" viewBox="0 0 520 350" aria-hidden="true">
  <defs>
   <linearGradient id="steel"><stop stopColor="#234d69"/><stop offset=".37" stopColor="#5084a1"/><stop offset=".72" stopColor="#23516f"/><stop offset="1" stopColor="#173b56"/></linearGradient>
   <pattern id="grid" width="26" height="26" patternUnits="userSpaceOnUse"><path d="M26 0H0V26" stroke="#87bbd5" opacity=".17" fill="none"/></pattern>
  </defs>
  <rect width="520" height="350" fill="url(#grid)"/>
  <g transform="translate(257 205) rotate(-26)" stroke="#b2d6e6" strokeWidth="1.35">
   <ellipse cy="32" rx="153" ry="92" fill="#173851"/>
   <path d="M-153 0v32a153 92 0 0 0 306 0V0" fill="url(#steel)"/>
   <ellipse rx="153" ry="92" fill="#224c67"/>
   <ellipse rx="141" ry="84" fill="none" stroke="#87b9d0"/>
   <g transform="scale(1 .6)">{Array.from({length:8},(_,i)=>{
    const [x,y]=ring(118,i+.5)
    return <circle key={i} cx={x} cy={y} r="12" fill="#102940" strokeWidth="2"/>
   })}</g>
   <path d="M-82 -82V0a82 49 0 0 0 164 0V-82" fill="url(#steel)"/>
   <ellipse cy="-82" rx="82" ry="49" fill="#396882"/>
   <ellipse cy="-82" rx="51" ry="30" fill="#122d44" stroke="#ff9763" strokeWidth="3"/>
   <path d="M-51 -82a51 30 0 0 0 102 0" stroke="#ffb18c" fill="none"/>
   <path d="M0 -164V133M-198 0H198" strokeDasharray="10 5 2 5" opacity=".65"/>
   <g stroke="#ff9867" fill="none"><path d="M-153 47v96M153 47v96M-153 133H153M-158 138l10 -10M148 138l10 -10"/></g>
  </g>
  <g stroke="#ff9867" fill="none"><path d="M264 116l85 -66h91M147 226l-50 52H18"/><circle cx="264" cy="116" r="3"/><circle cx="147" cy="226" r="3"/></g>
  <g fill="#c6e1ef" fontFamily="monospace" fontSize="12"><text x="352" y="42">SS 304</text><text x="18" y="270">FLANGE</text></g>
 </svg>
}

export default function Login({submit,busy,message,error,initial=''}){
 const [user,setUser]=useState(initial)
 const [pass,setPass]=useState(initial?demoPassword:'')
 const [visible,show]=useState(false)
 const [changed,change]=useState(false)
 function fill(id){setUser(id);setPass(demoPassword);change(true)}
 return <div className="loginPage">
  <div className="intro">
   <Logo/>
   <div className="introText">
    <div className="eyebrow">Industrial exchange</div>
    <h1>From first quote<br/>to final delivery<span>.</span></h1>
    <p>Source parts, trade surplus stock, rent equipment and find a second use for materials.</p>
   </div>
   <Coupling/>
   <div className="figureCaption">FIG. 01 &nbsp; / &nbsp; FLANGED COUPLING</div>
  </div>
  <div className="access"><div className="accessInner">
   <div className="eyebrow">Demo workspace</div>
   <h2>Sign in to IndusBridge</h2>
   <p>Choose a sample account below to fill in both fields.</p>
   <form onSubmit={e=>{e.preventDefault();change(false);submit(user.trim().toLowerCase(),pass)}}>
    <label htmlFor="user">Username</label>
    <div className="credential"><UserRound/><input id="user" autoCapitalize="none" autoComplete="username" disabled={busy} required maxLength={64} placeholder="Enter username" value={user} onChange={e=>{setUser(e.target.value);change(true)}}/></div>
    <label htmlFor="pass">Password</label>
    <div className="credential"><KeyRound/><input id="pass" type={visible?'text':'password'} autoComplete="current-password" disabled={busy} required maxLength={100} placeholder="Enter password" value={pass} onChange={e=>{setPass(e.target.value);change(true)}}/>
     <button type="button" aria-label={visible?'Hide password':'Show password'} onClick={()=>show(!visible)}>{visible?<EyeOff/>:<Eye/>}</button>
    </div>
    {error&&!changed&&<p role="alert">{error}</p>}
    <button className="primary" disabled={busy}>{busy?'Signing in…':'Sign in'} <ArrowRight/></button>
    {message&&<p role="status">{message}</p>}
   </form>
   <div className="demoList">
    <h3>Demo credentials</h3>
    <p>Shared password <code>{demoPassword}</code></p>
    <div className="accountGrid">{accounts.map(id=>{
     const [name,,Icon,description]=roles[id]
     const selected=user===id&&pass===demoPassword
     return <button type="button" key={id} title={description} disabled={busy} aria-pressed={selected} onClick={()=>fill(id)}>
      <Icon/><span><b>{name}</b><code>{id}</code></span>{selected&&<Check/>}
     </button>
    })}</div>
    <p className="disclaimer">Public demo accounts. Use sample data only.</p>
   </div>
  </div></div>
 </div>
}
