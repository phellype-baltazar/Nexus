alter table praia.stays
 add column start_at time not null default '14:00',
 add column end_at time not null default '12:00',
 drop constraint stays_check,
 drop constraint stays_daterange_excl,
 add constraint praia_period check ((b>a and start_at='14:00' and end_at='12:00') or (a=b and end_at>start_at)),
 add constraint praia_no_overlap exclude using gist(tsrange(a+start_at,b+end_at,'[)') with &&) where(cancelled is null);
do $migration$
declare src text:=pg_get_functiondef('public.praia_agenda(text,jsonb)'::regprocedure);
begin
 src:=replace(src,'stays(uid,a,b,p) values','stays(uid,a,b,p,start_at,end_at) values');
 src:=replace(src,$old$(payload->>'p')::int) returning$old$,$new$(payload->>'p')::int,coalesce((payload->>'start')::time,'14:00'::time),coalesce((payload->>'end')::time,'12:00'::time)) returning$new$);
 src:=replace(src,$old$'p',r.p,'mine'$old$,$new$'p',r.p,'start',to_char(r.start_at,'HH24:MI'),'end',to_char(r.end_at,'HH24:MI'),'mine'$new$);
 src:=replace(src,'order by r.a)','order by r.a,r.start_at)');
 src:=replace(src,'Outra pessoa já reservou essas datas. Escolha outro período.','Este horário já está reservado. Escolha outro período.');
 if position('start_at,end_at' in src)=0 or position('r.end_at' in src)=0 or position('coalesce((payload' in src)=0 then raise exception 'unexpected function'; end if;
 execute src;
end $migration$;
