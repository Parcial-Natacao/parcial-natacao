/* ═══════════════════════════════════════════════════════════════════════════
   MEROS360 — CONGELAMENTO DAS ENTRADAS NOS CORTES DE PREVISÃO (Apps Script)
   P2.4 · PR 4 (A02). Decisão do Bruno, 25/12/2026: Apps Script.
   ───────────────────────────────────────────────────────────────────────────
   O QUE ELE FAZ
   O app só registra a previsão de 7 dias e de 24 horas antes da largada se
   estiver aberto perto do corte. Este script roda a cada 5 minutos, no
   relógio do servidor, e no corte CONGELA as entradas que o app usaria:
   resultados e PBs conhecidos até ali e as tomadas de tempo do atleta, na
   versão que existia naquele instante. Grava um documento imutável
   `cong_<uid>_<código>`. Depois o app calcula os candidatos a partir dele,
   com a versão do modelo registrada — a previsão continua prospectiva
   porque nada que chegou depois do corte entra.

   ⚠️ ELE NÃO CALCULA PREVISÃO E NÃO ESCREVE NO pro_ DO ATLETA. Só lê o pro_,
   os treinos e a fila, e cria o documento congelado (criação condicional:
   se já existe, fica o que está lá). A conta de serviço passa por cima das
   regras do Firestore, então cada escrita aqui é pequena e verificável.

   ⏱ Tolerância de 15 min: depois disso o corte fica PERDIDO por
   infraestrutura (motivo próprio, diferente de cadastro tardio ou
   abstenção). Nunca há congelamento retroativo.

   Usa tokenAcesso_() e fs_() do notificacoes.gs (mesmo projeto).
   Instalação: backend/PREVISOES.md
   ═══════════════════════════════════════════════════════════════════════════ */

const PREV_TOL_MS_GS = 15 * 60000;
const PREV_JANELA_TIROS_D = 120;
const PREV_CONG_VER = 'cong-v1';
const TECNICOS_GS = ['pernada', 'técnica', 'braçada', 'filipina'];

/* ── funções puras (testadas fora do Apps Script, em previsoes.test.mjs) ── */
function conhecidoAteGs_(x, corteMs) {
  const t = x && (x.conhecidoEm || x.vistoEm);
  return typeof t === 'number' && isFinite(t) && t <= corteMs;
}
function versaoNoCorteGs_(rec, corteMs) {
  if (!rec) return null;
  if (typeof rec.em === 'number' && rec.em <= corteMs) return rec.tempos || [];
  const h = (rec.hist || []).filter(function (v) { return typeof v.em === 'number' && v.em <= corteMs; })
    .sort(function (a, b) { return b.em - a.em; })[0];
  return h ? (h.tempos || []) : null;
}
function diaUtc_(ms) { return new Date(ms).toISOString().slice(0, 10); }
/* entradas conhecidas no corte: resultados, PBs e tomadas de tempo */
function congelarEntradas_(item, pro, treinos, corteMs) {
  const corteD = diaUtc_(corteMs), iniD = diaUtc_(corteMs - PREV_JANELA_TIROS_D * 86400000);
  const resultados = ((pro && pro.resultados) || []).filter(function (r) {
    return r && r.tempo > 0 && r.data && r.data < corteD && conhecidoAteGs_(r, corteMs)
      && String(r.chave || '').indexOf('mc_' + item.evento + '_') !== 0;
  }).map(function (r) {
    return { chave: r.chave || null, data: r.data, dist: r.dist, estilo: r.estilo, piscina: r.piscina || 'SC25', tempo: r.tempo,
      conhecidoEm: r.conhecidoEm || null, vistoEm: r.vistoEm || null };
  });
  const tiros = [];
  (treinos || []).forEach(function (t) {
    if (!t || !t.data || t.data > corteD || t.data < iniD || t.piscina === 'AA') return;
    (t.blocos || []).forEach(function (b) {
      ((b && b.itens) || []).forEach(function (i) {
        if (!i || !(i.dist > 0) || (i.tags || []).some(function (x) { return TECNICOS_GS.indexOf(x) >= 0; })) return;
        const txt = (i.texto || '') + ' ' + ((b && b.titulo) || '');
        if (/broken|quebrad/i.test(txt)) return;
        const rec = t.registros && t.registros[item.uid] && t.registros[item.uid][i.id];
        const ts = versaoNoCorteGs_(rec, corteMs); if (!ts) return;
        const equip = /nadadeira|p[ée] de pato|snorkel|palmar/i.test(txt + ' ' + (i.tags || []).join(' '));
        ts.forEach(function (x, k) {
          if (x > 0) tiros.push({ id: t.id + ':' + i.id + ':' + k, data: t.data, tid: t.id, dist: i.dist, estilo: i.estilo,
            pis: (t.piscina === 'LC50' || t.piscina === 'SC25') ? t.piscina : null, tags: i.tags || [], tempo: x,
            teste: /teste|\bcss\b|m[áa]xim/i.test(txt) && !equip, equipamento: equip, saida: 'parede' });
        });
      });
    });
  });
  return { resultados: resultados, pbs: (pro && pro.pbs) || {}, tiros: tiros };
}
/* o que fazer com um item da fila agora */
function decidirItem_(item, agoraMs) {
  if (!item || !(item.dueAt > 0)) return { acao: 'ignorar' };
  if (agoraMs < item.dueAt) return { acao: 'esperar' };
  if (agoraMs > item.dueAt + PREV_TOL_MS_GS) return { acao: 'perdido', motivo: 'rotina do servidor executada depois dos 15 min de tolerância' };
  return { acao: 'congelar' };
}

/* ── Firestore ── */
function valorJson_(d) { try { return JSON.parse(d.fields.v.stringValue); } catch (_) { return null; } }
function lerKv_(chave) { const d = fs_('/kv/' + encodeURIComponent(chave)); return d ? valorJson_(d) : null; }
function itensPendentes_() {
  const r = fs_(':runQuery', 'post', {
    structuredQuery: {
      from: [{ collectionId: 'kv' }],
      where: { compositeFilter: { op: 'AND', filters: [
        { fieldFilter: { field: { fieldPath: 'categoria' }, op: 'EQUAL', value: { stringValue: 'agenda_prev' } } },
        { fieldFilter: { field: { fieldPath: 'status' }, op: 'EQUAL', value: { stringValue: 'pendente' } } }
      ] } },
      limit: 300
    }
  }) || [];
  return r.filter(function (l) { return l.document; }).map(function (l) {
    return { id: l.document.name.split('/').pop(), item: valorJson_(l.document) };
  }).filter(function (x) { return x.item; });
}
function treinosDoAtleta_(item, corteMs) {
  const iniD = diaUtc_(corteMs - PREV_JANELA_TIROS_D * 86400000), corteD = diaUtc_(corteMs), docs = [];
  const idx = item.equipe ? (lerKv_('eq_' + item.equipe + '_tridx') || []) : [];
  idx.filter(function (m) { return m && m.data >= iniD && m.data <= corteD && (m.para || []).indexOf(item.uid) >= 0; })
    .forEach(function (m) { const t = lerKv_('eq_' + item.equipe + '_tr_' + m.id); if (t) docs.push(t); });
  (lerKv_('pt_' + item.uid + '_idx') || []).filter(function (m) { return m && m.data >= iniD && m.data <= corteD; })
    .forEach(function (m) { const t = lerKv_('pt_' + item.uid + '_' + m.id); if (t) docs.push(t); });
  return docs;
}
/* criação condicional: se o documento já existe, o Firestore recusa e fica o que está lá */
function criarCongelado_(chave, uid, corpo) {
  try {
    fs_('/kv/' + encodeURIComponent(chave) + '?currentDocument.exists=false', 'patch', { fields: {
      v: { stringValue: JSON.stringify(corpo) }, dono: { stringValue: uid }, categoria: { stringValue: 'cong_prev' },
      equipe: { nullValue: null }, perfil: { nullValue: null }, aprovado: { nullValue: null }, donoEmail: { nullValue: null }
    } });
    return true;
  } catch (e) {
    if (/FAILED_PRECONDITION|ALREADY_EXISTS|409|400/.test(String(e))) return false;   /* já existia */
    throw e;
  }
}
function marcarItem_(id, status) {
  fs_('/kv/' + encodeURIComponent(id) + '?updateMask.fieldPaths=status', 'patch', { fields: { status: { stringValue: status } } });
}

/* ── rotina (gatilho a cada 5 min) ── */
function congelarCortes() {
  const agora = Date.now(); let feitos = 0, perdidos = 0, erros = 0;
  itensPendentes_().forEach(function (x) {
    const it = x.item, d = decidirItem_(it, agora);
    try {
      if (d.acao === 'perdido') {
        criarCongelado_(it.cong, it.uid, { versao: PREV_CONG_VER, status: 'perdido', motivo: d.motivo, item: it, corteMs: it.dueAt, processadoEm: agora });
        marcarItem_(x.id, 'perdido'); perdidos++;
      } else if (d.acao === 'congelar') {
        const pro = lerKv_('pro_' + it.uid) || {};
        const entradas = congelarEntradas_(it, pro, treinosDoAtleta_(it, it.dueAt), it.dueAt);
        criarCongelado_(it.cong, it.uid, { versao: PREV_CONG_VER, status: 'congelado', item: it, corteMs: it.dueAt,
          congeladoEm: agora, atrasoMs: agora - it.dueAt, entradas: entradas });
        marcarItem_(x.id, 'feito'); feitos++;
      }
    } catch (e) { erros++; Logger.log('erro em ' + x.id + ': ' + e); }
  });
  Logger.log('cortes: ' + feitos + ' congelado(s), ' + perdidos + ' perdido(s), ' + erros + ' erro(s)');
  return { feitos: feitos, perdidos: perdidos, erros: erros };
}

/* ── instalação e diagnóstico (rodar à mão, no editor) ── */
function previsoesInstalarGatilho() {
  ScriptApp.getProjectTriggers().filter(function (t) { return t.getHandlerFunction() === 'congelarCortes'; })
    .forEach(function (t) { ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('congelarCortes').timeBased().everyMinutes(5).create();
  Logger.log('gatilho instalado: congelarCortes a cada 5 minutos');
}
function previsoesVerFila() {
  const l = itensPendentes_();
  Logger.log(l.length + ' item(ns) pendente(s)');
  l.slice(0, 20).forEach(function (x) { Logger.log(x.id + ' → corte em ' + new Date(x.item.dueAt).toISOString()); });
}
