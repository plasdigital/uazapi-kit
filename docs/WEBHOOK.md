# Receber mensagens

Toda automação do tipo "quando chegar mensagem, faça X" começa aqui. Há três jeitos, e a escolha
depende de **onde a automação roda**:

| Jeito | Como funciona | Serve para |
|---|---|---|
| **Ler de tempos em tempos** | a IA ou um script chama `conversas`/`mensagens` (rotas `/chat/find` e `/message/find`) | relatório, resumo, "quem está esperando resposta". Roda no seu PC, sem nada no ar |
| **Ao vivo (SSE)** | `node uazapi.mjs ouvir` abre um canal com o servidor e as mensagens chegam na hora | acompanhar enquanto o PC está ligado e a janela aberta. Não precisa de endereço público |
| **Webhook** | a Uazapi faz um POST numa URL sua a cada mensagem | automação 24h (agente de IA, aviso, gravar no banco). Precisa de algo sempre no ar: n8n, servidor, função |

Seu PC não recebe webhook sozinho (não tem endereço público). Para responder cliente 24h, o caminho
simples é um **n8n** (ou outro servidor) com um nó de Webhook.

## Configurar o webhook

1. Veja o que já existe: `node uazapi.mjs webhook`. Vem uma **lista**: a instância aceita mais de um.
2. Grave: `node uazapi.mjs webhook-set https://sua-url` (prévia) → `--confirmar`. Se já houver um, ele
   é **editado**; se houver vários, a CLI pede `--id` para não mexer no webhook errado.

O corpo que a CLI manda:
```json
{
  "action": "update",
  "id": "<id do webhook existente — sem id, cria>",
  "enabled": true,
  "url": "https://seu-n8n.exemplo.com/webhook/whatsapp",
  "events": ["messages"],
  "excludeMessages": ["wasSentByApi", "isGroupYes"]
}
```

- **Com `id` edita; sem `id` cria outro.** Dois webhooks iguais = cada mensagem dispara duas vezes.
  (Versões antigas da Uazapi respondiam `{"error":"Invalid action"}` quando faltava `action`.)
- **`excludeMessages`** tira da entrega:
  - `wasSentByApi` — o que a própria API enviou. **Sempre** use: sem ele a automação responde a ela mesma (loop).
  - `isGroupYes` — mensagens de grupo. Tire (`--com-grupos`) se a automação for justamente para grupo.
  - `fromMeYes` — tudo que saiu do seu número (inclusive o que você digitou no celular).
- Outros eventos (`events`): `messages_update` (entregue/lida), `connection` (caiu/voltou), `groups`,
  `chats`, `labels`, `call`, `presence`. A lista completa está em [ROTAS.md](ROTAS.md), rota `POST /webhook`.

### Regras do servidor que pegam desprevenido

- **Responda 200 na hora** e processe depois. Receptor lento atrasa a fila de eventos da instância.
- **Webhook que falha 24 horas seguidas (com 10+ falhas) é desligado sozinho.** `node uazapi.mjs webhook`
  mostra a saúde (`status`, `lastError`, `autoDisabledAt`). Conserte o receptor e religue com `webhook-set`.
- O que chegou enquanto o webhook estava fora **não é reenviado**, mas fica na instância (~7 dias):
  recupere com `mensagens`.
- Desligue webhook de teste quando parar de usar (`webhook-off`).

## O que chega (webhook e SSE têm o mesmo formato)

```json
{
  "EventType": "messages",
  "instanceName": "...",
  "owner": "<número da instância>",
  "token": "<token da instância — NÃO registre em log>",
  "message": { ... },
  "chat": { ... }
}
```

| Campo | O que é |
|---|---|
| `message.text` | **o texto da mensagem — use sempre este** |
| `message.content` | muda de formato (texto puro, ou objeto em mídia e citação). Evite; legenda em `content.caption` |
| `message.messageType` | `Conversation`, `ExtendedTextMessage`, `ImageMessage`, `AudioMessage`... (compare sem diferenciar maiúscula) |
| `message.type` / `mediaType` | `text` ou `media` / `image`, `audio`, `video`, `document`... |
| `message.fromMe` | `true` se saiu do seu número |
| `message.wasSentByApi` | `true` se foi a API que mandou |
| `message.chatid` | a conversa: pessoa (`...@s.whatsapp.net`) ou grupo (`...@g.us`) |
| `message.sender` / `sender_pn` | quem mandou (em grupo, o membro) |
| `message.senderName` | nome do contato |
| `message.isGroup` / `groupName` | se é grupo, e o nome dele |
| `message.messageid` | ID da mensagem (para responder, reagir, baixar mídia) |
| `message.quoted` | a mensagem que ela citou, se citou |
| `message.messageTimestamp` | horário, em milissegundos |
| `chat.wa_name`, `chat.lead_*`, `chat.chatbot_disableUntil` | dados da conversa e do lead, e se a automação está pausada nela |

⚠️ **O payload traz o token da instância.** Não grave o evento inteiro em log público nem mande para
outro serviço sem tirar o `token`.

Antes de montar o fluxo, mande uma mensagem de teste para o número e olhe o JSON que chegou (no n8n, a
aba de execuções; no PC, `node uazapi.mjs ouvir --json`). O formato real manda mais que esta tabela.

## Ao vivo pelo PC (SSE)

```bash
node uazapi.mjs ouvir --segundos 300                 # mostra cada mensagem que chegar, legível
node uazapi.mjs ouvir --segundos 300 --json          # o evento inteiro (token já apagado)
node uazapi.mjs ouvir --eventos messages,messages_update
```

Por baixo é `GET /sse?token=...&events=messages`. O token vai na URL: não registre essa URL em log.
SSE não substitui webhook para automação 24h: fechou a janela ou desligou o PC, parou de ouvir.
