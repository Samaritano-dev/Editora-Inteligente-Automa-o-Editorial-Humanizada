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
