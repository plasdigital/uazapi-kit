# Cuidados: o que evita ban

A Uazapi é **não oficial**. O WhatsApp pode restringir ou banir o número se ele parecer robô. Quase
sempre o número é o WhatsApp de verdade do dono: perder ele é perder os contatos e as conversas.

## Nunca

- Mandar **a mesma mensagem** para muita gente. Texto igual em sequência é exatamente o padrão que o
  WhatsApp procura.
- Disparar em rajada, sem intervalo entre um envio e outro.
- Mandar para lista fria (quem nunca falou com o número, lista comprada, lista de grupo).
- Deixar uma automação responder a ela mesma (`excludeMessages: ["wasSentByApi"]` sempre).
- Repetir um envio que deu timeout sem conferir se o primeiro saiu.
- Compartilhar o `.env.local`, colar o token em site, print ou e-mail, ou subir no GitHub.

## Sempre

- **Para várias pessoas, use o `disparo`**, que já faz tudo abaixo e recusa a lista que não cumpre:
  - texto **diferente** para cada pessoa (nome, abertura, fecho variam);
  - ordem embaralhada;
  - **30 a 60 segundos** aleatórios entre envios (`--min` e `--max`; mínimo 15);
  - para no primeiro erro de sistema (401, 429, 5xx) e grava um log com o número mascarado.
- Comece por quem **já conversou** com o número.
- **Teste uma vez** no seu próprio número; depois, o envio real. Teste repetido também conta como envio.
- Mensagem com cara de conversa: o nome da pessoa, o assunto que ela pediu, sem link encurtado.
- Antes de um disparo, `node uazapi.mjs limites`: se vier **restrito**, pare tudo.

## Formato da lista do disparo

```json
[
  { "numero": "5521999999999", "texto": "Oi, Ana! Seu pedido ficou pronto, pode passar para buscar?" },
  { "numero": "5521988887777", "texto": "Bom dia, Carlos! Sua encomenda já está aqui na loja." }
]
```

```bash
node uazapi.mjs disparo ./lista.json              # prévia: quantos, quanto tempo, os primeiros textos
node uazapi.mjs disparo ./lista.json --confirmar  # envia (demora: rode em segundo plano)
```

Para gerar textos variados, peça à IA: *"monta a lista com uma mensagem diferente para cada um,
variando a abertura e o fecho, chamando pelo primeiro nome"* — e confira antes.

**Grupo é um envio só.** Avisar 10 grupos não é disparo para 10 pessoas, mas também não mande tudo no
mesmo segundo: deixe alguns segundos entre um grupo e outro.

## Se o número desconectar

1. `node uazapi.mjs status` → `disconnected`.
2. `node uazapi.mjs conectar` → abra o `qrcode.png` e leia no celular (WhatsApp → Aparelhos conectados →
   Conectar aparelho). Ou `conectar --telefone 5521...` para receber um código e digitar no celular.
3. Desconectou sozinho várias vezes em pouco tempo, ou apareceu aviso de conta restrita? **Pare as
   automações** e fale com quem administra o servidor.

## Quando a API não oficial não serve

Envio em grande volume, número que não pode correr risco nenhum ou mensagem de marketing para base
grande: aí é a **API oficial** do WhatsApp (Meta), que cobra por mensagem e só começa conversa com
modelo aprovado, mas não bane por volume.
