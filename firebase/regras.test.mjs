import { readFileSync } from 'node:fs';
import { afterAll, beforeAll, beforeEach, describe, test } from 'vitest';
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
} from '@firebase/rules-unit-testing';
import { collection, deleteDoc, doc, getDoc, getDocs, query, setDoc, updateDoc, where } from 'firebase/firestore';

const PROJECT_ID = 'parcial-regras-test';
const ADMIN_EMAIL = 'barbato.bruno@gmail.com';
let env;

const perfil = ({ uid, email, equipe, tipo = 'atleta', aprovado = true }) => ({
  v: JSON.stringify({ id: uid, email, equipe, perfil: tipo, aprovado }),
  dono: uid,
  donoEmail: null,
  equipe,
  perfil: tipo,
  aprovado,
});
const timePublico = ({ uid, nome = 'Equipe Pública' }) => ({
  v: JSON.stringify({ id: uid, dono: uid, nome, ativo: true }),
  dono: uid, donoEmail: null, equipe: null, perfil: null, aprovado: null, categoria: 'time',
});

const dadosBase = {
  'u_atleta@x.com': perfil({ uid: 'UID_ATLETA', email: 'atleta@x.com', equipe: 'a3' }),
  'u_pendente@x.com': perfil({ uid: 'UID_PENDENTE', email: 'pendente@x.com', equipe: 'a3', aprovado: false }),
  'u_pro@x.com': perfil({ uid: 'UID_PRO', email: 'pro@x.com', equipe: 'a3', tipo: 'pro' }),
  'u_pro-pendente@x.com': perfil({ uid: 'UID_PRO_PENDENTE', email: 'pro-pendente@x.com', equipe: 'a3', tipo: 'pro', aprovado: false }),
  'u_dono-pendente@x.com': perfil({ uid: 'UID_DONO_PENDENTE', email: 'dono-pendente@x.com', equipe: 'falsa', tipo: 'tecnico', aprovado: false }),
  'u_tecnico@x.com': perfil({ uid: 'UID_TECNICO', email: 'tecnico@x.com', equipe: 'a3', tipo: 'tecnico' }),
  'u_outro@x.com': perfil({ uid: 'UID_OUTRO', email: 'outro@x.com', equipe: 'b' }),
  'u_barbato.bruno@gmail.com': perfil({ uid: 'UID_ADMIN', email: ADMIN_EMAIL, equipe: 'admin', tipo: 'pro' }),
  'eq_a3': { v: '{}', donoEmail: 'tecnico@x.com', equipe: 'a3' },
  'eq_b': { v: '{}', donoEmail: 'outro@x.com', equipe: 'b' },
  'eq_falsa': { v: '{}', donoEmail: 'dono-pendente@x.com', equipe: 'falsa' },
  'eq_a3_users': { v: '[]', donoEmail: 'tecnico@x.com', equipe: 'a3' },
  'eq_a3_tridx': { v: '[]', donoEmail: 'tecnico@x.com', equipe: 'a3' },
  'eq_b_tridx': { v: '[]', donoEmail: 'outro@x.com', equipe: 'b' },
  'eq_a3_tr_t1': { v: '{}', donoEmail: 'tecnico@x.com', equipe: 'a3' },
  'eq_a3_perf_UID_ATLETA': { v: '{}', donoEmail: 'atleta@x.com', equipe: 'a3' },
  'eq_a3_perf_UID_OUTRO': { v: '{}', donoEmail: 'outro@x.com', equipe: 'a3' },
  'pro_UID_ATLETA': { v: '{}', dono: 'UID_ATLETA', donoEmail: 'atleta@x.com' },
  'pro_UID_OUTRO': { v: '{}', dono: 'UID_OUTRO', donoEmail: 'outro@x.com' },
  'pt_UID_PRO_idx': { v: '[]', dono: 'UID_PRO', donoEmail: null, equipe: null, perfil: null, aprovado: null },
  'pt_UID_PRO_t1': { v: '{}', dono: 'UID_PRO', donoEmail: null, equipe: null, perfil: null, aprovado: null },
  'time_UID_OUTRO': timePublico({ uid: 'UID_OUTRO', nome: 'Equipe do Outro' }),
  // competição compartilhada (v2.23)
  'u_tecnico-b@x.com': perfil({ uid: 'UID_TEC_B', email: 'tecnico-b@x.com', equipe: 'b', tipo: 'tecnico' }),
  'meet_0123456789abcdef': { v: '{}', dono: 'UID_TECNICO', equipes: ['a3'] },
  'meetidx': { v: '[]' },
};

const banco = (uid, email) => env.authenticatedContext(uid, { email }).firestore();
const kv = (db, chave) => doc(db, 'kv', chave);

beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: PROJECT_ID,
    firestore: { rules: readFileSync(new URL('./firestore.rules', import.meta.url), 'utf8') },
  });
});

beforeEach(async () => {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async ctx => {
    const db = ctx.firestore();
    await Promise.all(Object.entries(dadosBase).map(([chave, valor]) => setDoc(kv(db, chave), valor)));
  });
});

afterAll(async () => env.cleanup());

describe('regras do PARCIAL', () => {
  test('1. atleta comum não lê dados PRO de outro atleta', async () => {
    await assertFails(getDoc(kv(banco('UID_ATLETA', 'atleta@x.com'), 'pro_UID_OUTRO')));
  });

  test('2. atleta lê os próprios dados PRO', async () => {
    await assertSucceeds(getDoc(kv(banco('UID_ATLETA', 'atleta@x.com'), 'pro_UID_ATLETA')));
  });

  test('3. pendente não lê documentos internos da equipe', async () => {
    await assertFails(getDoc(kv(banco('UID_PENDENTE', 'pendente@x.com'), 'eq_a3_tridx')));
  });

  test('4. membro aprovado lê documentos da própria equipe', async () => {
    await assertSucceeds(getDoc(kv(banco('UID_ATLETA', 'atleta@x.com'), 'eq_a3_tridx')));
  });

  test('5. membro não lê documentos de outra equipe', async () => {
    await assertFails(getDoc(kv(banco('UID_ATLETA', 'atleta@x.com'), 'eq_b_tridx')));
  });

  test('6. atleta não promove o próprio perfil para técnico', async () => {
    const db = banco('UID_ATLETA', 'atleta@x.com');
    await assertFails(updateDoc(kv(db, 'u_atleta@x.com'), { perfil: 'tecnico' }));
  });

  test('administrador ajusta Atleta e PRO sem mudar o dono', async () => {
    const db = banco('UID_ADMIN', ADMIN_EMAIL);
    const ref = kv(db, 'u_atleta@x.com');
    await assertSucceeds(updateDoc(ref, { perfil: 'pro' }));
    await assertSucceeds(updateDoc(ref, { perfil: 'atleta' }));
    await assertFails(updateDoc(ref, { perfil: 'pro', dono: 'OUTRO_UID' }));
    await assertFails(updateDoc(ref, { perfil: 'tecnico' }));
    await assertFails(updateDoc(kv(db, 'u_tecnico@x.com'), { perfil: 'pro' }));
  });

  test('mudança de Atleta para PRO é restrita à administração', async () => {
    await assertFails(updateDoc(kv(banco('UID_ATLETA', 'atleta@x.com'), 'u_atleta@x.com'), { perfil: 'pro' }));
    await assertFails(updateDoc(kv(banco('UID_TECNICO', 'tecnico@x.com'), 'u_atleta@x.com'), { perfil: 'pro' }));
  });

  test('7. pendente não aprova a própria conta', async () => {
    const db = banco('UID_PENDENTE', 'pendente@x.com');
    await assertFails(updateDoc(kv(db, 'u_pendente@x.com'), { aprovado: true }));
  });

  test('8. usuário aprovado pode sair e ficar pendente', async () => {
    const db = banco('UID_ATLETA', 'atleta@x.com');
    await assertSucceeds(updateDoc(kv(db, 'u_atleta@x.com'), { aprovado: false, equipe: '' }));
  });

  test('9. cadastro novo não pode nascer aprovado', async () => {
    const db = banco('UID_NOVO', 'novo@x.com');
    await assertFails(setDoc(kv(db, 'u_novo@x.com'), perfil({ uid: 'UID_NOVO', email: 'novo@x.com', equipe: 'a3' })));
  });

  test('10. atleta aprovado lança resultado em treino da equipe', async () => {
    const db = banco('UID_ATLETA', 'atleta@x.com');
    await assertSucceeds(updateDoc(kv(db, 'eq_a3_tr_t1'), { v: '{"resultado":1}' }));
  });

  test('11. atleta comum não edita índice de treinos', async () => {
    const db = banco('UID_ATLETA', 'atleta@x.com');
    await assertFails(updateDoc(kv(db, 'eq_a3_tridx'), { v: '["t2"]' }));
  });

  test('12. técnico aprovado edita índice da própria equipe', async () => {
    const db = banco('UID_TECNICO', 'tecnico@x.com');
    await assertSucceeds(updateDoc(kv(db, 'eq_a3_tridx'), { v: '["t2"]' }));
  });

  test('13. atleta atualiza o próprio snapshot de performance', async () => {
    const db = banco('UID_ATLETA', 'atleta@x.com');
    await assertSucceeds(updateDoc(kv(db, 'eq_a3_perf_UID_ATLETA'), { v: '{"pbs":{}}' }));
  });

  test('14. atleta não atualiza snapshot alheio', async () => {
    const db = banco('UID_ATLETA', 'atleta@x.com');
    await assertFails(updateDoc(kv(db, 'eq_a3_perf_UID_OUTRO'), { v: '{"pbs":{}}' }));
  });

  test('15. O administrador lê e edita dados globais como administrador', async () => {
    const db = banco('UID_ADMIN', ADMIN_EMAIL);
    await assertSucceeds(getDoc(kv(db, 'pro_UID_OUTRO')));
    await assertSucceeds(updateDoc(kv(db, 'pro_UID_OUTRO'), { v: '{"revisado":true}' }));
  });

  test('16. usuário pendente não altera a lista da equipe', async () => {
    const db = banco('UID_PENDENTE', 'pendente@x.com');
    await assertFails(updateDoc(kv(db, 'eq_a3_users'), { v: '["pendente@x.com"]' }));
  });

  test('17. usuário aprovado não troca sozinho de equipe mantendo aprovação', async () => {
    const db = banco('UID_ATLETA', 'atleta@x.com');
    await assertFails(updateDoc(kv(db, 'u_atleta@x.com'), { equipe: 'b', aprovado: true }));
  });

  test('18. atleta pode criar cadastro pendente sem equipe', async () => {
    const db = banco('UID_SEM_EQUIPE', 'semequipe@x.com');
    await assertSucceeds(setDoc(kv(db, 'u_semequipe@x.com'), perfil({
      uid: 'UID_SEM_EQUIPE', email: 'semequipe@x.com', equipe: null, aprovado: false,
    })));
  });

  test('19. técnico consulta inclusive cadastros pendentes da própria equipe', async () => {
    const db = banco('UID_TECNICO', 'tecnico@x.com');
    const porEquipe=query(collection(db, 'kv'),where('equipe','==','a3'),where('perfil','==','atleta'));
    await assertSucceeds(getDocs(porEquipe));
  });

  test('20. atleta comum não consulta todos os cadastros da equipe', async () => {
    const db = banco('UID_ATLETA', 'atleta@x.com');
    const porEquipe=query(collection(db, 'kv'),where('equipe','==','a3'),where('perfil','==','atleta'));
    await assertFails(getDocs(porEquipe));
  });

  test('21. usuário comum não cria uma equipe nova', async () => {
    const db = banco('UID_GOLPE', 'golpe@x.com');
    await assertFails(setDoc(kv(db, 'eq_golpe'), {
      v: JSON.stringify({ slug: 'golpe', nome: 'Equipe Golpe', tecnicoEmail: 'golpe@x.com' }),
      dono: null, donoEmail: 'golpe@x.com', equipe: 'golpe', perfil: null, aprovado: null,
    }));
  });

  test('22. dono legado pendente não aprova a própria conta', async () => {
    const db = banco('UID_DONO_PENDENTE', 'dono-pendente@x.com');
    await assertFails(updateDoc(kv(db, 'u_dono-pendente@x.com'), { aprovado: true }));
  });

  test('23. atleta pendente pode cancelar o pedido e voltar a ficar sem equipe', async () => {
    const db = banco('UID_PENDENTE', 'pendente@x.com');
    await assertSucceeds(updateDoc(kv(db, 'u_pendente@x.com'), { equipe: null, aprovado: false }));
  });

  test('24. técnico aprovado pode aprovar atleta pendente da própria equipe', async () => {
    const db = banco('UID_TECNICO', 'tecnico@x.com');
    await assertSucceeds(updateDoc(kv(db, 'u_pendente@x.com'), { aprovado: true }));
  });

  test('25. atleta cria uma afiliação pública sem virar gestor', async () => {
    const db = banco('UID_ATLETA', 'atleta@x.com');
    await assertSucceeds(setDoc(kv(db, 'time_UID_ATLETA'), timePublico({ uid: 'UID_ATLETA' })));
    await assertFails(setDoc(kv(db, 'eq_time-golpe'), {
      v: '{}', dono: null, donoEmail: 'atleta@x.com', equipe: 'time-golpe', perfil: null, aprovado: null,
    }));
  });

  test('26. uma conta não cria equipe pública em nome de outra', async () => {
    const db = banco('UID_ATLETA', 'atleta@x.com');
    await assertFails(setDoc(kv(db, 'time_UID_FALSO'), timePublico({ uid: 'UID_FALSO' })));
  });

  test('27. equipes públicas podem ser listadas por qualquer usuário logado', async () => {
    const db = banco('UID_PENDENTE', 'pendente@x.com');
    const lista=query(collection(db, 'kv'),where('categoria','==','time'));
    await assertSucceeds(getDocs(lista));
  });

  test('28. outro usuário não altera a equipe pública alheia', async () => {
    const db = banco('UID_ATLETA', 'atleta@x.com');
    await assertFails(updateDoc(kv(db, 'time_UID_OUTRO'), { v: JSON.stringify({ nome: 'Tomada' }) }));
  });

  test('29. PRO é atleta competitivo e não edita a gestão da equipe', async () => {
    const db = banco('UID_PRO', 'pro@x.com');
    await assertFails(updateDoc(kv(db, 'eq_a3_tridx'), { v: '["tomado"]' }));
  });

  test('30. técnico aprovado pode aprovar PRO pendente da própria equipe', async () => {
    const db = banco('UID_TECNICO', 'tecnico@x.com');
    await assertSucceeds(updateDoc(kv(db, 'u_pro-pendente@x.com'), { aprovado: true }));
  });

  test('31. PRO pode criar cadastro pendente sem equipe', async () => {
    const db = banco('UID_PRO_NOVO', 'pro-novo@x.com');
    await assertSucceeds(setDoc(kv(db, 'u_pro-novo@x.com'), perfil({
      uid: 'UID_PRO_NOVO', email: 'pro-novo@x.com', equipe: null, tipo: 'pro', aprovado: false,
    })));
  });

  test('32. PRO lê e atualiza o próprio treino pessoal', async () => {
    const db = banco('UID_PRO', 'pro@x.com');
    await assertSucceeds(getDoc(kv(db, 'pt_UID_PRO_t1')));
    await assertSucceeds(updateDoc(kv(db, 'pt_UID_PRO_t1'), { v: '{"feito":true}' }));
  });

  test('33. outro atleta não lê nem altera treino pessoal do PRO', async () => {
    const db = banco('UID_OUTRO', 'outro@x.com');
    await assertFails(getDoc(kv(db, 'pt_UID_PRO_t1')));
    await assertFails(updateDoc(kv(db, 'pt_UID_PRO_t1'), { v: '{"tomado":true}' }));
  });

  test('34. usuário não cria treino pessoal em nome de outro', async () => {
    const db = banco('UID_OUTRO', 'outro@x.com');
    await assertFails(setDoc(kv(db, 'pt_UID_PRO_falso'), {
      v: '{}', dono: 'UID_PRO', donoEmail: null, equipe: null, perfil: null, aprovado: null,
    }));
  });

  test('35. usuário não ocupa a chave pessoal de outro nem usando o próprio dono', async () => {
    const db = banco('UID_OUTRO', 'outro@x.com');
    await assertFails(setDoc(kv(db, 'pt_UID_VITIMA_novo'), {
      v: '{}', dono: 'UID_OUTRO', donoEmail: null, equipe: null, perfil: null, aprovado: null,
    }));
  });

  test('36. usuário não ocupa o documento PRO de outro UID', async () => {
    const db = banco('UID_OUTRO', 'outro@x.com');
    await assertFails(setDoc(kv(db, 'pro_UID_VITIMA'), {
      v: '{}', dono: 'UID_OUTRO', donoEmail: null, equipe: null, perfil: null, aprovado: null,
    }));
  });

  // Os dados pessoais não cabem mais num documento só: a Saúde fica em
  // pro_<uid>_sau e as versões diárias em pro_<uid>_bk<N> (v159/v160). Uma
  // regra que exija a chave EXATA `pro_<uid>` bloqueia os dois — e com eles a
  // separação que protege VFC/sono/check-in e o único histórico que o plano
  // gratuito permite. Estes três casos existem para que isso não volte.
  test('37. atleta grava o próprio documento de Saúde', async () => {
    const db = banco('UID_ATLETA', 'atleta@x.com');
    await assertSucceeds(setDoc(kv(db, 'pro_UID_ATLETA_sau'), {
      v: '{}', dono: 'UID_ATLETA', donoEmail: null, equipe: null, perfil: null, aprovado: null,
    }));
  });

  test('38. atleta grava as próprias versões diárias', async () => {
    const db = banco('UID_ATLETA', 'atleta@x.com');
    await assertSucceeds(setDoc(kv(db, 'pro_UID_ATLETA_bk3'), {
      v: '{}', dono: 'UID_ATLETA', donoEmail: null, equipe: null, perfil: null, aprovado: null,
    }));
  });

  test('39. usuário não grava a Saúde nem as versões de outro UID', async () => {
    const db = banco('UID_OUTRO', 'outro@x.com');
    await assertFails(setDoc(kv(db, 'pro_UID_VITIMA_sau'), {
      v: '{}', dono: 'UID_OUTRO', donoEmail: null, equipe: null, perfil: null, aprovado: null,
    }));
    await assertFails(setDoc(kv(db, 'pro_UID_VITIMA_bk0'), {
      v: '{}', dono: 'UID_OUTRO', donoEmail: null, equipe: null, perfil: null, aprovado: null,
    }));
  });
});

describe('competição compartilhada entre equipes (v2.23)', () => {
  const M = 'meet_0123456789abcdef';
  const novo = (equipes, dono) => ({ v: '{}', dono, equipes });

  test('M1. técnico da equipe participante lê', async () => {
    await assertSucceeds(getDoc(kv(banco('UID_TECNICO', 'tecnico@x.com'), M)));
  });
  test('M2. atleta aprovado da equipe participante lê', async () => {
    await assertSucceeds(getDoc(kv(banco('UID_ATLETA', 'atleta@x.com'), M)));
  });
  test('M3. pendente da equipe participante NÃO lê', async () => {
    await assertFails(getDoc(kv(banco('UID_PENDENTE', 'pendente@x.com'), M)));
  });
  test('M4. atleta de equipe de fora NÃO lê', async () => {
    await assertFails(getDoc(kv(banco('UID_OUTRO', 'outro@x.com'), M)));
  });
  test('M5. técnico de equipe de fora lê, para decidir entrar', async () => {
    await assertSucceeds(getDoc(kv(banco('UID_TEC_B', 'tecnico-b@x.com'), M)));
  });
  test('M6. técnico de fora entra acrescentando a própria equipe', async () => {
    await assertSucceeds(setDoc(kv(banco('UID_TEC_B', 'tecnico-b@x.com'), M), novo(['a3', 'b'], 'UID_TECNICO')));
  });
  test('M7. ninguém tira equipe da lista', async () => {
    await assertFails(setDoc(kv(banco('UID_TEC_B', 'tecnico-b@x.com'), M), novo(['b'], 'UID_TECNICO')));
  });
  test('M8. ninguém põe a equipe dos outros', async () => {
    await assertFails(setDoc(kv(banco('UID_TEC_B', 'tecnico-b@x.com'), M), novo(['a3', 'b', 'c'], 'UID_TECNICO')));
  });
  test('M9. o dono não muda', async () => {
    await assertFails(setDoc(kv(banco('UID_TEC_B', 'tecnico-b@x.com'), M), novo(['a3', 'b'], 'UID_TEC_B')));
  });
  test('M10. técnico aprovado cria, assinado e só com a própria equipe', async () => {
    await assertSucceeds(setDoc(kv(banco('UID_TECNICO', 'tecnico@x.com'), 'meet_fedcba9876543210'), novo(['a3'], 'UID_TECNICO')));
  });
  test('M11. não cria em nome de outra equipe', async () => {
    await assertFails(setDoc(kv(banco('UID_TECNICO', 'tecnico@x.com'), 'meet_fedcba9876543210'), novo(['b'], 'UID_TECNICO')));
  });
  test('M12. não cria assinado por outra pessoa', async () => {
    await assertFails(setDoc(kv(banco('UID_TECNICO', 'tecnico@x.com'), 'meet_fedcba9876543210'), novo(['a3'], 'UID_TEC_B')));
  });
  test('M13. PRO não cria nem altera', async () => {
    await assertFails(setDoc(kv(banco('UID_PRO', 'pro@x.com'), 'meet_fedcba9876543210'), novo(['a3'], 'UID_PRO')));
    await assertFails(setDoc(kv(banco('UID_PRO', 'pro@x.com'), M), novo(['a3'], 'UID_TECNICO')));
  });
  test('M14. atleta participante não altera', async () => {
    await assertFails(setDoc(kv(banco('UID_ATLETA', 'atleta@x.com'), M), novo(['a3'], 'UID_TECNICO')));
  });
  test('M15. técnico pendente não cria', async () => {
    await assertFails(setDoc(kv(banco('UID_DONO_PENDENTE', 'dono-pendente@x.com'), 'meet_fedcba9876543210'), novo(['falsa'], 'UID_DONO_PENDENTE')));
  });
  test('M16. chave fora do formato não é competição compartilhada', async () => {
    await assertFails(setDoc(kv(banco('UID_TECNICO', 'tecnico@x.com'), 'meet_QUALQUER'), novo(['a3'], 'UID_TECNICO')));
  });
  test('M17. índice: técnico lê e grava, atleta não lê', async () => {
    await assertSucceeds(getDoc(kv(banco('UID_TEC_B', 'tecnico-b@x.com'), 'meetidx')));
    await assertSucceeds(setDoc(kv(banco('UID_TEC_B', 'tecnico-b@x.com'), 'meetidx'), { v: '[]' }));
    await assertFails(getDoc(kv(banco('UID_ATLETA', 'atleta@x.com'), 'meetidx')));
  });
  test('M18. só quem criou apaga', async () => {
    await assertFails(deleteDoc(kv(banco('UID_TEC_B', 'tecnico-b@x.com'), M)));
    await assertSucceeds(deleteDoc(kv(banco('UID_TECNICO', 'tecnico@x.com'), M)));
  });
});

describe('P2.4 · documentos individuais dentro da equipe (A01/A09)', () => {
  const at = () => banco('UID_ATLETA', 'atleta@x.com');
  const tec = () => banco('UID_TECNICO', 'tecnico@x.com');
  const pro = () => banco('UID_PRO', 'pro@x.com');            // colega aprovado da mesma equipe
  const pend = () => banco('UID_PENDENTE', 'pendente@x.com');
  const fora = () => banco('UID_OUTRO', 'outro@x.com');
  const doc_ = (equipe, v = '[]') => ({ v, equipe });
  beforeEach(async () => {
    await env.withSecurityRulesDisabled(async ctx => {
      const db = ctx.firestore();
      await setDoc(kv(db, 'eq_a3_rp_UID_ATLETA'), doc_('a3'));
      await setDoc(kv(db, 'eq_a3_pl_UID_ATLETA'), doc_('a3'));
      await setDoc(kv(db, 'eq_a3_perf_UID_PRO'), doc_('a3', '{}'));
      await setDoc(kv(db, 'eq_a3_repet'), doc_('a3'));
      await setDoc(kv(db, 'eq_a3_polim'), doc_('a3'));
    });
  });
  test('T61a. atleta lê os próprios pares e polimento', async () => {
    await assertSucceeds(getDoc(kv(at(), 'eq_a3_rp_UID_ATLETA')));
    await assertSucceeds(getDoc(kv(at(), 'eq_a3_pl_UID_ATLETA')));
  });
  test('T61b. técnico da equipe lê pares, polimento e resumo do atleta', async () => {
    await assertSucceeds(getDoc(kv(tec(), 'eq_a3_rp_UID_ATLETA')));
    await assertSucceeds(getDoc(kv(tec(), 'eq_a3_pl_UID_ATLETA')));
    await assertSucceeds(getDoc(kv(tec(), 'eq_a3_perf_UID_ATLETA')));
  });
  test('T61c. atleta continua lendo o próprio resumo', async () => {
    await assertSucceeds(getDoc(kv(at(), 'eq_a3_perf_UID_ATLETA')));
  });
  test('T62a. colega aprovado da mesma equipe não lê resumo, pares nem polimento de outro', async () => {
    await assertFails(getDoc(kv(pro(), 'eq_a3_perf_UID_ATLETA')));
    await assertFails(getDoc(kv(pro(), 'eq_a3_rp_UID_ATLETA')));
    await assertFails(getDoc(kv(pro(), 'eq_a3_pl_UID_ATLETA')));
    await assertFails(getDoc(kv(at(), 'eq_a3_perf_UID_PRO')));
  });
  test('T62b. atleta de outra equipe, pendente e não autenticado não leem', async () => {
    await assertFails(getDoc(kv(fora(), 'eq_a3_rp_UID_ATLETA')));
    await assertFails(getDoc(kv(pend(), 'eq_a3_rp_UID_ATLETA')));
    await assertFails(getDoc(kv(env.unauthenticatedContext().firestore(), 'eq_a3_rp_UID_ATLETA')));
    await assertFails(getDoc(kv(env.unauthenticatedContext().firestore(), 'eq_a3_perf_UID_ATLETA')));
  });
  test('T62c. vínculo revogado: atleta que saiu da equipe perde a leitura', async () => {
    await env.withSecurityRulesDisabled(async ctx => {
      await setDoc(kv(ctx.firestore(), 'u_atleta@x.com'), perfil({ uid: 'UID_ATLETA', email: 'atleta@x.com', equipe: 'a3', aprovado: false }));
    });
    await assertFails(getDoc(kv(at(), 'eq_a3_rp_UID_ATLETA')));
  });
  test('T63. atleta não grava pares nem polimento, nem o próprio, nem o de outro', async () => {
    await assertFails(setDoc(kv(at(), 'eq_a3_rp_UID_ATLETA'), doc_('a3', '[{"t1":1}]')));
    await assertFails(setDoc(kv(pro(), 'eq_a3_rp_UID_ATLETA'), doc_('a3', '[]')));
    await assertFails(setDoc(kv(at(), 'eq_a3_pl_UID_PRO'), doc_('a3', '[]')));
    await assertFails(setDoc(kv(fora(), 'eq_a3_rp_UID_ATLETA'), doc_('a3', '[]')));
  });
  test('T63b. técnico grava pares e polimento da própria equipe, não de outra', async () => {
    await assertSucceeds(setDoc(kv(tec(), 'eq_a3_rp_UID_PRO'), doc_('a3', '[]')));
    await assertSucceeds(updateDoc(kv(tec(), 'eq_a3_pl_UID_ATLETA'), { v: '[{"id":"x"}]' }));
    await assertFails(setDoc(kv(tec(), 'eq_b_rp_UID_OUTRO'), doc_('b', '[]')));
    await assertFails(updateDoc(kv(tec(), 'eq_a3_rp_UID_ATLETA'), { equipe: 'b' }));
  });
  test('T64. documentos coletivos antigos: só o técnico lê', async () => {
    await assertFails(getDoc(kv(at(), 'eq_a3_repet')));
    await assertFails(getDoc(kv(at(), 'eq_a3_polim')));
    await assertSucceeds(getDoc(kv(tec(), 'eq_a3_repet')));
  });
  test('T64b. demais documentos da equipe continuam como antes', async () => {
    await assertSucceeds(getDoc(kv(at(), 'eq_a3_tridx')));
    await assertSucceeds(getDoc(kv(at(), 'eq_a3_tr_t1')));
    await assertFails(getDoc(kv(fora(), 'eq_a3_tridx')));
  });
});

describe('P2.4 · previsão interna em documento próprio (A06)', () => {
  const at = () => banco('UID_ATLETA', 'atleta@x.com');
  const tec = () => banco('UID_TECNICO', 'tecnico@x.com');
  const fora = () => banco('UID_OUTRO', 'outro@x.com');
  const prev = (dono, v) => ({ v: JSON.stringify(v || { k: 'x', valorMs: 30500 }), dono, categoria: 'prev', donoEmail: null, equipe: null, perfil: null, aprovado: null });
  test('T72a. dois clientes criam a mesma chave ao mesmo tempo: uma só emissão', async () => {
    const [r1, r2] = await Promise.allSettled([
      setDoc(kv(at(), 'prv_UID_ATLETA_abc'), prev('UID_ATLETA', { k: 'x', valorMs: 30500 })),
      setDoc(kv(at(), 'prv_UID_ATLETA_abc'), prev('UID_ATLETA', { k: 'x', valorMs: 99999 })),
    ]);
    const ok = [r1, r2].filter(r => r.status === 'fulfilled').length;
    if (ok !== 1) throw new Error('esperava 1 emissão, vieram ' + ok);
  });
  test('T72b. emissão gravada não é sobrescrita nem pelo dono', async () => {
    await assertSucceeds(setDoc(kv(at(), 'prv_UID_ATLETA_def'), prev('UID_ATLETA')));
    await assertFails(setDoc(kv(at(), 'prv_UID_ATLETA_def'), prev('UID_ATLETA', { k: 'x', valorMs: 1 })));
    await assertFails(updateDoc(kv(at(), 'prv_UID_ATLETA_def'), { v: '{}' }));
  });
  test('T72c. dono lê e confere ausência; técnico, outro atleta e anônimo não leem', async () => {
    await assertSucceeds(getDoc(kv(at(), 'prv_UID_ATLETA_nao_existe')));
    await assertSucceeds(setDoc(kv(at(), 'prv_UID_ATLETA_ghi'), prev('UID_ATLETA')));
    await assertSucceeds(getDoc(kv(at(), 'prv_UID_ATLETA_ghi')));
    await assertFails(getDoc(kv(tec(), 'prv_UID_ATLETA_ghi')));
    await assertFails(getDoc(kv(fora(), 'prv_UID_ATLETA_ghi')));
    await assertFails(getDoc(kv(env.unauthenticatedContext().firestore(), 'prv_UID_ATLETA_ghi')));
  });
  test('T72d. ninguém cria previsão na chave de outro atleta, nem com dono trocado', async () => {
    await assertFails(setDoc(kv(fora(), 'prv_UID_ATLETA_jkl'), prev('UID_OUTRO')));
    await assertFails(setDoc(kv(fora(), 'prv_UID_ATLETA_jkl'), prev('UID_ATLETA')));
    await assertFails(setDoc(kv(at(), 'prv_UID_ATLETA_mno'), prev('UID_OUTRO')));
  });
  test('T72e. dono apaga as próprias previsões (conta apagada)', async () => {
    await assertSucceeds(setDoc(kv(at(), 'prv_UID_ATLETA_pqr'), prev('UID_ATLETA')));
    await assertSucceeds(deleteDoc(kv(at(), 'prv_UID_ATLETA_pqr')));
  });
});

describe('P2.4 · PR 4 · fila de cortes e entradas congeladas', () => {
  const at = () => banco('UID_ATLETA', 'atleta@x.com');
  const tec = () => banco('UID_TECNICO', 'tecnico@x.com');
  const fora = () => banco('UID_OUTRO', 'outro@x.com');
  const agp = (dono, status = 'pendente') => ({ v: '{"dueAt":1}', dono, categoria: 'agenda_prev', status, dueAt: 1, donoEmail: null, equipe: null, perfil: null, aprovado: null });
  test('T76r. dono cria item pendente na fila e apaga; não cria já "feito"; ninguém altera', async () => {
    await assertSucceeds(setDoc(kv(at(), 'agp_UID_ATLETA_a'), agp('UID_ATLETA')));
    await assertFails(setDoc(kv(at(), 'agp_UID_ATLETA_b'), agp('UID_ATLETA', 'feito')));
    await assertFails(updateDoc(kv(at(), 'agp_UID_ATLETA_a'), { status: 'feito' }));
    await assertSucceeds(deleteDoc(kv(at(), 'agp_UID_ATLETA_a')));
  });
  test('T76s. fila e congelado de outro atleta: nem leitura nem escrita', async () => {
    await env.withSecurityRulesDisabled(async ctx => {
      await setDoc(kv(ctx.firestore(), 'agp_UID_ATLETA_c'), agp('UID_ATLETA'));
      await setDoc(kv(ctx.firestore(), 'cong_UID_ATLETA_c'), { v: '{}', dono: 'UID_ATLETA', categoria: 'cong_prev' });
    });
    await assertFails(getDoc(kv(fora(), 'agp_UID_ATLETA_c')));
    await assertFails(getDoc(kv(tec(), 'cong_UID_ATLETA_c')));
    await assertFails(setDoc(kv(fora(), 'agp_UID_ATLETA_d'), agp('UID_ATLETA')));
    await assertSucceeds(getDoc(kv(at(), 'cong_UID_ATLETA_c')));
  });
  test('T76t. ninguém escreve congelado pelo app, nem o dono', async () => {
    await assertFails(setDoc(kv(at(), 'cong_UID_ATLETA_e'), { v: '{}', dono: 'UID_ATLETA', categoria: 'cong_prev' }));
    await env.withSecurityRulesDisabled(async ctx => { await setDoc(kv(ctx.firestore(), 'cong_UID_ATLETA_f'), { v: '{}', dono: 'UID_ATLETA' }); });
    await assertFails(updateDoc(kv(at(), 'cong_UID_ATLETA_f'), { v: '{"x":1}' }));
    await assertFails(deleteDoc(kv(at(), 'cong_UID_ATLETA_f')));
  });
});
