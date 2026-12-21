# Editora Inteligente — Automação Editorial Humanizada

Plataforma editorial de código aberto que une inteligência artificial, automação e criatividade humana para transformar processos editoriais. Desenvolvida para apoiar autores, editores e leitores, tornando a publicação de livros mais acessível, colaborativa, inteligente e humana, sem perder a essência da literatura.

**Princípio:** a IA sugere, uma pessoa decide. Agentes fazem triagem e pareceres; só o editor muda o status de um original (a única exceção é o avanço automático de "recebido" para "triagem").

## O que já funciona

| Módulo | Onde |
|---|---|
| Site público, catálogo e página do livro | `/`, `/catalogo`, `/livro/[slug]` |
| Envio de originais e acompanhamento por código | `/publicar`, `/acompanhar` |
| Painel editorial (esteira de estados) | `/admin` |
| Portal do autor (originais e direitos autorais) | `/portal` |
| Loja com controle de estoque transacional | `POST /api/orders` |
| Direitos autorais (cálculo com devoluções e adiantamento) | `POST /api/royalties` |
| Conteúdo extra por QR Code | `/qr/[slug]` |
| Agentes de IA em 3 turnos de 8h, com fila e retentativas | `POST /api/cron/tick` |

Ainda **não** incluídos: upload de arquivos (contratos e provas), pagamentos, e-mails transacionais e geração da imagem do QR Code.

## Stack

Next.js 15 (App Router) · TypeScript · PostgreSQL · Drizzle ORM · Zod · Vitest · Docker · GitHub Actions. IA via SDK da Anthropic, com provider simulado (`mock`) para desenvolvimento sem custo.

## Rodando localmente

```bash
cp .env.example .env          # ajuste os tokens
docker compose up -d db
npm ci
npm run db:migrate && npm run db:seed
npm run dev                   # http://localhost:3000
npm test
```

O painel `/admin` pede o `EDITORA_ADMIN_TOKEN`. O autor entra em `/portal` com um código gerado pelo editor em `POST /api/authors/:id/portal-token`.

## Agentes e turnos

Manhã 06h–14h (triagem), tarde 14h–22h (parecer), noite 22h–06h (preparação e revisão), no fuso `PUBLISHER_TIMEZONE`. Um agendador chama `POST /api/cron/tick` a cada 5 min (há um workflow pronto em `.github/workflows/cron.yml`). Cada chamada executa uma tarefa:

- trava atômica com `FOR UPDATE SKIP LOCKED`: duas execuções nunca pegam a mesma tarefa;
- falha volta à fila após 30 e 60 min; na 3ª falha a tarefa é bloqueada;
- tarefa "running" há mais de 15 min (processo caiu) é recuperada;
- o texto do autor entra no prompt como dado, e a resposta da IA é validada com Zod.

## Segurança

Segredos só em variáveis de ambiente. Comparação de tokens em tempo constante e falha fechada. O portal guarda apenas o hash SHA-256 do código do autor. Preços e estoque vêm do banco, nunca do cliente.

**Limite conhecido:** o painel usa um único token compartilhado (sem contas por editor) e a API pública não tem limite de requisições. Antes de produção, adicione autenticação por usuário e rate limiting no proxy.

## Contribuindo

Veja [CONTRIBUTING.md](CONTRIBUTING.md). Licença: [MIT](LICENSE).
