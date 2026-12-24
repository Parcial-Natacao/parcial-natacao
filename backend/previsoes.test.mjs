/* Testes das funções puras do previsoes.gs, fora do Apps Script.
   Rodar: node backend/previsoes.test.mjs */
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
const ctx = {}; vm.createContext(ctx);
vm.runInContext(readFileSync(new URL('./previsoes.gs', import.meta.url), 'utf8'), ctx);
let ok = 0, falhas = 0;
const t = (nome, cond) => { if (cond) ok++; else { falhas++; console.log('FALHOU: ' + nome); } };
const corte = Date.parse('2027-01-09T13:00:00Z');
const item = { uid: 'A1', evento: 'mc1', prova: 'p1', dueAt: corte, equipe: 'eq', cong: 'cong_A1_x' };
const pro = { pbs: { '50 peito SC25': 30000 }, resultados: [
  { chave: 'r1', data: '2026-12-01', dist: 50, estilo: 'peito', piscina: 'SC25', tempo: 31000, conhecidoEm: corte - 864e5 * 30 },
  { chave: 'r2', data: '2027-01-08', dist: 50, estilo: 'peito', piscina: 'SC25', tempo: 30500, conhecidoEm: corte + 60000 },  // lançado depois
  { chave: 'r3', data: '2026-06-01', dist: 50, estilo: 'peito', piscina: 'SC25', tempo: 32000 },                            // legado sem data
  { chave: 'mc_mc1_p0', data: '2027-01-08', dist: 50, estilo: 'peito', piscina: 'SC25', tempo: 29000, conhecidoEm: 1 }        // mesma competição
] };
const treinos = [{ id: 't1', data: '2027-01-05', piscina: 'SC25', blocos: [{ titulo: 'principal', itens: [
  { id: 'i1', dist: 50, estilo: 'peito', texto: '4x50 forte', tags: [] },
  { id: 'i2', dist: 200, estilo: 'livre', texto: '1x200 teste', tags: [] },
  { id: 'i3', dist: 50, estilo: 'peito', texto: 'pernada', tags: ['pernada'] }] }],
  registros: { A1: {
    i1: { tempos: [36000, 35500], em: corte + 3600e3, hist: [{ tempos: [36500], em: corte - 864e5 }] },   // corrigido depois do corte
    i2: { tempos: [140000], em: corte - 3600e3 },
    i3: { tempos: [40000], em: corte - 3600e3 } } } }];
const e = ctx.congelarEntradas_(item, pro, treinos, corte);
t('só o resultado conhecido no corte', e.resultados.length === 1 && e.resultados[0].chave === 'r1');
t('versão da série que existia no corte', e.tiros.filter(x => x.dist === 50).map(x => x.tempo).join() === '36500');
t('teste declarado marcado', e.tiros.find(x => x.dist === 200).teste === true);
t('educativo fica fora', !e.tiros.some(x => x.tags.includes('pernada')));
t('PBs congelados', e.pbs['50 peito SC25'] === 30000);
t('esperar antes do corte', ctx.decidirItem_(item, corte - 1).acao === 'esperar');
t('congelar dentro da tolerância', ctx.decidirItem_(item, corte + 14 * 60000).acao === 'congelar');
t('perdido depois de 15 min', ctx.decidirItem_(item, corte + 16 * 60000).acao === 'perdido');
console.log(`${ok} ok, ${falhas} falha(s)`);
process.exit(falhas ? 1 : 0);
