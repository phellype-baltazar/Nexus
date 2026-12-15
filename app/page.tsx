'use client'
import {useState,useEffect,useRef} from 'react'
import {Eye,EyeOff,CalendarDays,CalendarCheck,ChevronLeft,ChevronRight,LogOut,Minus,Plus,Share2,CheckCircle2,X,UserRound,LockKeyhole} from 'lucide-react'
type Stay={start:string,end:string,id:string,name:string,a:string,b:string,p:number,mine:boolean,cancelled:boolean}
type Data={name:string,today:string,rows:Stay[],saved?:string,guest?:boolean}
const date=(d:string)=>new Date(d+'T12:00:00Z')
const fmt=(d:string)=>date(d).toLocaleDateString('pt-BR',{day:'2-digit',month:'short',year:'numeric',timeZone:'UTC'})
const nights=(a:string,b:string)=>(Date.parse(b)-Date.parse(a))/86400000
const iso=(d:Date)=>d.toISOString().slice(0,10)
function greeting(login:string){
 if(login.includes('@'))return 'Olá!'
 const first=login.trim().split(/[\s@._+\-]+/u)[0]
 if(!/^\p{L}[\p{L}\p{M}']{1,13}$/u.test(first))return 'Olá!'
 return 'Olá, '+first[0].toLocaleUpperCase('pt-BR')+first.slice(1).toLocaleLowerCase('pt-BR')+'!'
}
export default function App(){
const [data,set]=useState<Data|null>(null),[busy,B]=useState(false),[err,E]=useState(''),[reg,R]=useState(false),[show,S]=useState(false),[month,M]=useState(''),[mine,T]=useState(false),[a,A]=useState(''),[b,D]=useState(''),[p,P]=useState(1),[modal,H]=useState(''),[item,I]=useState<Stay>(),[large,L]=useState(false)
const whole=!!a&&a===b
const [start,setStart]=useState('00:00'),[end,setEnd]=useState('24:00')
const [edited,setEdited]=useState(false)
const allDay=whole&&start==='00:00'&&end==='24:00'
const invalid=whole&&end<=start
const times=Array.from({length:49},(_,i)=>String(Math.floor(i/2)).padStart(2,'0')+(i%2?':30':':00'))
const dialog=useRef<HTMLDialogElement>(null),version=useRef(0)
function reset(){A('');D('');P(1);E('');H('')}
async function send(op:string,extra:object={},quiet=false){
 const seq=++version.current
 if(!quiet){B(true);E('')}
 try{
 const res=await fetch('/api/agenda',{method:'POST',headers:{'Content-Type':'application/json','x-praia':'1'},body:JSON.stringify({op,...extra})})
 const j=await res.json()
 if(seq!==version.current)return
 if(j.error){E(j.error);if(op==='book'){H('');A('');D('')}return}
 set(j)
 if(j.guest){reset();T(false);R(false);M('');if(!['get','logout'].includes(op))E('Entre novamente.');return}
 M(m=>m||j.today.slice(0,7))
 if(op==='book'){reset();I(j.rows.find((s:Stay)=>s.id===j.saved));H('done')}
 if(op==='cancel'){reset();H('removed')}
 }catch{if(seq===version.current)E('Sem conexão. Tente novamente.')}
 finally{if(!quiet)B(false)}
}
useEffect(()=>{send('get');L(localStorage.getItem('letra')==='1')},[])
useEffect(()=>{if(!data?.name||busy)return;const t=setInterval(()=>{if(!document.hidden)send('get',{},true)},15000);return()=>clearInterval(t)},[busy,data?.name])
useEffect(()=>{if(modal)dialog.current?.showModal();else dialog.current?.close()},[modal])
const rows=data?.rows||[],today=data?.today||'',live=rows.filter(s=>!s.cancelled&&s.b>=today)
const first=date((month||'2026-12')+'-01')
function day(i:number,offset=0){return iso(new Date(Date.UTC(first.getUTCFullYear(),first.getUTCMonth()+offset,i)))}
function hours(s:Stay,d:string){return (s.a<d?'00:00':s.start)+' às '+(s.b>d?'24:00':s.end)}
function occupied(d:string){return live.filter(s=>s.a<=d&&s.b>=d)}
function overlap(x:string,y:string){return live.find(s=>s.a+s.start<y&&s.b+s.end>x)}
const clash=a&&b&&!invalid?overlap(a+start,b+end):undefined
function period(s:Stay){
 return s.a===s.b?fmt(s.a)+' · '+(s.start==='00:00'&&s.end==='24:00'?'Dia inteiro · ':'')+s.start+' às '+s.end:fmt(s.a)+' às '+s.start+' até '+fmt(s.b)+' às '+s.end
}
function pick(d:string){
 if(busy)return
 E('')
 if(a&&whole&&d>a){
   if(!edited)setStart('14:00')
   setEnd('12:00');D(d);return
 }
 if(a===d&&whole)return
 const full=occupied(d).find(x=>(x.a<d||x.start==='00:00')&&(x.b>d||x.end==='24:00'))
 if(full){I(full);H('info');return}
 setStart('00:00');setEnd('24:00');setEdited(false)
 A(d);D(d)
}
function details(x:Stay){return <><strong>{x.name}</strong><p>{period(x)}</p><p>{x.a!==x.b&&nights(x.a,x.b)+' noite(s) · '}{x.p} pessoa(s)</p></>}
const alert=err&&<p role="alert">{err}</p>
return <div className={large?'large':''}>
<header><nav><div className="brand"><img src="/favicon.svg" width="46" height="46" alt=""/>Nossa Praia</div><button className="font" aria-label="Alterar tamanho das letras" onClick={()=>{localStorage.setItem('letra',large?'0':'1');L(!large)}}>A{large?'−':'+'}</button>{data?.name&&<button disabled={busy} onClick={()=>send('logout')}><LogOut/> Sair</button>}</nav></header>
{!data?<main><p>{err||'Abrindo a agenda…'}</p>{err&&<button onClick={()=>send('get')}>Tentar novamente</button>}</main>:data.guest?
<main className="login"><section className="welcome"><div><span>CASA DA PRAIA</span><h1>Bem-vindo à <br/>Nossa Praia</h1><p>Consulte a agenda e reserve seus dias com a família.</p></div><img src="/costa.svg" alt=""/></section>
<form className="card" onSubmit={e=>{e.preventDefault();send(reg?'register':'login',Object.fromEntries(new FormData(e.currentTarget)))}}>
<h2>{reg?'Criar minha conta':'Entrar na agenda'}</h2>
<label htmlFor="user">Usuário</label><div className="field"><UserRound/><input name="name" id="user" autoComplete="username" placeholder={reg?'Ex. Maria Silva':'Seu nome de usuário'} required minLength={3} maxLength={40}/></div>
<label htmlFor="pass">Senha</label><div className="field"><LockKeyhole/><input name="password" id="pass" autoComplete={reg?'new-password':'current-password'} placeholder={reg?'Mínimo de 6 caracteres':'Digite sua senha'} type={show?'text':'password'} minLength={6} maxLength={128} required/><button type="button" aria-label={show?'Ocultar senha':'Mostrar senha'} onClick={()=>S(!show)}>{show?<EyeOff/>:<Eye/>}</button></div>
{reg&&<small>Escolha um nome que a família reconheça. Ele aparecerá nas reservas.</small>}{alert}
<button disabled={busy} className="primary">{busy?'Aguarde…':reg?'Criar conta e entrar':'Entrar'}</button>
<div className="switch">{reg?'Já tem uma conta?':'Primeira vez aqui?'}<button type="button" disabled={busy} onClick={()=>{E('');R(!reg);S(false)}}>{reg?'Entrar':'Criar minha conta'}</button></div>
</form></main>:
<main><section className="hero"><div><span>CASA DA PRAIA</span><h1>{greeting(data.name)}</h1><p>Vamos escolher suas datas?</p></div></section>
<div className="tabs"><button className={!mine?'on':''} onClick={()=>{T(false);reset()}}><CalendarDays/> Agenda</button><button className={mine?'on':''} onClick={()=>{T(true);reset()}}><CalendarCheck/> Minhas reservas</button></div>
{!mine&&<div className="grid"><section className="card cal">
<div className="between"><button aria-label="Mês anterior" disabled={month<=today.slice(0,7)} onClick={()=>M(day(1,-1).slice(0,7))}><ChevronLeft/></button><h2>{first.toLocaleDateString('pt-BR',{month:'long',year:'numeric'})}</h2><button aria-label="Próximo mês" onClick={()=>M(day(1,1).slice(0,7))}><ChevronRight/></button></div>
<p aria-live="polite">{!a?'Toque no dia que deseja reservar.':whole?'Confira os horários abaixo ou toque na data de saída para ficar mais dias.':'Confira as datas e os horários abaixo.'}</p>
<div className="days">{'Dom Seg Ter Qua Qui Sex Sáb'.split(' ').map(w=><strong key={w}>{w}</strong>)}{Array.from({length:first.getUTCDay()},(_,i)=><div key={'d'+i}/>)}{Array.from({length:date(day(0,1)).getUTCDate()},(_,i)=>{
const d=day(i+1),slots=occupied(d),s=slots[0],partial=s&&!slots.some(x=>(x.a<d||x.start==='00:00')&&(x.b>d||x.end==='24:00')),sel=d===a||d===b||a&&d>a&&d<b
return <button key={d} aria-pressed={!!sel} disabled={busy||d<today} aria-label={fmt(d)+(s?', ocupado das '+slots.map(x=>hours(x,d)).join(', '):', livre')} className={sel?'sel':partial?'part':s?s.mine?'own':'taken':d===today?'today':''} onClick={()=>pick(d)}>{i+1}{s&&<small>{partial?'◷':s.mine?'★':'×'}</small>}</button>})}</div>
<div className="legend"><small>□ Livre</small><small className="part">◷ Parcial</small><small className="taken">× Reservado</small><small className="own">★ Meu</small></div>{!modal&&alert}</section>
<section className="card book"><h2>{allDay?'Dia inteiro':whole?'Bate e volta':a?'Com pernoite':'Nova reserva'}</h2>
{a&&b?<><label className="hour"><span>Hora de entrada<small>{fmt(a)}</small></span>
<select disabled={busy} value={start} onChange={e=>{setEdited(true);setStart(e.target.value);E('')}}>{times.slice(0,-1).map(t=><option key={t}>{t}</option>)}</select></label>
<label className="hour"><span>Hora de saída<small>{fmt(b)}</small></span>
<select disabled={busy} value={end} onChange={e=>{setEnd(e.target.value);E('')}}>{times.slice(1).map(t=><option key={t}>{t}</option>)}</select></label>
{end==='24:00'&&<small className="midnight">24:00 é a meia-noite no fim do dia.</small>}
{invalid&&<p role="alert">A saída precisa ser depois da entrada.</p>}
{clash&&<p role="alert">Já existe uma reserva de {period(clash)}. Ajuste os horários ou as datas.</p>}</>:<p>Escolha um dia no calendário.</p>}
<div className="between">Pessoas <button aria-label="Menos pessoas" disabled={p===1} onClick={()=>P(p-1)}><Minus/></button><b>{p}</b><button aria-label="Mais pessoas" disabled={p===99} onClick={()=>P(p+1)}><Plus/></button></div>
<button className="primary" disabled={!b||busy||invalid||!!clash} onClick={()=>send('book',{a,b,p,start,end})}>{busy?'Aguarde…':'Confirmar reserva'}</button>{a&&<button className="clear" disabled={busy} onClick={reset}>Limpar datas</button>}</section></div>}
<section className="card list"><h2>{mine?'Minhas reservas':'Próximas estadias'}</h2>{mine&&!modal&&alert}
{(mine?rows.filter(s=>s.mine):live).map(s=><button key={s.id} onClick={()=>{I(s);H('info')}}><b>{s.name}</b> {period(s)} {s.cancelled?' · Cancelada':s.b<today?' · Encerrada':''}</button>)}
{!(mine?rows.some(s=>s.mine):live.length)&&<p>{mine?'Você ainda não fez uma reserva.':'A casa está livre. Nenhuma reserva futura.'}</p>}</section>
<dialog ref={dialog} onCancel={e=>{e.preventDefault();if(!busy)H('')}}><button className="close" disabled={busy} aria-label="Fechar" onClick={()=>H('')}><X/></button>
{modal==='removed'?<><h2>Reserva cancelada</h2><p>As datas estão livres novamente.</p></>:item&&<>{modal==='done'&&<CheckCircle2 size={44}/>}<h2>{modal==='cancel'?'Cancelar reserva?':modal==='done'?'Reserva confirmada!':item.cancelled?'Reserva cancelada':'Detalhes da reserva'}</h2>{details(item)}
{modal==='cancel'?<><button disabled={busy} className="primary danger" onClick={()=>send('cancel',{id:item.id})}>Sim, cancelar reserva</button><button className="clear" disabled={busy} onClick={()=>H('')}>Manter reserva</button></>:item.mine&&!item.cancelled&&item.a>=today&&<><a className="primary" target="_blank" rel="noopener noreferrer" href={'https://wa.me/?text='+encodeURIComponent('🏖️ Nossa Praia • Reserva de '+item.name+'\n'+period(item)+'\n'+item.p+' pessoa(s)\n'+location.origin)}><Share2/> Enviar pelo WhatsApp</a><button className="clear red" onClick={()=>H('cancel')}>Cancelar reserva</button></>}</>}{alert}</dialog></main>}</div>}
