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


### TATAC-06 — classificação de dados embutidos e configuração de produção

Nova leitura estática dos arquivos centrais da origem:

- `wrangler.jsonc` contém URL e chave Supabase anon publicável da instalação original. Não foi encontrada chave `service_role` nesse arquivo; ainda assim, URL/chave e CSP não devem ser reaproveitadas na versão independente. O destino deve usar configuração própria e validar RLS antes de conectar.
- `supabase/functions/tatac-admin-reset/index.ts` contém UUID fixo da conta administrativa. Substituir por configuração protegida/identificação server-side antes de copiar a função.
- `supabase/functions/tatac-virtual-agent/index.ts` contém associações fixas de telefones e UUIDs de proprietários; `supabase/functions/tatac-whatsapp-ai/index.ts` também mantém uma allowlist de telefones. Tratar como dados pessoais e mover para configuração/roles protegidas, sem copiar os valores.
- `worker/index.js` contém integração ZapFluxo configurada por secrets de ambiente, sem valores de segredo identificados na leitura estática; mantém caminhos de autenticação e tratamento de telefone que precisam de revisão antes de reutilização.
- `supabase/functions/tatac-canva-mcp/index.ts` registra prefixos de cabeçalhos de autorização/chave interna em erro de autenticação. Remover qualquer fragmento de credencial dos logs.
- `package.json` declara somente `@sentry/cloudflare` como dependência direta. A árvore de origem não contém arquivo `LICENSE` na raiz; a licença dos componentes próprios ainda precisa ser definida pelo titular antes da publicação.

**Resultado da varredura limitada:** não foram identificados padrões de tokens de provedores ou service-role literal nos arquivos centrais inspecionados. Isso não equivale a uma varredura integral do histórico Git, secrets de Cloudflare/Supabase ou artefatos externos.

Nenhum desses arquivos funcionais foi copiado para o repositório destino.


### TATAC-07 — rastreamento dos caminhos conhecidos de escrita em profiles

A investigação foi aprofundada para evitar classificar o bypass como exploração confirmada sem evidência:

- A migration `20261129140000_tatac_security_hardening.sql` revoga privilégios de `anon` nas tabelas públicas, exceto uma lista explícita de catálogo e cadastro público; `profiles` não está nessa lista.
- A busca estática por operações de escrita em `profiles` encontrou dois caminhos em Edge Functions: `tatac-team-access` e `tatac-team-invite`. Ambos validam a sessão com `auth.getUser()`, consultam o papel do solicitante e exigem `admin` ou `owner` antes de usar Service Role para alterar/criar perfis.
- Não foi encontrado, na varredura estática realizada, RPC público ou outra Edge Function anônima que escreva diretamente em `profiles`.

**Reclassificação:** não há evidência estática suficiente para afirmar que um usuário anônimo consegue explorar o bypass hoje; o que está comprovado é que a trigger confia em `auth.uid() IS NULL` e que o teste atual não distingue anon de contexto administrativo. O achado permanece como **lacuna de verificação/defesa em profundidade**, não como exploração confirmada.

Para fechar: adicionar teste explícito como role `anon` verificando ausência de privilégio de escrita em `profiles`, testar os caminhos de Edge Function com sessão inválida e válida, e confirmar grants/RPCs no projeto Supabase isolado. Não foi executada migration nem chamada ao banco de produção.


### TATAC-08 — limite de corpo ausente em múltiplas Edge Functions

Varredura estática dos handlers `supabase/functions/*/index.ts` encontrou `req.json()` sem limite explícito de bytes antes do parse em:
- `tatac-academy-evaluate`
- `tatac-admin-reset`
- `tatac-commerce`
- `tatac-google-docs`
- `tatac-google-oauth`
- `tatac-hub-ai`
- `tatac-hub-proactive`
- `tatac-team-access`
- `tatac-team-invite`
- `tatac-track-submission`

A maioria exige sessão autenticada, mas autenticação não limita o tamanho de um corpo enviado por uma conta válida. Os endpoints de tracking e reset também são públicos por desenho; no reset, o JSON é parseado antes do rate limit. O comércio parseia o JSON antes de aplicar os limites por ação.

**Ação necessária:** introduzir helper compartilhado que verifica Content-Length como rejeição antecipada e lê o stream com limite real antes de JSON.parse. Definir limites específicos por função (não aplicar um limite único a uploads/documentos); para multipart de manuscrito, usar streaming ou upload assinado com validação server-side antes de materializar o arquivo. Nos endpoints públicos, aplicar rate limit e tamanho máximo antes de trabalho pesado.

Não foi alterado código funcional nem executado endpoint de produção.


### TATAC-09 — divergência entre Edge Functions implantadas e GitHub main

A listagem read-only do projeto Supabase ativo `tatac-editora` revelou 20 Edge Functions implantadas. Dezessete estão com `verify_jwt=false` e três com `verify_jwt=true`. Isso não significa, por si só, que as 17 estejam abertas: várias implementam autenticação própria por sessão, segredo de webhook/autopilot, OAuth state ou token público de uso limitado.

Foi feita comparação do conteúdo implantado com `main` do repositório GitHub para as 20 funções:
- apenas 2 conteúdos coincidem exatamente (`tatac-meta-check` e `tatac-canva-mcp`);
- 15 conteúdos implantados diferem do arquivo correspondente em `main`;
- 3 funções implantadas não têm arquivo correspondente em `main`: `tatac-whatsapp-admin`, `tatac-tool-gateway` e `clever-handler`.

A diferença é material, não apenas de configuração: os códigos implantados de `tatac-track-submission`, `tatac-admin-reset`, `tatac-commerce`, `tatac-google-oauth`, `tatac-google-docs`, `tatac-hub-ai`, `tatac-hub-proactive` e `tatac-academy-evaluate` contêm parsers limitados por bytes/stream que não aparecem na cópia correspondente de `main`. Outros handlers implantados também têm alterações de tamanho e fluxo.

**Consequência:** a auditoria anterior de arquivos do GitHub descreve a cópia versionada em `main`, não necessariamente o código em produção. Não se deve copiar `main` para o repositório independente nem aplicar os achados como se fossem todos vulnerabilidades ativas antes de recuperar e comparar o código implantado.

**Plano:** recuperar todas as versões implantadas; gerar diffs por função; preservar autenticação, webhooks, OAuth state, rate limits e limites de corpo já presentes em produção; corrigir apenas o que estiver ausente ou vulnerável; depois higienizar segredos/identificadores e incluir no destino. Nenhum deploy ou alteração do projeto Supabase foi feito.

### Correção de escopo do TATAC-08

O achado TATAC-08 refere-se especificamente aos arquivos do repositório GitHub `main`. A leitura do projeto implantado confirmou que várias funções já possuem limites de corpo que não aparecem na cópia versionada. Portanto, TATAC-08 é também um caso de **drift de código**, e não deve ser reportado como vulnerabilidade confirmada em produção sem comparar cada handler implantado.


### TATAC-10 — exposição confirmada de dez tabelas de backup no projeto ativo

Verificação read-only no projeto Supabase `tatac-editora` confirmou, para as dez tabelas `*_backup_20261208` listadas no patch:
- RLS desativada e `FORCE ROW LEVEL SECURITY` desativado;
- schema `public` com `USAGE` para `anon` e `authenticated`;
- privilégios diretos de `SELECT`, `INSERT`, `UPDATE`, `DELETE` e `TRUNCATE` concedidos a ambos os papéis;
- nenhum desses privilégios é grantable, mas o acesso direto já é suficiente;
- as tabelas contêm estrutura interna como prompts de agentes, tarefas, comandos de cron, pautas, artigos e pedidos de revisão. **Nenhuma linha/conteúdo foi consultada.**

O Supabase Advisor também reportou as dez tabelas em `rls_disabled_in_public`. Em verificação separada, não foram encontrados SECURITY DEFINER functions no schema `public` com EXECUTE concedido a `anon` ou `authenticated` — achado positivo, mas não neutraliza os grants das tabelas.

A consulta de default privileges mostrou que objetos criados no schema `public` por `postgres` e `supabase_admin` herdam grants amplos para `anon` e `authenticated`. Isso torna obrigatório ativar RLS explicitamente em novas tabelas; não foi proposta revogação global de defaults, pois isso poderia quebrar a aplicação existente.

**Mitigação preparada, não executada:** `docs/patches/20261210_lockdown_backup_tables.sql` revoga todos os privilégios de `anon`/`authenticated` nessas dez tabelas e ativa RLS sem policies públicas. Mantém os privilégios de `service_role`/administradores. O arquivo está marcado como proposta não executável e exige revisão de dependências, backup e janela controlada antes de qualquer aplicação.

**Estado:** exposição confirmada; banco não alterado. A mitigação continua pendente de autorização explícita para execução em produção.


Verificação complementar das dez tabelas de backup: não foram encontrados foreign keys, triggers não internos ou views dependentes; a busca no repositório GitHub também não encontrou referências aos nomes `backup_20261208`. Isso apoia o isolamento dessas tabelas, mas a aplicação da mitigação ainda deve ser revisada com o responsável pelo banco.


### TATAC-11 — demais avisos do Supabase Advisor

No mesmo snapshot de segurança do projeto `tatac-editora`:
- 13 tabelas estão com RLS habilitada e sem policies. Isso resulta em negação por padrão para `anon`/`authenticated` (não é a mesma condição das dez tabelas de backup sem RLS), mas deve ser confirmado como intencional para cada tabela usada apenas por Edge Functions/Service Role.
- A proteção contra senhas vazadas do Supabase Auth está desativada. Recomenda-se habilitá-la após validar o fluxo de cadastro/reset.
- A extensão `pg_net` está instalada no schema `public`; o Advisor recomenda movê-la para schema de extensões, mas isso exige avaliar dependências de jobs e funções antes de alteração.
