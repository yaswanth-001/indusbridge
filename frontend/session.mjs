export const demoPassword='Bridge@2026'
export const accounts=['buyer','supplier','inventory','equipment','recycling','admin']
export function checkDemo(username,password){
 return accounts.includes(username)&&password===demoPassword?username:null
}

const endpoint='/api/demo/session'
export async function sessionCommand(command){
 const challenge=await fetch(endpoint,{cache:'no-store',signal:AbortSignal.timeout(32000)})
 if(!challenge.ok)throw Error('Connection unavailable')
 const {token}=await challenge.json()
 const result=await fetch(endpoint,{
  method:'POST',headers:{'Content-Type':'application/json','X-CSRF-TOKEN':token},
  body:JSON.stringify(command),signal:AbortSignal.timeout(32000)
 })
 if(result.status===401)return null
 if(!result.ok)throw Error('Session unavailable')
 return (await result.json()).role
}
