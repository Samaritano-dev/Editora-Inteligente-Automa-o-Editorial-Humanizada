# Estado da migração

## Objetivo
Este repositório é o destino planejado para uma edição independente e higienizada de ferramentas editoriais.

## Estado atual
- Repositório de destino identificado.
- Branch de trabalho criada para preparação e auditoria.
- README institucional inicial existente.
- Código da plataforma original ainda não foi migrado.
- Nenhuma credencial ou configuração de produção deve ser adicionada.
- A licença de distribuição ainda precisa ser escolhida e aprovada.
- A revisão estática adicional encontrou telefones e UUIDs de usuários hardcoded em Edge Functions; nenhum código foi copiado até a remoção desses identificadores e a aprovação da licença.
- A função `tatac-virtual-agent` usa `verify_jwt = false` com validação própria; cada rota precisa de revisão e teste isolado.
- A função `tatac-canva-mcp` registra prefixos de headers internos em logs; isso precisa ser sanitizado antes da extração.

## Próximas etapas
1. Inventariar o código original sem copiar segredos ou dados privados.
2. Auditar arquivos rastreados, histórico Git, branches, releases e artefatos.
3. Revisar dependências, RLS, Storage, Edge Functions e integrações.
4. Selecionar somente módulos reutilizáveis e autorizados.
5. Substituir configurações reais por placeholders e documentação.
6. Executar testes em ambiente isolado com dados fictícios.
7. Revisar licença e avisos de terceiros.
8. Solicitar aprovação humana antes de publicar alterações na branch principal.

Este documento não certifica segurança nem declara a migração concluída.


## Atualização de auditoria

A inspeção complementar confirmou que a extração ainda está bloqueada por itens de configuração e privacidade: valores do projeto Supabase oficial em `wrangler.jsonc`/CSP, JWT anon literal em migrations, UUID administrativo fixo, telefones/UUIDs de proprietários em código, e falta de licença na raiz. O endpoint de submissão pública usa service role server-side e rate limit, portanto requer testes específicos de abuso e autorização.

O `.gitignore` do destino agora bloqueia `.env*`, `.dev.vars`, diretórios de Wrangler e artefatos locais. Nenhum código, segredo, manuscrito ou dado de autor foi copiado. Nenhum backend ou Worker foi alterado.


## Direitos de terceiros e assets

A pasta de imagens tem créditos para fotos Wikimedia sob CC BY/CC BY-SA; as fontes Android incluem aviso OFL. Esses avisos precisam acompanhar os assets na versão extraída. A quarentena de skills contém material de terceiros e continua fora do escopo da cópia automática. Logos, fotos, capas e capturas de tela ainda precisam de classificação de titularidade/autorização.


## Atualização de produção — 10/12/2026

- O projeto Supabase ativo `tatac-editora` tem 20 Edge Functions implantadas; 17 estão com `verify_jwt=false` e implementam controles próprios ou fluxos públicos específicos. O conteúdo implantado coincide com `main` em apenas 2 funções, diverge em 15 e 3 funções implantadas não existem em `main`.
- O Supabase Advisor identificou 10 tabelas de backup no schema `public` com RLS desativada. A verificação de privilégios confirmou acesso direto de `anon` e `authenticated` para SELECT, INSERT, UPDATE, DELETE e TRUNCATE.
- Foi preparado um SQL de mitigação em `docs/patches/20261210_lockdown_backup_tables.sql`; ele não está em `supabase/migrations/` e não foi executado.
- Nenhuma linha de dados foi consultada, nenhum backend foi alterado e nenhum deploy foi feito.
- A migração funcional permanece bloqueada até reconciliar código implantado, resolver os grants das tabelas de backup, classificar licenças/ativos e definir configuração independente.
