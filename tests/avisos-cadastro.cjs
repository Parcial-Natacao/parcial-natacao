const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { test } = require('node:test');
const vm = require('node:vm');

const codigo = readFileSync(join(__dirname, '../backend/notificacoes.gs'), 'utf8');

function ambiente() {
  const propriedades = new Map([['ADMIN_EMAIL', 'admin@example.test']]);
  const contas = new Map();
  const enviados = [];
  let agora = Date.parse('2026-12-16T14:00:00Z');
  let ocupado = false;
  let falha = '';
  const contexto = vm.createContext({
    Date: class extends Date { static now() { return agora; } },
    PropertiesService: { getScriptProperties: () => ({
      getProperty: k => propriedades.get(k) ?? null,
      setProperty: (k, v) => propriedades.set(k, v),
      setProperties: dados => Object.entries(dados).forEach(([k, v]) => propriedades.set(k, v))
    }) },
    LockService: { getScriptLock: () => ({
      tryLock: () => !ocupado, waitLock: () => {}, releaseLock: () => {}
    }) },
    Session: { getEffectiveUser: () => ({ getEmail: () => '' }) },
    MailApp: { sendEmail: msg => {
      if (msg.to === falha) throw Error('Envio indisponível');
      enviados.push(msg);
    } },
    Logger: { log: () => {} },
    console: { error: () => {} }
  });
  contexto.query = (caminho, metodo, corpo) => {
    assert.equal(caminho, ':runQuery');
    assert.equal(metodo, 'post');
    const q = corpo.structuredQuery;
    if (q.where) return []; // Exclusões têm consulta própria.
    assert.equal(q.orderBy[0].field.fieldPath, '__name__');
    assert.match(q.startAt.values[0].referenceValue, /\/kv\/u_$/);
    assert.match(q.endAt.values[0].referenceValue, /\/kv\/u`$/);
    return [...contas.values()].filter(c => c.em <= Date.parse(corpo.readTime)).map(({ u, em, iso }) => ({
      document: {
        name: 'projects/demo/databases/(default)/documents/kv/u_' + u.email,
        createTime: iso || new Date(em).toISOString(),
        fields: {
          v: { stringValue: JSON.stringify(u) }, dono: { stringValue: u.id },
          perfil: { stringValue: u.perfil }, aprovado: { booleanValue: u.aprovado }
        }
      }
    }));
  };
  vm.runInContext(codigo + '\nfs_ = query;', contexto);
  return {
    propriedades, enviados, contas,
    nova: (email, dados = {}) => contas.set(email, {
      em: agora, u: { email, id: email, nome: 'Conta de teste', perfil: 'atleta', aprovado: false, ...dados }
    }),
    passarCiclo: () => { agora += 15 * 60 * 1000; },
    falharPara: email => { falha = email; },
    ocupar: () => { ocupado = true; },
    iniciar: () => contexto.iniciarAvisosDeNovasContas(),
    verificar: () => contexto.verificarCadastros()
  };
}

test('avisa criação de Atleta e PRO independentes sem duplicar após edição', () => {
  const a = ambiente();
  a.nova('anterior@example.test');
  a.passarCiclo();
  a.iniciar();
  a.nova('atleta@example.test');
  a.nova('pro@example.test', { perfil: 'pro', afiliacao: 'cat:clube' });
  a.passarCiclo();
  a.verificar();
  assert.equal(a.enviados.length, 1);
  assert.equal(a.enviados[0].to, 'admin@example.test');
  assert.match(a.enviados[0].body, /atleta@example\.test/);
  assert.match(a.enviados[0].body, /pro@example\.test/);
  assert.match(a.enviados[0].body, /Atleta PRO · Cadastro independente/);
  assert.doesNotMatch(a.enviados[0].body, /anterior@example|Aguardando/);
  a.contas.get('pro@example.test').u.nome = 'Nome editado';
  a.passarCiclo();
  a.verificar();
  assert.equal(a.enviados.length, 1);
});

test('distingue fila de técnico e pedido posterior de vínculo', () => {
  const a = ambiente();
  a.iniciar();
  a.nova('tec@example.test', { perfil: 'tecnico' });
  a.nova('atleta@example.test');
  a.passarCiclo();
  a.verificar();
  assert.match(a.enviados[0].body, /Técnico · Aguardando administração/);
  a.contas.get('atleta@example.test').u.equipe = 'clube';
  a.contas.get('tec@example.test').u.aprovado = true;
  a.passarCiclo();
  a.verificar();
  assert.match(a.enviados[1].body, /Pedidos de contas existentes/);
  assert.match(a.enviados[1].body, /Aguardando técnico da equipe/);
  assert.equal(a.enviados[2].to, 'tec@example.test');
  assert.match(a.enviados[2].subject, /liberado/);
});

test('reenvia após falha e não reinicia o cursor em instalação repetida', () => {
  const a = ambiente();
  a.iniciar();
  const cursor = a.propriedades.get('CADASTROS_LIDOS_ATE');
  a.nova('nova@example.test');
  a.passarCiclo();
  a.iniciar();
  a.falharPara('admin@example.test');
  assert.throws(() => a.verificar(), /Envio indisponível/);
  assert.equal(a.propriedades.get('CADASTROS_LIDOS_ATE'), cursor);
  a.falharPara('');
  a.verificar();
  assert.equal(a.enviados.length, 1);
  assert.match(a.enviados[0].body, /nova@example\.test/);
});

test('preserva pendência antiga e tenta aviso de liberação após falha', () => {
  const a = ambiente();
  a.propriedades.set('ESPERANDO', JSON.stringify({ 'antiga@example.test': { nome: 'Antiga' } }));
  a.nova('antiga@example.test', { perfil: 'tecnico' });
  a.passarCiclo();
  a.iniciar();
  a.verificar();
  assert.equal(a.enviados.length, 0);
  a.contas.get('antiga@example.test').u.aprovado = true;
  a.falharPara('antiga@example.test');
  a.passarCiclo();
  a.verificar();
  a.falharPara('');
  a.verificar();
  assert.equal(a.enviados.length, 1);
  assert.equal(a.enviados[0].to, 'antiga@example.test');
});

test('gatilho concorrente não envia e-mail', () => {
  const a = ambiente();
  a.iniciar();
  a.nova('nova@example.test');
  a.passarCiclo();
  a.ocupar();
  assert.match(a.verificar(), /em andamento/);
  assert.equal(a.enviados.length, 0);
});

test('conta criada microssegundos depois do corte aparece no ciclo seguinte', () => {
  const a = ambiente();
  a.iniciar();
  a.nova('borda@example.test');
  const conta = a.contas.get('borda@example.test');
  const corte = a.propriedades.get('CADASTROS_LIDOS_ATE');
  conta.em = Date.parse(corte) + 0.001;
  conta.iso = corte.replace('Z', '001Z');
  a.verificar();
  assert.equal(a.enviados.length, 0);
  a.passarCiclo();
  a.verificar();
  assert.equal(a.enviados.length, 1);
});
