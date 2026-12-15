import {NextResponse,NextRequest} from 'next/server'
import {randomBytes,createHash} from 'node:crypto'
export async function POST(req:NextRequest){
 if(req.headers.get('x-praia')!=='1'||req.headers.get('sec-fetch-site')==='cross-site')return new Response(null,{status:403})
 try{
 const {op,name,password,a,b,p,id,start,end}=await req.json()
 const auth=op==='login'||op==='register'
 const token=auth?randomBytes(32).toString('hex'):req.cookies.get('praia')?.value
 if(!token)return NextResponse.json({guest:true})
 const ip=createHash('sha256').update((req.headers.get('x-vercel-forwarded-for')||req.headers.get('x-forwarded-for')||'local').split(',')[0]+process.env.PRAIA_SECRET).digest('hex')
 const res=await fetch(process.env.SUPABASE_URL+'/rest/v1/rpc/praia_agenda',{method:'POST',cache:'no-store',headers:{apikey:process.env.SUPABASE_KEY!,'Content-Type':'application/json'},body:JSON.stringify({secret:process.env.PRAIA_SECRET,payload:{op,name,password,a,b,p,id,start,end,token,ip}})})
 if(!res.ok)throw Error()
 const data=await res.json()
 const out=NextResponse.json(data,{headers:{'Cache-Control':'no-store'}})
 if(auth&&data.name)out.cookies.set('praia',token,{httpOnly:true,secure:process.env.NODE_ENV==='production',sameSite:'lax',maxAge:7776000,path:'/'})
 if(op==='logout')out.cookies.delete('praia')
 return out
 }catch{return NextResponse.json({error:'Falha na conexão. Tente novamente.'},{status:503})}
}
