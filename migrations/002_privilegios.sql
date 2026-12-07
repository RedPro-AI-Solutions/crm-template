-- O role de execução não pode adulterar a trilha de auditoria (defesa extra além dos triggers).
-- No-op em ambientes sem o role (dev/teste). Troque 'crm_app' pelo nome do seu role de runtime.
do $$
begin
  if exists (select 1 from pg_roles where rolname = 'crm_app') then
    revoke update, delete, truncate on auditoria from crm_app;
  end if;
end $$;
