#!/usr/bin/env node
/**
 * uazapi.mjs — o WhatsApp pela Uazapi (API não oficial), na linha de comando.
 * Feito para um agente de IA (Claude Code, Codex) operar o número do dono conversando com ele.
 * Sem dependências: Node 18+. Lê o .env.local da pasta em que você está ou da pasta deste arquivo.
 *
 * O que precisa no .env.local:
 *   UAZAPI_URL=https://<seu-servidor>.uazapi.com     (aceita também UAZAPI_HOST)
 *   UAZAPI_TOKEN=<token da sua instância>             (ou vários: UAZAPI_TOKEN_LOJA, UAZAPI_TOKEN_SUPORTE...)
 *
 * LER (roda direto, não muda nada)
 *   status                                    o número está conectado?
 *   limites                                   o WhatsApp está restringindo o número? (sinal de ban)
 *   conversas [--limite 20] [--nao-lidas] [--grupos|--pessoas] [--aguardando] [--busca "nome"]
 *   mensagens <chat> [--limite 30] [--json]   últimas mensagens de um contato ou grupo, em ordem
 *   contato <numero>                          nome, foto e detalhes de um chat
 *   existe <numero> [numero...]               o número tem WhatsApp?
 *   contatos [--limite 100]                   agenda do WhatsApp
 *   grupos [--busca "nome"]                   grupos em que o número está
 *   grupo <id@g.us>                           membros, admins e travas de um grupo
 *   link-grupo <id@g.us>                      link de convite do grupo
 *   etiquetas                                 etiquetas (labels) do WhatsApp Business
 *   baixar <id-da-mensagem> [--transcrever] [--salvar <pasta>]   mídia recebida (link vale 2 dias)
 *   webhook                                   para onde a instância manda os eventos
 *   ouvir [--segundos 60] [--eventos messages] [--json]   mensagens chegando AO VIVO (SSE), sem webhook
 *   api <GET|POST|...> <rota> ['{json}'|@arquivo.json]    qualquer rota da Uazapi (docs/ROTAS.md)
 *
 * MUDAR O MUNDO (sem --confirmar só mostra a PRÉVIA; com --confirmar executa)
 *   texto <destino> "mensagem" [--responder <id>] [--mencionar-todos] [--digitando 1500]
 *   midia <destino> <arquivo|url> [--legenda "..."] [--tipo image|video|audio|ptt|document|sticker]
 *   localizacao <destino> <latitude> <longitude> [--nome "..."] [--endereco "..."]
 *   cartao <destino> "Nome Completo" <telefone>
 *   enquete <destino> "Pergunta?" "Opção 1" "Opção 2" [...] [--multipla]
 *   reagir <id-da-mensagem> <emoji>           (emoji vazio "" tira a reação)
 *   lido <chat>                               marca a conversa como lida
 *   etiquetar <chat> <id-da-etiqueta> [--remover]
 *   grupo-criar "Nome" <numero> [numero...]
 *   grupo-nome <id@g.us> "Novo nome"          (até 25 caracteres)
 *   grupo-descricao <id@g.us> "texto"
 *   grupo-foto <id@g.us> <foto.jpg>           (JPEG 640x640 baseline)
 *   grupo-membros <id@g.us> <add|remove|promote|demote> <numero> [numero...]
 *   grupo-so-admin <id@g.us> <sim|nao>        só admin manda mensagem?
 *   grupo-sair <id@g.us>
 *   webhook-set <url> [--com-grupos]          liga/edita o webhook (não cria duplicado)
 *   webhook-off                               desliga o webhook
 *   disparo <lista.json> [--min 30 --max 60]  um por um, texto diferente para cada, intervalo aleatório
 *   conectar [--telefone 5521999999999]       gera QR Code (qrcode.png) ou código de pareamento
 *
 * Opções gerais:
 *   --num <NOME>      usa UAZAPI_TOKEN_<NOME> (quando o .env.local tem mais de um número)
 *   --env <arquivo>   usa outro arquivo de chaves
 *   --json            saída crua, para outro script ler
 *
 * <destino>/<chat> = número com DDI e DDD (5521999999999) ou ID de grupo (120363...@g.us).
 * O token nunca é impresso. Rotas perigosas (apagar, desconectar, trocar token) exigem também --perigo.
 */
import { readFileSync, existsSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join, basename, extname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const AQUI = dirname(fileURLToPath(import.meta.url));

// ── argumentos ──────────────────────────────────────────────────────────────
// Opções que são só liga/desliga (não comem o argumento seguinte). Todas as outras levam valor.
const LIGA = new Set(['confirmar', 'perigo', 'json', 'nao-lidas', 'grupos', 'pessoas', 'aguardando', 'transcrever',
  'mencionar-todos', 'remover', 'com-grupos', 'multipla']);
const opcoes = {};
const args = [];
{
  const brutos = process.argv.slice(2);
  for (let i = 0; i < brutos.length; i++) {
    const a = brutos[i];
    if (!/^--[a-z]/.test(a)) { args.push(a); continue; }
    const nome = a.slice(2);
    if (LIGA.has(nome) || i + 1 >= brutos.length) { opcoes[nome] = true; continue; }
    opcoes[nome] = brutos[++i];
  }
}
const flag = (nome, padrao) => (nome in opcoes ? opcoes[nome] : padrao);
const CONFIRMAR = flag('confirmar', false) === true;
const PERIGO = flag('perigo', false) === true;
const JSON_CRU = flag('json', false) === true;
const NUM = flag('num', null);
const ENV_ARQ = flag('env', null);

// ── chaves ──────────────────────────────────────────────────────────────────
function lerEnv(caminho) {
  for (const linha of readFileSync(caminho, 'utf8').split(/\r?\n/)) {
    const m = linha.match(/^\s*(?:export\s+)?([A-Za-z0-9_]+)\s*=\s*(.*)$/);
    if (!m || process.env[m[1]] !== undefined) continue;
    process.env[m[1]] = m[2].replace(/\s+#.*$/, '').trim().replace(/^["']|["']$/g, '');
  }
}
const candidatos = ENV_ARQ ? [resolve(ENV_ARQ)] : [join(process.cwd(), '.env.local'), join(AQUI, '.env.local')];
const envUsado = candidatos.find(existsSync);
if (envUsado) lerEnv(envUsado);

const HOST = (process.env.UAZAPI_URL || process.env.UAZAPI_HOST || '').trim().replace(/\/+$/, '');

function nomesDeToken() {
  return Object.keys(process.env).filter(k => /^UAZAPI_TOKEN_[A-Z0-9_]+$/.test(k) && process.env[k]).map(k => k.slice(13));
}
function token() {
  if (NUM) {
    const t = process.env[`UAZAPI_TOKEN_${String(NUM).toUpperCase()}`];
    if (!t) sair(`Não há UAZAPI_TOKEN_${String(NUM).toUpperCase()} no .env.local. Números com token: ${nomesDeToken().join(', ') || 'nenhum'}.`);
    return t;
  }
  if (process.env.UAZAPI_TOKEN) return process.env.UAZAPI_TOKEN;
  const nomes = nomesDeToken();
  if (nomes.length === 1) return process.env[`UAZAPI_TOKEN_${nomes[0]}`];
  if (nomes.length > 1) sair(`Há ${nomes.length} números no .env.local (${nomes.join(', ')}). Diga qual com --num <NOME>.`);
  sair('Falta o token: crie UAZAPI_TOKEN=<token da instância> no .env.local (modelo em .env.exemplo).');
}
const rotulo = () => (NUM ? String(NUM).toUpperCase() : 'número padrão');

function sair(msg, codigo = 1) {
  console.error(msg);
  process.exit(codigo);
}
function semSegredo(texto) {
  let t = String(texto);
  for (const [k, v] of Object.entries(process.env)) {
    if (/^UAZAPI_(TOKEN|ADMIN)/.test(k) && v && v.length >= 8) t = t.split(v).join('<token>');
  }
  return t;
}

// ── chamada à API ───────────────────────────────────────────────────────────
async function api(metodo, rota, corpo) {
  if (!HOST) sair('Falta UAZAPI_URL no .env.local (ex.: https://seu-servidor.uazapi.com). Modelo em .env.exemplo.');
  const headers = { Accept: 'application/json', token: token() };
  if (corpo !== undefined) headers['Content-Type'] = 'application/json';
  let r;
  try {
    r = await fetch(HOST + rota, { method: metodo, headers, body: corpo === undefined ? undefined : JSON.stringify(corpo) });
  } catch (e) {
    sair(`Sem resposta do servidor (${e.cause?.code || e.message}). Confira a UAZAPI_URL e a internet.`);
  }
  const txt = await r.text();
  let json;
  try { json = JSON.parse(txt); } catch { json = txt; }
  if (!r.ok) {
    const corpoErro = semSegredo(typeof json === 'string' ? json : JSON.stringify(json)).slice(0, 600);
    console.error(`HTTP ${r.status} em ${metodo} ${rota}: ${corpoErro}`);
    console.error(r.status === 401 && rota === '/instance/status'
      ? '→ Token recusado. Confira o UAZAPI_TOKEN (e a UAZAPI_URL) no .env.local, sem espaço sobrando. Se estiver certo, a instância pode ter sido apagada: fale com quem administra o servidor.'
      : dica(r.status, corpoErro));
    process.exit(1);
  }
  return json;
}
function dica(status, corpo) {
  if (/not on whatsapp|not_registered/i.test(corpo)) return '→ Esse número não tem WhatsApp. Não é falha do sistema: confira o número.';
  if (status === 401) return '→ Token errado ou instância desconectada. Rode: node uazapi.mjs status';
  if (status === 403) return '→ Sem permissão no WhatsApp (ex.: não é admin do grupo, ou a privacidade da pessoa bloqueou).';
  if (status === 404) return '→ Rota ou ID não encontrado. Confira o ID (grupo termina em @g.us) e a rota em docs/ROTAS.md.';
  if (status === 429) return '→ Muitas chamadas seguidas. Espere alguns segundos e tente de novo.';
  if (status >= 500) return '→ Falha temporária do servidor. Em ENVIO, não repita no escuro: confira com "mensagens" se não saiu.';
  return '→ Corpo inválido? Confira os campos da rota em docs/ROTAS.md.';
}

// ── formatos ────────────────────────────────────────────────────────────────
function numero(n) {
  const s = String(n ?? '').trim();
  if (!s) sair('Faltou o número ou o ID do grupo.');
  if (s.includes('@')) return s; // grupo, LID, newsletter: preservar como veio
  let d = s.replace(/\D/g, '');
  if (d.length === 10 || d.length === 11) d = `55${d}`; // DDD + número sem o 55 → Brasil
  if (d.length < 12) sair(`"${s}" não parece um número completo. Use DDI+DDD+número, ex.: 5521999999999.`);
  return d;
}
const chatid = n => (String(n).includes('@') ? String(n) : `${numero(n)}@s.whatsapp.net`);
const grupoId = g => {
  if (!/@g\.us$/.test(String(g || ''))) sair(`"${g ?? ''}" não é um ID de grupo (termina em @g.us). Rode "grupos" para achar.`);
  return g;
};
const hora = ms => {
  const n = Number(ms);
  if (!n) return '-';
  return new Date(n < 1e12 ? n * 1000 : n).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' });
};
const MIME = {
  '.pdf': 'application/pdf', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp',
  '.gif': 'image/gif', '.mp4': 'video/mp4', '.mov': 'video/quicktime', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg',
  '.opus': 'audio/ogg', '.m4a': 'audio/mp4', '.wav': 'audio/wav', '.zip': 'application/zip', '.txt': 'text/plain',
  '.csv': 'text/csv', '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  '.xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
};
const tipoDe = m => (m.startsWith('image/') ? 'image' : m.startsWith('video/') ? 'video' : m.startsWith('audio/') ? 'audio' : 'document');
const mostrar = obj => console.log(JSON.stringify(obj, null, 2));

/** Prévia ou execução: o coração da trava. */
async function mudar(descricao, metodo, rota, corpo, { perigosa = false } = {}) {
  if (!CONFIRMAR || (perigosa && !PERIGO)) {
    console.log(`PRÉVIA (nada foi feito)\n  pelo: ${rotulo()}\n${descricao}`);
    console.log(perigosa
      ? '\n⚠️ Ação perigosa. Para executar: repita com --confirmar --perigo (só com o OK explícito do dono).'
      : '\nPara executar: repita o mesmo comando com --confirmar (só depois do OK do dono).');
    return null;
  }
  const r = await api(metodo, rota, corpo);
  return r;
}
const linhas = obj => Object.entries(obj).filter(([, v]) => v !== undefined && v !== '').map(([k, v]) => `  ${k}: ${typeof v === 'string' && v.length > 200 ? `${v.slice(0, 80)}… (${v.length} caracteres)` : typeof v === 'object' ? JSON.stringify(v) : v}`).join('\n');

// Rotas que só LEEM, mesmo sendo POST: a "api" roda estas sem --confirmar.
const POST_DE_LEITURA = new Set([
  '/chat/find', '/message/find', '/chat/details', '/chat/check', '/chat/avatar', '/chat/notes', '/group/info',
  '/group/list', '/group/inviteInfo', '/contacts/list', '/message/status', '/message/download',
  '/business/get/profile', '/business/catalog/list', '/business/catalog/info', '/newsletter/info',
  '/newsletter/messages', '/newsletter/search', '/newsletter/link', '/sender/listmessages',
]);
// Rotas que derrubam o número, apagam ou trocam credencial: pedem --perigo além do --confirmar.
const PERIGOSAS = /^\/(instance\/(disconnect|reset|token\/rotate)|instance$|message\/delete|chat\/delete|chat\/block|admin\/|sender\/clearall|newsletter\/delete|newsletter\/owner)/;

/**
 * Qual webhook editar. A instância aceita vários: com um só, é ele; com mais de um, o dono escolhe
 * pelo --id (editar o errado desliga a automação de outra pessoa). Nenhum = cria.
 */
async function webhookAlvo() {
  const r = await api('GET', '/webhook');
  const lista = (Array.isArray(r) ? r : r ? [r] : []).filter(w => w && w.id);
  const id = flag('id', null);
  if (id && id !== true) {
    const w = lista.find(x => x.id === id);
    if (!w) sair(`Não há webhook com id ${id}. Rode "webhook" para ver os ids.`);
    return w;
  }
  if (lista.length > 1) {
    sair(`Esta instância tem ${lista.length} webhooks:\n${lista.map(w => `  ${w.id} · ${w.enabled ? 'LIGADO' : 'desligado'} · ${w.url}`).join('\n')}\nDiga qual com --id <id>.`);
  }
  return lista[0] || null;
}

// ── comandos ────────────────────────────────────────────────────────────────
const [cmd, ...pos] = args;

const comandos = {
  async status() {
    const s = await api('GET', '/instance/status');
    if (JSON_CRU) return mostrar(s);
    const i = s.instance || s;
    const st = s.status || {};
    console.log(`${rotulo()}: ${i.status}${st.loggedIn === false ? ' (não logado)' : ''}`);
    console.log(`  nome da instância: ${i.name || '-'} · perfil: ${i.profileName || '-'} · número: ${i.owner || st.jid?.user || '-'}`);
    if (i.status !== 'connected') console.log('  → Não está conectado. Rode "conectar" (gera o QR Code) e leia no celular: WhatsApp → Aparelhos conectados.');
  },

  async limites() {
    const r = await api('GET', '/instance/wa_messages_limits');
    if (JSON_CRU) return mostrar(r);
    console.log(`${rotulo()}: ${r.can_send_new_messages === false ? '🔴 RESTRITO para iniciar conversas novas' : 'pode iniciar conversas novas'}`);
    console.log(`  ${r.message_ptbr || r.message || ''}`);
    const c = r.new_chat_message_capping || {};
    if (c.total_quota) console.log(`  cota de conversas novas: ${c.used_quota}/${c.total_quota} (renova em ${hora(Date.parse(c.cycle_end))})`);
  },

  async conversas() {
    const corpo = { operator: 'AND', sort: '-wa_lastMsgTimestamp', limit: Number(flag('limite', 20)) };
    if (flag('nao-lidas', false)) corpo.wa_unreadCount = '>0';
    if (flag('grupos', false)) corpo.wa_isGroup = true;
    if (flag('pessoas', false)) corpo.wa_isGroup = false;
    if (flag('aguardando', false)) corpo.lead_awaitingReply = true;
    const busca = flag('busca', null);
    if (busca && busca !== true) corpo.wa_name = `~${busca}`;
    const r = await api('POST', '/chat/find', corpo);
    if (JSON_CRU) return mostrar(r);
    const chats = r.chats || [];
    for (const c of chats) {
      const naoLidas = Number(c.wa_unreadCount) > 0 ? ` (${c.wa_unreadCount} não lidas)` : '';
      console.log(`${hora(c.wa_lastMsgTimestamp)}  ${c.wa_isGroup ? '[grupo] ' : ''}${c.wa_name || c.wa_contactName || c.name || '(sem nome)'}${naoLidas}  ${c.wa_chatid}`);
    }
    if (!chats.length) console.log('Nenhuma conversa com esse filtro.');
  },

  async mensagens() {
    if (!pos[0]) sair('Uso: mensagens <numero ou id@g.us> [--limite 30]');
    const r = await api('POST', '/message/find', { chatid: chatid(pos[0]), limit: Number(flag('limite', 30)) });
    const msgs = (r.messages || []).sort((a, b) => Number(a.messageTimestamp) - Number(b.messageTimestamp));
    if (JSON_CRU) return mostrar(msgs);
    for (const m of msgs) {
      const quem = m.fromMe ? 'EU' : (m.senderName || 'CONTATO');
      const conteudo = m.text || m.content?.caption || `(${m.messageType || 'mensagem'})`;
      console.log(`${hora(m.messageTimestamp)}  ${quem}: ${conteudo}   [id ${m.messageid || m.id}]`);
    }
    if (!msgs.length) console.log('Nenhuma mensagem. A Uazapi guarda até ~7 dias; o que é mais antigo só existe no celular.');
  },

  async contato() {
    const r = await api('POST', '/chat/details', { number: numero(pos[0]), preview: true });
    if (JSON_CRU) return mostrar(r);
    const campos = ['wa_name', 'wa_contactName', 'name', 'phone', 'wa_chatid', 'wa_isGroup', 'wa_isBlocked', 'wa_unreadCount', 'wa_lastMsgTimestamp', 'lead_name', 'lead_status', 'lead_tags', 'image'];
    for (const k of campos) if (r[k] !== undefined && r[k] !== '' && r[k] !== null) console.log(`  ${k}: ${k.endsWith('Timestamp') ? hora(r[k]) : typeof r[k] === 'object' ? JSON.stringify(r[k]) : r[k]}`);
  },

  async existe() {
    if (!pos.length) sair('Uso: existe <numero> [numero...]');
    const r = await api('POST', '/chat/check', { numbers: pos.map(numero) });
    if (JSON_CRU) return mostrar(r);
    for (const x of Array.isArray(r) ? r : r.result || r.numbers || []) {
      console.log(`${x.query || x.number || x.jid}: ${x.isInWhatsapp ?? x.exists ?? x.IsInWhatsapp ? 'tem WhatsApp' : 'NÃO tem WhatsApp'}${x.verifiedName ? ` · ${x.verifiedName}` : ''}`);
    }
  },

  async contatos() {
    const r = await api('POST', '/contacts/list', { limit: Number(flag('limite', 100)), offset: 0, contactScope: 'address_book' });
    if (JSON_CRU) return mostrar(r);
    const lista = r.contacts || r.data || (Array.isArray(r) ? r : []);
    for (const c of lista) console.log(`${c.contactName || c.contact_name || c.name || c.pushName || '(sem nome)'}  ${c.jid || c.phone || ''}`);
    if (r.pagination?.hasMore) console.log(`… há mais (${r.pagination.totalRecords} no total). Use --limite maior.`);
  },

  async grupos() {
    const corpo = { limit: 1000, offset: 0, noParticipants: true };
    const busca = flag('busca', null);
    if (busca && busca !== true) corpo.search = busca;
    const r = await api('POST', '/group/list', corpo);
    if (JSON_CRU) return mostrar(r);
    const gs = r.groups || [];
    for (const g of gs) console.log(`${g.Name || g.name}  ${g.JID || g.jid}${g.IsAnnounce ? '  (só admin fala)' : ''}${g.IsLocked ? '  (só admin edita)' : ''}`);
    console.log(`${gs.length} grupo(s).`);
  },

  async grupo() {
    const r = await api('POST', '/group/info', { groupjid: grupoId(pos[0]), force: true });
    if (JSON_CRU) return mostrar(r);
    const ps = r.Participants || [];
    console.log(`${r.Name}  (${r.JID})`);
    console.log(`  descrição: ${(r.Topic || '-').replace(/\n/g, ' ').slice(0, 200)}`);
    console.log(`  só admin fala: ${r.IsAnnounce ? 'sim' : 'não'} · só admin edita: ${r.IsLocked ? 'sim' : 'não'} · ${ps.length} membro(s)`);
    for (const p of ps) console.log(`  ${p.IsSuperAdmin ? 'dono ' : p.IsAdmin ? 'admin' : '     '} ${p.PhoneNumber || p.JID}${p.DisplayName ? ` ${p.DisplayName}` : ''}`);
  },

  async 'link-grupo'() {
    const r = await api('GET', `/group/invitelink/${encodeURIComponent(grupoId(pos[0]))}`);
    if (JSON_CRU) return mostrar(r);
    console.log(r.inviteLink || r.InviteLink || r.link || JSON.stringify(r));
  },

  async etiquetas() {
    const r = await api('GET', '/labels');
    if (JSON_CRU) return mostrar(r);
    const ls = Array.isArray(r) ? r : r.labels || [];
    for (const l of ls) console.log(`${l.labelid ?? l.id}  ${l.name}  (cor ${l.color})`);
    if (!ls.length) console.log('Nenhuma etiqueta (etiqueta é recurso do WhatsApp Business).');
  },

  async baixar() {
    if (!pos[0]) sair('Uso: baixar <id-da-mensagem> [--transcrever] [--salvar <pasta>]');
    const corpo = { id: pos[0], generate_mp3: true };
    if (flag('transcrever', false)) corpo.transcribe = true;
    const pasta = flag('salvar', null);
    const r = await api('POST', '/message/download', corpo);
    if (JSON_CRU) return mostrar(r);
    console.log(`arquivo: ${r.fileURL || '-'} (${r.mimetype || '?'}) — o link vale 2 dias`);
    if (r.transcription) console.log(`transcrição: ${r.transcription}`);
    if (pasta && pasta !== true && r.fileURL) {
      const resp = await fetch(r.fileURL);
      const nome = basename(new URL(r.fileURL).pathname) || `${pos[0]}.bin`;
      mkdirSync(pasta, { recursive: true });
      const destino = resolve(pasta, nome);
      writeFileSync(destino, Buffer.from(await resp.arrayBuffer()));
      console.log(`salvo em: ${destino}`);
    }
  },

  async webhook() {
    const r = await api('GET', '/webhook');
    if (JSON_CRU) return mostrar(r);
    const lista = Array.isArray(r) ? r : r ? [r] : [];
    if (!lista.length) return console.log(`Nenhum webhook configurado (${rotulo()}).`);
    for (const w of lista) {
      console.log(`id ${w.id || '-'} · ${w.enabled ? 'LIGADO' : 'desligado'} · ${w.url}`);
      console.log(`  eventos: ${(w.events || []).join(', ') || '-'} · exclui: ${(w.excludeMessages || []).join(', ') || '-'}`);
      if (w.health) console.log(`  saúde: ${typeof w.health === 'object' ? JSON.stringify(w.health) : w.health}`);
    }
  },

  async ouvir() {
    if (!HOST) sair('Falta UAZAPI_URL no .env.local.');
    const segundos = Number(flag('segundos', 60));
    const eventos = String(flag('eventos', 'messages'));
    const params = new URLSearchParams({ token: token(), events: eventos });
    const parar = new AbortController();
    const timer = setTimeout(() => parar.abort(), segundos * 1000);
    console.error(`Ouvindo ${eventos} por ${segundos}s (${rotulo()})… Ctrl+C para parar.`);
    let r;
    try {
      r = await fetch(`${HOST}/sse?${params}`, { headers: { Accept: 'text/event-stream' }, signal: parar.signal });
    } catch (e) {
      if (e.name === 'AbortError') return;
      sair(`Não abriu o canal ao vivo: ${semSegredo(e.message)}`);
    }
    if (!r.ok) sair(`HTTP ${r.status} ao abrir o canal ao vivo: ${semSegredo((await r.text()).slice(0, 300))}`);
    const leitor = r.body.getReader();
    const dec = new TextDecoder();
    let buf = '';
    let n = 0;
    try {
      for (;;) {
        const { value, done } = await leitor.read();
        if (done) break;
        buf += dec.decode(value, { stream: true });
        let corte;
        while ((corte = buf.indexOf('\n\n')) !== -1) {
          const bloco = buf.slice(0, corte);
          buf = buf.slice(corte + 2);
          const dados = bloco.split('\n').filter(l => l.startsWith('data:')).map(l => l.slice(5).trim()).join('\n');
          if (!dados) continue;
          let ev;
          try { ev = JSON.parse(dados); } catch { continue; }
          n++;
          if (JSON_CRU) { console.log(semSegredo(JSON.stringify(ev))); continue; }
          const m = ev.message;
          if (m && typeof m === 'object') {
            const onde = m.isGroup ? `[grupo ${m.groupName || m.chatid}] ` : '';
            const quem = m.fromMe ? 'EU' : (m.senderName || m.sender || 'CONTATO');
            console.log(`${hora(m.messageTimestamp)}  ${onde}${quem}: ${m.text || m.content?.caption || `(${m.messageType})`}   [chat ${m.chatid} · id ${m.messageid}]`);
          } else {
            console.log(`${ev.EventType || ev.type || 'evento'}: ${semSegredo(JSON.stringify(ev)).slice(0, 300)}`);
          }
        }
      }
    } catch (e) {
      if (e.name !== 'AbortError') throw e;
    } finally {
      clearTimeout(timer);
    }
    console.error(`Fim. ${n} evento(s) recebido(s).`);
  },

  async api() {
    const [metodoBruto, rotaBruta, corpoBruto] = pos;
    const metodo = String(metodoBruto || '').toUpperCase();
    // No Git Bash do Windows, "/chat/find" chega como "C:/Program Files/Git/chat/find". Desfaz;
    // e aceita a rota sem a barra ("chat/find"), que escapa dessa conversão.
    let rota = String(rotaBruta || '').replace(/^[A-Za-z]:[\\/].*?[\\/]Git(?=[\\/])/i, '').replace(/\\/g, '/');
    if (rota && !rota.startsWith('/')) rota = `/${rota}`;
    if (!['GET', 'POST', 'PUT', 'PATCH', 'DELETE'].includes(metodo) || rota.length < 2) sair('Uso: api <GET|POST|PUT|PATCH|DELETE> <rota> [\'{"json":1}\' | @arquivo.json]   ex.: api POST chat/find \'{"limit":5}\'');
    let corpo;
    if (corpoBruto) {
      const txt = corpoBruto.startsWith('@') ? readFileSync(corpoBruto.slice(1), 'utf8') : corpoBruto;
      try { corpo = JSON.parse(txt); } catch { sair('O corpo não é JSON válido. No Windows, prefira @arquivo.json.'); }
    }
    const caminho = rota.split('?')[0];
    const leitura = metodo === 'GET' || (metodo === 'POST' && POST_DE_LEITURA.has(caminho));
    if (/^\/(admin|globalwebhook)|^\/instance\/(all|create|updateAdminFields)$/.test(caminho)) {
      sair('Essa rota é de administração do servidor (admintoken). Este kit usa só o token da sua instância.');
    }
    const r = leitura
      ? await api(metodo, rota, corpo)
      : await mudar(`  ${metodo} ${rota}\n${corpo ? linhas(corpo) : '  (sem corpo)'}`, metodo, rota, corpo, { perigosa: PERIGOSAS.test(caminho) });
    if (r !== null) mostrar(r);
  },

  // ── mudar o mundo ─────────────────────────────────────────────────────────
  async texto() {
    const [dest, ...resto] = pos;
    const text = resto.join(' ');
    if (!dest || !text) sair('Uso: texto <destino> "mensagem"');
    const corpo = { number: numero(dest), text, linkPreview: false };
    const resp = flag('responder', null);
    if (resp && resp !== true) corpo.replyid = resp;
    if (flag('mencionar-todos', false)) corpo.mentions = 'all';
    const dig = flag('digitando', null);
    if (dig && dig !== true) corpo.delay = Number(dig);
    const r = await mudar(linhas({ para: corpo.number, texto: text, 'responde a': corpo.replyid, menciona: corpo.mentions }), 'POST', '/send/text', corpo);
    if (r) console.log(`Enviado · id ${r.messageid} · ${r.status}`);
  },

  async midia() {
    const [dest, origem] = pos;
    if (!dest || !origem) sair('Uso: midia <destino> <arquivo|url> [--legenda "..."] [--tipo ptt]');
    const ehUrl = /^https?:\/\//i.test(origem);
    if (!ehUrl && !existsSync(origem)) sair(`Arquivo não encontrado: ${origem}`);
    const nome = basename(ehUrl ? new URL(origem).pathname : origem);
    const mimetype = MIME[extname(nome).toLowerCase()] || 'application/octet-stream';
    const tipo = flag('tipo', null);
    const legenda = flag('legenda', null);
    const corpo = {
      number: numero(dest),
      type: tipo && tipo !== true ? tipo : tipoDe(mimetype),
      file: ehUrl ? origem : readFileSync(origem).toString('base64'),
      mimetype,
    };
    if (legenda && legenda !== true) corpo.text = legenda;
    if (corpo.type === 'document') corpo.docName = nome;
    const r = await mudar(linhas({ para: corpo.number, tipo: corpo.type, arquivo: origem, legenda: corpo.text }), 'POST', '/send/media', corpo);
    if (r) console.log(`Enviado · id ${r.messageid} · ${r.status}`);
  },

  async localizacao() {
    const [dest, lat, lng] = pos;
    if (!dest || lat === undefined || lng === undefined) sair('Uso: localizacao <destino> <latitude> <longitude> [--nome] [--endereco]');
    const corpo = { number: numero(dest), latitude: Number(lat), longitude: Number(lng) };
    const nome = flag('nome', null), end = flag('endereco', null);
    if (nome && nome !== true) corpo.name = nome;
    if (end && end !== true) corpo.address = end;
    const r = await mudar(linhas({ para: corpo.number, latitude: corpo.latitude, longitude: corpo.longitude, nome: corpo.name, endereco: corpo.address }), 'POST', '/send/location', corpo);
    if (r) console.log(`Enviado · id ${r.messageid}`);
  },

  async cartao() {
    const [dest, fullName, tel] = pos;
    if (!dest || !fullName || !tel) sair('Uso: cartao <destino> "Nome Completo" <telefone>');
    const corpo = { number: numero(dest), fullName, phoneNumber: numero(tel) };
    const r = await mudar(linhas({ para: corpo.number, contato: fullName, telefone: corpo.phoneNumber }), 'POST', '/send/contact', corpo);
    if (r) console.log(`Enviado · id ${r.messageid}`);
  },

  async enquete() {
    const [dest, pergunta, ...opcoes] = pos;
    if (!dest || !pergunta || opcoes.length < 2) sair('Uso: enquete <destino> "Pergunta?" "Opção 1" "Opção 2" [...]');
    const corpo = { number: numero(dest), type: 'poll', text: pergunta, choices: opcoes, selectableCount: flag('multipla', false) ? opcoes.length : 1 };
    const r = await mudar(linhas({ para: corpo.number, pergunta, opcoes: opcoes.join(' | '), 'escolhas por pessoa': corpo.selectableCount }), 'POST', '/send/menu', corpo);
    if (r) console.log(`Enviado · id ${r.messageid}`);
  },

  async reagir() {
    const [id, emoji = ''] = pos;
    if (!id) sair('Uso: reagir <id-da-mensagem> <emoji>');
    const r = await mudar(linhas({ mensagem: id, reacao: emoji || '(remove a reação)' }), 'POST', '/message/react', { id, text: emoji });
    if (r) console.log('Reação enviada.');
  },

  async lido() {
    const r = await mudar(linhas({ conversa: chatid(pos[0]), 'marca como': 'lida' }), 'POST', '/chat/read', { number: chatid(pos[0]), read: true });
    if (r) console.log('Marcada como lida.');
  },

  async etiquetar() {
    const [chat, label] = pos;
    if (!chat || !label) sair('Uso: etiquetar <chat> <id-da-etiqueta> [--remover]  (ids em: etiquetas)');
    const remover = flag('remover', false);
    const corpo = { number: chatid(chat), [remover ? 'remove_labelid' : 'add_labelid']: label };
    const r = await mudar(linhas({ conversa: corpo.number, [remover ? 'tira a etiqueta' : 'põe a etiqueta']: label }), 'POST', '/chat/labels', corpo);
    if (r) console.log('Etiqueta atualizada.');
  },

  async 'grupo-criar'() {
    const [nome, ...membros] = pos;
    if (!nome || !membros.length) sair('Uso: grupo-criar "Nome" <numero> [numero...]');
    const corpo = { name: nome, participants: membros.map(numero) };
    const r = await mudar(linhas({ grupo: nome, membros: corpo.participants.join(', ') }), 'POST', '/group/create', corpo);
    if (r) {
      console.log(`Criado: ${r.group?.JID || r.JID || JSON.stringify(r).slice(0, 200)}`);
      if (r.failed?.length) console.log(`Não entraram (privacidade): ${r.failed.join(', ')} → mande o link de convite.`);
    }
  },

  async 'grupo-nome'() {
    const [g, nome] = pos;
    if (!nome) sair('Uso: grupo-nome <id@g.us> "Novo nome"');
    if (nome.length > 25) sair(`O WhatsApp aceita até 25 caracteres no nome (este tem ${nome.length}).`);
    const r = await mudar(linhas({ grupo: grupoId(g), 'nome novo': nome }), 'POST', '/group/updateName', { groupjid: g, name: nome });
    if (r) console.log('Nome trocado.');
  },

  async 'grupo-descricao'() {
    const [g, texto] = pos;
    if (texto === undefined) sair('Uso: grupo-descricao <id@g.us> "texto"');
    const r = await mudar(linhas({ grupo: grupoId(g), 'descrição nova': texto }), 'POST', '/group/updateDescription', { groupjid: g, description: texto });
    if (r) console.log('Descrição trocada.');
  },

  async 'grupo-foto'() {
    const [g, arq] = pos;
    if (!arq || !existsSync(arq)) sair('Uso: grupo-foto <id@g.us> <foto.jpg>  (JPEG 640x640, não progressivo)');
    const bytes = readFileSync(arq);
    if (bytes[0] !== 0xff || bytes[1] !== 0xd8) sair('A foto precisa ser JPEG. Converta antes (640x640, não progressivo).');
    if (bytes.includes(Buffer.from([0xff, 0xc2]))) sair('JPEG progressivo (comum em export do Canva/Figma): o WhatsApp recusa. Reexporte como JPEG "baseline" 640x640.');
    const corpo = { groupjid: grupoId(g), image: `data:image/jpeg;base64,${bytes.toString('base64')}` };
    const r = await mudar(linhas({ grupo: g, foto: arq }), 'POST', '/group/updateImage', corpo);
    if (r) console.log('Foto trocada.');
  },

  async 'grupo-membros'() {
    const [g, acao, ...nums] = pos;
    if (!['add', 'remove', 'promote', 'demote'].includes(acao) || !nums.length) sair('Uso: grupo-membros <id@g.us> <add|remove|promote|demote> <numero> [numero...]');
    const corpo = { groupjid: grupoId(g), action: acao, participants: nums.map(numero) };
    const nomeAcao = { add: 'adicionar', remove: 'remover', promote: 'virar admin', demote: 'deixar de ser admin' }[acao];
    const r = await mudar(linhas({ grupo: g, acao: nomeAcao, quem: corpo.participants.join(', ') }), 'POST', '/group/updateParticipants', corpo);
    if (r) {
      for (const x of r.groupUpdated || []) {
        const ok = !x.Error || x.Error === 0;
        console.log(`${x.JID || x.PhoneNumber || '?'}: ${ok ? 'ok' : `erro ${x.Error}${x.Error === 403 ? ' (privacidade da pessoa: mande o link de convite)' : ''}`}`);
      }
      if (!r.groupUpdated) mostrar(r);
    }
  },

  async 'grupo-so-admin'() {
    const [g, sn] = pos;
    if (!['sim', 'nao', 'não'].includes(sn)) sair('Uso: grupo-so-admin <id@g.us> <sim|nao>');
    const announce = sn === 'sim';
    const r = await mudar(linhas({ grupo: grupoId(g), 'só admin manda mensagem': announce ? 'sim' : 'não' }), 'POST', '/group/updateAnnounce', { groupjid: g, announce });
    if (r) console.log('Configuração trocada.');
  },

  async 'grupo-sair'() {
    const r = await mudar(linhas({ 'sai do grupo': grupoId(pos[0]), aviso: 'se você for o último admin, o grupo fica sem admin' }), 'POST', '/group/leave', { groupjid: pos[0] });
    if (r) console.log('Saiu do grupo.');
  },

  async 'webhook-set'() {
    const url = pos[0];
    if (!/^https:\/\//i.test(url || '')) sair('Uso: webhook-set <https://...> [--id <id>]  (a URL precisa ser pública e com https)');
    const atual = await webhookAlvo();
    const exclui = flag('com-grupos', false) ? ['wasSentByApi'] : ['wasSentByApi', 'isGroupYes'];
    const corpo = { enabled: true, url, events: ['messages'], excludeMessages: exclui, addUrlEvents: false, addUrlTypesMessages: false };
    if (atual) Object.assign(corpo, { action: 'update', id: atual.id });
    const r = await mudar(linhas({ acao: atual ? `edita o webhook ${atual.id} (hoje: ${atual.url})` : 'cria o webhook', url, eventos: 'messages', exclui: exclui.join(', ') }), 'POST', '/webhook', corpo);
    if (r) console.log('Webhook gravado. Confira com: node uazapi.mjs webhook');
  },

  async 'webhook-off'() {
    const atual = await webhookAlvo();
    if (!atual) return console.log('Não há webhook para desligar.');
    const corpo = { action: 'update', id: atual.id, enabled: false, url: atual.url, events: atual.events, excludeMessages: atual.excludeMessages };
    const r = await mudar(linhas({ desliga: `${atual.id} (${atual.url})` }), 'POST', '/webhook', corpo);
    if (r) console.log('Webhook desligado.');
  },

  async disparo() {
    const arq = pos[0];
    if (!arq || !existsSync(arq)) sair('Uso: disparo <lista.json>  — formato: [{"numero":"5521999999999","texto":"Oi, Ana! ..."}, ...]');
    const lista = JSON.parse(readFileSync(arq, 'utf8'));
    if (!Array.isArray(lista) || !lista.length) sair('A lista está vazia ou não é um array.');
    const min = Number(flag('min', 30)), max = Number(flag('max', 60));
    if (min < 15 || max < min) sair('Intervalo mínimo de 15s, e --max maior que --min. O padrão (30 a 60s) é o que evita ban.');
    const itens = lista.map((x, i) => ({ numero: numero(x.numero || x.number), texto: String(x.texto || x.text || '').trim(), i }));
    const vazios = itens.filter(x => !x.texto);
    if (vazios.length) sair(`${vazios.length} item(ns) sem texto (posições ${vazios.map(x => x.i + 1).join(', ')}).`);
    const repetidos = itens.length - new Set(itens.map(x => x.texto)).size;
    if (repetidos) sair(`${repetidos} texto(s) repetido(s). Mesma mensagem para várias pessoas é o padrão que o WhatsApp bane: varie cada uma (nome, abertura, fecho).`);
    const nums = new Set(itens.map(x => x.numero));
    if (nums.size !== itens.length) sair('Há número repetido na lista.');
    for (let i = itens.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [itens[i], itens[j]] = [itens[j], itens[i]]; }
    const minutos = Math.round((itens.length * (min + max) / 2) / 60);
    const mascara = n => `${n.slice(0, 4)}****${n.slice(-4)}`;
    if (!CONFIRMAR) {
      console.log(`PRÉVIA (nada foi enviado)\n  pelo: ${rotulo()}\n  ${itens.length} envio(s), um por um, ordem embaralhada, ${min}-${max}s entre cada (~${minutos} min)\n  primeiros:`);
      for (const x of itens.slice(0, 3)) console.log(`   → ${mascara(x.numero)}: ${x.texto.slice(0, 120)}`);
      console.log('\nPara executar: repita com --confirmar (só depois do OK do dono). Rode em segundo plano: demora.');
      return;
    }
    const log = join(dirname(resolve(arq)), `disparo-${new Date().toISOString().replace(/[:.]/g, '-')}.log`);
    let ok = 0, falha = 0;
    for (const [k, x] of itens.entries()) {
      try {
        const r = await fetch(`${HOST}/send/text`, { method: 'POST', headers: { 'Content-Type': 'application/json', token: token() }, body: JSON.stringify({ number: x.numero, text: x.texto, linkPreview: false, delay: 1200 }) });
        const txt = semSegredo(await r.text());
        const linha = `${new Date().toISOString()} ${mascara(x.numero)} HTTP ${r.status} ${r.ok ? 'ok' : txt.slice(0, 200)}`;
        writeFileSync(log, `${linha}\n`, { flag: 'a' });
        console.log(`[${k + 1}/${itens.length}] ${linha}`);
        if (r.ok) ok++; else falha++;
        if (r.status === 401 || r.status === 429 || r.status >= 500) { console.error('Parando: erro de sistema. Veja o "status" antes de continuar.'); break; }
      } catch (e) {
        falha++;
        console.error(`[${k + 1}/${itens.length}] ${mascara(x.numero)} sem resposta: ${e.message}. Parando (não reenvio no escuro).`);
        break;
      }
      if (k < itens.length - 1) await new Promise(res => setTimeout(res, (min + Math.random() * (max - min)) * 1000));
    }
    console.log(`Fim: ${ok} ok, ${falha} falha(s). Log: ${log}`);
  },

  async conectar() {
    const s = await api('GET', '/instance/status');
    const st = (s.instance || s).status;
    if (st === 'connected') return console.log('Já está conectado. Nada a fazer.');
    const tel = flag('telefone', null);
    const corpo = tel && tel !== true ? { phone: numero(tel) } : {};
    const r = await api('POST', '/instance/connect', corpo);
    const i = r.instance || r;
    if (i.paircode) console.log(`Código de pareamento: ${i.paircode}\n  No celular: WhatsApp → Aparelhos conectados → Conectar aparelho → "Conectar com número de telefone".`);
    if (i.qrcode) {
      const png = resolve(process.cwd(), 'qrcode.png');
      writeFileSync(png, Buffer.from(String(i.qrcode).replace(/^data:image\/\w+;base64,/, ''), 'base64'));
      console.log(`QR Code salvo em: ${png}\n  Abra a imagem e leia no celular: WhatsApp → Aparelhos conectados → Conectar aparelho. Ele vence em ~1 minuto: se vencer, rode de novo.`);
    }
    if (!i.qrcode && !i.paircode) mostrar(r);
  },
};

if (!cmd || !comandos[cmd]) {
  console.log(readFileSync(fileURLToPath(import.meta.url), 'utf8').split('*/')[0].replace(/^#!.*\n\/\*\*\n/, '').replace(/^ \* ?/gm, ''));
  if (cmd) sair(`\nComando desconhecido: ${cmd}`);
  process.exit(0);
}
comandos[cmd]().catch(e => sair(semSegredo(e.message || String(e))));
