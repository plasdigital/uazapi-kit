# Receitas: automações prontas para pedir

Cada receita diz **o que pedir à IA**, **o que ela usa por baixo** e **onde roda**. Todas já
funcionam em operação real. O que envia continua passando pela prévia e pelo seu OK.

| Onde roda | Como | Bom para |
|---|---|---|
| 🖥️ **Na conversa** | você pede, a IA executa na hora no seu PC | resumo, consulta, envio pontual, mexer em grupo |
| ⏰ **Agendado** | um script desta pasta numa tarefa agendada do Windows (ou rotina na nuvem) | relatório diário, checagem de manhã |
| 🔁 **24 horas** | webhook → n8n (ou servidor) → resposta | agente de IA, aviso na hora, gravar tudo |

---

## 🖥️ Na conversa

### 1. "Quem está esperando resposta minha?"
`conversas --aguardando` (ou `--nao-lidas`) → `mensagens` de cada uma → uma linha por conversa: quem,
o que quer, há quanto tempo. A IA lê **uma conversa por vez** antes de resumir: com muitas conversas
juntas ela se confunde.

### 2. "Resume o grupo X de hoje"
`grupos --busca "X"` → `mensagens <id@g.us> --limite 300` → resumo com decisões, pendências e quem
ficou de fazer o quê.

### 3. "Manda o PDF / a foto para fulano"
`midia <número> ./arquivo.pdf --legenda "..."` → prévia → OK → `--confirmar`. Serve para orçamento,
nota fiscal, catálogo, comprovante.

### 4. "Organiza meus grupos"
- Grupos parados: `conversas --grupos --limite 500` mostra a última mensagem de cada um.
- Pôr um segundo número como admin em vários grupos: `grupo-membros <id> promote <número>`, um grupo
  por vez, conferindo cada resultado.
- Sair dos grupos parados: `grupo-sair <id>`, um por um, com a lista aprovada antes.
- Trocar nome, descrição e foto de uma vez: `grupo-nome`, `grupo-descricao`, `grupo-foto`.

### 5. "Cria o grupo do cliente novo"
`grupo-criar "Cliente X | Equipe" <números>` → quem não entrou por privacidade aparece em `failed` →
`link-grupo <id>` e manda o link para essas pessoas.

### 6. "Analisa as conversas com clientes deste mês"
A IA lê uma conversa por vez e grava uma ficha (o que a pessoa pediu, objeção, se comprou, quanto
tempo levou a resposta). Só depois faz a conta (quantos, %, padrões) em cima das fichas. Áudio vira
texto antes (`baixar <id> --transcrever`). Lembre que a Uazapi guarda ~7 dias: para o mês inteiro,
precisa ter gravado (receita 11).

### 7. "Manda uma mensagem personalizada para esta lista"
Monte a lista com um texto diferente para cada pessoa e rode `disparo` (ver `CUIDADOS.md`). Ideal para
avisar quem já é cliente: pedido pronto, horário confirmado, retorno de orçamento.

---

## ⏰ Agendado

### 8. Acompanhar um contato importante (fornecedor, contador, parceiro)
Um script que roda todo dia de manhã: lê `/message/find` daquele chat, grava o histórico num arquivo
(a Uazapi só guarda ~7 dias) e diz **quem está devendo resposta e há quantos dias**. Só lê; nunca envia.
Peça: *"cria um script que todo dia às 8h confere a conversa com 5521... e me diz se estou devendo
resposta, guardando o histórico num .md"*.

### 9. Relatório automático no grupo do cliente
Um script junta os números do dia (vendas, atendimentos, anúncios) e manda um texto formatado no grupo
(`/send/text` com o ID `@g.us`). Negrito com `*texto*`, itálico com `_texto_`. Comece mandando para o
seu próprio número por uns dias, até o texto estar bom.

### 10. Aviso em vários grupos
Conteúdo novo, aula nova, promoção para quem já é cliente: um envio por grupo, com alguns segundos
entre eles, e `--mencionar-todos` quando o aviso é importante.

---

## 🔁 24 horas (webhook)

### 11. Guardar todas as conversas
Webhook → n8n → tabela no seu banco (Supabase, Postgres, planilha). É o que permite análise de meses,
porque a Uazapi só guarda ~7 dias.

### 12. Agente de IA no atendimento
O esqueleto que funciona:

1. **Webhook** com `excludeMessages: ["wasSentByApi","isGroupYes"]` (não responde a si mesmo nem em grupo).
2. **Porteiro**: só deixa a IA entrar em conversa de cliente (ex.: chegou com a mensagem pronta do site,
   ou tem a etiqueta "Cliente"). Família, amigos e grupos passam reto. Fundamental quando o número é
   também o pessoal do dono.
3. **Modo teste**: no começo, a IA só responde aos números de teste (uma trava no código, antes do envio).
4. **Junta as mensagens picadas** (a pessoa manda 3 seguidas): espera ~10 s antes de responder.
5. **Áudio e imagem** viram texto antes de chegar à IA (`/message/download` com `transcribe`).
6. **A IA responde** com base num documento de verdade (o site, o catálogo, as perguntas frequentes),
   nunca inventa preço ou prazo. Regras do negócio ficam escritas no prompt.
7. **Pausa quando o humano assume**: `POST /chat/editLead` com `chatbot_disableUntil` naquela conversa.
8. **Resposta em mensagens curtas**, com `delay` (digitando...), como uma pessoa faria.

### 13. Caixa de atendimento (Chatwoot)
A Uazapi integra direto com o Chatwoot (`GET/PUT /chatwoot/config`): as mensagens novas e os contatos
caem numa caixa de atendimento com várias pessoas atendendo. Ela **não** importa o histórico antigo,
e a própria Uazapi chama a integração de beta.

### 14. Aviso na hora de um evento
Venda aprovada, formulário preenchido, pedido enviado: o sistema de origem chama o n8n, que manda a
mensagem pelo `/send/text` (para o cliente ou para o grupo da equipe). Mensagem para o cliente é de
utilidade ("seu pedido saiu"), não de marketing.

---

## Para a IA: como transformar uma receita em script

- Use o `uazapi.mjs` como referência de como chamar a API e ler o `.env.local` (sem imprimir o token).
- Leitura pode rodar sozinha; o que envia leva a mesma trava: sem `--confirmar`, só prévia.
- Script agendado que **envia** precisa de uma trava a mais: liga desligado, o dono testa uma vez, e só
  então ativa.
- Grave estado e histórico em arquivo dentro da pasta (`estado.json`, `historico.md`), nunca o token.
