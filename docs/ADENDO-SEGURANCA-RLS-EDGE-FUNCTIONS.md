# Adendo de auditoria — RLS, migrações e Edge Functions

Data: 2026-12-10  
Origem analisada: `mickaelsampaio2004-spec/Tatac-editora`  
Destino documental: `Samaritano-dev/Editora-Inteligente-Automa-o-Editorial-Humanizada`  
Escopo: leitura estática dos arquivos indicados. Nenhuma migration foi aplicada, nenhum banco foi acessado e nenhum deploy foi realizado.

## Achados adicionais

### TATAC-01 — versões de migrations repetidas

A listagem de `supabase/migrations` contém pelo menos dois pares com o mesmo prefixo de versão:

- `20261201120000_social_posts_external_removal.sql`
- `20261201120000_tatac_virtual_50_agentes.sql`
- `20261202120000_tatac_academia_leitores_beta.sql`
- `20261202120000_tatac_radar_autores_ter_qui_dom.sql`

O Supabase identifica migrations pelo prefixo de versão. Prefixos duplicados podem causar conflito de ordenação/aplicação e devem ser renumerados para versões únicas antes de qualquer `db push` ou deploy. Não renumerar automaticamente sem verificar o histórico já aplicado no projeto de origem e no projeto de destino.

**Prioridade:** bloqueador de migração.

### TATAC-02 — bypass baseado em `auth.uid() IS NULL` nas proteções de perfil

As migrations `20261129140000_tatac_security_hardening.sql` e `20261203120000_tatac_protect_beta_role_metadata.sql` usam a ausência de `auth.uid()` como sinal de Service Role, SQL Editor ou trigger confiável, permitindo que a trigger retorne sem validar mudanças de papel/cargo.

Essa condição não identifica exclusivamente Service Role: requisições anônimas também podem ter `auth.uid() = NULL`. A migration de hardening revoga privilégios diretos de `anon` em tabelas públicas, o que reduz a superfície, mas não prova que todo caminho indireto de escrita esteja fechado.

**Ação necessária:** substituir a suposição por uma verificação confiável do contexto de execução, revisar todas as triggers que criam/atualizam `profiles` (especialmente cadastro via `auth.users`) e garantir que metadados controlados pelo usuário nunca definam `role`, `suspended_from_role` ou `job_title`. Testar cadastro anônimo e atualização autenticada com metadados maliciosos em ambiente isolado.

**Prioridade:** alta, até confirmar o fluxo de cadastro e triggers.

### TATAC-03 — upload público de manuscritos e limite de corpo HTTP

Arquivo: `supabase/functions/tatac-submit-manuscript/index.ts`.

Pontos positivos:
- O bucket `manuscripts` é usado para armazenar o arquivo e o endpoint usa Service Role apenas no servidor.
- Valida consentimento, campos, extensão, MIME e assinatura inicial do arquivo.
- Limita o arquivo a 20 MB, cria token aleatório de 32 bytes para acompanhamento e persiste somente o hash.
- Usa rate limit com falha fechada quando a RPC não responde.
- O registro de submissão é compensado com remoção do arquivo se a inserção falhar.

Risco residual:
- A verificação do cabeçalho `content-length` é apenas uma barreira preliminar. Quando o cabeçalho está ausente ou não é confiável, o código chama `req.formData()` antes de verificar `file.size`; portanto, o corpo multipart pode já ter sido recebido/bufferizado antes da validação de 20 MB.

**Ação necessária:** impor limite de corpo também na camada de entrada (gateway/proxy/Worker) e, se possível, usar leitura limitada/streaming ou upload direto com URL assinada e validação server-side. Testar payload multipart excessivo sem `content-length`.

### TATAC-04 — confiança nos cabeçalhos de IP para rate limit

O endpoint de submissão e o de acompanhamento usam `cf-connecting-ip`, `x-real-ip` ou `x-forwarded-for` para compor a chave de rate limit. Se a Edge Function puder ser chamada diretamente fora do proxy confiável, cabeçalhos encaminhados podem ser controlados pelo cliente e o limite por IP pode ser contornado.

**Ação necessária:** confirmar se a função só é alcançável por um proxy confiável que sobrescreve os cabeçalhos; caso contrário, não tratar `x-forwarded-for`/ `x-real-ip` arbitrários como identidade. Complementar com limites por token/conta, WAF ou gateway.

## Controles positivos observados

- A migration de hardening revoga acesso de `anon` às tabelas públicas que não devem ser expostas e restringe EXECUTE de `public.is_staff()`.
- A policy de beta-reader limita a leitura às atribuições próprias ou administradores; a trigger `guard_beta_reader_mutable_fields` restringe as colunas alteráveis pelo leitor beta.
- O endpoint de acompanhamento valida token hexadecimal de 64 caracteres, compara hash e retorna apenas título, status e datas; não retorna e-mail, telefone, manuscrito ou notas internas.
- A Edge Function de submissão valida origem CORS permitida e não devolve o caminho privado do Storage.

## Ordem recomendada antes de migrar

1. Resolver e validar versões únicas das migrations contra o histórico real.
2. Auditar todas as triggers de `profiles` e corrigir o critério de bypass de `auth.uid() IS NULL`.
3. Definir limite efetivo de corpo HTTP antes de `formData()`.
4. Confirmar a topologia de acesso às Edge Functions e a confiança dos cabeçalhos de IP.
5. Executar testes negativos em projeto isolado: anon, autor, leitor beta, editor, admin e owner.
6. Só depois preparar allowlist de código/licenças e ambiente Supabase/Cloudflare independente.

## Limites

Os achados são estáticos e não provam exploração em produção. O documento não altera a plataforma Tatac, não copia código-fonte para o repositório público e não autoriza deploy, migração ou alteração de serviços.


### TATAC-05 — teste atual não distingue Service Role de chamada anônima

Revisão adicional de `supabase/tests/profile_role_metadata_guard.sql` e das migrations `20261129140000_tatac_security_hardening.sql` e `20261203120000_tatac_protect_beta_role_metadata.sql`:

- O teste cobre bloqueio de alteração de `job_title` por editor e permissão para admin.
- No final, ele limpa `request.jwt.claim.sub` e espera que a atualização seja aceita, chamando esse estado de “backend trusted”.
- Esse cenário demonstra somente que `auth.uid() = NULL` libera a trigger. Não demonstra que o chamador é Service Role: uma chamada anônima também pode não ter subject.
- O teste não simula explicitamente `anon`, não valida os grants efetivos do caminho de escrita indireto e não prova que nenhum RPC/trigger `SECURITY DEFINER` acessível anonimamente possa atualizar `profiles`.

**Conclusão:** o teste existente não fecha o achado TATAC-02; ele codifica a hipótese de confiança que precisa ser comprovada. Antes de alterar a trigger, mapear os caminhos reais de cadastro e automação (incluindo triggers em `auth.users` e RPCs SECURITY DEFINER), escolher um sinal de execução confiável que diferencie Service Role de anon e acrescentar testes negativos para chamadas anônimas. Não foi aplicado patch nem executada migration.
