# Uazapi — todas as rotas

> Gerado da OpenAPI oficial (versão 3.1.3): https://docs.uazapi.com/openapi-bundled.json. Não edite à mão.
> Para o agente: procure aqui o campo exato antes de montar uma chamada nova com `node uazapi.mjs api`.
> `*` = campo obrigatório. 🔒 admin = precisa do admintoken do servidor (este kit não usa: peça a quem administra).
> Doc de cada rota, com exemplos: https://docs.uazapi.com/ · versão para IA: https://docs.uazapi.com/llms-full.txt

161 rotas em 20 grupos:

- Administração (10)
- Instancia (11)
- CRM (5)
- Proxy (4)
- Perfil (2)
- Enviar Mensagem (13)
- Mensagem Async (3)
- Ações na mensagem e Buscar (10)
- Grupos e Comunidades (20)
- Newsletters e Canais (25)
- Webhooks e SSE (4)
- Mensagem em massa (8)
- Bloqueios (2)
- Etiquetas (4)
- Chats (12)
- Contatos (6)
- Chamadas (2)
- Integração Chatwoot (2)
- Business (13)
- Respostas Rápidas (5)

## Administração

### GET /status — Consultar status do servidor

Retorna a versão em execução, a distribuição das instâncias por estado e um resumo da saúde do servidor. Este endpoint é público e não exige token.

### POST /instance/create — Criar Instancia 🔒 admin

Cria uma nova instância do WhatsApp. Para criar uma instância você precisa: 1. Ter um admintoken válido 2. Enviar pelo menos o nome da instância 3. A instância será criada desconectada 4. Será gerado um token único para…

| campo | tipo | o que é |
|---|---|---|
| *`name` | string | Nome da instância |
| `systemName` | string | Nome exibido no aparelho ao conectar a instância. Se omitido, a API usa o nome padrão. |
| `adminField01` | string | Campo administrativo 1 para metadados personalizados (opcional) |
| `adminField02` | string | Campo administrativo 2 para metadados personalizados (opcional) |
| `proxy_managed_country` | string | País do proxy regional em ISO alpha-2 minúsculo. Use o valor retornado por `GET /proxy-managed/countries`. |
| `proxy_managed_state` | string | Estado/subdivisão da cidade, quando `GET /proxy-managed/cities` retornar `state`. |
| `proxy_managed_city` | string | Cidade do proxy regional. Use `cities[].value` retornado por `GET /proxy-managed/cities`. |

### POST /instance/token/rotate — Rotacionar token da instância 🔒 admin

Gera um novo `token` para a instância e invalida o antigo na hora. A sessão do WhatsApp continua conectada (não precisa ler o QR code de novo) e a aplicação não reinicia. **Funciona em dois passos:** 1. **Veja o que vai…

| campo | tipo | o que é |
|---|---|---|
| *`id` | string | ID da instância que terá o token rotacionado. |
| `confirm_impacts` | boolean | `true` troca o token. Sem ele (ou `false`), nada muda: a resposta é `409` com o que a troca afetaria. |

### GET /instance/all — Listar todas as instâncias 🔒 admin

Retorna uma lista completa de todas as instâncias do sistema, incluindo: - ID e nome de cada instância - Status atual (disconnected, connecting, connected, hibernated) - Data de criação - Última desconexão e motivo - In…

### POST /instance/updateAdminFields — Atualizar campos administrativos 🔒 admin

Atualiza os campos administrativos (adminField01/adminField02) de uma instância. Campos administrativos são opcionais e podem ser usados para armazenar metadados personalizados. Esses campos ficam associados à instância…

| campo | tipo | o que é |
|---|---|---|
| *`id` | string | ID da instância |
| `adminField01` | string | Campo administrativo 1 |
| `adminField02` | string | Campo administrativo 2 |

### GET /globalwebhook — Ver Webhook Global 🔒 admin

Retorna a configuração atual do webhook global, incluindo: - URL configurada - Eventos ativos - Filtros aplicados - Configurações adicionais - Saúde da entrega (`health`) Exemplo de resposta: ```json { "enabled": true, …

### POST /globalwebhook — Configurar Webhook Global 🔒 admin

Configura um webhook global que receberá eventos de todas as instâncias. ### 🚀 Configuração Simples (Recomendada) **Para a maioria dos casos de uso**: - Configure apenas URL e eventos desejados, com `"enabled": true` -…

| campo | tipo | o que é |
|---|---|---|
| `enabled` | boolean | Liga ou desliga o webhook global. Omitido, o webhook é salvo **desligado** (`false`): mande `true` para ligar ou para reativar um webhook d… |
| *`url` | string | URL para receber os eventos |
| *`events` | array | Lista de eventos monitorados |
| `excludeMessages` | array | Filtros para excluir tipos de mensagens |
| `addUrlEvents` | boolean | Adiciona o tipo do evento como parâmetro na URL. - `false` (padrão): URL normal - `true`: Adiciona evento na URL (ex: `/webhook/message`) |
| `addUrlTypesMessages` | boolean | Adiciona o tipo da mensagem como parâmetro na URL. - `false` (padrão): URL normal - `true`: Adiciona tipo da mensagem (ex: `/webhook/conver… |

### GET /globalwebhook/errors — Ver as falhas do webhook global 🔒 admin

Retorna as falhas de entrega das últimas 24 horas do webhook global, da mais nova para a mais velha: até 100 mensagens e até 20 falhas dos outros eventos. Cada item inclui data/hora (`created`), id e URL do webhook, tip…

### POST /admin/restart — Reiniciar a aplicação 🔒 admin

Reinicia toda a aplicação para forçar a reconexão de todas as instâncias de uma vez. Use apenas em situações realmente necessárias, como instabilidades gerais. Após o restart, os números entram em reconexão automática e…

### POST /admin/token/rotate — Rotacionar admin token 🔒 admin

Gera um novo `admintoken`. Use o token atual no header e guarde o token retornado. Só é permitida uma rotação a cada 24 horas.

## Instancia

### POST /instance/connect — Conectar instância ao WhatsApp

Inicia a conexão da instância com o WhatsApp. - Sem `phone`, retorna um QR Code para leitura no celular. - Com `phone`, retorna um código de pareamento para esse número. A instância permanece em `connecting` até o parea…

| campo | tipo | o que é |
|---|---|---|
| `phone` | string | Número de telefone no formato internacional (ex: 5511999999999). Se informado, gera código de pareamento. Se omitido, gera QR code. |
| `browser` | string: auto / safari / firefox / edge / chrome | Browser usado no ciclo de autenticação/conexão. `auto` preserva um perfil válido já salvo ou escolhe Safari, Firefox ou Edge para novas con… |
| `systemName` | string | Sistema/nome exibido no celular em aparelhos conectados. Ajuda a identificar a instância no WhatsApp; para maior estabilidade, recomendamos… |
| `proxy_managed_country` | string | País desejado para o proxy regional, em ISO alpha-2 minúsculo. Use o valor retornado por `GET /proxy-managed/countries`. |
| `proxy_managed_state` | string | Estado/subdivisão da cidade escolhida. Quando o país/cidade exigir desambiguação, use o campo `state` retornado por `GET /proxy-managed/cit… |
| `proxy_managed_city` | string | Cidade escolhida para o proxy regional. Use sempre o campo `value` retornado por `GET /proxy-managed/cities`. |
| `history_days` | integer | Dias de histórico pedidos ao celular no pareamento. - Ausente: 90 dias, pelo histórico normal. - De `1` a `90`: os últimos N dias, pelo his… |

### POST /instance/disconnect — Desconectar instância

Desconecta a conta do WhatsApp atualmente conectada, encerrando a sessão atual. Esta operação: - Encerra a conexão ativa - Requer novo QR code para reconectar Diferenças entre desconectar e hibernar: - Desconectar: Ence…

### POST /instance/reset — Reiniciar a conexão da instância

Solicita uma retomada controlada da conexão sem apagar a instância nem o pareamento existente. Use quando a sessão estiver presa ou os envios não estiverem progredindo. Comportamentos possíveis: - inicia um novo reset q…

### GET /instance/status — Verificar status da instância

Retorna o status atual de uma instância, incluindo: - Estado da conexão - QR code atualizado (se em processo de conexão) - Código de pareamento (se disponível) - Informações da última desconexão - Detalhes completos da …

### GET /instance/wa_messages_limits — Consultar limites atuais de novas conversas no WhatsApp

Consulta o estado atual de limitação do WhatsApp para a conta atualmente conectada. Este endpoint é útil para: - diagnosticar erros de envio com `provider_code: 463` - verificar se o WhatsApp indica que a conta atualmen…

### POST /instance/updateInstanceName — Atualizar nome da instância

Atualiza o nome usado para identificar a instância em painéis, listagens e integrações. A operação não altera o nome do perfil no WhatsApp; para isso, use `POST /profile/name`. O nome da instância não precisa ser único.

| campo | tipo | o que é |
|---|---|---|
| *`name` | string | Novo nome para a instância |

### DELETE /instance — Deletar instância

Remove a instância do sistema. Quando a remoção não puder ser concluída imediatamente, a API retorna `202` e finaliza o processo de forma assíncrona. Repetir a requisição durante esse período é seguro.

### GET /instance/privacy — Buscar configurações de privacidade

Busca as configurações de privacidade atuais da conta do WhatsApp atualmente conectada. **Importante - Diferença entre Status e Broadcast:** - **Status**: Refere-se ao recado personalizado que aparece embaixo do nome do…

### POST /instance/privacy — Alterar configurações de privacidade

Altera uma ou múltiplas configurações de privacidade da conta do WhatsApp atualmente conectada de forma otimizada. **Importante - Diferença entre Status e Broadcast:** - **Status**: Refere-se ao recado personalizado que…

| campo | tipo | o que é |
|---|---|---|
| `groupadd` | string: all / contacts / contact_blacklist / none | Quem pode adicionar aos grupos. Valores - all, contacts, contact_blacklist, none |
| `last` | string: all / contacts / contact_blacklist / none | Quem pode ver visto por último. Valores - all, contacts, contact_blacklist, none |
| `status` | string: all / contacts / contact_blacklist / none | Quem pode ver status (recado embaixo do nome). Valores - all, contacts, contact_blacklist, none |
| `profile` | string: all / contacts / contact_blacklist / none | Quem pode ver foto de perfil. Valores - all, contacts, contact_blacklist, none |
| `readreceipts` | string: all / none | Confirmação de leitura. Valores - all, none |
| `online` | string: all / match_last_seen | Quem pode ver status online. Valores - all, match_last_seen |
| `calladd` | string: all / known | Quem pode fazer chamadas. Valores - all, known |

### POST /instance/presence — Atualizar status de presença da instância

Atualiza o status de presença global da conta do WhatsApp atualmente conectada. Este endpoint permite: 1. Definir se a conta aparece como disponível ("online") ou indisponível 2. Controlar o status de presença para todo…

| campo | tipo | o que é |
|---|---|---|
| *`presence` | string: available / unavailable | Status de presença da conta atualmente conectada |

### GET /instance/history-sync/status — Consultar o processamento do histórico inicial

Retorna o diagnóstico em memória da sincronização de histórico iniciada no pareamento mais recente desta instância. Não inicia uma nova sincronização. O `request_id` é o mesmo devolvido por `POST /instance/connect` para…

## CRM

### POST /instance/updateFieldsMap — Nomear campos personalizados de leads

Configura os rótulos dos 20 campos personalizados de leads de uma instância. Esta operação não altera os valores armazenados nos chats e não cria aliases para placeholders. Os campos disponíveis são `lead_field01` a `le…

| campo | tipo | o que é |
|---|---|---|
| `lead_field01` | string | Rótulo do campo personalizado 01 |
| `lead_field02` | string | Rótulo do campo personalizado 02 |
| `lead_field03` | string | Rótulo do campo personalizado 03 |
| `lead_field04` | string | Rótulo do campo personalizado 04 |
| `lead_field05` | string | Rótulo do campo personalizado 05 |
| `lead_field06` | string | Rótulo do campo personalizado 06 |
| `lead_field07` | string | Rótulo do campo personalizado 07 |
| `lead_field08` | string | Rótulo do campo personalizado 08 |
| `lead_field09` | string | Rótulo do campo personalizado 09 |
| `lead_field10` | string | Rótulo do campo personalizado 10 |
| `lead_field11` | string | Rótulo do campo personalizado 11 |
| `lead_field12` | string | Rótulo do campo personalizado 12 |
| `lead_field13` | string | Rótulo do campo personalizado 13 |
| `lead_field14` | string | Rótulo do campo personalizado 14 |
| `lead_field15` | string | Rótulo do campo personalizado 15 |
| `lead_field16` | string | Rótulo do campo personalizado 16 |
| `lead_field17` | string | Rótulo do campo personalizado 17 |
| `lead_field18` | string | Rótulo do campo personalizado 18 |
| `lead_field19` | string | Rótulo do campo personalizado 19 |
| `lead_field20` | string | Rótulo do campo personalizado 20 |

### POST /chat/editLead — Edita informações de lead

Atualiza as informações de lead associadas a um chat. Permite modificar status do ticket, atribuição de atendente, posição no kanban, tags e outros campos customizados. As alterações ficam disponíveis imediatamente nas …

| campo | tipo | o que é |
|---|---|---|
| *`id` | string | Identificador do chat. Pode ser: - wa_chatid (ex: "5511999999999@s.whatsapp.net") - wa_fastid (ex: "5511888888888:5511999999999") |
| `chatbot_disableUntil` | integer | Pausa a automação (IA, gatilhos e fluxos) nesta conversa até este horário, em milissegundos. `-1` pausa até alguém religar; `0` religa. |
| `chatbot_agentResetMemoryAt` | integer | Zera a memória da IA na conversa: o agente passa a ler só as mensagens a partir deste horário (ms). `-1` é agora (a hora do servidor); `0` … |
| `lead_isTicketOpen` | boolean | Status do ticket associado ao lead. - true: Ticket está aberto/em atendimento - false: Ticket está fechado/resolvido |
| `lead_assignedAttendant_id` | string | ID do atendente atribuído ao lead. Use string vazia ("") para remover a atribuição. |
| `lead_kanbanOrder` | integer | Posição do card no quadro kanban. Valores maiores aparecem primeiro. |
| `lead_tags` | array | Lista de tags associadas ao lead. Tags inexistentes são criadas automaticamente. Tags com `kanban=true` representam a coluna do cartão. Env… |
| `lead_name` | string | Nome principal do lead |
| `lead_fullName` | string | Nome completo do lead |
| `lead_email` | string | Email do lead |
| `lead_personalid` | string | Documento de identificação (CPF/CNPJ) Apenas números ou formatado |
| `lead_status` | string | Status livre do lead no funil de vendas |
| `lead_notes` | string | Anotações sobre o lead |
| `lead_field01` | string | Campo personalizado 1 |
| `lead_field02` | string | Campo personalizado 2 |
| `lead_field03` | string | Campo personalizado 3 |
| `lead_field04` | string | Campo personalizado 4 |
| `lead_field05` | string | Campo personalizado 5 |
| `lead_field06` | string | Campo personalizado 6 |
| `lead_field07` | string | Campo personalizado 7 |
| `lead_field08` | string | Campo personalizado 8 |
| `lead_field09` | string | Campo personalizado 9 |
| `lead_field10` | string | Campo personalizado 10 |
| `lead_field11` | string | Campo personalizado 11 |
| `lead_field12` | string | Campo personalizado 12 |
| `lead_field13` | string | Campo personalizado 13 |
| `lead_field14` | string | Campo personalizado 14 |
| `lead_field15` | string | Campo personalizado 15 |
| `lead_field16` | string | Campo personalizado 16 |
| `lead_field17` | string | Campo personalizado 17 |
| `lead_field18` | string | Campo personalizado 18 |
| `lead_field19` | string | Campo personalizado 19 |
| `lead_field20` | string | Campo personalizado 20 |

### POST /lead/resolve — Conclui conversas (aguardando você)

Tira conversas de "aguardando você" sem responder (o contato mandou "obrigado", por exemplo): `lead_awaitingReply` vira `false` e o pedido de humano (`chatbot_summary`) sai, sem religar a IA. A próxima mensagem do conta…

| campo | tipo | o que é |
|---|---|---|
| *`chats` | array | As conversas a concluir. |

### GET /lead/tags — Lista tags de lead

Retorna as tags pertencentes à instância autenticada. Registros com `kanban=true` representam as colunas ativas do Kanban. A resposta é ordenada com as colunas ativas primeiro, seguidas por `kanbanOrder` e nome. O endpo…

### POST /lead/tags/edit — Cria, edita ou apaga uma tag de lead

Cria uma tag quando `id` não é informado ou edita uma tag da instância autenticada quando `id` está presente. Use `kanban=true` para transformar a tag em uma coluna do quadro e `kanban=false` para retirá-la do Kanban se…

| campo | tipo | o que é |
|---|---|---|
| `id` | string | Omitir para criar; informar para editar |
| `name` | string | Obrigatório na criação e opcional na edição |
| `kanban` | boolean | Ativa ou desativa a tag como coluna do Kanban |
| `kanbanOrder` | integer | Ordem crescente da coluna |
| `delete` | boolean | Apaga definitivamente a tag indicada por `id` |

## Proxy

### GET /instance/proxy — Obter configuração de proxy da instância

Mostra a configuração desejada e a rota de conexão usada pela instância no momento. Use para confirmar se o proxy escolhido está ativo ou se uma rota alternativa foi aplicada para preservar a conexão. - `mode` informa a…

### POST /instance/proxy — Configurar ou alterar o proxy

Define explicitamente um dos três estados aceitos: - `mode=custom`: usa um proxy próprio informado em `proxy_url`; - `mode=internal`: usa a infraestrutura interna; ou - `mode=none`: conexão direta, permitida apenas com …

| campo | tipo | o que é |
|---|---|---|
| `mode` | string: custom / internal / none | Campo canônico para definir a estratégia de proxy. |
| `proxy_url` | string | Obrigatório quando `mode=custom`. Protocolos aceitos: `http://`, `https://`, `socks5://` e `socks5h://`. O esquema `socks://` genérico não … |
| `proxy_fallback` | string | Política de contingência para `mode=custom`. Aceita `internal`, `never` ou uma URL de proxy de contingência usando `http://`, `https://`, `… |
| `confirm_no_proxy` | boolean | Obrigatório quando `mode=none`. |
| `rotate_now` | boolean | Quando `true` com `mode=internal`, troca imediatamente o proxy interno persistido sem expor o fornecedor usado. |
| `proxy_managed_country` | string | País ISO alpha-2 usado para validar a saída do proxy gerenciado. Use somente com `mode=internal`. |
| `proxy_managed_state` | string | Estado/UF do alvo geográfico retornado pelo catálogo de cidades. |
| `proxy_managed_city` | string | Slug da cidade retornado por `GET /proxy-managed/cities`. |

### GET /proxy-managed/countries — Proxy Interno - Listar países disponíveis

Retorna a lista de países aceitos pelo campo `proxy_managed_country` de `POST /instance/create` e `POST /instance/connect`. Respostas de sucesso enviam `Cache-Control: public, max-age=300`. Quando o catálogo estiver tem…

### GET /proxy-managed/cities — Proxy Interno - Listar cidades disponíveis

Retorna a lista de cidades disponíveis para uso nos campos `proxy_managed_country`, `proxy_managed_state` e `proxy_managed_city` dos endpoints `POST /instance/create` e `POST /instance/connect`. Respostas de sucesso env…

Parâmetros: `country` (query) · `state` (query) · `search` (query)

## Perfil

### POST /profile/name — Altera o nome do perfil do WhatsApp

Altera o nome de exibição do perfil da conta do WhatsApp atualmente conectada. O endpoint realiza: - Atualiza o nome do perfil usando o WhatsApp AppState - Sincroniza a mudança com o servidor do WhatsApp - Retorna confi…

| campo | tipo | o que é |
|---|---|---|
| *`name` | string | Novo nome do perfil do WhatsApp |

### POST /profile/image — Altera a imagem do perfil do WhatsApp

Altera a imagem de perfil da conta do WhatsApp atualmente conectada. O endpoint realiza: - Atualiza a imagem do perfil usando - Processa a imagem (URL, base64 ou comando de remoção) - Sincroniza a mudança com o servidor…

| campo | tipo | o que é |
|---|---|---|
| *`image` | string | Imagem do perfil. Pode ser: - URL da imagem (http/https) - String base64 da imagem - "remove" ou "delete" para remover a imagem atual |

## Enviar Mensagem

### POST /send/text — Enviar mensagem de texto

Envia uma mensagem de texto para um contato, grupo ou canal/newsletter. ## Recursos Específicos - **Preview de links** com suporte a personalização automática ou customizada - **Formatação básica** do texto - **Substitu…

| campo | tipo | o que é |
|---|---|---|
| *`number` | string | ID do chat para o qual a mensagem será enviada. Pode ser um número de telefone em formato internacional, um ID de grupo (`@g.us`), um ID de… |
| *`text` | string | Texto da mensagem. Para responder enquete, lista ou botão, use uma seleção iniciada por `>` junto com `replyid`. Aceita placeholders em men… |
| `linkPreview` | boolean | Ativa/desativa preview de links. Se true, procura automaticamente um link no texto para gerar preview. Comportamento: - Se apenas linkPrevi… |
| `linkPreviewTitle` | string | Define um título personalizado para o preview do link. Vazio usa o título do link; só com espaço (`" "`), o preview sai sem título. |
| `linkPreviewDescription` | string | Define uma descrição personalizada para o preview do link. Vazia usa a descrição do link; só com espaço (`" "`), o preview sai sem descriçã… |
| `linkPreviewImage` | string | URL ou Base64 da imagem para usar no preview do link |
| `linkPreviewLarge` | boolean | Se true, gera um preview grande com upload da imagem. Se false, gera um preview pequeno sem upload |
| `replyid` | string | ID da mensagem original. Com `text` iniciado por `>`, gera a resposta nativa de enquete, lista ou botão quando o tipo original for suportad… |
| `mentions` | string | Números para mencionar (separados por vírgula). Em grupo, todo `@número` escrito no texto já vira menção, e `@todos` ou `@all` menciona tod… |
| `readchat` | boolean | Marca conversa como lida após envio |
| `readmessages` | boolean | Marca últimas mensagens recebidas como lidas |
| `delay` | integer | Atraso em milissegundos antes do envio, durante o atraso aparecerá 'Digitando...' |
| `forward` | boolean | Marca a mensagem como encaminhada no WhatsApp |
| `track_source` | string | Origem do rastreamento da mensagem |
| `track_id` | string | ID para rastreamento da mensagem (aceita valores duplicados) |
| `async` | boolean | Se true, envia a mensagem de forma assíncrona via fila interna. Útil para alto volume de mensagens. |

### POST /send/media — Enviar mídia (imagem, vídeo, áudio ou documento)

Envia diferentes tipos de mídia para um contato, grupo ou canal/newsletter. Suporta URLs ou arquivos base64. ## Tipos de Mídia Suportados - **`image`**: Imagens (JPG preferencialmente) - **`video`**: Vídeos (apenas MP4)…

| campo | tipo | o que é |
|---|---|---|
| *`number` | string | ID do chat para o qual a mensagem será enviada. Pode ser um número de telefone em formato internacional, um ID de grupo (`@g.us`), um ID de… |
| *`type` | string: image / video / videoplay / document / audio / myaudio / ptt / ptv / sticker | Tipo de mídia (image, video, videoplay, document, audio, myaudio, ptt, ptv, sticker) |
| *`file` | string | URL ou base64 do arquivo |
| `text` | string | Texto descritivo (caption) - aceita placeholders |
| `docName` | string | Nome do arquivo (apenas para documents) |
| `thumbnail` | string | URL HTTP/HTTPS, Data URL ou base64 de imagem para image, video, videoplay, ptv e document. Até 1 MiB e 4096 px por dimensão. Tem prioridade… |
| `mimetype` | string | MIME type do arquivo (opcional, detectado automaticamente) |
| `replyid` | string | ID da mensagem para responder |
| `mentions` | string | Números para mencionar (separados por vírgula). Em grupo, todo `@número` escrito no texto já vira menção, e `@todos` ou `@all` menciona tod… |
| `readchat` | boolean | Marca conversa como lida após envio |
| `readmessages` | boolean | Marca últimas mensagens recebidas como lidas |
| `delay` | integer | Atraso em milissegundos antes do envio, durante o atraso aparecerá 'Digitando...' ou 'Gravando áudio...' |
| `forward` | boolean | Marca a mensagem como encaminhada no WhatsApp |
| `track_source` | string | Origem do rastreamento da mensagem |
| `track_id` | string | ID para rastreamento da mensagem (aceita valores duplicados) |
| `async` | boolean | Se true, envia a mensagem de forma assíncrona via fila interna |
| `viewOnce` | boolean | Recomendado para mídia com visualização única em tipos compatíveis (`image`, `video`, `videoplay`, `ptv`, `audio`, `myaudio`, `ptt`). Em ti… |

### POST /send/contact — Enviar cartão de contato (vCard)

Envia um cartão de contato (vCard) para um contato ou grupo. ## Recursos Específicos - **vCard completo** com nome, telefones, organização, email e URL - **Múltiplos números de telefone** (separados por vírgula) - **Car…

| campo | tipo | o que é |
|---|---|---|
| *`number` | string | ID do chat para o qual a mensagem será enviada. Pode ser um número de telefone em formato internacional, um ID de grupo (`@g.us`), um ID de… |
| *`fullName` | string | Nome completo do contato |
| *`phoneNumber` | string | Números de telefone (separados por vírgula) |
| `organization` | string | Nome da organização/empresa |
| `email` | string | Endereço de email |
| `url` | string | URL pessoal ou da empresa |
| `replyid` | string | ID da mensagem para responder |
| `mentions` | string | Números para mencionar, separados por vírgula (só em grupos). Para mencionar todos, use all ou inclua @all ou @todos no texto da mensagem |
| `readchat` | boolean | Marca conversa como lida após envio |
| `readmessages` | boolean | Marca últimas mensagens recebidas como lidas |
| `delay` | integer | Atraso em milissegundos antes do envio, durante o atraso aparecerá 'Digitando...' |
| `forward` | boolean | Marca a mensagem como encaminhada no WhatsApp |
| `track_source` | string | Origem do rastreamento da mensagem |
| `track_id` | string | ID para rastreamento da mensagem (aceita valores duplicados) |
| `async` | boolean | Se true, envia a mensagem de forma assíncrona via fila interna |

### POST /send/location — Enviar localização geográfica

Envia uma localização geográfica para um contato ou grupo. ## Recursos Específicos - **Coordenadas precisas** (latitude e longitude obrigatórias) - **Nome do local** para identificação - **Endereço completo** para exibi…

| campo | tipo | o que é |
|---|---|---|
| *`number` | string | ID do chat para o qual a mensagem será enviada. Pode ser um número de telefone em formato internacional, um ID de grupo (`@g.us`), um ID de… |
| `name` | string | Nome do local |
| `address` | string | Endereço do local |
| *`latitude` | number | Latitude (-90 a 90) |
| *`longitude` | number | Longitude (-180 a 180) |
| `replyid` | string | ID da mensagem para responder |
| `mentions` | string | Números para mencionar, separados por vírgula (só em grupos). Para mencionar todos, use all ou inclua @all ou @todos no texto da mensagem |
| `readchat` | boolean | Marca conversa como lida após envio |
| `readmessages` | boolean | Marca últimas mensagens recebidas como lidas |
| `delay` | integer | Atraso em milissegundos antes do envio, durante o atraso aparecerá 'Digitando...' |
| `forward` | boolean | Marca a mensagem como encaminhada no WhatsApp |
| `track_source` | string | Origem do rastreamento da mensagem |
| `track_id` | string | ID para rastreamento da mensagem (aceita valores duplicados) |
| `async` | boolean | Se true, envia a mensagem de forma assíncrona via fila interna |

### POST /message/presence — Enviar atualização de presença

Envia uma atualização de presença para um contato ou grupo de forma **assíncrona**. ## 🔄 Comportamento Assíncrono: - **Execução independente**: A presença é gerenciada em background, não bloqueia o retorno da API - **L…

| campo | tipo | o que é |
|---|---|---|
| *`number` | string | Número do destinatário no formato internacional (ex: 5511999999999) |
| *`presence` | string: composing / recording / paused | Tipo de presença a ser enviada |
| `delay` | integer | Duração em milissegundos que a presença ficará ativa (máximo 5 minutos = 300000ms). Se não informado ou valor maior que 5 minutos, usa o li… |

### POST /send/status — Enviar status (stories)

Envia um status do WhatsApp com suporte para texto, imagem, vídeo e áudio. Este endpoint possui 4 modos de uso: - envio normal: omita `recipients`, `max_recipients` e `group` - envio explícito: informe `recipients` para…

| campo | tipo | o que é |
|---|---|---|
| *`type` | string: text / image / video / audio / myaudio / ptt | Tipo do status. |
| `text` | string | Texto principal ou legenda. |
| `background_color` | integer | Índice da cor de fundo para status em texto. |
| `font` | integer: 0 / 1 / 2 / 6 / 7 / 8 / 9 / 10 | Fonte aceita para `type=text`. |
| `file` | string | URL ou base64 do arquivo de mídia. |
| `thumbnail` | string | Campo aceito no payload; a API gera a miniatura automaticamente quando necessário. |
| `mimetype` | string | MIME type do arquivo, quando necessário. |
| `recipients` | array | Lista explícita de destinatários. Aceita números em formato WhatsApp, JIDs `@s.whatsapp.net` e JIDs `@lid`. A API valida item a item, desca… |
| `max_recipients` | integer | Limita o envio a um subconjunto determinístico da audiência. Quando `recipients` for informado, funciona como cap de segurança sobre a list… |
| `group` | string | JID do grupo (`@g.us`). Publica o status no grupo, para os membros, em vez do status da conta. Não combina com `recipients` nem `max_recipi… |

### POST /send/menu — Enviar menu interativo (botões, carrossel, lista ou enquete)

Este endpoint oferece uma interface unificada para envio de quatro tipos principais de mensagens interativas: - Botões: Para ações rápidas e diretas - Carrossel de botões: Para uma lista horizontal de botões com imagens…

| campo | tipo | o que é |
|---|---|---|
| *`number` | string | ID do chat para o qual a mensagem será enviada. Pode ser um número de telefone em formato internacional, um ID de grupo (`@g.us`), um ID de… |
| *`type` | string: button / button_legacy / list / poll / carousel | Tipo do menu. Use button para o formato atual e button_legacy apenas para botões de resposta no formato anterior. |
| *`text` | string | Texto principal (aceita placeholders) |
| `footerText` | string | Texto do rodapé (opcional) |
| `listButton` | string | Texto do botão principal |
| `selectableCount` | integer | Número máximo de opções selecionáveis (para enquetes) |
| *`choices` | array | Lista de opções. Use [Título] para seções em listas |
| `file` | string | Mídia do cabeçalho (type: button): imagem, vídeo ou documento, por URL ou base64, como no `/send/media`. Áudio retorna `400`. |
| `mimetype` | string | Força o tipo do `file` (opcional): `image`, `video`, `document` ou o MIME type do arquivo, como `video/mp4`. Sem ele, o tipo sai do arquivo… |
| `docName` | string | Nome do arquivo quando o `file` é documento. Sem ele, o nome do arquivo. |
| `replyid` | string | ID da mensagem para responder |
| `mentions` | string | Números para mencionar (separados por vírgula). Em grupo, todo `@número` escrito no texto já vira menção, e `@todos` ou `@all` menciona tod… |
| `readchat` | boolean | Marca conversa como lida após envio |
| `readmessages` | boolean | Marca últimas mensagens recebidas como lidas |
| `delay` | integer | Atraso em milissegundos antes do envio, durante o atraso aparecerá 'Digitando...' |
| `track_source` | string | Origem do rastreamento da mensagem |
| `track_id` | string | ID para rastreamento da mensagem (aceita valores duplicados) |
| `async` | boolean | Se true, envia a mensagem de forma assíncrona via fila interna |

### POST /send/carousel — Enviar carrossel de mídia com botões

Este endpoint permite enviar um carrossel com imagens e botões interativos. Funciona de maneira igual ao endpoint `/send/menu` com type: carousel, porém usando outro formato de payload. ## Campos Comuns Este endpoint su…

| campo | tipo | o que é |
|---|---|---|
| *`number` | string | ID do chat para o qual a mensagem será enviada. Pode ser um número de telefone em formato internacional, um ID de grupo (`@g.us`), um ID de… |
| `text` | string | Texto principal da mensagem |
| *`carousel` | array | Array de cartões do carrossel |
| `delay` | integer | Atraso em milissegundos antes do envio |
| `readchat` | boolean | Marca conversa como lida após envio |
| `readmessages` | boolean | Marca últimas mensagens recebidas como lidas |
| `replyid` | string | ID da mensagem para responder |
| `mentions` | string | Números para mencionar (separados por vírgula). Em grupo, todo `@número` escrito no texto já vira menção, e `@todos` ou `@all` menciona tod… |
| `forward` | boolean | Marca a mensagem como encaminhada no WhatsApp |
| `async` | boolean | Se true, envia a mensagem de forma assíncrona via fila interna |
| `track_source` | string | Origem do rastreamento da mensagem |
| `track_id` | string | ID para rastreamento da mensagem (aceita valores duplicados) |

### POST /send/location-button — Solicitar localização do usuário

Este endpoint envia uma mensagem com um botão que solicita a localização do usuário. Quando o usuário clica no botão, o WhatsApp abre a interface para compartilhar a localização atual. ## Campos Comuns Este endpoint sup…

| campo | tipo | o que é |
|---|---|---|
| *`number` | string | ID do chat para o qual a mensagem será enviada. Pode ser um número de telefone em formato internacional, um ID de grupo (`@g.us`), um ID de… |
| *`text` | string | Texto da mensagem que será exibida |
| `delay` | integer | Atraso em milissegundos antes do envio |
| `readchat` | boolean | Se deve marcar a conversa como lida após envio |
| `readmessages` | boolean | Marca últimas mensagens recebidas como lidas |
| `replyid` | string | ID da mensagem para responder |
| `mentions` | string | Números para mencionar (separados por vírgula). Em grupo, todo `@número` escrito no texto já vira menção, e `@todos` ou `@all` menciona tod… |
| `async` | boolean | Se true, envia a mensagem de forma assíncrona via fila interna |
| `track_source` | string | Origem do rastreamento da mensagem |
| `track_id` | string | ID para rastreamento da mensagem (aceita valores duplicados) |

### POST /send/request-payment — Solicitar pagamento

Envia uma solicitação de pagamento com o botão nativo **"Revisar e pagar"** do WhatsApp. O fluxo suporta PIX (estático, dinâmico ou desabilitado), boleto, link de pagamento e cartão, combinando tudo em uma única mensage…

| campo | tipo | o que é |
|---|---|---|
| *`number` | string | ID do chat para o qual a mensagem será enviada. Pode ser um número de telefone em formato internacional, um ID de grupo (`@g.us`), um ID de… |
| `orderMessageId` | string | ID de uma `OrderMessage` recebida do mesmo contato. Vincula a cobrança ao pedido real. |
| `title` | string | Título que aparece no cabeçalho do fluxo |
| `text` | string | Mensagem exibida no corpo do fluxo |
| `footer` | string | Texto do rodapé da mensagem |
| `itemName` | string | Nome do item principal listado no fluxo |
| `invoiceNumber` | string | Identificador ou número da fatura |
| `amount` | number | Valor da cobrança (em BRL por padrão) |
| `pixKey` | string | Chave PIX estático (CPF/CNPJ/telefone/email/EVP) |
| `pixType` | string | Tipo da chave PIX (`CPF`, `CNPJ`, `PHONE`, `EMAIL`, `EVP`). Padrão `EVP` |
| `pixName` | string | Nome do recebedor exibido no fluxo (padrão usa o nome do perfil da instância) |
| `paymentLink` | string | URL externa para checkout (somente dominios homologados; veja lista acima) |
| `fileUrl` | string | URL ou caminho (base64) do documento a ser anexado (ex.: boleto PDF) |
| `fileName` | string | Nome do arquivo exibido no WhatsApp ao anexar `fileUrl` |
| `boletoCode` | string | Linha digitável do boleto (habilita o método boleto automaticamente) |
| `replyid` | string | ID da mensagem que será respondida |
| `mentions` | string | Números para mencionar (separados por vírgula). Em grupo, todo `@número` escrito no texto já vira menção, e `@todos` ou `@all` menciona tod… |
| `delay` | integer | Atraso em milissegundos antes do envio (exibe "digitando..." no WhatsApp) |
| `readchat` | boolean | Marca o chat como lido após enviar a mensagem |
| `readmessages` | boolean | Marca mensagens recentes como lidas após o envio |
| `async` | boolean | Enfileira o envio para processamento assíncrono |
| `track_source` | string | Origem de rastreamento (ex.: chatwoot, crm-interno) |
| `track_id` | string | Identificador de rastreamento (aceita valores duplicados) |

### POST /message/payment/status — Atualizar pagamento e pedido

Envia ao cliente uma atualização de um pedido originado por `POST /send/request-payment`. No campo `id`, envie o `id` ou o `messageid` retornado pela solicitação. `paid` é opcional: quando omitido, somente o estado do p…

| campo | tipo | o que é |
|---|---|---|
| *`id` | string | Aceita o `id` ou o `messageid` da solicitação de pagamento enviada. |
| *`status` | string: payment_requested / preparing_to_ship / shipped / delivered / completed / canceled | Novo estado do pedido. |
| `paid` | boolean | `true` confirma o pagamento; `false` marca como pendente. Omitir para não alterar. |
| `note` | string |  |

### POST /send/pix-button — Enviar botão PIX

Envia um botão nativo do WhatsApp que abre para pagamento PIX com a chave informada. O usuário visualiza o detalhe do recebedor, nome e chave. ## Regras principais - `pixType` aceita: `CPF`, `CNPJ`, `PHONE`, `EMAIL`, `E…

| campo | tipo | o que é |
|---|---|---|
| *`number` | string | ID do chat para o qual a mensagem será enviada. Pode ser um número de telefone em formato internacional, um ID de grupo (`@g.us`), um ID de… |
| *`pixType` | string | Tipo da chave PIX. Valores aceitos: CPF, CNPJ, PHONE, EMAIL ou EVP |
| *`pixKey` | string | Valor da chave PIX (CPF/CNPJ/telefone/email/EVP) |
| `pixName` | string | Nome exibido como recebedor do PIX (padrão "Pix" se vazio) |
| `async` | boolean | Enfileira o envio para processamento assíncrono |
| `delay` | integer | Atraso em milissegundos antes do envio (exibe "digitando..." no WhatsApp) |
| `readchat` | boolean | Marca o chat como lido após enviar a mensagem |
| `readmessages` | boolean | Marca mensagens recentes como lidas após o envio |
| `replyid` | string | ID da mensagem que será respondida |
| `mentions` | string | Lista de números mencionados separados por vírgula |
| `track_source` | string | Origem de rastreamento (ex.: chatwoot, crm-interno) |
| `track_id` | string | Identificador de rastreamento (aceita valores duplicados) |

### POST /send/event — Enviar evento

Envia um convite de evento para um contato ou grupo. Informe `startTime` em segundos ou milissegundos Unix; `endTime` é opcional. Uma resposta do convidado chega como mensagem do tipo `EventResponseMessage`, com a escol…

| campo | tipo | o que é |
|---|---|---|
| *`number` | string |  |
| *`name` | string |  |
| `description` | string |  |
| *`startTime` | integer | Início em segundos ou milissegundos Unix. |
| `endTime` | integer | Fim em segundos ou milissegundos Unix; não pode preceder o início. |
| `location` | object |  |
| `joinLink` | string | Link HTTPS obrigatório se `isScheduleCall=true`. |
| `extraGuestsAllowed` | boolean |  |
| `isScheduleCall` | boolean |  |
| `isCanceled` | boolean |  |
| `hasReminder` | boolean |  |
| `reminderOffsetSec` | integer |  |
| `replyid` | string |  |
| `mentions` | string |  |
| `delay` | integer |  |
| `readchat` | boolean |  |
| `readmessages` | boolean |  |
| `async` | boolean |  |
| `track_source` | string |  |
| `track_id` | string |  |

## Mensagem Async

### GET /message/async — Consultar fila async de envio direto

Retorna um resumo simples da fila de envio `async=true` da instância atual autenticada. Este endpoint cobre apenas mensagens diretas enviadas com `async=true`. Ele **não** representa: - campanhas de envio em massa do se…

### DELETE /message/async — Limpar fila async de envio direto

Cancela toda a fila de envio `async=true` da instância e marca as mensagens pendentes como `Canceled`. Este endpoint atua apenas nos envios diretos com `async=true`. Ele **não** afeta: - campanhas do sender (`/sender/*`…

### POST /instance/updateDelaySettings — Configurar delay entre mensagens async

Configura o intervalo de tempo entre mensagens diretas enviadas com `async=true`. ### Detalhes - Configuração aplicada apenas à fila interna de mensagens async - Afeta mensagens enviadas pelos endpoints de envio com `as…

| campo | tipo | o que é |
|---|---|---|
| *`msg_delay_min` | integer | Delay mínimo em segundos (0 = sem delay) |
| *`msg_delay_max` | integer | Delay máximo em segundos |

## Ações na mensagem e Buscar

### POST /message/download — Baixar arquivo de uma mensagem

Baixa o arquivo associado a uma mensagem de mídia (imagem, vídeo, áudio, documento ou sticker). ## Parâmetros - **id** (string, obrigatório): ID da mensagem - **return_base64** (boolean, default: false): Inclui o arquiv…

| campo | tipo | o que é |
|---|---|---|
| *`id` | string | ID da mensagem contendo o arquivo |
| `return_base64` | boolean | Inclui o conteúdo em base64. Evite em arquivos grandes; versões futuras poderão limitar arquivos maiores que 5 MB |
| `generate_mp3` | boolean | Para áudios, define formato de retorno (true=MP3, false=OGG) |
| `return_link` | boolean | Mantido para compatibilidade. A URL pública é sempre retornada em fileURL |
| `transcribe` | boolean | Se verdadeiro, transcreve áudios para texto |
| `openai_apikey` | string | Chave da API OpenAI para transcrição (opcional) |
| `download_quoted` | boolean | Se verdadeiro, baixa mídia da mensagem citada ao invés da mensagem principal |

### POST /message/find — Buscar mensagens em um chat

Busca mensagens com múltiplos filtros disponíveis. Este endpoint permite: 1. **Busca por ID específico**: Use `id` para encontrar uma mensagem exata 2. **Filtrar por chat**: Use `chatid` para mensagens de uma conversa e…

| campo | tipo | o que é |
|---|---|---|
| `id` | string | ID específico da mensagem para busca exata |
| `chatid` | string | ID do chat no formato internacional |
| `messageType` | string | Tipo da mensagem. Use `call` com `limit` e `offset` para o histórico de ligações. |
| `track_source` | string | Origem do rastreamento para filtrar mensagens |
| `track_id` | string | ID de rastreamento para filtrar mensagens |
| `limit` | integer | Número máximo de mensagens a retornar (padrão 100, sem máximo). Para muitas mensagens, prefira páginas de até 1000 e avance com `pagination… |
| `offset` | integer | Deslocamento para paginacao (0 retorna as mensagens mais recentes) |

### POST /message/status — Status da mensagem em grupo

Mostra quem recebeu e quem leu uma mensagem que você enviou num grupo: primeiro um resumo com os totais, depois a lista de cada participante. `source` diz de onde veio a resposta. - `source: "memory"`: depois que esta r…

| campo | tipo | o que é |
|---|---|---|
| *`id` | string | ID da mensagem (completo ou curto). |
| `state` | string: Delivered / Read / Played | Só as confirmações deste estado. Sem ele, todas. |
| `limit` | integer | Itens por página. Acima de 500 usa 500. |
| `offset` | integer | Deslocamento base zero; use o `pagination.nextOffset` da página anterior. |

### POST /message/history-sync — Solicitar histórico sob demanda de um chat

Solicita ao WhatsApp um sync sob demanda de mensagens antigas de um chat, para trás a partir de uma mensagem de referência (âncora). Para recuperar uma mensagem salva que não abriu (`messageType: "error"` no `/message/f…

| campo | tipo | o que é |
|---|---|---|
| `messageid` | string | ID da mensagem de referência usada para buscar mensagens mais antigas do chat. |
| *`number` | string | JID completo do chat. |
| `count` | integer | Quantidade desejada de mensagens no sync. |
| `timestamp` | integer | Timestamp da mensagem de referência, em milissegundos ou segundos. Opcional; vem no `next_request` para a referência funcionar mesmo antes … |
| `fromMe` | boolean | Indica se a mensagem de referência foi enviada pela conta conectada. Opcional; vem no `next_request`. |
| `requestId` | string | Identificador opcional escolhido pelo cliente; quando omitido, a API gera um UUID. Retorna como request_id. Use um id novo por pedido: um i… |
| `fallbackMode` | string: try_alternates / exact | Para onde o pedido é enviado. `try_alternates` (padrão): em conversa individual, envia pelo número e pelo LID do chat, porque o celular gua… |
| `sync` | boolean | Segura a resposta até o resultado do pedido, por até `timeoutMs`. Veja "Modo síncrono". |
| `timeoutMs` | integer | Só com `sync: true`: espera máxima em milissegundos. Valores maiores viram 25000. |

### POST /message/reload — Recuperar mensagem que não abriu

Pede ao celular conectado uma nova cópia de uma mensagem que chegou sem abrir. Quando uma mensagem chega e não pode ser aberta, a API já pede uma cópia ao celular automaticamente. Se a cópia não vier, a mensagem fica sa…

| campo | tipo | o que é |
|---|---|---|
| `id` | string | ID da mensagem como o `/message/find` devolve (campo `id`). |
| `messageid` | string | ID da mensagem no WhatsApp (campo `messageid`). Alternativa ao `id`. |

### POST /message/markread — Marcar mensagens como lidas

Marca uma ou mais mensagens como lidas. Este endpoint permite: 1. Marcar múltiplas mensagens como lidas de uma vez 2. Atualizar o status de leitura no WhatsApp 3. Sincronizar o status de leitura entre dispositivos Exemp…

| campo | tipo | o que é |
|---|---|---|
| *`id` | array | Lista de IDs das mensagens a serem marcadas como lidas |

### POST /message/react — Enviar reação a uma mensagem

Envia uma reação (emoji) a uma mensagem específica. Informe apenas `id` e `text`. O chat e o autor da mensagem alvo são obtidos da mensagem salva na instância. Este endpoint permite: 1. Adicionar ou remover reações em m…

| campo | tipo | o que é |
|---|---|---|
| *`text` | string | Emoji Unicode da reação (ou string vazia para remover reação) |
| *`id` | string | ID da mensagem que receberá a reação |

### POST /message/delete — Apagar Mensagem Para Todos

Apaga uma mensagem para todos os participantes da conversa. **Status de grupo:** apagar um status publicado em grupo só o tira do aparelho de quem publicou. Os membros continuam vendo até ele expirar. ### Funcionalidade…

| campo | tipo | o que é |
|---|---|---|
| *`id` | string | ID da mensagem a ser apagada |

### POST /message/edit — Edita uma mensagem enviada

Edita o conteúdo de uma mensagem já enviada usando a funcionalidade nativa do WhatsApp. Use esta operação para corrigir o texto de uma mensagem enviada pela própria instância. A resposta retorna a mensagem atualizada e …

| campo | tipo | o que é |
|---|---|---|
| *`id` | string | ID completo retornado pela API ou apenas o messageid |
| *`text` | string | Novo conteúdo de texto da mensagem |

### POST /message/pin — Fixa ou desafixa uma mensagem

Fixa ou desafixa uma mensagem específica usando a funcionalidade nativa do WhatsApp. Use esta operação para destacar uma mensagem importante em uma conversa individual ou grupo. A resposta registra a ação e ela também a…

| campo | tipo | o que é |
|---|---|---|
| *`id` | string | ID completo retornado pela API ou apenas o `messageid` |
| `pin` | boolean | Define se a mensagem deve ser fixada (`true`) ou desafixada (`false`) |
| `duration` | integer | Duração do pin em dias. Valores aceitos: `1`, `7` ou `30`. Qualquer outro valor cai para `30`. |

## Grupos e Comunidades

### POST /group/create — Criar um novo grupo

Cria um grupo com participantes iniciais opcionais. O WhatsApp inclui o criador automaticamente. Envie `participants: []`, omita o campo ou use `null` para criar um grupo somente com o criador. Informar apenas o próprio…

| campo | tipo | o que é |
|---|---|---|
| *`name` | string | Nome do grupo |
| `participants` | vários | Convidados iniciais opcionais. Vazio, omitido ou null cria o grupo somente com o criador, incluído automaticamente pelo WhatsApp. |

### POST /group/info — Consultar detalhes e membros de um grupo

Use esta operação depois de selecionar um grupo na listagem. Informe apenas `groupjid` para receber dados, participantes conhecidos e permissões daquele grupo. Fotos e informações da comunidade relacionada são incluídas…

| campo | tipo | o que é |
|---|---|---|
| *`groupjid` | string | Identificador único do grupo (JID) |
| `getInviteLink` | boolean | Opcional/avançado: solicita o convite, disponível somente para administrador com permissão confirmada. |
| `getRequestsParticipants` | boolean | Opcional/avançado: solicita pedidos de entrada, disponíveis somente para administrador com permissão confirmada. |
| `force` | boolean | Avançado: solicita atualização remota. O uso normal precisa apenas de groupjid. |

### POST /group/inviteInfo — Obter informações de um grupo pelo código de convite

Mostra os dados de um grupo a partir do link de convite ou do código, sem entrar nele. Use para conferir nome, participantes e restrições antes de chamar `POST /group/join`.

| campo | tipo | o que é |
|---|---|---|
| *`invitecode` | string | Código de convite ou URL completo do grupo. Pode ser um código curto ou a URL completa do WhatsApp. |

### GET /group/invitelink/{groupJID} — Gerar link de convite para um grupo

Retorna o link de convite para o grupo especificado. Esta operação requer que a conta conectada seja administradora do grupo.

Parâmetros: `groupJID` (path, obrigatório)

### POST /group/join — Entrar em um grupo usando código de convite

Entra num grupo pelo link de convite do grupo (`https://chat.whatsapp.com/<código>`) ou só pelo código. Aceita apenas o link de convite. O código de um convite individual (o cartão "Entrar no grupo" recebido numa conver…

| campo | tipo | o que é |
|---|---|---|
| *`invitecode` | string | Código do link de convite ou o link completo. Formatos aceitos: - Código: "IYnl5Zg9bUcJD32rJrDzO7" - Link: "https://chat.whatsapp.com/IYnl5… |

### POST /group/leave — Sair de um grupo

Remove o usuário atual de um grupo específico do WhatsApp. Requisitos: - O usuário deve estar conectado a uma instância válida - O usuário deve ser um membro do grupo Comportamentos: - Se o usuário for o último administ…

| campo | tipo | o que é |
|---|---|---|
| *`groupjid` | string | Identificador único do grupo (JID) - Formato: número@g.us - Exemplo válido: 120363324255083289@g.us |

### GET /group/list — Listar todos os grupos (legado)

Mantido para integrações existentes. Retorna a coleção de grupos sem paginação e pode produzir uma resposta grande. Para novas integrações, prefira POST /group/list. ### Opções avançadas `noParticipants=true` retorna a …

Parâmetros: `force` (query) · `noParticipants` (query)

### POST /group/list — Listar grupos em páginas (recomendado)

Use esta operação para buscar grupos e escolher qual abrir. Prefira uma página de resumos sem a lista de membros; consulte POST /group/info quando precisar dos detalhes de um grupo. ### Uso recomendado Envie search, lim…

| campo | tipo | o que é |
|---|---|---|
| `limit` | integer | Quantidade maxima de resultados por pagina (padrao 50, maximo 1000) |
| `offset` | integer | Deslocamento base zero |
| `search` | string | Busca por nome, tópico, JID ou nome da comunidade pai. |
| `force` | boolean | Avançado: solicita atualização remota. Não é necessário no fluxo normal; não use em polling contínuo. |
| `noParticipants` | boolean | Compatibilidade: true retorna resumos sem membros, como no exemplo recomendado. O default HTTP continua false. |

### POST /group/resetInviteCode — Resetar código de convite do grupo

Gera um novo código de convite para o grupo, invalidando o código de convite anterior. Somente administradores do grupo podem realizar esta ação. Principais características: - Invalida o link de convite antigo - Cria um…

| campo | tipo | o que é |
|---|---|---|
| *`groupjid` | string | Identificador único do grupo (JID) |

### POST /group/updateAnnounce — Configurar permissões de envio de mensagens no grupo

Define as permissões de envio de mensagens no grupo, permitindo restringir o envio apenas para administradores. Quando ativado (announce=true): - Apenas administradores podem enviar mensagens - Outros participantes pode…

| campo | tipo | o que é |
|---|---|---|
| *`groupjid` | string | Identificador único do grupo no formato xxxx@g.us |
| *`announce` | boolean | Controla quem pode enviar mensagens no grupo |

### POST /group/updateJoinApproval — Configurar aprovação para entrada no grupo

Define se novos participantes precisam ser aprovados antes de entrar no grupo. No objeto retornado em `group` e também em `/group/info`, esse estado aparece no campo `IsJoinApprovalRequired`. Quando ativado (`IsJoinAppr…

| campo | tipo | o que é |
|---|---|---|
| *`groupjid` | string | Identificador único do grupo no formato xxxx@g.us |
| *`IsJoinApprovalRequired` | boolean | Define se a entrada no grupo exige aprovação; reflete no campo `IsJoinApprovalRequired` |

### POST /group/updateMemberAddMode — Configurar quem pode adicionar novos membros ao grupo

Define quem tem permissão para adicionar novos participantes diretamente ao grupo. No objeto retornado em `group` e também em `/group/info`, esse estado aparece no campo `MemberAddMode`. Valores aceitos em `MemberAddMod…

| campo | tipo | o que é |
|---|---|---|
| *`groupjid` | string | Identificador único do grupo no formato xxxx@g.us |
| *`MemberAddMode` | string: admin_add / all_member_add | Define quem pode adicionar novos membros ao grupo; reflete no campo `MemberAddMode` |

### POST /group/updateDescription — Atualizar descrição do grupo

Altera a descrição (tópico) do grupo WhatsApp especificado. Requer que o usuário seja administrador do grupo. A descrição aparece na tela de informações do grupo e pode ser visualizada por todos os participantes.

| campo | tipo | o que é |
|---|---|---|
| *`groupjid` | string | JID (ID) do grupo no formato xxxxx@g.us |
| *`description` | string | Nova descrição/tópico do grupo |

### POST /group/ephemeral — Configurar mensagens temporárias em grupo

Define o temporizador de mensagens temporárias (disappearing messages) de um grupo. Valores aceitos para a duração: - `0` ou `off` para desativar - `1d` - `7d` - `90d` Observações: - este endpoint é apenas para grupos -…

| campo | tipo | o que é |
|---|---|---|
| *`groupjid` | string | JID do grupo no formato xxxxx@g.us |
| *`duration` | vários | Duração desejada para mensagens temporárias |

### POST /group/updateImage — Atualizar imagem do grupo

Altera a imagem do grupo especificado. A imagem pode ser enviada como URL ou como string base64. Requisitos da imagem: - Formato: JPEG - Resolução máxima: 640x640 pixels - Imagens maiores ou diferente de JPEG não são ac…

| campo | tipo | o que é |
|---|---|---|
| *`groupjid` | string | JID do grupo |
| *`image` | string | URL da imagem, string base64 ou "remove"/"delete" para remover. A imagem deve estar em formato JPEG e ter resolução máxima de 640x640. |

### POST /group/updateLocked — Configurar permissão de edição do grupo

Define se apenas administradores podem editar as informações do grupo. Quando bloqueado (locked=true), apenas administradores podem alterar nome, descrição, imagem e outras configurações do grupo. Quando desbloqueado (l…

| campo | tipo | o que é |
|---|---|---|
| *`groupjid` | string | Identificador único do grupo (JID) |
| *`locked` | boolean | Define permissões de edição: - true = apenas admins podem editar infos do grupo - false = qualquer participante pode editar infos do grupo |

### POST /group/updateName — Atualizar nome do grupo

Altera o nome de um grupo do WhatsApp. Apenas administradores do grupo podem realizar esta operação. O nome do grupo deve seguir as diretrizes do WhatsApp e ter entre 1 e 25 caracteres.

| campo | tipo | o que é |
|---|---|---|
| *`groupjid` | string | Identificador único do grupo no formato JID |
| *`name` | string | Novo nome para o grupo |

### POST /group/updateParticipants — Gerenciar participantes do grupo

Gerencia participantes do grupo através de diferentes ações: - Adicionar ou remover participantes - Promover ou rebaixar administradores - Aprovar ou rejeitar solicitações pendentes Requer que o usuário seja administrad…

| campo | tipo | o que é |
|---|---|---|
| *`groupjid` | string | JID (identificador) do grupo |
| *`action` | string: add / remove / promote / demote / approve / reject | Ação a ser executada: - add: Adicionar participantes ao grupo - remove: Remover participantes do grupo - promote: Promover participantes a … |
| *`participants` | array | Lista de números de telefone ou JIDs dos participantes. Para números de telefone, use formato internacional sem '+' ou espaços. |

### POST /community/create — Criar uma comunidade

Cria uma nova comunidade no WhatsApp. Uma comunidade é uma estrutura que permite agrupar múltiplos grupos relacionados sob uma única administração. A comunidade criada inicialmente terá apenas o grupo principal (announc…

| campo | tipo | o que é |
|---|---|---|
| *`name` | string | Nome da comunidade |

### POST /community/editgroups — Gerenciar grupos em uma comunidade

Adiciona ou remove grupos de uma comunidade do WhatsApp. Apenas administradores da comunidade podem executar estas operações. ## Funcionalidades - Adicionar múltiplos grupos simultaneamente a uma comunidade - Remover gr…

| campo | tipo | o que é |
|---|---|---|
| *`community` | string | JID (identificador único) da comunidade |
| *`action` | string: add / remove | Tipo de operação a ser realizada: * add - Adiciona grupos à comunidade * remove - Remove grupos da comunidade |
| *`groupjids` | array | Lista de JIDs dos grupos para adicionar ou remover |

## Newsletters e Canais

### POST /newsletter/create — Criar canal

Cria um novo canal/newsletter no WhatsApp. Observações: - `name` é obrigatório - `picture` é opcional - `picture` aceita URL HTTP/HTTPS, base64 puro ou data URI - imagens acima de 1 MB são rejeitadas

| campo | tipo | o que é |
|---|---|---|
| *`name` | string |  |
| `description` | string |  |
| `picture` | string | URL, base64 puro ou data URI da imagem do canal. |

### GET /newsletter/list — Listar canais inscritos

Lista os canais seguidos pela conta conectada. Use para montar uma tela de canais antes de consultar posts, silenciar notificações ou deixar de seguir.

### POST /newsletter/info — Buscar informações de um canal

Retorna nome, descrição, imagem e demais informações disponíveis de um canal pelo `jid`. Use antes de exibir o canal ou executar ações administrativas.

| campo | tipo | o que é |
|---|---|---|
| *`jid` | string | JID do canal. Aceita o formato completo `120363123456789012@newsletter` ou apenas o identificador numérico. |

### POST /newsletter/link — Buscar canal por link-chave de convite

Resolve uma chave de convite e apresenta as informações do canal antes da entrada, sem exigir que a conta já siga esse canal.

| campo | tipo | o que é |
|---|---|---|
| *`key` | string | Chave do convite do canal. |

### POST /newsletter/subscribe — Assinar live updates temporários de um canal

Assina temporariamente os live updates internos do WhatsApp para um canal. Observação: - esta rota retorna apenas a duração da assinatura temporária - isso não cria um novo evento de webhook

| campo | tipo | o que é |
|---|---|---|
| *`jid` | string | JID do canal. Aceita o formato completo `120363123456789012@newsletter` ou apenas o identificador numérico. |

### POST /newsletter/messages — Buscar mensagens de um canal

Busca diretamente no WhatsApp os posts/mensagens de um canal (newsletter). Esta rota não depende de mensagens salvas localmente e é útil para: - carregar o histórico recente de posts de um canal - paginar mensagens ante…

| campo | tipo | o que é |
|---|---|---|
| *`jid` | string | JID do canal. Aceita o formato completo `120363123456789012@newsletter` ou apenas o identificador numérico. |
| `count` | integer | Quantidade de mensagens/posts a buscar. |
| `beforeid` | integer | Retorna mensagens anteriores ao `serverid` informado. Use para paginação retroativa. |

### POST /newsletter/messages/edit — Editar mensagem recente de um canal

Edita o conteúdo de um post recente de newsletter diretamente no WhatsApp. Esta rota: - nao depende de mensagens salvas localmente - busca a mensagem recente diretamente no canal do WhatsApp - localiza o post por `messa…

| campo | tipo | o que é |
|---|---|---|
| *`jid` | string | JID do canal. Aceita o formato completo `120363123456789012@newsletter` ou apenas o identificador numérico. |
| `messageid` | string | ID lógico da mensagem no canal. |
| `serverid` | integer | Identificador sequencial do post no canal. |
| `text` | string | Novo texto ou nova legenda do post. |
| `caption` | string | Alias de `text` para atualizar a legenda de posts de mídia. |
| `mediahandle` | string | Handle de mídia já conhecido, usado quando a edição precisa preservar a mídia do post. |
| `count` | integer | Quantidade de mensagens buscadas por página ao localizar o post. |
| `maxpages` | integer | Quantidade máxima de páginas buscadas ao localizar o post. |

### POST /newsletter/messages/delete — Deletar mensagem recente de um canal

Apaga um post recente de newsletter diretamente no WhatsApp. Esta rota: - nao depende de mensagens salvas localmente - revoga o post diretamente no canal do WhatsApp - aceita localizar o post por `messageid` ou `serveri…

| campo | tipo | o que é |
|---|---|---|
| *`jid` | string | JID do canal. Aceita o formato completo `120363123456789012@newsletter` ou apenas o identificador numérico. |
| `messageid` | string | ID lógico da mensagem no canal. |
| `serverid` | integer | Identificador sequencial do post no canal. |
| `count` | integer | Quantidade de mensagens buscadas por página ao localizar o post. |
| `maxpages` | integer | Quantidade máxima de páginas buscadas ao localizar o post. |

### POST /newsletter/viewed — Marcar posts do canal como visualizados

Marca um ou mais posts do canal como visualizados usando `serverid`. Observações: - envie `serverids` com uma lista de posts

| campo | tipo | o que é |
|---|---|---|
| *`jid` | string | JID do canal. Aceita o formato completo `120363123456789012@newsletter` ou apenas o identificador numérico. |
| *`serverids` | array |  |

### POST /newsletter/reaction — Reagir a um post do canal

Envia, altera ou remove uma reação de um post do canal. Observações: - `serverid` identifica o post alvo - `reaction` define o emoji - envie `reaction` vazio para remover a reação - `reactionmessageid` é opcional; se om…

| campo | tipo | o que é |
|---|---|---|
| *`jid` | string | JID do canal. Aceita o formato completo `120363123456789012@newsletter` ou apenas o identificador numérico. |
| *`serverid` | integer |  |
| `reaction` | string |  |
| `reactionmessageid` | string |  |

### POST /newsletter/follow — Seguir canal

Faz a conta conectada seguir um canal, que então passa a aparecer na listagem e fica disponível para consulta de posts.

| campo | tipo | o que é |
|---|---|---|
| *`jid` | string | JID do canal. Aceita o formato completo `120363123456789012@newsletter` ou apenas o identificador numérico. |

### POST /newsletter/unfollow — Deixar de seguir canal

Remove o canal da lista seguida pela conta conectada sem apagar o canal nem seus posts.

| campo | tipo | o que é |
|---|---|---|
| *`jid` | string | JID do canal. Aceita o formato completo `120363123456789012@newsletter` ou apenas o identificador numérico. |

### POST /newsletter/mute — Silenciar canal

Silencia as notificações de um canal sem deixar de segui-lo; os posts continuam disponíveis para consulta.

| campo | tipo | o que é |
|---|---|---|
| *`jid` | string | JID do canal. Aceita o formato completo `120363123456789012@newsletter` ou apenas o identificador numérico. |

### POST /newsletter/unmute — Remover mute do canal

Reativa as notificações de um canal anteriormente silenciado, mantendo a inscrição e o histórico disponíveis.

| campo | tipo | o que é |
|---|---|---|
| *`jid` | string | JID do canal. Aceita o formato completo `120363123456789012@newsletter` ou apenas o identificador numérico. |

### POST /newsletter/delete — Deletar canal

Exclui um canal administrado pela conta conectada. Para apenas parar de acompanhar um canal, use a operação de deixar de seguir.

| campo | tipo | o que é |
|---|---|---|
| *`jid` | string | JID do canal. Aceita o formato completo `120363123456789012@newsletter` ou apenas o identificador numérico. |

### POST /newsletter/picture — Atualizar foto do canal

Atualiza a imagem do canal/newsletter. Observações: - `picture` aceita URL HTTP/HTTPS, base64 puro ou data URI - imagens acima de 1 MB são rejeitadas

| campo | tipo | o que é |
|---|---|---|
| *`jid` | string | JID do canal. Aceita o formato completo `120363123456789012@newsletter` ou apenas o identificador numérico. |
| *`picture` | string |  |

### POST /newsletter/name — Atualizar nome do canal

Altera o nome público de um canal administrado pela conta conectada, facilitando sua identificação pelos participantes.

| campo | tipo | o que é |
|---|---|---|
| *`jid` | string | JID do canal. Aceita o formato completo `120363123456789012@newsletter` ou apenas o identificador numérico. |
| *`name` | string |  |

### POST /newsletter/description — Atualizar descrição do canal

Atualiza a descrição pública do canal para explicar o tema, a frequência e o conteúdo publicado.

| campo | tipo | o que é |
|---|---|---|
| *`jid` | string | JID do canal. Aceita o formato completo `120363123456789012@newsletter` ou apenas o identificador numérico. |
| `description` | string |  |

### POST /newsletter/settings — Atualizar configurações do canal

Atualiza configurações do canal/newsletter. Atualmente, esta rota controla `reactionCodes`. Valores aceitos: - `all` - `basic` - `none` - `blocklist`

| campo | tipo | o que é |
|---|---|---|
| *`jid` | string | JID do canal. Aceita o formato completo `120363123456789012@newsletter` ou apenas o identificador numérico. |
| *`reactionCodes` | string |  |

### POST /newsletter/search — Pesquisar canais públicos

Pesquisa canais/newsletters públicos no diretório do WhatsApp pelo texto. Observações: - `searchText` é obrigatório: o WhatsApp só pesquisa o diretório por texto - sem `searchText`, a API responde 400 antes de chamar o …

| campo | tipo | o que é |
|---|---|---|
| *`searchText` | string | Texto pesquisado no diretório de canais. |
| `limit` | integer |  |
| `after` | string | Cursor da próxima página, vindo de `response.after`. A API também aceita os apelidos `cursor`, `startCursor` e `start_cursor`. |

### POST /newsletter/admin/invite — Convidar admin do canal

Envia a um telefone um convite para administrar o canal. O acesso só muda depois que o destinatário aceitar.

| campo | tipo | o que é |
|---|---|---|
| *`jid` | string | JID do canal. Aceita o formato completo `120363123456789012@newsletter` ou apenas o identificador numérico. |
| *`phone` | string |  |

### POST /newsletter/admin/accept — Aceitar convite de admin do canal

Aceita um convite pendente e torna a conta conectada administradora do canal informado.

| campo | tipo | o que é |
|---|---|---|
| *`jid` | string | JID do canal. Aceita o formato completo `120363123456789012@newsletter` ou apenas o identificador numérico. |

### POST /newsletter/admin/remove — Remover admin do canal

Remove as permissões administrativas de um participante pelo telefone sem deixar de segui-lo automaticamente.

| campo | tipo | o que é |
|---|---|---|
| *`jid` | string | JID do canal. Aceita o formato completo `120363123456789012@newsletter` ou apenas o identificador numérico. |
| *`phone` | string |  |

### POST /newsletter/admin/revoke — Revogar convite de admin do canal

Cancela um convite de administrador que ainda não foi aceito; administradores ativos não são removidos por esta operação.

| campo | tipo | o que é |
|---|---|---|
| *`jid` | string | JID do canal. Aceita o formato completo `120363123456789012@newsletter` ou apenas o identificador numérico. |
| *`phone` | string |  |

### POST /newsletter/owner/transfer — Transferir dono do canal

Transfere a propriedade do canal para outro telefone. Observações: - `phone` é obrigatório - `quitAdmin=true` remove o dono anterior da posição de admin após a transferência

| campo | tipo | o que é |
|---|---|---|
| *`jid` | string | JID do canal. Aceita o formato completo `120363123456789012@newsletter` ou apenas o identificador numérico. |
| *`phone` | string |  |
| `quitAdmin` | boolean |  |

## Webhooks e SSE

### GET /webhook — Ver Webhook da Instância

Retorna a configuração atual do webhook da instância, incluindo: - URL configurada - Eventos ativos - Filtros aplicados - Configurações adicionais - Saúde da entrega (`health`) Exemplo de resposta: ```json [ { "id": "12…

### POST /webhook — Configurar Webhook da Instância

Gerencia a configuração de webhooks para receber eventos em tempo real da instância. Permite gerenciar múltiplos webhooks por instância através do campo ID e action. ### 🚀 Modo Simples (Recomendado) **Uso mais fácil - …

| campo | tipo | o que é |
|---|---|---|
| `id` | string | ID único do webhook (necessário para update/delete) |
| `enabled` | boolean | Habilita/desabilita o webhook |
| *`url` | string | URL para receber os eventos |
| `events` | array | Lista de eventos monitorados |
| `excludeMessages` | array | Filtros para excluir tipos de mensagens |
| `addUrlEvents` | boolean | Adiciona o tipo do evento como parâmetro na URL. - `false` (padrão): URL normal - `true`: Adiciona evento na URL (ex: `/webhook/message`) |
| `addUrlTypesMessages` | boolean | Adiciona o tipo da mensagem como parâmetro na URL. - `false` (padrão): URL normal - `true`: Adiciona tipo da mensagem (ex: `/webhook/conver… |
| `action` | string: add / update / delete | Ação a ser executada: - add: criar novo webhook - update: atualizar webhook existente (requer id) - delete: remover webhook (requer apenas … |

### GET /webhook/errors — Ver as falhas do webhook local

Retorna as falhas de entrega das últimas 24 horas dos webhooks locais da instância autenticada, da mais nova para a mais velha: até 100 mensagens e até 20 falhas dos outros eventos. Cada item inclui data/hora (`created`…

### GET /sse — Server-Sent Events (SSE)

Receber eventos em tempo real via Server-Sent Events (SSE) ### Funcionalidades principais: - conexão HTTP persistente em `text/event-stream` - seleção granular de tipos de eventos - filtragem de tipos de mensagens - aut…

Parâmetros: `token` (query, obrigatório) · `events` (query, obrigatório) · `excludeMessages` (query)

## Mensagem em massa

### POST /sender/simple — Criar nova campanha (Simples)

Cria uma campanha para enviar a mesma mensagem a vários destinatários com intervalo controlado. Acompanhe a execução em `GET /sender/stats`. **Status de grupo:** com `groupStatus: true`, a campanha publica a mensagem no…

| campo | tipo | o que é |
|---|---|---|
| *`numbers` | array | Lista de números para envio |
| *`type` | string: text / image / video / videoplay / audio / document / contact / location / list / button / poll / carousel / pix | Tipo da mensagem |
| `folder` | string | Nome da campanha de envio |
| *`delayMin` | integer | Delay mínimo entre mensagens em segundos |
| *`delayMax` | integer | Delay máximo entre mensagens em segundos |
| *`scheduled_for` | integer | Timestamp em milissegundos (ou segundos) ou minutos a partir de agora para agendamento. Por timestamp, até 365 dias à frente; em minutos, a… |
| `info` | string | Informações adicionais sobre a campanha |
| `delay` | integer | Delay fixo entre mensagens (opcional) |
| `mentions` | string | Menções na mensagem em formato JSON |
| `text` | string | Texto da mensagem |
| `linkPreview` | boolean | Habilitar preview de links em mensagens de texto. O preview será gerado automaticamente a partir da URL contida no texto. |
| `linkPreviewTitle` | string | Título personalizado para o preview do link (opcional). Vazio usa o título do link; só com espaço (`" "`), o preview sai sem título. |
| `linkPreviewDescription` | string | Descrição personalizada para o preview do link (opcional). Vazia usa a descrição do link; só com espaço (`" "`), o preview sai sem descriçã… |
| `linkPreviewImage` | string | URL ou dados base64 da imagem para o preview do link (opcional) |
| `linkPreviewLarge` | boolean | Se deve usar preview grande ou pequeno (opcional, padrão false) |
| `file` | string | URL da mídia ou arquivo (quando type é image, video, audio, document, etc.). Com type button, a mídia do cabeçalho (imagem, vídeo ou docume… |
| `docName` | string | Nome do arquivo (quando type é document, ou do documento no botão) |
| `fullName` | string | Nome completo (quando type é contact) |
| `phoneNumber` | string | Número do telefone (quando type é contact) |
| `organization` | string | Organização (quando type é contact) |
| `email` | string | Email (quando type é contact) |
| `url` | string | URL (quando type é contact) |
| `latitude` | number | Latitude (quando type é location) |
| `longitude` | number | Longitude (quando type é location) |
| `name` | string | Nome do local (quando type é location) |
| `address` | string | Endereço (quando type é location) |
| `footerText` | string | Texto do rodapé (quando type é list, button, poll ou carousel) |
| `buttonText` | string | Texto do botão (quando type é list, button, poll ou carousel) |
| `listButton` | string | Texto do botão da lista (quando type é list) |
| `selectableCount` | integer | Quantidade de opções selecionáveis (quando type é poll) |
| `choices` | array | Lista de opções (quando type é list, button, poll ou carousel). Para carousel, use formato específico com [texto], {imagem} e botões |
| `groupStatus` | boolean | Publica a mensagem no status do grupo em vez de mandar no chat. Só para grupos (`@g.us`) e só `text`, `image` ou `video`. |
| `background_color` | integer | Índice da cor de fundo do status em texto (com `groupStatus`). |
| `font` | integer: 0 / 1 / 2 / 6 / 7 / 8 / 9 / 10 | Fonte do status em texto (com `groupStatus`). |
| `viewOnce` | boolean | Só mídia: visualização única (`image`, `video`, `videoplay`, `audio`, `myaudio`, `ptt`). |
| `forward` | boolean | Marca a mensagem como encaminhada no WhatsApp |
| `pixKey` | string | Só no tipo `pix`: valor da chave PIX (CPF/CNPJ/telefone/email/EVP) |
| `pixType` | string | Só no tipo `pix`: tipo da chave PIX. Valores aceitos: CPF, CNPJ, PHONE, EMAIL ou EVP |
| `pixName` | string | Só no tipo `pix`: nome exibido como recebedor do PIX (padrão "Pix" se vazio) |

### POST /sender/advanced — Criar envio em massa avançado

Cria um novo envio em massa com configurações avançadas, permitindo definir múltiplos destinatários e mensagens com delays personalizados. **Status de grupo:** com `groupStatus: true` numa mensagem, ela é publicada no s…

| campo | tipo | o que é |
|---|---|---|
| `delayMin` | integer | Delay mínimo entre mensagens (segundos) |
| `delayMax` | integer | Delay máximo entre mensagens (segundos) |
| `info` | string | Descrição ou informação sobre o envio em massa |
| `scheduled_for` | integer | Timestamp em milissegundos (date unix, ou segundos) ou minutos a partir de agora para agendamento. Por timestamp, até 365 dias à frente; em… |
| *`messages` | array | Lista de mensagens a serem enviadas |

### POST /sender/edit — Controlar campanha de envio em massa

Permite controlar campanhas de envio de mensagens em massa através de diferentes ações: ## Ações Disponíveis: **🛑 stop** - Pausar campanha - Pausa uma campanha ativa ou agendada - Altera o status para "paused" - Use qu…

| campo | tipo | o que é |
|---|---|---|
| *`folder_id` | string | Identificador único da campanha de envio |
| *`action` | string: stop / continue / delete / reschedule / send_now | Ação a ser executada na campanha: - **stop**: Pausa a campanha (muda para status "paused") - **continue**: Retoma campanha pausada (muda pa… |
| `scheduled_for` | integer | Novo horário, obrigatório na ação `reschedule`. Timestamp em milissegundos ou segundos, ou minutos a partir de agora (até 10.080), com os m… |

### POST /sender/cleardone — Limpar mensagens enviadas

Inicia processo de limpeza de mensagens antigas em lote que já foram enviadas com sucesso. Por padrão, remove mensagens mais antigas que 7 dias.

| campo | tipo | o que é |
|---|---|---|
| `hours` | integer | Quantidade de horas para manter mensagens. Mensagens mais antigas que esse valor serão removidas. |

### DELETE /sender/clearall — Limpar toda fila de mensagens

Remove todas as mensagens da fila de envio em massa, incluindo mensagens pendentes e já enviadas. Esta é uma operação irreversível.

### GET /sender/listfolders — Listar campanhas de envio

Retorna as campanhas de envio em massa da instância atual, ordenadas das mais recentes para as mais antigas. Use esta operação para montar o histórico de campanhas e escolher qual abrir em `POST /sender/listmessages`. U…

Parâmetros: `status` (query)

### POST /sender/listmessages — Listar mensagens de uma campanha

Lista as mensagens de uma campanha com filtro por status e paginação, permitindo acompanhar progresso e localizar falhas.

| campo | tipo | o que é |
|---|---|---|
| *`folder_id` | string | ID da campanha a ser consultada |
| `messageStatus` | string: Scheduled / Sent / Failed | Status das mensagens para filtrar |
| `limit` | integer | Quantidade maxima de itens por pagina |
| `offset` | integer | Deslocamento base zero para paginacao |

### GET /sender/stats — Consultar estado e métricas das campanhas

Retorna uma fotografia do processador de campanhas da instância: estado atual, campanha em execução, ritmo observado e próximo envio agendado. As métricas representam a execução desde a última inicialização do serviço e…

## Bloqueios

### POST /chat/block — Bloqueia ou desbloqueia contato do WhatsApp

Bloqueia ou desbloqueia um contato do WhatsApp. Contatos bloqueados não podem enviar mensagens para a instância e a instância não pode enviar mensagens para eles.

| campo | tipo | o que é |
|---|---|---|
| *`number` | string | Número do WhatsApp no formato internacional (ex. 5511999999999) |
| *`block` | boolean | True para bloquear, False para desbloquear |

### GET /chat/blocklist — Lista contatos bloqueados

Retorna a lista completa de contatos que foram bloqueados pela instância. Esta lista é atualizada em tempo real conforme contatos são bloqueados/desbloqueados.

## Etiquetas

### POST /chat/labels — Gerencia labels de um chat

Atualiza as labels associadas a um chat específico. Este endpoint oferece três modos de operação: 1. **Definir todas as labels** (labelids): Define o conjunto completo de labels para o chat, substituindo labels existent…

| campo | tipo | o que é |
|---|---|---|
| *`number` | string | Número do chat ou grupo |
| `labelids` | array | Lista de IDs das labels a serem aplicadas ao chat (define todas as labels) |
| `add_labelid` | string | ID da label a ser adicionada ao chat |
| `remove_labelid` | string | ID da label a ser removida do chat |

### POST /label/edit — Criar, editar ou deletar etiqueta

Cria, edita ou deleta uma etiqueta da instância. Regras de uso: - Para editar uma etiqueta existente, envie o `labelid` real da etiqueta. - Para criar uma nova etiqueta, envie `labelid: "new"` com `delete: false`. A API…

| campo | tipo | o que é |
|---|---|---|
| *`labelid` | string | ID da etiqueta. Use o ID real para editar/deletar uma etiqueta existente. Use `"new"` para criar uma nova etiqueta quando `delete` for `fal… |
| `name` | string | Novo nome da etiqueta |
| `color` | integer | Código numérico da nova cor (0-19) |
| `delete` | boolean | Indica se a etiqueta deve ser deletada |

### GET /labels — Buscar todas as etiquetas

Lista as etiquetas disponíveis para organizar conversas e filtros da instância. Use os IDs retornados em `POST /chat/labels`.

### POST /labels/refresh — Iniciar recarga de etiquetas do WhatsApp

Inicia uma nova leitura das etiquetas no WhatsApp sem bloquear a requisição. A resposta confirma apenas que a recarga foi iniciada ou que já existe uma recarga em andamento. Para obter a lista atualizada, consulte `GET …

| campo | tipo | o que é |
|---|---|---|
| `force` | boolean | Tente primeiro com `false`. Use `true` apenas quando a recarga padrão não funcionar bem, pois esse modo faz uma nova leitura mais completa … |

## Chats

### POST /chat/delete — Deleta chat

Remove uma conversa, suas mensagens locais ou ambas, conforme as opções enviadas. Você pode escolher: - Deletar o chat do WhatsApp - Limpar a conversa no WhatsApp - Remover o chat do histórico da instância - Remover ape…

| campo | tipo | o que é |
|---|---|---|
| *`number` | string | Número do chat no formato internacional. Para grupos use o ID completo do grupo. |
| `deleteChatDB` | boolean | Se true, remove o chat do histórico da instância |
| `deleteMessagesDB` | boolean | Se true, remove todas as mensagens locais do chat |
| `deleteChatWhatsApp` | boolean | Se true, deleta o chat do WhatsApp. Para grupos, esta operação não é permitida e o chat será apenas limpo. |
| `clearChatWhatsApp` | boolean | Se true, limpa a conversa do chat no WhatsApp (sem sair do chat). Funciona para grupos e conversas individuais. |

### POST /chat/archive — Arquivar/desarquivar chat

Altera o estado de arquivamento de um chat do WhatsApp. - Quando arquivado, o chat é movido para a seção de arquivados no WhatsApp - A ação é sincronizada entre todos os dispositivos conectados - Não afeta as mensagens …

| campo | tipo | o que é |
|---|---|---|
| *`number` | string | Número do telefone (formato E.164) ou ID do grupo |
| *`archive` | boolean | true para arquivar, false para desarquivar |

### POST /chat/ephemeral — Configurar mensagens temporárias em chat privado

Define o temporizador de mensagens temporárias (disappearing messages) de um chat privado. Valores aceitos para a duração: - `0` ou `off` para desativar - `1d` - `7d` - `90d` Observações: - este endpoint é apenas para c…

| campo | tipo | o que é |
|---|---|---|
| *`number` | string | Identificador do chat privado |
| *`duration` | vários | Duração desejada para mensagens temporárias |

### POST /chat/read — Marcar chat como lido/não lido

Atualiza o status de leitura de um chat no WhatsApp. Quando um chat é marcado como lido: - O contador de mensagens não lidas é zerado - O indicador visual de mensagens não lidas é removido - O remetente recebe confirmaç…

| campo | tipo | o que é |
|---|---|---|
| *`number` | string | Identificador do chat no formato: - Para usuários: [número]@s.whatsapp.net (ex: 5511999999999@s.whatsapp.net) - Para grupos: [id-grupo]@g.u… |
| *`read` | boolean | - true: marca o chat como lido - false: marca o chat como não lido |

### POST /chat/mute — Silenciar chat

Silencia notificações de um chat por um período específico. As opções de silenciamento são: * 0 - Remove o silenciamento * 8 - Silencia por 8 horas * 168 - Silencia por 1 semana (168 horas) * -1 - Silencia permanentemen…

| campo | tipo | o que é |
|---|---|---|
| *`number` | string | ID do chat no formato 123456789@s.whatsapp.net ou 123456789-123456@g.us |
| *`muteEndTime` | integer: 0 / 8 / 168 / -1 | Duração do silenciamento: * 0 = Remove silenciamento * 8 = Silencia por 8 horas * 168 = Silencia por 1 semana * -1 = Silencia permanentemen… |

### POST /chat/pin — Fixar/desafixar chat

Fixa ou desafixa um chat no topo da lista de conversas. Chats fixados permanecem no topo mesmo quando novas mensagens são recebidas em outros chats.

| campo | tipo | o que é |
|---|---|---|
| *`number` | string | Número do chat no formato internacional completo (ex: "5511999999999") ou ID do grupo (ex: "123456789-123456@g.us") |
| *`pin` | boolean | Define se o chat deve ser fixado (true) ou desafixado (false) |

### POST /chat/find — Busca chats com filtros

Busca chats com diversos filtros e ordenação. Suporta filtros em todos os campos do chat, paginação e ordenação customizada. Operadores de filtro: - `=` : igualdade exata - `~` : LIKE (contém) - `!~` : NOT LIKE (não con…

| campo | tipo | o que é |
|---|---|---|
| `operator` | string: AND / OR | Operador lógico entre os filtros |
| `sort` | string | Campo para ordenação (+/-campo). Ex -wa_lastMsgTimestamp |
| `limit` | integer | Formato completo: padrão 2000, preservando limit positivo explícito sem novo teto. Formato compacto: padrão 100, máximo 200. Omitido, zero … |
| `offset` | integer | Número de registros a pular (para paginação) |
| `compact` | boolean | Retorna somente a projeção usada em listas/sidebar: identidade, nomes, preview, flags, unread, última mensagem, labels e campos essenciais … |
| `wa_fastid` | string |  |
| `wa_chatid` | string |  |
| `wa_archived` | boolean |  |
| `wa_contactName` | string |  |
| `wa_name` | string |  |
| `name` | string |  |
| `wa_isBlocked` | boolean |  |
| `wa_isGroup` | boolean |  |
| `wa_isGroup_admin` | boolean |  |
| `wa_isGroup_announce` | boolean |  |
| `wa_isGroup_member` | boolean |  |
| `wa_isPinned` | boolean |  |
| `wa_unreadCount` | string | Mensagens não lidas, com operador: `>0` traz as conversas com não lidas. |
| `lead_awaitingReply` | boolean | `true`: conversas em que o contato espera resposta (aguardando você); `false`: as que não esperam. Conversa sem última mensagem não entra e… |
| `wa_label` | string | ID da label aplicada ao chat. Use o valor retornado por `/labels`, não o nome da etiqueta. |
| `wa_notes` | string |  |
| `lead_tags` | string |  |
| `lead_isTicketOpen` | boolean |  |
| `lead_assignedAttendant_id` | string |  |
| `lead_status` | string | Use `=valor` para igualdade explícita. |
| `lead_tag` | string | Retorna chats que contenham exatamente esta tag em `lead_tags`, sem confundir nomes parcialmente iguais. |

### POST /chat/notes — Consultar notas internas do chat

Retorna `wa_notes` de um chat usando apenas os dados já persistidos localmente. Casos de uso: - ler a anotação local já persistida no chat - consultar notas mesmo durante reconexão da sessão do WhatsApp Regras: - envie …

| campo | tipo | o que é |
|---|---|---|
| `number` | string | JID completo do chat |

### POST /chat/notes/refresh — Recarregar notas internas do chat no WhatsApp

Faz uma nova leitura das notas internas do chat no WhatsApp antes de retornar o valor atualizado. Uso recomendado: - tente primeiro com `force=false` - se isso não atualizar a nota corretamente, tente `force=true` - use…

| campo | tipo | o que é |
|---|---|---|
| `number` | string | JID completo do chat |
| `force` | boolean | Tente primeiro com `false`. Use `true` apenas quando a recarga padrão não funcionar bem, pois esse modo faz uma nova leitura mais completa … |

### POST /chat/notes/edit — Editar notas internas do chat

Atualiza `wa_notes` de um chat via app state do WhatsApp e persiste o resultado localmente. Regras: - envie `number` - envie `notes` como campo principal - envie string vazia para limpar a nota do chat

| campo | tipo | o que é |
|---|---|---|
| `number` | string | JID completo do chat |
| `notes` | string | Conteúdo da nota a persistir no chat |

### GET /chat/totalcount — Consultar contadores de chats

Retorna contadores totais e não lidos por estado, etiqueta e atendente. Os arrays são retornados vazios quando ainda não há etiquetas ou atendentes.

### POST /chat/avatar — Consultar avatar de um chat

Retorna a URL temporária da imagem de uma conversa individual ou grupo. Use `preview=true` para solicitar a imagem reduzida ou `preview=false` para solicitar a imagem completa. Quando não houver imagem disponível, a res…

| campo | tipo | o que é |
|---|---|---|
| *`number` | string | Identificador do chat. Aceita número com DDI, JID de usuário, LID conhecido pela instância ou JID de grupo. |
| `preview` | boolean | true solicita preview; false solicita a imagem completa. |
| `force` | boolean | Solicita uma atualização antecipada, respeitando o intervalo mínimo de 20 segundos por imagem e instância. Não use em polling contínuo. |

## Contatos

### GET /contacts — Retorna lista de contatos do WhatsApp

Retorna a lista de contatos do WhatsApp conforme o filtro informado em `contactScope`. O endpoint realiza: - Busca todos os contatos armazenados - Filtra para contatos da agenda, fora da agenda ou todos - Usa `address_b…

Parâmetros: `contactScope` (query)

### POST /contacts/list — Listar todos os contatos com paginacao

Retorna uma lista paginada de contatos da conta do WhatsApp atualmente conectada. Use este endpoint (POST) para controlar `limit` e `offset` via corpo da requisicao. O campo `contactScope` permite escolher entre contato…

| campo | tipo | o que é |
|---|---|---|
| `limit` | integer | Quantidade maxima de resultados por pagina (padrao 100, maximo 1000) |
| `offset` | integer | Deslocamento base zero para paginacao |
| `contactScope` | string: address_book / outside_address_book / all | Define se a busca retorna apenas contatos da agenda, apenas fora da agenda ou todos os contatos conhecidos. |

### POST /contact/add — Adiciona um contato à agenda

Adiciona um novo contato à agenda do celular. O endpoint realiza: - Adiciona o contato à agenda usando o WhatsApp - Usa o campo 'name' tanto para o nome completo quanto para o primeiro nome - Salva as informações do con…

| campo | tipo | o que é |
|---|---|---|
| *`number` | string | Número de telefone no formato internacional com código do país obrigatório. Para Brasil, deve começar com 55. Aceita variações com/sem símb… |
| *`name` | string | Nome completo do contato (será usado como primeiro nome e nome completo) |

### POST /contact/remove — Remove um contato da agenda

Remove um contato da agenda do celular. O endpoint realiza: - Remove o contato da agenda usando o WhatsApp AppState - Atualiza a lista de contatos sincronizada - Retorna confirmação da remoção

| campo | tipo | o que é |
|---|---|---|
| *`number` | string | Número de telefone no formato internacional com código do país obrigatório. Para Brasil, deve começar com 55. Aceita variações com/sem símb… |

### POST /chat/details — Consultar detalhes de um chat

Retorna os dados disponíveis para apresentar ou editar uma conversa: identificação, nomes conhecidos, telefone, foto, estado do chat, dados de lead e informações de grupo quando aplicáveis. Use depois de escolher um cha…

| campo | tipo | o que é |
|---|---|---|
| *`number` | string | Número do telefone ou ID do grupo |
| `preview` | boolean | Controla o tamanho da imagem de perfil retornada: - `true`: Retorna imagem em tamanho preview (menor, otimizada para listagens) - `false` (… |

### POST /chat/check — Verificar Números no WhatsApp

Verifica se números fornecidos estão registrados no WhatsApp e retorna informações detalhadas. ### Funcionalidades: - Verifica múltiplos números simultaneamente - Suporta números individuais e IDs de grupo - Retorna nom…

| campo | tipo | o que é |
|---|---|---|
| *`numbers` | array | Lista de números ou IDs de grupo para verificar |

## Chamadas

### POST /call/make — Iniciar chamada de voz

Inicia uma chamada de voz para um contato específico. Este endpoint permite: 1. Iniciar chamadas de voz para contatos 2. Funciona apenas com números válidos do WhatsApp 3. O contato receberá uma chamada de voz Sem `file…

| campo | tipo | o que é |
|---|---|---|
| *`number` | string | Número do contato no formato internacional (ex: 5511999999999) |
| `call_duration` | integer | Duração máxima da chamada em segundos. Use 0 ou omita para não limitar o áudio por tempo. |
| `fileUrl` | string | Áudio MP3, WAV ou OGG/Opus por URL HTTP(S), data URI ou base64, com até 25 MB. A reprodução começa quando a chamada é atendida. |

### POST /call/reject — Rejeitar chamada recebida

Rejeita uma chamada recebida do WhatsApp. O body pode ser enviado vazio `{}`. Os campos `number` e `id` são opcionais e podem ser usados para especificar uma chamada específica. Exemplo de requisição (recomendado): ```j…

| campo | tipo | o que é |
|---|---|---|
| `number` | string | (Opcional) Número do contato no formato internacional (ex: 5511999999999) |
| `id` | string | (Opcional) ID único da chamada a ser rejeitada |

## Integração Chatwoot

### GET /chatwoot/config — Obter configuração do Chatwoot

Retorna a configuração atual da integração com Chatwoot para a instância. ### Funcionalidades: - Retorna todas as configurações do Chatwoot incluindo credenciais - Mostra status de habilitação da integração - Útil para …

### PUT /chatwoot/config — Atualizar configuração do Chatwoot

Atualiza a configuração da integração com Chatwoot para a instância. ### Funcionalidades: - Configura todos os parâmetros da integração Chatwoot - Reinicializa automaticamente o cliente Chatwoot quando habilitado - Reto…

| campo | tipo | o que é |
|---|---|---|
| *`enabled` | boolean | Habilitar/desabilitar integração com Chatwoot |
| *`url` | string | URL base da instância Chatwoot (sem barra final) |
| *`access_token` | string | Token de acesso da API Chatwoot (obtido em Profile Settings > Access Token) |
| *`account_id` | integer | ID da conta no Chatwoot (visível na URL da conta) |
| *`inbox_id` | integer | ID da inbox no Chatwoot (obtido nas configurações da inbox) |
| `ignore_groups` | boolean | Ignorar mensagens de grupos do WhatsApp na sincronização |
| `sign_messages` | boolean | Assinar mensagens enviadas para WhatsApp com identificação do agente |
| `create_new_conversation` | boolean | Sempre criar nova conversa ao invés de reutilizar conversas existentes |

## Business

### POST /business/get/profile — Obter o perfil comercial

Retorna os dados públicos do perfil comercial da conta conectada. Use para revisar descrição, endereço, categoria e meios de contato antes de atualizar.

| campo | tipo | o que é |
|---|---|---|
| `jid` | string | JID do perfil comercial a consultar |

### GET /business/get/categories — Obter as categorias de negócios

Lista as categorias aceitas pelo perfil comercial. Use os identificadores retornados ao atualizar a categoria da empresa.

### POST /business/update/profile — Atualizar o perfil comercial

Atualiza os dados do perfil comercial da conta do WhatsApp Business atualmente conectada. Todos os campos são opcionais; apenas os enviados serão atualizados.

| campo | tipo | o que é |
|---|---|---|
| `description` | string | Nova descrição do perfil comercial. |
| `address` | string | Novo endereço do perfil comercial. |
| `email` | string | Novo email do perfil comercial. |

### POST /business/catalog/list — Listar os produtos do catálogo

Lista uma página de produtos do catálogo de um perfil comercial no WhatsApp. Observações: - envie apenas `jid` para buscar a primeira página - a paginação pública usa o campo `after` - copie exatamente o valor retornado…

| campo | tipo | o que é |
|---|---|---|
| *`jid` | string | JID do catálogo a consultar |
| `after` | string | Token da próxima página. Use exatamente o valor retornado em `response.next`. |

### POST /business/catalog/info — Obter informações de um produto do catálogo

Retorna os detalhes disponíveis de um produto do catálogo. Use o ID obtido na listagem de produtos para abrir ou revisar um item.

| campo | tipo | o que é |
|---|---|---|
| *`jid` | string | JID do catálogo a consultar |
| *`id` | string | O ID do produto. |

### POST /business/catalog/delete — Deletar um produto do catálogo

Exclui um produto do catálogo comercial. Para retirá-lo da vitrine sem apagar, prefira a operação de ocultar.

| campo | tipo | o que é |
|---|---|---|
| *`id` | string | O ID do produto. |

### POST /business/catalog/show — Mostrar um produto do catálogo

Torna um produto existente visível no catálogo comercial depois de revisar suas informações e disponibilidade.

| campo | tipo | o que é |
|---|---|---|
| *`id` | string | O ID do produto. |

### POST /business/catalog/hide — Ocultar um produto do catálogo

Retira temporariamente um produto da vitrine sem apagá-lo. O item pode ser exibido novamente pela operação correspondente.

| campo | tipo | o que é |
|---|---|---|
| *`id` | string | O ID do produto. |

### POST /business/catalog/save — Criar ou editar um produto do catálogo

Cria um produto quando `id` não é informado ou atualiza o produto indicado. Os preços são strings de inteiros em milésimos da moeda (por exemplo, `19990` = R$ 19,99). `currency` é obrigatória quando há `price`, e `curre…

| campo | tipo | o que é |
|---|---|---|
| `id` | string | Omitir para criar; informar para editar |
| *`name` | string |  |
| `description` | string |  |
| `currency` | string |  |
| `price` | string | Preço em milésimos da moeda |
| `sale_price` | string | Preço promocional em milésimos da moeda |
| `url` | string |  |
| `retailer_id` | string |  |
| `is_hidden` | boolean |  |
| `image_urls` | array | URLs HTTPS de mídia retornadas pelo WhatsApp/Meta; não aceita hosts arbitrários. |
| `video_urls` | array | URLs de vídeos já associados ao produto |
| `image_data` | string | Imagem JPEG ou PNG em base64 ou Data URL, com até 16 MB. |
| `image_url` | string | URL pública HTTPS de uma imagem JPEG ou PNG, com até 16 MB |
| `compliance_category` | string |  |
| `compliance_info` | object |  |
| `width` | integer |  |
| `height` | integer |  |

### GET /business/catalog/collection/list — Listar coleções do catálogo

Lista as coleções do catálogo da instância autenticada. Para a primeira página, não informe `after`. Se a resposta trouxer `response.next`, copie o valor para `after` na próxima chamada. O cursor é opaco. Sem `response.…

Parâmetros: `after` (query)

### POST /business/catalog/collection/create — Criar coleção no catálogo

Cria uma coleção no catálogo da instância autenticada com produtos existentes. Use os IDs retornados pela listagem de produtos.

| campo | tipo | o que é |
|---|---|---|
| *`name` | string |  |
| *`product_ids` | array |  |

### PATCH /business/catalog/collection/{id} — Editar coleção do catálogo

Altera apenas os campos enviados da coleção indicada pelo `id` da URL. Envie pelo menos uma alteração. `add_product_ids` adiciona produtos e `remove_product_ids` remove produtos da coleção sem apagá-los do catálogo.

Parâmetros: `id` (path, obrigatório)

| campo | tipo | o que é |
|---|---|---|
| `name` | string |  |
| `add_product_ids` | array |  |
| `remove_product_ids` | array |  |

### DELETE /business/catalog/collection/{id} — Apagar coleção do catálogo

Apaga uma coleção da instância autenticada. Os produtos não são apagados do catálogo.

Parâmetros: `id` (path, obrigatório)

## Respostas Rápidas

### GET /quick-replies — Listar respostas rápidas

Lista as respostas rápidas da instância, de qualquer tipo, por ordem de atalho.

Parâmetros: `limit` (query) · `offset` (query)

### POST /quick-replies — Criar resposta rápida

Guarda uma mensagem pronta de qualquer tipo: texto, arquivo, contato, localização, menu ou PIX, para usar no atendimento. A mensagem usa o mesmo corpo do envio correspondente; veja a tabela em `message`.

| campo | tipo | o que é |
|---|---|---|
| `shortCut` | string | Atalho para encontrar a resposta (e o que a IA usa para escolher). |
| `aiDescription` | string | Reservado ao atendimento automático. Vazio por padrão. |
| `onWhatsApp` | boolean | Só na criação e só com `kind: text`: cria também no WhatsApp Business. |
| `message` | object | Mensagem guardada: `kind` mais o mesmo corpo do envio correspondente, sem `number` e sem campos de envio (`replyid`, `mentions`, `delay`, `… |

### GET /quick-replies/{id} — Ver resposta rápida

Devolve a resposta rápida pelo `id`.

Parâmetros: `id` (path, obrigatório)

### PATCH /quick-replies/{id} — Editar resposta rápida

Altera só os campos enviados. `message` substitui a mensagem inteira; trocar ou remover um arquivo apaga o anterior. Se outra edição trocar a mensagem ao mesmo tempo, esta volta `409` com `conflict` e nada é gravado. Re…

Parâmetros: `id` (path, obrigatório)

| campo | tipo | o que é |
|---|---|---|
| `shortCut` | string | Atalho para encontrar a resposta (e o que a IA usa para escolher). |
| `aiDescription` | string | Reservado ao atendimento automático. Vazio por padrão. |
| `onWhatsApp` | boolean | Só na criação e só com `kind: text`: cria também no WhatsApp Business. |
| `message` | object | Mensagem guardada: `kind` mais o mesmo corpo do envio correspondente, sem `number` e sem campos de envio (`replyid`, `mentions`, `delay`, `… |

### DELETE /quick-replies/{id} — Apagar resposta rápida

Apaga a resposta rápida e o arquivo guardado, se houver. Respostas no WhatsApp Business são apagadas lá também.

Parâmetros: `id` (path, obrigatório)
