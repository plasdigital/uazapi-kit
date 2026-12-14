# Comece aqui

Faça uma vez só. Leva uns 5 minutos.

## O que é a Uazapi, em 3 linhas

- É uma API de WhatsApp **não oficial**: ela "liga" um número de WhatsApp a um servidor, e aí um
  programa consegue ler e mandar mensagens por esse número — como o WhatsApp Web faz.
- Cada número ligado se chama **instância**, e cada instância tem um **token** (a senha dela).
- O **servidor** tem um endereço, tipo `https://minhaempresa.uazapi.com`. Um servidor guarda várias instâncias.

## Passo 1 — Pegue o endereço e o token

- **Alguém montou o seu acesso** (uma agência, um parceiro): peça a essa pessoa o **endereço do
  servidor** e o **token da sua instância**. Só isso. Você não precisa do "admin token".
- **Você tem conta própria na Uazapi**: no painel, abra a sua instância e copie o token; o endereço
  é o do seu servidor.

## Passo 2 — Baixe a pasta

No GitHub desta página: botão verde **Code → Download ZIP**. Clique com o botão direito no zip →
**Extrair tudo** → escolha um lugar fácil, por exemplo `Documentos\whatsapp`.

(Se você usa git: `git clone` deste repositório.)

## Passo 3 — Crie o arquivo de chaves

1. Dentro da pasta, ache o arquivo `.env.exemplo`. Se não aparecer, ative **Exibir → Itens ocultos**
   no Explorador de Arquivos.
2. Copie e cole ele na mesma pasta e renomeie a cópia para **`.env.local`**.
3. Abra o `.env.local` no Bloco de Notas e preencha:
   ```
   UAZAPI_URL=https://o-seu-servidor.uazapi.com
   UAZAPI_TOKEN=o-token-da-sua-instancia
   ```
4. Salve.

> Cole o token **no arquivo**, não na conversa com a IA. O arquivo fica só no seu computador.

## Passo 4 — Abra a pasta na IA

- **Claude Code no VS Code**: Arquivo → Abrir pasta → escolha a pasta → abra o Claude (ícone na lateral).
- **Claude Code no terminal**: entre na pasta e rode `claude`.
- **Codex**: abra a pasta no Codex.

A IA lê o `AGENTS.md` sozinha. Para conferir que deu tudo certo, peça:

> *"Confere se o meu WhatsApp está conectado."*

Ela roda `node uazapi.mjs status` e responde. Se disser **connected**, acabou: pode usar.

## Se não estiver conectado

Peça: *"conecta o meu WhatsApp"*. A IA gera um QR Code (`qrcode.png`, na pasta). Abra a imagem e, no
celular: **WhatsApp → Aparelhos conectados → Conectar aparelho**, e aponte para o QR. Ele vence em
cerca de 1 minuto: se vencer, peça de novo.

## Primeiros pedidos para testar

- *"Quais conversas eu ainda não li?"*
- *"Quem está esperando resposta minha?"*
- *"Resume as últimas mensagens do grupo da equipe."*
- *"Esse número tem WhatsApp: 21 99999-9999?"*
- *"Manda 'oi, tudo bem?' para 21 99999-9999."* → ela mostra a prévia e só envia quando você disser **pode mandar**.

## Deu erro?

| A IA diz | O que fazer |
|---|---|
| "Falta UAZAPI_URL" ou "Falta o token" | o `.env.local` não foi achado ou está vazio: confira o nome (com o ponto no começo) e a pasta |
| `HTTP 401` | token errado, ou o número caiu: peça "confere se está conectado" |
| "não parece um número completo" | escreva com DDD: 21 99999-9999 (o 55 do Brasil ela põe sozinha) |
| `node` não é reconhecido | instale o Node em https://nodejs.org (versão LTS) e abra a IA de novo |
