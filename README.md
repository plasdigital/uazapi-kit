# WhatsApp com IA pela Uazapi

Baixe esta pasta, abra o **Claude Code** (ou o Codex) dentro dela e peça em português:
*"quem está esperando resposta?"*, *"resume o grupo da equipe"*, *"manda o catálogo em PDF para a Ana"*,
*"cria um grupo com esses 5 clientes"*. A IA lê as instruções sozinha e faz pelo seu WhatsApp, sempre
mostrando antes o que vai enviar.

## O que precisa

- Um número de WhatsApp conectado a um servidor **Uazapi** (a API não oficial).
- Duas informações: o **endereço do servidor** (`https://...uazapi.com`) e o **token da sua instância**.
  Quem montou o seu acesso te passa as duas.
- Claude Code ou Codex instalado, e o Node 18 ou mais novo (`node --version`).

## Ordem de leitura

1. [COMECE-AQUI.md](COMECE-AQUI.md) — configurar, uma vez só (5 minutos).
2. [docs/CUIDADOS.md](docs/CUIDADOS.md) — o que dá ban. Leia antes de mandar mensagem para muita gente.
3. [docs/RECEITAS.md](docs/RECEITAS.md) — ideias de automação, prontas para pedir à IA.

O resto é para a IA: [AGENTS.md](AGENTS.md) (as regras dela), [docs/API.md](docs/API.md),
[docs/WEBHOOK.md](docs/WEBHOOK.md) e [docs/ROTAS.md](docs/ROTAS.md) (todas as rotas da Uazapi).

## O que tem na pasta

| Arquivo | Para que serve |
|---|---|
| `uazapi.mjs` | a ferramenta que a IA usa (ler, enviar, grupos, webhook, disparo) |
| `.env.exemplo` | modelo do arquivo de chaves. Você cria o `.env.local` a partir dele |
| `AGENTS.md` · `CLAUDE.md` · `GEMINI.md` | as instruções que a IA lê sozinha |
| `docs/` | a documentação: API, webhook, cuidados, receitas e todas as rotas |

## Segurança, em uma linha

O token é a chave do seu WhatsApp: fica só no `.env.local` do seu computador (que nunca vai para o
GitHub) e nada é enviado sem você dizer "pode mandar".
