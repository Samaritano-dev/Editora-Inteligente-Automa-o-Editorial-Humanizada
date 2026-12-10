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
