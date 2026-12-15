alter table praia.stays drop constraint praia_period,
 add constraint praia_period check (start_at < time '24:00' and a+start_at < b+end_at);