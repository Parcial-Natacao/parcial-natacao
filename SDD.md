# SDD — Meros360

**Documento de direção do software.** É o contrato do projeto: o que não pode
quebrar, o que já foi decidido, o que precisa ser testado antes de cada merge,
e o que está pendente de quem.

Este arquivo é mantido por **todos que trabalham no projeto** — Lucas, Claude e
ChatGPT. Quem muda o app atualiza este documento no mesmo commit.

> **Por que ele existe.** Em 14/10/2026 um defeito gravou os dados de um atleta
> no perfil de outro e destruiu VFC, sono, check-in, exames e sessões fora
> d'água. Várias correções desta lista nasceram daquele dia. Um documento que
> diga só "o que o app faz" não teria evitado nada; este diz **o que não pode
> voltar a acontecer** e **como verificar**.

**Os outros documentos continuam valendo** e não são substituídos por este:

| arquivo | para quê |
|---|---|
| `ARQUITETURA.md` | o mapa técnico: estado `S`, `render()`, motor de performance |
| `ESPECIFICACAO.md` | regras de negócio e perfis |
| `CONTRIBUTING.md` | fluxo de trabalho e padrões de código |
| `README.md` | visão geral e setup |
| **`SDD.md`** | **invariantes, decisões, testes obrigatórios e pendências** |

---

## 0. Como manter este arquivo

1. **Mudou comportamento?** Atualize a seção correspondente no mesmo commit.
2. **Decidiu algo que não se quer rediscutir?** Vai para §2. Decisão sem registro
   volta como pergunta daqui a duas semanas.
3. **Descobriu uma armadilha que custou tempo?** Vai para §5. O objetivo é que o
   próximo não pague de novo.
4. **Quebrou um invariante de propósito?** Não remova a linha: edite-a dizendo o
   que mudou e por quê. Invariante apagado em silêncio é como se nunca tivesse
   existido.
5. **Nunca** marque uma pendência de §4 como resolvida sem a evidência (saída de
   teste, print do console, data da publicação).

---

## 1. Invariantes — o que não pode quebrar

Cada um existe por causa de um defeito real. A coluna *verificar* diz como
provar que ainda vale.

### 1.1 Propriedade do dado

| invariante | por quê | verificar |
|---|---|---|
| Todo `pro_` carrega `_dono` com o uid do dono | o objeto não dizia de quem era, e a gravação levava o que estivesse em memória | `proVazio()` e `comDono()` carimbam; teste `dono` |
| `salvarPro`/`salvarSaude` recusam gravar quando `S.pro._dono` ≠ uid | trava por **inclusão**: pega dados alheios vindos de qualquer caminho, não só do espelho | testes `dono`, `espelho` |
| `camposSeguranca` deriva `dono` de `pro_` do **conteúdo**, nunca da chave | é o que faz o Firestore recusar no servidor; derivando da chave, gravar no próprio documento sempre passava | teste `dono`; comentário no `firestore.rules` |
| `ehMeuPro()` nas regras aceita `pro_<uid>` **e** `pro_<uid>_*` | Saúde e versões diárias usam sufixo; exigir a chave exata bloqueia as duas | `firebase/regras.test.mjs` casos 37–39 |
| O espelho (`abrirLaudoAtleta`) carrega `_espelho` **e** `_dono` do outro atleta | denuncia a si mesmo se escapar para uma gravação | teste `espelho` |
| Robô nenhum escreve dentro de `pro_`: o coletor do Garmin deixa `garmin_<uid>_<data>` e o **dono** incorpora | conta de serviço passa por cima das regras do Firestore, e no registro diário moram `dor`, `sonoQ`, `ctx` e sintomas digitados pela pessoa | `mesclarPacotesGarmin` é pura; testes `pacotes` (6) |
| A conta é indexada pelo e-mail (`u_<email>`): um domínio digitado errado cria um cadastro órfão | caso real 18/11/2026, `gamil.com` e `gmail.com` da mesma pessoa; o link de confirmação some e a pessoa se cadastra de novo | `emailSugerido()` avisa no passo 2; testes `email` (6) |

### 1.2 Integridade da gravação

| invariante | por quê | verificar |
|---|---|---|
| Saúde vive em `pro_<uid>_sau` e é **fonte de verdade na leitura** | um defeito em Marcas não pode alcançar VFC, sono e check-in | teste `saúde` |
| Gravação que zera uma coleção de 3+ itens é recusada | apagamento em massa quase sempre é defeito, não intenção | teste `trava` |
| Apagar de propósito passa `{apagando:true}` | a trava não pode impedir o usuário de apagar o que quer | revisar toda chamada nova de `salvarSaude`/`salvarPro` |
| Saúde grava **diferenças de três vias**, em transação, por dia/id | união de snapshots reintroduzia valores antigos do outro aparelho | `tests/fluxos-v174.cjs`: dois aparelhos e VFC |
| Exclusão de Saúde remove somente os itens editados, preservando inclusões independentes | substituir o documento inteiro também perdia dados; união ressuscitava exclusões | teste de dois aparelhos/exclusões |
| Fila de Saúde é durável e separada por uid; conflito explícito não sobrescreve o servidor | gravação offline não pode virar perda silenciosa | cenário de rede real cortada e recarga |
| Backup pessoal inclui Saúde, versões restauram Saúde e principal juntos | exportar só `pro_` não levava a partição de Saúde | cenário de backup/restauração em emulador |
| Importar duas vezes não soma duas vezes | cada item tem chave própria; totais do dia são derivados | teste `garmin` |
| Apagar conta leva `pro_`, `pro_*_sau`, as 8 versões, `kPerf` e os anexos | prometer exclusão e guardar dado de saúde é pior que não prometer | função `apagarDadosDaConta` |

### 1.3 Honestidade com o usuário

| invariante | por quê | verificar |
|---|---|---|
| Nenhuma operação falha em silêncio | offline o app travava sem dizer nada, e o usuário relançava tudo | teste manual offline (§3.3) |
| Nada é prometido sem confirmação | "salvo neste aparelho — sincroniza quando a internet voltar" | `gravarComEspera` |
| Ausência de alarme é dita, não omitida | cartão que some vira "não existe" na cabeça de quem procura | `cardConferirGarmin`, `cardCaixaPreta` |
| Procedência viaja com o dado | VFC da noite ≠ média semanal; parcial oficial ≠ digitada | `hrvF`, `origemParc`, `serieHRV` |
| O id do item de treino **sobrevive à releitura** | os tempos lançados moram em `registros[atleta][itemId]`; reler o texto gerava ids novos e os tempos ficavam órfãos dentro do documento — sumiam da tela sem aviso | `casarItens`, teste `metragem` |
| Metragem é dado, não enfeite | volume errado vira carga, ACWR, extrato e relatório errados; o parser tem teste com treinos reais, como vieram do WhatsApp | `interpretar`, teste `metragem` |
| Aviso que depende da aba certa não é aviso | a fila de liberação vivia dentro da tela Equipe: quem se cadastrava ficava parado e quem aprova não sabia que havia fila | `bannerPendentes`, `conferirLiberacao` |
| Nova conta e pedido de aprovação são eventos diferentes | Atleta e PRO independentes entravam normalmente e ficavam fora do aviso administrativo | Equipes → Cadastros, `node --test tests/avisos-cadastro.cjs` e fluxo de cadastro em emulador |
| O cadastro de atleta define o perfil pelas respostas | escolher Atleta ou PRO na entrada confundia quem ainda não conhecia os recursos | competição anterior e 3+ treinos semanais → PRO; 2 treinos ou ausência de competição → Atleta; teste `cadastro PRO` |
| Alteração administrativa de perfil ou equipe mantém o mesmo dono e atualiza cadastro e elenco juntos | o editor podia deixar uma mudança parcial; o painel agrupava pelo clube informado mesmo após vincular uma equipe | testes de regras e fluxo administrativo em `tests/fluxos-v174.cjs` |
| Parcial de prova se lê por trecho **ou** acumulada, e o app diz qual entendeu | o 200 livre de Buenos Aires foi anotado por trecho e não salvava; exigir um formato só faz o atleta digitar errado | `lerParciaisProva`, teste `tempo` |
| A aspa de segundo é separador decimal | `30"68` virava 3068 segundos — 51 minutos — porque a aspa era apagada | `parseTempo`, teste `tempo` |
| Balizamento com sorteio tem série e raia, e elas não podem se perder | o Meet Program de Buenos Aires foi lido pelo parser do psych sheet: achou a prova e perdeu série, raia e a série inteira — funcionou o bastante para parecer certo | `parseHytekPrograma`, teste `balizamento` |
| Referência é do atleta, não universal | 6,5h de sono para todo mundo dizia que um atleta de 7h39 estava bem | `refSono`, `faixaHRV` |
| Recusar é melhor que concluir fraco | cobertura < 60%, histórico < 8 semanas, amostra < 6 tiros | teste `extrato` |
| ACWR só fala com passado | uma sessão na vida dava "4,0× a média das 4 semanas anteriores" e abria o relatório do atleta novo com REAVALIAR A CARGA | `ACWR_DIAS_BASE_MIN`, teste `carga` |
| A semana existe também sem equipe | `carregarDados` saltava `carregarSemana` no ramo sem equipe: o PRO independente marcava feito e seguia vendo "0 de 1" | `carregarSemana`, teste `semana` |
| A marca mora num lugar só | a tela de escolher esporte — a primeira de quem cria a conta — seguia escrevendo "PARCIAL" à mão | `APP_MARCA`, teste `marca` |
| Estimativa não vira score | gordura implausível entra em quarentena | `composicaoEstim` |
| Marcador de contexto explica, **não corrige** | viagem e queda de forma não podem gerar o mesmo alarme | teste `contexto` |
| **Sem base não há ponteiro** | medidor que sempre aponta ensina a confiar no desenho, não no dado | `prontidaoAgora`, teste `prontidão` |
| Relógio parado não fala do hoje | a conta compara os 3 registros mais recentes com os 14 anteriores: sem limite de idade, o número sai sobre outro dia | `PRONT_ATRASO_MAX` (3 dias) |

### 1.4 Limites assumidos

- **Nenhum diagnóstico clínico.** A dissociação de carga é *nomeada* — "vale
  verificar a possibilidade de overtraining… diagnóstico preciso é clínico".
- **Nenhuma recomendação de perda de peso.** Não há, no histórico do atleta,
  medição que ligue variação de peso a variação de tempo.
- **Nenhum alvo de passagem vindo de tabela.** A literatura entra como contexto;
  a referência é a própria história do atleta.
- **`IA_URL` fica vazio.** Aquele caminho enviaria exames, bioimpedância e VFC a
  um worker externo sem token, quota ou limite.

---

## 2. Decisões tomadas — não rediscutir sem motivo novo

| decisão | quando | razão |
|---|---|---|
| PRO **não** administra equipe; só técnico da equipe ou administrador | out/2026 | PRO é atleta competitivo; as regras publicadas exigem `perfil == 'tecnico'` |
| Criar grupo privado permite gerir **aquele grupo**, sem promover o perfil nem assumir clube/equipe legada | out/2026 | propriedade do espaço não comprova representação institucional nem habilitação profissional |
| Técnico de grupo exige convite aceito e credencial conferida separadamente pela administração | out/2026 | CREF digitado não comprova identidade; número de registro não comprova vínculo |
| Atleta e PRO podem colar/montar treino próprio sem técnico | out/2026 | PRO não depende de prescrição do sistema nem de código |
| Geração automática é para Atleta comum sem técnico ativo; versão do algoritmo depende de revisão profissional registrada | out/2026 | não interferir na prescrição do técnico; não presumir segurança clínica |
| Gerador usa nível, capacidade declarada, tempo e piscina; nunca Saúde ou IA externa | out/2026 | escopo aprovado por Renato/Lucas; montagem não é diagnóstico ou avaliação individual |
| Convites individuais vinculados ao e-mail; transferência exige aceite; nome público não concede acesso | out/2026 | impedir tomada de grupo e autopromoção |
| Compartilhamento novo de grupo é opt-in: tempos, duração, RPE e conclusão, sem Saúde bruta | out/2026 | ser responsável pelo espaço não dá direito a exames/VFC |
| Administrador global lê o `pro_` de qualquer conta | — | permite suporte e recuperação; **declarado no guia**, não escondido |
| Saúde em documento próprio | v160 | limitar o raio de um defeito |
| Extrato por **mês de calendário**, comparação normalizada por semana | v169 | é como atleta e técnico pensam; 28 vs 31 dias falseia a comparação |
| Mínimo de **8 semanas** para comparar | v169 | abaixo disso não há base do próprio atleta |
| Extrato mora no **calendário da aba Treinos**, recolhido | v172 | é onde já se navega mês a mês; aberto viraria ruído diário |
| Faixa de VFC = média ± 1 desvio, 60 dias, excluindo hoje | v173 | o dia julgado não pode entrar no próprio julgamento |
| Medidor de prontidão na aba **Treinos, acima do calendário** | v175 | é a tela em que se entra todo dia; no relatório só acharia quem já foi procurar |
| O nome da faixa vai escrito na própria faixa do arco | v178 | dispensa legenda e dispensa decorar que vermelho é ruim; `PRONT_FAIXAS` é a única fonte dos quatro nomes |
| As quatro faixas ocupam **45° cada** no arco, e o placar se posiciona dentro da sua | v179 | em pontos elas são desiguais (40, 15, 20, 25); proporcional, a faixa estreita — onde 41 e 54 são coisas diferentes — ficava com menos espaço. A escala do arco deixa de ser linear em pontos: isso é proposital, o número no meio continua exato |
| O medidor **não tira média** entre relógio e check-in | v175 | a discordância entre os dois é a informação; o ponteiro mostra um, diz qual, e avisa quando discordam mais de 20 pontos |
| **Strava está fora** | out/2026 | a política proíbe combinar dados e uso em IA, incluindo derivados |
| A faixa de dias do mês **descreve, não conclui** | v187 | comparar "dias com dor" com "os outros" é a pergunta certa, mas com poucos dias de cada lado a diferença não separa efeito de acaso — e a causa pode ser a inversa (o treino forte de ontem gera a dor de hoje). A comparação com número entra depois, com mínimo de amostra e dizendo "associação observada" |
| Outro relógio entra por **arquivo**, nunca por API com segredo | v187 | a API da WHOOP exige client secret e troca de token no servidor; o app não tem servidor, e pôr segredo no HTML é publicá-lo |
| Um atleta, **uma fonte de VFC** | v187 | RMSSD de relógios diferentes não se mistura na mesma linha de base: trocar de aparelho recomeça a base, não a continua |
| Relatório de águas abertas **sem nota de 0 a 100** e sem conversão de tabela piscina → mar | v2.26.0 | não há provas registradas para conferir se a nota acerta; a diferença é medida nos nados do próprio atleta (AGUAS-ABERTAS.md) |
| Sem app nativo por enquanto | — | sincronização automática exigiria HealthKit/Health Connect |
| Identificadores de armazenamento **não** são renomeados | — | `PFX='parcial_'`, projeto `parcial-cdb0e`, chaves `u_`/`pro_`/`eq_` |

---

## 3. Testes obrigatórios

### 3.1 Sempre, antes de qualquer merge

```
1. Abrir o app servido localmente e conferir o console: zero erro no load.
2. rodarTestes() no console  →  todos passando, sem exceção.
3. VER (index.html) e VERSAO (sw.js) incrementados JUNTOS.
4. git fetch && git merge origin/main  — antes de começar e antes de pedir merge.
```

A suíte vive dentro do `index.html` e roda contra as funções reais, no mesmo
ambiente de produção. **Cada regressão corrigida tem um caso** — é isso que
impede o conserto de hoje de voltar no mês que vem.

### 3.2 Quando mexer nas regras do Firestore

```
cd firebase
firebase emulators:exec --config firebase.qa.json --project demo-meros-v174 --only firestore,auth "npm run test:rules && node ../tests/fluxos-v174.cjs"
```
Dependências de desenvolvimento e configuração do navegador: ver
[`docs/VALIDACAO-INICIO-GRUPOS.md`](docs/VALIDACAO-INICIO-GRUPOS.md).
Depois seguir a publicação coordenada de regras, índices e app desse roteiro.
O arquivo do repositório não publica sozinho. Nunca usar contas reais no QA.

### 3.3 Quando mexer em gravação, sincronia ou importação

Reencenar, no navegador, com banco simulado:

| cenário | o que provar |
|---|---|
| Espelho de outro atleta + troca de chapéu | gravação bloqueada; `S.pro` devolvido |
| Cortar a rede real do navegador e salvar | retorna em segundos, avisa, fila sobrevive à recarga; `disableNetwork()` sozinho não bloqueia necessariamente RPC de transação |
| Dois aparelhos, mesmo documento | o que o outro acrescentou sobrevive |
| Importar o mesmo arquivo duas vezes | totais não dobram |
| Apagar item | continua apagando (a união não o ressuscita) |

### 3.4 Antes de convidar alguém novo

- Rodar a versão por alguns dias em uso real.
- Conferir que as regras publicadas são as do repositório.
- Exportar um backup e confirmar que **não** vem vazio.

---

## 4. Pendências

### 4.1 Com o Lucas

- [ ] **Revisão dos cálculos por profissional de ciência do esporte.** É a maior
      dívida em aberto, e não é técnica. Um piloto acompanhado começa a pagá-la.
      Entra nessa conversa o limite assumido em `ACWR_DIAS_BASE_MIN` (6 dias com
      carga nos 21 dias anteriores): é critério de bom senso, não de literatura.
- [x] Executar regras em emulador com Node/Java — evidência e roteiro em `docs/VALIDACAO-INICIO-GRUPOS.md` (não equivale a validar produção).
- [ ] Revisar profissionalmente o gerador `g1` antes de liberá-lo. Implementação não marca revisão como concluída.
- [x] Publicar regras e índices (19/10/2026): `firebase/firestore.rules` publicado
      em Firestore › Regras e os dois índices de `group_members` criados e **Ativados**.
      Falta conferir o piloto no ambiente de destino, conforme roteiro.
- [ ] Revisar com profissional os limites heurísticos de águas abertas: etapas da
      primeira prova, expoentes 1,03–1,08 e margens de 3% e 5% da projeção.
- [ ] Decidir sobre plano Blaze — destravaria PITR (hoje inexistente no Spark) e
      o Storage para anexos.

### 4.2 Com quem desenvolve

- [ ] Série mês a mês no extrato ✅ (v170) — manter ao evoluir o extrato.
- [ ] Avaliar importar VFC de outros apps (ex.: HRV4Training) **declarando a
      procedência**: RMSSD de origens diferentes não se mistura.
- [ ] Registro por atividade já existe para o Garmin; estendê-lo a outras fontes
      quando houver integração.

### 4.3 Nunca fazer

- Commitar `github-recovery-codes.txt` ou qualquer arquivo de recuperação.
- Preencher `IA_URL` sem antes pôr token, quota e limite no worker.
- Derivar `dono` de `pro_` a partir da chave.
- Publicar regras que exijam chave exata `pro_<uid>`.

---

## 5. Armadilhas conhecidas

Cada uma custou tempo de verdade.

- **Cache em memória de algo que pertence a uma equipe tem de dizer DE QUAL
  equipe é.** `S.eqLogo` guardava a imagem e o carimbo de tempo, não o slug.
  Trocar de equipe (`assumirEquipe`) repontava `S.u.equipe` e redesenhava a
  tela, mas a logo em memória continuava lá: a faixa da equipe nova exibia a
  marca da anterior — e, quando a nova não tinha logo nenhuma, não havia
  carimbo novo para contradizer o antigo, então ela ficava para sempre. A
  regra geral: todo cache de dado de equipe leva o slug, quem desenha confere
  o slug contra `S.u.equipe`, e o cache sai da memória ANTES de qualquer
  `await` de releitura — enquanto a verdade nova não chega, mostrar nada é
  correto, mostrar a de outro clube não é.
- **`carregarDados()` relê o que muda; o que ela NÃO relê fica congelado no
  login.** `S.eq` só era lido em `entrarSessao` e no ramo de quem aguarda
  aprovação. O documento da equipe guarda `logoEm`, então o carimbo nunca
  mudava durante a sessão: a logo que o técnico subia só aparecia para o
  atleta no próximo login, e a troca de equipe do administrador carregava o
  `logoEm` da equipe anterior. Antes de pôr um campo em `eq_<slug>` contando
  com a sincronia de 12s, confirmar que o documento é de fato relido — o
  comentário do código dizia que era, e não era.

- **O domínio meros360.com tem UM registro SPF, e tem que continuar tendo um.**
  Ele serve o Firebase (envio da confirmação) e o Cloudflare Email Routing
  (`contato@` e `noreply@` encaminhando para o Gmail) no mesmo
  `v=spf1 include:_spf.firebasemail.com include:_spf.mx.cloudflare.net ~all`.
  Todo assistente de serviço de e-mail propõe um TXT `v=spf1` NOVO; aceitar
  isso cria dois registros, o que invalida os dois, e o e-mail do app começa a
  cair em spam sem nada ter mudado no código. Serviço novo entra como mais um
  `include:` no registro que já existe.
- **O modelo de e-mail do Firebase está BLOQUEADO neste projeto.** Salvar nome
  do remetente, assunto ou corpo devolve "as atualizações de modelos de e-mail
  não estão disponíveis para este projeto" e descarta tudo; o `<textarea>` do
  corpo vem `disabled`. Não é falta de plano — o Blaze não muda isso. O que
  resta é mudar o que as VARIÁVEIS valem: `%APP_NAME%` é o nome do projeto no
  Google Cloud e `%DISPLAY_NAME%` é o `displayName` do Auth, que o app grava no
  cadastro — antes de mandar o e-mail, ou não adianta. Domínio e idioma do
  modelo são outros endpoints e esses gravam normalmente.
- **Existe UMA rotina de exclusão de conta, e ela é `apagarDadosDaConta(u)`.**
  Serve tanto ao "apagar minha conta" quanto ao administrador apagando a de
  outra pessoa: não olha `S.u`, e já sabe a ordem (anexo antes do `pro_`,
  porque depois não há mais como achar as URLs; cadastro por último, porque
  enquanto ele existe dá para tentar de novo). Uma segunda rotina acabaria
  esquecendo a Saúde ou as cópias diárias — foi exatamente o que a do técnico
  (`confirmarApagarAtleta`) sempre fez.
- **O administrador apaga tudo, mas NÃO escrevia em documento de equipe.**
  As regras dão `delete` irrestrito a `ehAdmin()`, porém o `update` de `eq_*`
  era só do técnico daquela equipe — e tirar alguém da lista de membros ou
  liberar o CPF é update. Por isso a v195 acrescentou
  `|| ( ehEq() && ehAdmin() && naoMexeEm('equipe') )`. Enquanto essa regra não
  estiver PUBLICADA no console, a exclusão pelo painel deixa o e-mail na lista
  da equipe — e a tela diz isso, em vez de anunciar sucesso.
- **O login do Firebase Auth não sai pelo cliente.** Só o próprio dono
  (`currentUser.delete()`) ou o Admin SDK. Apagar a conta de outra pessoa
  tranca ela do lado de fora (sem `u_<email>` o login é recusado), mas também
  impede que aquele e-mail seja cadastrado de novo até alguém remover o login
  em Console › Authentication › Users.
- **Metade do fluxo de cadastro acontece no app de OUTRA pessoa.** O técnico
  aprova o atleta, o administrador aprova o técnico — e nenhum dos dois lados
  via nada. Quem mexer nisso lembre que aviso dentro do app só alcança quem
  abre o app: por isso existe `backend/notificacoes.gs`, uma ponte em Apps
  Script que manda e-mail. Cloud Functions exigiriam o plano Blaze.
- **`aprovado=false` não quer dizer "esperando".** Toda conta nasce assim — a
  regra do Firestore exige. O atleta independente fica assim para sempre.
  Pendente de verdade é cadastro ativo com `equipe` ou `perfil==='tecnico'`.
  O Apps Script avisa sobre contas novas independentemente dessa fila. Atualizar
  o site não atualiza o gatilho. Ver `backend/NOTIFICACOES.md`.
- **O cadastro não guarda o e-mail em campo.** `camposSeguranca` espelha
  `dono`, `equipe`, `perfil` e `aprovado`, mas o e-mail é o próprio id do
  documento (`u_<email>`). Quem for ler o Firestore de fora do app vai
  procurar `donoEmail` e não achar.
- **Correção de parser NÃO é retroativa.** O texto do treino é interpretado
  uma vez, ao salvar: o documento guarda os blocos já calculados e o índice
  guarda o volume. Consertar o parser não conserta o passado. Quem corrigir
  um parser precisa entregar junto o caminho de recálculo — e ele mostra o
  que vai mudar antes de gravar, nunca grava em massa sozinho.
- **O treino chega colado do WhatsApp, com enfeite.** "🔹Aquecimento" não
  casava com `CABECA`, que começa com `^`: o treino virava um bloco só. Antes
  de mexer no parser, teste com texto REAL do usuário, não com exemplo limpo
  — 51 dos 91 treinos do Lucas vinham assim e ninguém tinha percebido.
- **O pdf.js não entrega o PDF como o olho lê.** No Meet Program do HY-TEK,
  cada inscrito sai em DUAS linhas — equipe e tempo de inscrição acima,
  raia e nome abaixo — porque estão em alturas diferentes na página. Antes
  de escrever qualquer leitor de PDF novo, imprima o que `pdfTextos` devolve
  para o arquivo de verdade; o texto do pypdf, do visualizador ou do
  copiar-e-colar sai em outra ordem e leva a um parser que nunca funciona.
- **Campo de tempo não se resolve com regra, se resolve com casa.** O campo
  único abria teclado numérico, que não tem dois-pontos: o atleta anotava
  66.74 em vez de 1:06.74. Ensinar o ponto a separar minuto (v184) resolveu
  o teclado e deixou uma regra para decorar. Onde o atleta DIGITA, o tempo
  vai em casas separadas (`campoTempoCasas`); onde ele COLA ou importa, a
  regra de separador continua valendo e tem de continuar.
- **Leitor de formato novo tem DOIS lados.** O Meet Program entrou na v180 só
  na tela do atleta; na do técnico o mesmo PDF voltou zero inscritos na véspera
  seguinte. São cadeias separadas — `minhasProvasDoBalizamento` para o atleta,
  `parseBalizTec` para o técnico — e mexer numa sem a outra deixa metade do
  app sem enxergar o arquivo.
- **Dois documentos com o mesmo nome popular.** "Balizamento" pode ser o
  psych sheet (antes do sorteio: sem série e sem raia) ou o Meet Program
  (depois: com as duas). Quando os dois leitores acham o atleta, o que tem
  série ganha — ver a ordem em `minhasProvasDoBalizamento`.

- **Testar o cadastro do zero encontra o que o dono do app nunca vê.** Quem já
  tem conta, equipe e meses de histórico nunca passa pelos ramos de "primeiro
  dia". Os três defeitos de 19/10/2026 — marca antiga, semana sem equipe e ACWR
  sem passado — só aparecem numa conta nova e sem equipe.
- Para encenar isso sem tocar em produção: servir uma cópia do `index.html` com
  `FB_CONFIG.apiKey` vazio. O app cai em `LOCAL=true` e grava tudo no
  `localStorage` do navegador — nenhuma conta é criada no Firebase. O que esse
  caminho **não** exercita: confirmação de e-mail, regras do Firestore,
  sincronia entre aparelhos e service worker.

| armadilha | sintoma | como evitar |
|---|---|---|
| `${...}` fora de template literal | `SyntaxError: missing ) after argument list` | usar `/* */` em comentário dentro de array/código |
| Zona morta temporal (`const`) | erro engolido por um `try` | declarar antes de usar; conferir a ordem no arquivo |
| `_atleta()` usa o **e-mail do administrador** | teste "passa" por engano | usar `_naoAdmin(perfil)` quando o caso é de não-admin |
| `S.gestao` e `S.adminOrig` vazam entre testes | teste seguinte quebra sem motivo | zerar no início de cada caso |
| Sincronia de 12 s troca `S.pro` | fixture some no meio do teste no preview | `S.escrevendo=true` durante o teste |
| Heredoc grande no bash | `unexpected EOF` | escrever o trecho num arquivo e inserir por script |
| Branch paralela no mesmo `index.html` | conflito gigante no fim | `git fetch && git merge origin/main` **antes** de começar |
| Esquecer `VERSAO` no `sw.js` | usuário fica na versão antiga sem saber | incrementar os dois no mesmo commit |
| Cache do console do navegador | erro antigo parece atual | validar em aba nova antes de culpar o código |

---

## 6. Estado atual

| | |
|---|---|
| Versão | ver `const VER` em `index.html` e `VERSAO` em `sw.js` — devem ser iguais |
| Casos de teste | ver o contador em Conta › Diagnóstico › Rodar testes |
| Endereço | `meros360.com` |
| Projeto Firebase | `parcial-cdb0e`, plano **Spark** (sem PITR, sem Storage) |
| Regras publicadas | conferir em Firestore › Regras; devem bater com `firebase/firestore.rules` |
| Índices | `group_members` (uid, ativo) e (groupId, role, ativo), escopo coleção — ambos ativos |

Para não criar uma segunda fonte de verdade, **este documento não repete o
número da versão nem a contagem de testes**: os dois vivem no código e no app.
