# Contribuindo

1. Faça um fork e crie uma branch.
2. `npm ci`, `npm run typecheck` e `npm test` precisam passar.
3. Regras de negócio ficam em `src/domain` (funções puras, com teste). Rotas e páginas só orquestram.
4. Mudou o schema? Rode `npm run db:generate` e commite a migração em `drizzle/`.
5. Nunca commite `.env` nem chaves de API.
