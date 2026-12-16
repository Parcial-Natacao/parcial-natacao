/* ═══════════════════════════════════════════════════════════════════════════
   MEROS360 — AVISOS DE CADASTRO POR E-MAIL (Google Apps Script)
   ───────────────────────────────────────────────────────────────────────────
   O QUE ESTE ARQUIVO RESOLVE

   Atleta e PRO entram na área pessoal após confirmar o e-mail. Aprovação
   é necessária para o vínculo com a equipe ou para a atuação de técnico.

   O app na v193 passou a mostrar o número no topo de qualquer aba
   (`bannerPendentes`) e a avisar o liberado quando ele reabre
   (`conferirLiberacao`). Isso só funciona para quem ABRE o app. Este script
   cobre o resto: manda e-mail.

     • conta nova, inclusive independente → e-mail para o administrador
     • pedido posterior de liberação      → e-mail para o administrador
     • aprovado (false → true) →  e-mail para a pessoa

   ───────────────────────────────────────────────────────────────────────────
   POR QUE APPS SCRIPT, E NÃO FIREBASE

   Cloud Functions precisam do plano Blaze (cartão de crédito). Este projeto
   está no Spark. Apps Script roda de graça na conta Google do administrador,
   tem gatilho por tempo e `MailApp` para enviar — é a mesma ponte usada no
   Controle_OS. O custo de não ter servidor é o remetente ser o Gmail do
   administrador, não um domínio do app.

   ───────────────────────────────────────────────────────────────────────────
   ⚠️ A CHAVE DA CONTA DE SERVIÇO É SEGREDO

   Ela NÃO entra neste arquivo nem em nenhum outro do repositório. Vai nas
   Propriedades do Script (Project Settings › Script properties), que não são
   versionadas. Quem colar a chave aqui publica acesso de LEITURA E ESCRITA a
   todo o Firestore num repositório que é público.

   Instalação passo a passo: backend/NOTIFICACOES.md
   ═══════════════════════════════════════════════════════════════════════════ */

const PROJETO_PADRAO = 'parcial-cdb0e';
const APP_NOME = 'Meros360';
const APP_URL = 'https://meros360.com';

function props_() { return PropertiesService.getScriptProperties(); }
function prop_(k, padrao) { const v = props_().getProperty(k); return (v === null || v === '') ? padrao : v; }

/* ── 1) TOKEN DE ACESSO ────────────────────────────────────────────────────
   Apps Script não tem SDK do Firestore. O caminho é a REST API, e ela quer um
   token OAuth. A conta de serviço assina um JWT e troca por token.

   ⚠️ A chave privada vem do JSON com os "\n" ESCRITOS, dois caracteres. Sem
   desfazer isso, `computeRsaSha256Signature` recebe uma chave inválida e o
   erro que aparece é "Invalid argument", que não diz nada sobre o motivo. */
function tokenAcesso_() {
  const cache = CacheService.getScriptCache();
  const guardado = cache.get('tok');
  if (guardado) return guardado;

  const email = props_().getProperty('SA_EMAIL');
  let chave = props_().getProperty('SA_KEY');
  if (!email || !chave) throw new Error('Faltam SA_EMAIL/SA_KEY nas propriedades do script. Veja backend/NOTIFICACOES.md.');
  chave = chave.replace(/\\n/g, '\n');

  const agora = Math.floor(Date.now() / 1000);
  const b64 = o => Utilities.base64EncodeWebSafe(JSON.stringify(o)).replace(/=+$/, '');
  const cabeca = b64({ alg: 'RS256', typ: 'JWT' });
  const corpo = b64({
    iss: email,
    scope: 'https://www.googleapis.com/auth/datastore',
    aud: 'https://oauth2.googleapis.com/token',
    iat: agora, exp: agora + 3600
  });
  const assinatura = Utilities.base64EncodeWebSafe(
    Utilities.computeRsaSha256Signature(cabeca + '.' + corpo, chave)).replace(/=+$/, '');

  const r = UrlFetchApp.fetch('https://oauth2.googleapis.com/token', {
    method: 'post',
    payload: {
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion: cabeca + '.' + corpo + '.' + assinatura
    },
    muteHttpExceptions: true
  });
  const txt = r.getContentText();
  if (r.getResponseCode() !== 200) throw new Error('Troca do JWT falhou (' + r.getResponseCode() + '): ' + txt);
  const tok = JSON.parse(txt).access_token;
  cache.put('tok', tok, 3000);   /* o token vale 1h; guardamos 50 min */
  return tok;
}

/* ── 2) LEITURA DO FIRESTORE ───────────────────────────────────────────────
   O app guarda tudo numa coleção só, `kv`, com o conteúdo numa string JSON no
   campo `v`. Os campos de segurança (`dono`, `equipe`, `perfil`, `aprovado`)
   são ESPELHADOS como campos de verdade, porque as regras do Firestore não
   sabem ler JSON dentro de string — e é por isso que dá para consultar por
   `aprovado` aqui.

   ⚠️ Não existe campo com o e-mail: ele é o próprio id do documento,
   `u_<email>`. Quem for procurar `donoEmail` não vai achar. */
function fs_(caminho, metodo, corpo) {
  const base = 'https://firestore.googleapis.com/v1/projects/'
    + prop_('PROJETO', PROJETO_PADRAO) + '/databases/(default)/documents';
  const op = {
    method: metodo || 'get',
    headers: { Authorization: 'Bearer ' + tokenAcesso_() },
    contentType: 'application/json',
    muteHttpExceptions: true
  };
  if (corpo) op.payload = JSON.stringify(corpo);
  const r = UrlFetchApp.fetch(base + caminho, op);
  const c = r.getResponseCode();
  if (c === 404) return null;
  if (c !== 200) throw new Error('Firestore ' + c + ' em ' + caminho + ': ' + r.getContentText().slice(0, 400));
  return JSON.parse(r.getContentText() || '{}');
}

function cadastroDoDocumento_(d) {
  const id = d?.name?.split('/').pop();
  if (!id?.startsWith('u_') || !d.fields?.v) return null;
  let u;
  try { u = JSON.parse(d.fields.v.stringValue); } catch (_) { return null; }
  const email = String(u?.email || id.slice(2)).toLowerCase();
  if (!email.includes('@') || 'u_' + email.replace(/\//g, '∕') !== id) return null;
  const uid = d.fields.dono?.stringValue || u?.id;
  const perfil = d.fields.perfil?.stringValue || u?.perfil;
  if (!uid || !['atleta', 'pro', 'tecnico'].includes(perfil)) return null;
  return {
    id, email, uid, perfil, criadoEm: d.createTime,
    nome: u?.nome, equipe: d.fields.equipe?.stringValue || u?.equipe,
    equipeNome: u?.equipeNome, ativo: u?.ativo !== false,
    aprovado: d.fields.aprovado?.booleanValue ?? u?.aprovado
  };
}

function lerUsuario_(email) {
  const id = 'u_' + String(email).toLowerCase().replace(/\//g, '∕');
  return cadastroDoDocumento_(fs_('/kv/' + encodeURIComponent(id)));
}

function cadastros_(ate) {
  const raiz = 'projects/' + prop_('PROJETO', PROJETO_PADRAO)
    + '/databases/(default)/documents/kv/';
  const nome = id => ({ referenceValue: raiz + id });
  /* Snapshot único em cada ciclo. A faixa por ID lê apenas perfis u_; u` é
     o primeiro prefixo depois de u_ na ordem lexicográfica. */
  const linhas = fs_(':runQuery', 'post', {
    readTime: ate,
    structuredQuery: {
      from: [{ collectionId: 'kv' }],
      select: { fields: ['v', 'dono', 'perfil', 'equipe', 'aprovado'].map(fieldPath => ({ fieldPath })) },
      orderBy: [{ field: { fieldPath: '__name__' }, direction: 'ASCENDING' }],
      startAt: { values: [nome('u_')], before: true },
      endAt: { values: [nome('u`')], before: true }
    }
  });
  if (!Array.isArray(linhas)) throw new Error('Resposta inesperada ao ler cadastros.');
  return linhas.map(x => cadastroDoDocumento_(x.document)).filter(Boolean);
}

function esperaLiberacao_(u) {
  return u.ativo && u.aprovado === false && !!(u.equipe || u.perfil === 'tecnico');
}

/* ── 3) ESTADO ENTRE EXECUÇÕES ─────────────────────────────────────────────
   O gatilho roda a cada 15 min e não tem memória. Sem guardar quem já foi
   avisado, o administrador recebia o mesmo e-mail quatro vezes por hora.
   ESPERANDO guarda os vínculos acompanhados. O cursor de contas novas é
   independente e usa o createTime do Firestore, que uma edição não altera. */
const CURSOR_CADASTROS = 'CADASTROS_LIDOS_ATE';
function lerEstado_() {
  try { return JSON.parse(prop_('ESPERANDO', '{}')) || {}; } catch (e) { return {}; }
}
function gravarEstado_(o) { props_().setProperty('ESPERANDO', JSON.stringify(o)); }
function corteCadastros_() { return new Date(Date.now() - 60000).toISOString(); }
/* Date.parse perde os microssegundos e pode pular contas criadas logo após
   o corte. Compare a representação UTC com a mesma precisão nos dois lados. */
function instanteCadastro_(iso) {
  const m = /^(\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d)(?:\.(\d{1,9}))?Z$/.exec(iso || '');
  return m ? m[1] + '.' + (m[2] || '').padEnd(9, '0') : '';
}

/* ── 4) O TRABALHO ─────────────────────────────────────────────────────────
   É esta função que o gatilho chama. */
function verificarCadastros() {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(5000)) return 'Já existe uma conferência em andamento.';
  try {
    const ate = corteCadastros_();
    const desde = prop_(CURSOR_CADASTROS, ate);
    const todos = cadastros_(ate);
    const porEmail = new Map(todos.map(u => [u.email, u]));
    const estado = lerEstado_();
    const fila = todos.filter(esperaLiberacao_);
    const inicio = instanteCadastro_(desde);
    const novos = todos.filter(u => u.ativo && instanteCadastro_(u.criadoEm) > inicio);
    const idsNovos = new Set(novos.map(u => u.id));
    const pedidos = fila.filter(u => {
      const anterior = estado[u.email];
      // Uma entrada do script antigo não tem uid, mas já foi avisada.
      return !idsNovos.has(u.id) && (!anterior || (anterior.uid && anterior.uid !== u.uid));
    });

    if (novos.length || pedidos.length) {
      const admin = prop_('ADMIN_EMAIL', Session.getEffectiveUser().getEmail());
      avisarAdministrador_(admin, novos, pedidos);
    }
    const proximo = Object.fromEntries(fila.map(u => [u.email, { uid: u.uid }]));
    let liberados = 0;
    try {
      for (const [email, antes] of Object.entries(estado)) {
        const u = porEmail.get(email);
        if (!u?.ativo || u.aprovado !== true || (antes.uid && antes.uid !== u.uid)) continue;
        try {
          avisarLiberado_(email, u);
          liberados++;
        } catch (e) {
          proximo[email] = antes;
          console.error('Falha ao enviar aviso de liberação', e);
        }
      }
    } finally {
      props_().setProperties({ [CURSOR_CADASTROS]: ate, ESPERANDO: JSON.stringify(proximo) });
    }
    const despedidas = enviarDespedidas_();
    const resumo = novos.length + ' conta(s) nova(s), ' + pedidos.length + ' pedido(s), '
      + liberados + ' liberação(ões), ' + despedidas + ' despedida(s), ' + fila.length + ' na fila';
    Logger.log(resumo);
    return resumo;
  } finally {
    lock.releaseLock();
  }
}

/* ── 4b) QUEM SAIU ─────────────────────────────────────────
   O app não manda e-mail: depois de apagar o cadastro, a pessoa já não tem
   permissão para escrever nada e o próprio `u_` — onde estaria o e-mail dela —
   não existe mais. Por isso ele grava ANTES um `despedida_<uid>` com o mínimo
   necessário, e quem envia é este script.

   ⚠️ O documento é APAGADO depois do envio. Se ficasse, viraria uma lista de
   e-mails de ex-usuários num banco de quem acabou de pedir para ser esquecido
   — exatamente o contrário do que a exclusão promete. */
function enviarDespedidas_() {
  var n = 0;
  var r = fs_(':runQuery', 'post', {
    structuredQuery: {
      from: [{ collectionId: 'kv' }],
      where: { fieldFilter: { field: { fieldPath: 'categoria' }, op: 'EQUAL', value: { stringValue: 'despedida' } } },
      limit: 50
    }
  }) || [];
  r.forEach(function (linha) {
    var d = linha.document;
    if (!d || !d.name) return;
    var id = d.name.split('/').pop();
    if (id.indexOf('despedida_') !== 0) return;
    var v = null;
    try { v = JSON.parse(d.fields.v.stringValue); } catch (e) { v = null; }
    if (v && v.email) {
      try { avisarSaida_(v.email, v.nome || ''); n++; }
      catch (e) { Logger.log('despedida falhou: ' + e); return; }
    }
    fs_('/kv/' + encodeURIComponent(id), 'delete');
  });
  return n;
}

/* ── 5) OS E-MAILS ─────────────────────────────────────────────────────────
   Texto curto e com o nome do app no remetente. `name` no MailApp troca o
   nome que aparece na caixa de entrada; o endereço continua sendo o da conta
   Google que roda o script — Apps Script não permite forjar remetente. */
function avisarAdministrador_(para, novos, pedidos) {
  const texto = s => String(s || '').replace(/\s+/g, ' ').trim().slice(0, 160);
  const linha = u => {
    const perfil = { atleta: 'Atleta', pro: 'Atleta PRO', tecnico: 'Técnico' }[u.perfil];
    const status = esperaLiberacao_(u)
      ? (u.perfil === 'tecnico' ? 'Aguardando administração' : 'Aguardando técnico da equipe')
      : (u.equipe || u.perfil === 'tecnico' ? 'Acesso liberado' : 'Cadastro independente');
    return '• ' + (texto(u.nome) || 'Sem nome') + ' <' + texto(u.email) + '>\n'
      + '  ' + perfil + ' · ' + status;
  };
  const secoes = [];
  if (novos.length) secoes.push('Contas criadas\n' + novos.map(linha).join('\n'));
  if (pedidos.length) secoes.push('Pedidos de contas existentes\n' + pedidos.map(linha).join('\n'));
  MailApp.sendEmail({
    to: para,
    name: APP_NOME,
    subject: '[' + APP_NOME + '] ' + (novos.length ? 'Novos cadastros' : 'Pedidos de liberação'),
    body: secoes.join('\n\n') + '\n\nAcompanhe os cadastros em Equipes → Cadastros: ' + APP_URL
  });
}

function avisarSaida_(email, nome) {
  var prim = String(nome || '').trim().split(/\s+/)[0] || '';
  MailApp.sendEmail({
    to: email,
    name: APP_NOME,
    subject: 'Sua conta no ' + APP_NOME + ' foi excluída',
    body: (prim ? 'Olá, ' + prim + '!\n\n' : '')
      + 'Sua conta no ' + APP_NOME + ' foi excluída, e com ela todos os seus dados:'
      + ' marcas, Saúde, exames, treinos pessoais e as cópias diárias.'
      + '\n\nObrigado por ter usado o app. Se um dia quiser voltar, é só criar uma'
      + ' conta nova com o mesmo e-mail — a porta fica aberta.'
      + '\n\n' + APP_URL
      + '\n\n— ' + APP_NOME
  });
}

function avisarLiberado_(email, u) {
  const tec = u.perfil === 'tecnico';
  const eq = u.equipeNome || u.equipe || '';
  const prim = String(u.nome || '').trim().split(/\s+/)[0] || '';

  MailApp.sendEmail({
    to: email,
    name: APP_NOME,
    subject: 'Seu acesso ao ' + APP_NOME + ' foi liberado',
    body: (prim ? 'Olá, ' + prim + '!\n\n' : '')
      + (tec
        ? 'Seu cadastro de técnico' + (eq ? ' da equipe ' + eq : '') + ' foi aprovado.'
        + ' Agora você pode lançar treinos, aprovar atletas e abrir competições.'
        : 'Seu cadastro' + (eq ? ' na equipe ' + eq : '') + ' foi aprovado pelo técnico.'
        + ' Os treinos da equipe e as competições já estão disponíveis.')
      + '\n\nAbra o app: ' + APP_URL
      + '\n\n— ' + APP_NOME
  });
}

/* ── 6) INSTALAÇÃO ─────────────────────────────────────────────────────────
   Rode UMA vez, à mão, no editor do Apps Script. */
function instalarGatilho() {
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (t.getHandlerFunction() === 'verificarCadastros') ScriptApp.deleteTrigger(t);
  });
  ScriptApp.newTrigger('verificarCadastros').timeBased().everyMinutes(15).create();
  return 'gatilho de 15 min instalado';
}

/* Atualização também inicializa só o cursor e preserva a fila já acompanhada. */
function iniciarAvisosDeNovasContas() {
  const lock = LockService.getScriptLock();
  lock.waitLock(5000);
  try {
    const cursor = props_().getProperty(CURSOR_CADASTROS);
    if (cursor) return 'Avisos de contas novas já iniciados em ' + cursor;
    const ate = corteCadastros_();
    if (props_().getProperty('ESPERANDO') === null) {
      const fila = cadastros_(ate).filter(esperaLiberacao_);
      gravarEstado_(Object.fromEntries(fila.map(u => [u.email, { uid: u.uid }])));
    }
    props_().setProperty(CURSOR_CADASTROS, ate);
    return 'Avisos de contas novas iniciados em ' + ate;
  } finally {
    lock.releaseLock();
  }
}

/* Diagnóstico: roda a leitura e devolve o que achou, sem enviar nada. */
function testarLeitura() {
  const todos = cadastros_(corteCadastros_());
  const p = todos.filter(esperaLiberacao_);
  const gatilhos = ScriptApp.getProjectTriggers().filter(t => t.getHandlerFunction() === 'verificarCadastros');
  const txt = 'Projeto: ' + prop_('PROJETO', PROJETO_PADRAO) + '\n'
    + 'Contas: ' + todos.length + '\n'
    + 'Pedidos pendentes: ' + p.length + '\n'
    + 'Avisos ativos desde: ' + prop_(CURSOR_CADASTROS, 'ainda não iniciado') + '\n'
    + 'Gatilhos instalados por esta conta: ' + gatilhos.length;
  Logger.log(txt);
  return txt;
}

/* Reenvio manual, para quando alguém for aprovado antes do script existir. */
function avisarLiberadoManual(email) {
  const u = lerUsuario_(email);
  if (!u) return 'não achei o cadastro ' + email;
  if (u.aprovado !== true) return email + ' ainda não está aprovado';
  avisarLiberado_(String(email).toLowerCase(), u);
  return 'avisado: ' + email;
}
