# Auditoria inicial para extração independente

**Data:** 2026-12-09  
**Origem:** `mickaelsampaio2004-spec/Tatac-editora`  
**Destino:** este repositório público, branch `work/auditoria-e-higienizacao`.

## Inventário observado
- Árvore Git observada: 1.555 entradas.
- Site amplo, com páginas públicas, portal de autores, administração, Hub interno, clube/leitores beta, comércio e módulos sociais.
- Cloudflare Worker em `worker/index.js` e vários módulos de páginas/Hub/Virtual.
- Supabase com dezenas de migrations, múltiplas Edge Functions e testes SQL/TypeScript.
- Na árvore atual consultada não apareceu arquivo com nome `.env` nem diretório `node_modules`. Isso não substitui uma varredura de conteúdo, histórico, branches e artifacts.
- Pastas `reservada/` e `.claude/skills-quarentena/` devem ser tratadas como material não liberado: a primeira contém imagens e arquivos de página/script marcados como reservados; a segunda contém material de skills de terceiros em quarentena. Não copiar para o destino público sem classificação, revisão de licença e autorização.
- `wrangler.jsonc` e `supabase-public.js` contêm URL e chave Supabase com papel `anon`. Essa chave é publicável por desenho e não equivale a `service_role`; a segurança depende de RLS e autorização do backend. Não a tratar como segredo privado nem expor outras chaves.
- A configuração Supabase define `verify_jwt = false` para `tatac-virtual-agent`; o código declara validação própria de sessão/rotas e segredo para rotas agendadas. Isso exige revisão completa de todos os caminhos de execução, não é automaticamente uma falha nem prova de segurança.
- As funções de equipe e envio de manuscritos usam credenciais administrativas por variáveis de ambiente no servidor. A função de reset usa token e service key em secrets e contém rate limits por IP e global.
- A documentação de segurança da origem registra correções anteriores de RLS, promoção de cargos, permissões anônimas e cabeçalhos HTTP. São declarações do próprio projeto; não foram reproduzidas nem validadas contra um Supabase ativo nesta inspeção.

## Regras de extração pública
Não copiar:
- `.env`, tokens, chaves service-role, OAuth secrets, webhooks, credenciais de provedores de IA, GitHub tokens ou chaves de assinatura;
- manuscritos, contratos, dados de autores/leitores/equipe, dados financeiros, logs ou backups;
- conteúdo de `reservada/` ou `.claude/skills-quarentena/` até classificação individual, revisão de licença e autorização;
- configurações de produção, IDs pessoais de contas, URLs privadas de callback e dados de tenants.

A extração deve usar placeholders em `.env.example`, variáveis documentadas e dados sintéticos. Segredos devem ser criados novamente no ambiente de desenvolvimento; não reutilizar os secrets da Tatac oficial.

## Pontos que exigem auditoria antes da cópia
1. Histórico Git completo, branches, tags, releases e Actions artifacts.
2. `worker/`, `virtual/`, `app/`, `reservada/`, `.claude/skills-quarentena/` e arquivos ocultos: separar código genérico, identidade visual, conteúdo protegido e dados pessoais.
3. Todas as Edge Functions, especialmente reset administrativo, acesso de equipe, submissão/rastreamento de manuscritos, comércio, OAuth/Google, Canva, IA e agentes.
4. Migrations/RLS, buckets e políticas de Storage, triggers, RPCs, grants e funções com `SECURITY DEFINER`.
5. Dependências e licenças de terceiros, incluindo assets, fontes, imagens e SDKs.
6. Integrações externas, callbacks OAuth, webhooks e configuração Cloudflare.
7. Testes negativos de autorização com usuários sintéticos e sem conectar ao banco de produção.

## Estado
A branch de preparação contém somente documentação e política de segurança. Nenhum código da Tatac oficial foi copiado. Nenhum serviço Supabase/Cloudflare foi alterado. Não há build funcional neste destino e a licença pública ainda precisa ser escolhida e aprovada.

## Limitações
Auditoria estática parcial por API do GitHub. Não foi feito clone nem varredura integral de blobs ou histórico; nenhum secret foi exibido ou testado; não foram executados scanners, builds, testes, migrations ou chamadas a serviços de produção. Não é certificação de segurança.


## Revisão adicional de Edge Functions e identificadores

**Inspeção estática complementar:** 2026-12-10. Não foram executadas funções nem acessado o Supabase de produção.

Foram encontrados dados de identificação pessoal embutidos em código de servidor:
- `supabase/functions/tatac-virtual-agent/index.ts` contém números de telefone e UUIDs de usuários em uma lista de proprietários do WhatsApp.
- `supabase/functions/tatac-whatsapp-ai/index.ts` contém números de telefone de proprietários.
- `supabase/functions/tatac-admin-reset/index.ts` contém um UUID fixo de conta administrativa.
- `docs/security/clever-handler.original.ts.txt` guarda uma implementação antiga de reset administrativo, marcada como desativada, que contém identificadores e descreve um fluxo vulnerável já substituído. Este arquivo deve ser excluído da extração pública.

Esses valores não são necessários para a arquitetura. Na extração, devem ser substituídos por configuração server-side ou consultas de autorização por papel, sem publicar telefones ou IDs de usuários. Não reproduzir esses valores em documentação, logs ou testes.

Outros pontos:
- `supabase/config.toml` define `verify_jwt = false` para `tatac-virtual-agent`. A função implementa validação própria de token nas rotas de usuário e um segredo de webhook nas rotas automatizadas; cada rota e modo precisa ser testado isoladamente antes de reutilização.
- `supabase/functions/tatac-canva-mcp/index.ts` contém logging de prefixos dos headers internos/Authorization em caso de acesso negado. Remover qualquer fragmento de credencial dos logs antes da publicação.
- Diversas Edge Functions mantêm domínios de produção em constantes CORS/callback. Substituir por configuração de ambiente do novo deployment.
- A URL do projeto Supabase e a chave `anon` aparecem em arquivos de configuração e migrations. A chave `anon` é publicável, mas o projeto destino deve usar URL/chave próprias e RLS revisada. Nenhuma chave `service_role` foi identificada nos arquivos de configuração inspecionados; isso não equivale a uma varredura completa de todos os blobs e do histórico.
- As Edge Functions administrativas dependem de secrets server-side (service role, OAuth, tokens de provedores, webhook e reset). Esses valores devem ser recriados no ambiente novo, nunca copiados.

## Decisão de extração

Nenhum código da plataforma original foi copiado nesta etapa. A origem contém identificadores pessoais hardcoded e integrações com serviços de produção; além disso, a licença do destino ainda não foi definida. O próximo lote de código só deve ser selecionado depois da aprovação da licença, da classificação dos assets e da remoção dos identificadores acima.
