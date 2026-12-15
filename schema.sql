create schema praia;
revoke all on schema praia from public,anon,authenticated;
create table praia.users(id uuid primary key default gen_random_uuid(), username text not null, pass text not null);
create unique index unique_praia_name on praia.users(lower(username));
create table praia.sessions(token text primary key, uid uuid references praia.users, expires timestamptz default now()+interval '90 days');
create table praia.tries(ip text, at_time timestamptz default now());
create table praia.stays(id uuid primary key default gen_random_uuid(),uid uuid not null references praia.users,a date not null,b date not null,p int not null check(p between 1 and 99),created timestamptz default now(),cancelled timestamptz,check(b>a),exclude using gist(daterange(a,b,'[)') with &&) where(cancelled is null));
create function public.praia_agenda(secret text, payload jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare
 op text:=payload->>'op'; n text:=btrim(payload->>'name'); pw text:=payload->>'password'; tok text:=payload->>'token'; ipkey text:=payload->>'ip';
 u praia.users%rowtype; sid uuid; today date:=(now() at time zone 'America/Sao_Paulo')::date;
begin
 if encode(extensions.digest(secret,'sha256'),'hex') is distinct from 'SECRET_HASH' then raise exception 'denied'; end if;
 if op in ('login','register') then
  delete from praia.tries where at_time<now()-interval '10 minutes';
  if (select count(*) from praia.tries where ip=ipkey)>=15 then return '{"error":"Muitas tentativas. Aguarde 10 minutos."}'; end if;
  insert into praia.tries(ip) values(ipkey);
  if coalesce(length(n),0) not between 3 and 40 or coalesce(length(pw),0) not between 6 and 128 then return '{"error":"Use um nome de 3 a 40 caracteres e senha de 6 a 128 caracteres."}';end if;
  if op='register' then
   insert into praia.users(username,pass) values(n,extensions.crypt(encode(extensions.digest(pw,'sha256'),'hex'),extensions.gen_salt('bf',11))) on conflict do nothing returning * into u;
   if not found then return '{"error":"Esse usuário já existe. Escolha outro ou entre com sua senha."}';end if;
  else
   select * into u from praia.users where lower(username)=lower(n);
   if u.id is null or u.pass<>extensions.crypt(encode(extensions.digest(pw,'sha256'),'hex'),u.pass) then return '{"error":"Confira seu usuário e sua senha."}';end if;
  end if;
  delete from praia.sessions where expires<now();
  insert into praia.sessions(token,uid) values(encode(extensions.digest(tok,'sha256'),'hex'),u.id);
 else
  select x.* into u from praia.users x join praia.sessions s on s.uid=x.id where s.token=encode(extensions.digest(tok,'sha256'),'hex') and s.expires>now();
  if u.id is null then return '{"guest":true}';end if;
  if op='logout' then delete from praia.sessions where token=encode(extensions.digest(tok,'sha256'),'hex');return '{"guest":true}';
  elsif op='book' then
   if (payload->>'a')::date<today then return '{"error":"Escolha uma data a partir de hoje."}';end if;
   insert into praia.stays(uid,a,b,p) values(u.id,(payload->>'a')::date,(payload->>'b')::date,(payload->>'p')::int) returning id into sid;
  elsif op='cancel' then
   update praia.stays set cancelled=now() where id=(payload->>'id')::uuid and uid=u.id and cancelled is null and a>=today;
   if not found then return '{"error":"Não foi possível cancelar essa reserva."}';end if;
  end if;
 end if;
 return jsonb_build_object('name',u.username,'today',today,'saved',sid,'rows',coalesce((select jsonb_agg(jsonb_build_object('id',r.id,'name',x.username,'a',r.a,'b',r.b,'p',r.p,'mine',r.uid=u.id,'cancelled',r.cancelled is not null) order by r.a) from praia.stays r join praia.users x on x.id=r.uid where (r.cancelled is null and r.b>=today) or r.uid=u.id),'[]'::jsonb));
exception when exclusion_violation then return '{"error":"Outra pessoa já reservou essas datas. Escolha outro período."}';
when check_violation or invalid_datetime_format or datetime_field_overflow or not_null_violation or invalid_text_representation then return '{"error":"Confira os dados informados."}';
end $$;
revoke all on function public.praia_agenda(text,jsonb) from public,authenticated;
grant execute on function public.praia_agenda(text,jsonb) to anon;
