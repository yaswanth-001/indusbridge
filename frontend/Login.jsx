import React,{useState} from 'react'
import {Eye,EyeOff,ArrowRight,UserRound,KeyRound,Check,ShieldCheck,Factory,Boxes,Warehouse,Recycle,Sparkles,ArrowUpRight,LoaderCircle} from 'lucide-react'
import {roles} from './Roles.jsx'
import {demoPassword,accounts} from './session.mjs'
import factory from './factory-hero.jpg'
import './login.css'

export function Logo(){
 return <div className="logo"><svg width="35" height="32" viewBox="0 0 36 32" fill="none" stroke="currentColor" strokeWidth="3.6" aria-hidden="true"><path d="M3 27V6M33 27V6M3 8Q18 32 33 8M0 23H36M10 16V23M26 16V23"/></svg><span>IndusBridge<span className="logoDot">.</span></span></div>
}
const descriptions=[
 [Factory,'MakeMatch','Manufacturing & sourcing'],
 [Boxes,'StockExchange','Surplus inventory'],
 [Warehouse,'EquipShare','Equipment rentals'],
 [Recycle,'WasteTrade','Material recovery']
]

export default function Login({submit,busy,message,error,initial='',local=true}){
 const [user,setUser]=useState(initial)
 const [pass,setPass]=useState(initial?demoPassword:'')
 const [visible,show]=useState(false)
 const [changed,change]=useState(false)
 function fill(id){setUser(id);setPass(demoPassword);change(true)}
 function signIn(e){e.preventDefault();change(false);submit(user.trim().toLowerCase(),pass)}
 function preview(){fill('buyer');change(false);submit('buyer',demoPassword)}
 return <div className="loginPage">
  <div className="intro" style={{backgroundImage:'linear-gradient(180deg,rgba(8,24,38,.62),rgba(8,24,38,.12) 44%,rgba(8,24,38,.93) 86%), url("'+factory+'")'}}>
   <div className="introTop"><Logo/><span className="introLabel">Industrial network</span></div>
   <div className="introBottom">
    <div className="introText">
     <span className="eyebrow"><Sparkles/> Intelligent industrial sourcing</span>
     <h1>Build better.<br/>Source smarter<span>.</span></h1>
     <p>Connect manufacturing partners, unlock surplus resources and make informed procurement decisions in one industrial exchange.</p>
    </div>
    <div className="introMarkets">{descriptions.map(([Icon,title,subtitle])=><div key={title}><Icon/><div><b>{title}</b><span>{subtitle}</span></div></div>)}</div>
    <div className="introFoot"><ShieldCheck/> Sample workspace · No real transactions</div>
   </div>
  </div>
  <div className="access"><div className="accessInner">
   <div className="loginTop"><span className="modeStatus"><span className={local?'':'connected'}/>{local?'Browser demo':'Connected demo'}</span><span className="loginSupport">Sample accounts only</span></div>
   <div className="loginTitle"><h2>Welcome to IndusBridge</h2><p>Sign in to access your industrial workspace.</p></div>
   <form onSubmit={signIn}>
    <label htmlFor="user">Username</label>
    <div className="credential"><UserRound/><input id="user" autoCapitalize="none" spellCheck={false} autoComplete="username" disabled={busy} required maxLength={64} placeholder="Enter your username" value={user} onChange={e=>{setUser(e.target.value);change(true)}}/></div>
    <label htmlFor="pass">Password</label>
    <div className="credential"><KeyRound/><input id="pass" type={visible?'text':'password'} autoComplete="current-password" disabled={busy} required maxLength={100} placeholder="Enter your password" value={pass} onChange={e=>{setPass(e.target.value);change(true)}}/>
     <button type="button" aria-label={visible?'Hide password':'Show password'} onClick={()=>show(!visible)}>{visible?<EyeOff/>:<Eye/>}</button>
    </div>
    {error&&!changed&&<p role="alert" className="loginError">{error}</p>}
    <button className="primary loginSubmit" disabled={busy}>{busy?<><LoaderCircle className="spinner"/> Signing in…</>:<>Sign in <ArrowRight/></>}</button>
    {message&&<p role="status" className="loginProgress">{message}</p>}
    <button type="button" className="demoQuick" disabled={busy} onClick={preview}>Explore as demo buyer <ArrowUpRight/></button>
   </form>
   <div className="demoList">
    <div className="demoHeader"><h3>Demo credentials</h3><span><ShieldCheck/> Six roles</span></div>
    <p className="demoPassword">Shared password <code>{demoPassword}</code></p>
    <div className="accountGrid">{accounts.map(id=>{
     const [name,,Icon,description]=roles[id]
     const selected=user===id&&pass===demoPassword
     return <button type="button" key={id} title={description} disabled={busy} aria-pressed={selected} onClick={()=>fill(id)}>
      <span className="accountIcon"><Icon/></span><span><b>{name}</b><code>{id}</code></span>{selected&&<Check className="accountCheck"/>}
     </button>
    })}</div>
    <p className="disclaimer">Select a role to fill in the sign-in form. All accounts use fictional data.</p>
   </div>
   <div className="loginFooter"><span>IndusBridge</span><span>AI-powered procurement demo</span></div>
  </div></div>
 </div>
}
