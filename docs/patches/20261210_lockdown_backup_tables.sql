-- PROPOSTA DE MITIGAÇÃO — NÃO EXECUTAR AUTOMATICAMENTE.
-- Projeto observado: Supabase "tatac-editora".
-- Evidência read-only: as 10 tabelas abaixo estavam com RLS desativada
-- e privilégios diretos de anon/authenticated para SELECT/INSERT/UPDATE/
-- DELETE/TRUNCATE. Nenhuma linha dessas tabelas foi consultada.
--
-- Antes de aplicar:
-- 1. Confirmar que são snapshots de backup e que nenhuma aplicação precisa
--    de acesso direto com anon/authenticated.
-- 2. Fazer/confirmar backup administrativo.
-- 3. Aplicar em janela controlada e validar as chamadas legítimas.
--
-- A intenção é manter o acesso administrativo por service_role/postgres,
-- remover o acesso da API pública e ativar RLS sem criar policies públicas.

begin;

revoke all privileges on table
  public.virtual_agents_backup_20261208,
  public.virtual_autopilot_jobs_backup_20261208,
  public.virtual_agent_ai_assignments_backup_20261208,
  public.virtual_shift_groups_backup_20261208,
  public.virtual_ops_windows_backup_20261208,
  public.virtual_tasks_backup_20261208,
  public.tatac_journal_pautas_backup_20261208,
  public.tatac_journal_articles_backup_20261208,
  public.tatac_journal_revision_requests_backup_20261208,
  public.tatac_cron_jobs_backup_20261208
from anon, authenticated;

alter table public.virtual_agents_backup_20261208 enable row level security;
alter table public.virtual_autopilot_jobs_backup_20261208 enable row level security;
alter table public.virtual_agent_ai_assignments_backup_20261208 enable row level security;
alter table public.virtual_shift_groups_backup_20261208 enable row level security;
alter table public.virtual_ops_windows_backup_20261208 enable row level security;
alter table public.virtual_tasks_backup_20261208 enable row level security;
alter table public.tatac_journal_pautas_backup_20261208 enable row level security;
alter table public.tatac_journal_articles_backup_20261208 enable row level security;
alter table public.tatac_journal_revision_requests_backup_20261208 enable row level security;
alter table public.tatac_cron_jobs_backup_20261208 enable row level security;

commit;

-- Verificação pós-aplicação (esperado: false em todas as colunas anon_* e auth_*):
-- select c.relname,
--   c.relrowsecurity,
--   has_table_privilege('anon', c.oid, 'SELECT') as anon_select,
--   has_table_privilege('anon', c.oid, 'INSERT') as anon_insert,
--   has_table_privilege('anon', c.oid, 'UPDATE') as anon_update,
--   has_table_privilege('anon', c.oid, 'DELETE') as anon_delete,
--   has_table_privilege('anon', c.oid, 'TRUNCATE') as anon_truncate,
--   has_table_privilege('authenticated', c.oid, 'SELECT') as auth_select,
--   has_table_privilege('authenticated', c.oid, 'INSERT') as auth_insert,
--   has_table_privilege('authenticated', c.oid, 'UPDATE') as auth_update,
--   has_table_privilege('authenticated', c.oid, 'DELETE') as auth_delete,
--   has_table_privilege('authenticated', c.oid, 'TRUNCATE') as auth_truncate
-- from pg_class c join pg_namespace n on n.oid = c.relnamespace
-- where n.nspname = 'public' and c.relname like '%backup_20261208';
