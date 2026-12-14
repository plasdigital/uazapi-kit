# Uazapi — as operações que importam

O essencial de cada operação, com o que só se aprende usando. A lista completa, com todos os campos,
está em [ROTAS.md](ROTAS.md) (gerada da documentação oficial). Doc oficial: https://docs.uazapi.com
(versão para IA: https://docs.uazapi.com/llms-full.txt). Na dúvida entre este arquivo e a doc oficial,
vale a doc oficial: ela muda sem aviso.

## Como se chama

- REST com JSON. Endereço = `UAZAPI_URL` + rota (ex.: `https://seu-servidor.uazapi.com/send/text`).
- Header **`token: <token da instância>`** em tudo. Em POST, também `Content-Type: application/json`.
- O `admintoken` (do servidor inteiro) **não é usado aqui**: ele cria e apaga instâncias e não envia mensagem.
- Limite: ~10 chamadas por segundo por instância. Acima disso, `429`: espere e repita.

```bash
curl -s "$UAZAPI_URL/instance/status" -H "token: $UAZAPI_TOKEN"
```

No Windows, mande o corpo do POST por arquivo (`-d @corpo.json`): JSON escrito direto na linha chega quebrado.

## Quem é quem: os identificadores

| Formato | O que é |
|---|---|
| `5521999999999` | pessoa: DDI + DDD + número, só dígitos (é o que vai no campo `number`) |
| `5521999999999@s.whatsapp.net` | a mesma pessoa como **chat** (é o que vai em `chatid`) |
| `...@lid` | identificador alternativo que o WhatsApp usa no lugar do número (comum em grupos). Use como veio |
| `120363...@g.us` | grupo |
| `...@newsletter` | canal |

IDs de mensagem (`messageid`) são texto: guarde como vieram.

## Estado do número

| O quê | Rota | Retorno |
|---|---|---|
| Está conectado? | `GET /instance/status` | `instance.status`: `connected`, `connecting`, `disconnected` (e `hibernated`) |
| Está restrito? | `GET /instance/wa_messages_limits` | `can_send_new_messages` e `message_ptbr`. Restrição = sinal de ban chegando: pare os envios |
| Conectar | `POST /instance/connect` | `{}` → `qrcode` (imagem base64) · `{"phone":"5521..."}` → `paircode` (código de 8 letras) |

## Enviar

**Texto** — `POST /send/text`
```json
{ "number": "5521999999999", "text": "Olá!", "linkPreview": false, "delay": 1200 }
```
- `delay` (ms): mostra "digitando..." antes de enviar.
- `linkPreview: false` tira o cartão grande de prévia do link (útil quando a imagem do site é vertical e engole a mensagem).
- `replyid`: responde citando uma mensagem (o ID dela).
- `mentions: "all"` (só em grupo) marca todo mundo; ou números separados por vírgula. Em grupo, `@5521...` no texto já vira menção.
- **Sucesso**: `{messageid, chatid, status: "Pending", ...}`. "Pending" vira entregue/lida depois (evento `messages_update`).

**Mídia** — `POST /send/media`
```json
{ "number": "5521999999999", "type": "document", "file": "<URL pública ou base64>",
  "docName": "catalogo.pdf", "text": "legenda" }
```
- `type`: `image`, `video`, `audio`, `ptt` (áudio "gravado na hora", com a onda), `document`, `sticker`, `ptv` (vídeo redondo).
- `file`: URL pública (o servidor da Uazapi precisa conseguir baixar) ou base64. `text` é a legenda (imagem, vídeo, documento).

**Outros envios**

| O quê | Rota | Campos |
|---|---|---|
| Localização | `POST /send/location` | `number`, `latitude`, `longitude`, `name`, `address` |
| Cartão de contato | `POST /send/contact` | `number`, `fullName`, `phoneNumber` |
| Enquete, botões, lista, carrossel | `POST /send/menu` | `number`, `type: poll\|button\|list\|carousel`, `text`, `choices[]`, `selectableCount` (enquete) |
| "Digitando..." / "gravando..." | `POST /message/presence` | `number`, `presence: composing\|recording\|paused`, `delay` |
| Reagir | `POST /message/react` | `id` (da mensagem), `text` (emoji; `""` tira) |
| Editar o que você mandou | `POST /message/edit` | `id`, `text` |
| Apagar para todos | `POST /message/delete` | `id` — ⚠️ perigoso |

**Erros de envio**: corpo com `not on whatsapp`/`not_registered` = o número não tem WhatsApp (não é
falha) · `401` = token ou conexão · `5xx`/timeout = temporário, **mas não repita no escuro**: o
primeiro envio pode ter saído. Confira com `/message/find` antes.

> ⚠️ HTTP 200 não garante entrega. Em grupo em que só admin fala e o número é só membro, a API aceita e
> o WhatsApp descarta em silêncio.

## Ler conversas (sem webhook)

| O quê | Rota | Corpo |
|---|---|---|
| Listar conversas | `POST /chat/find` | `{"operator":"AND","sort":"-wa_lastMsgTimestamp","limit":50}` |
| Mensagens de um chat | `POST /message/find` | `{"chatid":"5521999999999@s.whatsapp.net","limit":100}` |
| Detalhes de um chat | `POST /chat/details` | `{"number":"5521999999999"}` |
| Tem WhatsApp? | `POST /chat/check` | `{"numbers":["5521999999999"]}` |
| Agenda | `POST /contacts/list` | `{"limit":100,"offset":0,"contactScope":"address_book"}` |

Filtros úteis no `/chat/find` (somam com `operator: AND`): `wa_isGroup: true|false`,
`wa_unreadCount: ">0"` (não lidas), `lead_awaitingReply: true` (o contato espera resposta),
`wa_label: "<id da etiqueta>"`, `wa_name: "~parte do nome"`, `compact: true` (resposta enxuta).

- `messageTimestamp` e `wa_lastMsgTimestamp` estão em **milissegundos**: `new Date(ts)` direto, sem multiplicar.
- A ordem do array **não** é cronológica: ordene por `messageTimestamp`.
- `fromMe: true` = mandada pelo número da instância. Texto em `text` (legenda de mídia em `content.caption`).
- Paginação: `limit` + `offset` (`offset: 0` = as mais recentes).
- **Retenção: ~7 dias.** Para mais, grave você mesmo (ver [WEBHOOK.md](WEBHOOK.md)). `POST /message/history-sync`
  pede ao celular mensagens mais antigas de um chat, sem garantia de trazer tudo.

## Mídia recebida

`POST /message/download` `{"id":"<messageid>"}` → `fileURL` (vale **2 dias**) e `mimetype`.
- `transcribe: true` em áudio devolve `transcription` (precisa de chave da OpenAI configurada na instância ou no campo `openai_apikey`).
- `generate_mp3: true` devolve o áudio em MP3 em vez de OGG.
- Para guardar, baixe o arquivo da `fileURL` e salve: guardar só a URL não adianta.

## Grupos

| O quê | Rota | Corpo |
|---|---|---|
| Listar | `POST /group/list` | `{"limit":1000,"offset":0,"noParticipants":true,"search":"nome"}` |
| Detalhes e membros | `POST /group/info` | `{"groupjid":"...@g.us","force":true}` |
| Link de convite | `GET /group/invitelink/<id@g.us>` | — |
| Criar | `POST /group/create` | `{"name":"...","participants":["5521..."]}` → `group.JID` e `failed[]` |
| Membros | `POST /group/updateParticipants` | `{"groupjid":"...","action":"add\|remove\|promote\|demote\|approve\|reject","participants":["5521..."]}` |
| Nome | `POST /group/updateName` | `{"groupjid":"...","name":"..."}` (até 25 caracteres) |
| Descrição | `POST /group/updateDescription` | `{"groupjid":"...","description":"..."}` |
| Foto | `POST /group/updateImage` | `{"groupjid":"...","image":"data:image/jpeg;base64,..."}` |
| Só admin fala | `POST /group/updateAnnounce` | `{"groupjid":"...","announce":true}` |
| Só admin edita | `POST /group/updateLocked` | `{"groupjid":"...","locked":true}` |
| Sair | `POST /group/leave` | `{"groupjid":"..."}` |

O que só se aprende usando:

- **Quem pode o quê.** Nome, foto e descrição: admin, **ou** qualquer membro se o grupo não estiver travado
  (`IsLocked: false`). Membros e configurações: só admin, sem exceção. `IsAnnounce` = quem **fala**;
  `IsLocked` = quem **edita**. São coisas diferentes.
- **Ache o seu papel pelo `PhoneNumber`** de cada participante, não pelo `JID`: em grupo o `JID` costuma vir
  como `@lid` e não bate com o número.
- **`add` com `Error: 403`** = a privacidade da pessoa não deixa ser adicionada: mande o link de convite.
  Confira o resultado em `groupUpdated[i].Error` (`0` = deu certo).
- **Promover em comunidade** (grupo-pai) pode voltar erro 500 sem corpo e mesmo assim funcionar: confira com `/group/info`.
- **Foto**: JPEG 640x640 **baseline**. Export do Canva/Figma costuma sair "progressivo" e a API recusa
  (`the given data is not a valid image`). O base64 vai **com** o prefixo `data:image/jpeg;base64,`.
- **Resetar o link** (`/group/resetInviteCode`) invalida o link antigo: quem tinha salvo perde o acesso.
- **Grupo parado**: `/chat/find` com `{"wa_isGroup":true,"limit":500}` e veja `wa_lastMsgTimestamp` de cada um.

## Etiquetas e CRM (WhatsApp Business)

| O quê | Rota | Corpo |
|---|---|---|
| Listar etiquetas | `GET /labels` | → `labelid`, `name`, `color` |
| Criar/editar/apagar | `POST /label/edit` | `{"labelid":"new","name":"Cliente","color":3}` |
| Pôr/tirar num chat | `POST /chat/labels` | `{"number":"5521...@s.whatsapp.net","add_labelid":"3"}` (ou `remove_labelid`) |
| Dados do lead | `POST /chat/editLead` | `id` (chatid) + `lead_name`, `lead_status`, `lead_tags[]`, `lead_notes`, `lead_field01..20` |
| Pausar a automação numa conversa | `POST /chat/editLead` | `chatbot_disableUntil`: horário em ms até quando pausar (`-1` = até alguém religar) |

## Webhook e tempo real

`GET /webhook`, `POST /webhook` e `GET /sse` — tudo em [WEBHOOK.md](WEBHOOK.md).
