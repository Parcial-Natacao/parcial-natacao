# Execução da auditoria P0–P2.3 (relatórios de performance)

Plano de origem: `Meros360-Claude-Code-P0-a-P2.3.md` (24/12/2026), sobre a v2.27.4.
Este registro é atualizado a cada etapa: o que mudou, testes, limitações e próximo passo.

## Decisões do Bruno (24/12/2026)

- Entrega por **commit e PR**, uma etapa por vez (o plano pedia só local; o fluxo do projeto é PR revisado por ele).
- Saídas suspensas (escolhidas item a item), em `POLITICA_REL` no `index.html`:
  - nota de preparação 0–100 e rótulos "pronto / pouco pronto";
  - "aumentar / manter / reduzir carga" como ordem; **no lugar, sugestões para o
    atleta conversar com o técnico** (atletas adultos discutem com o técnico);
  - recuperação 0–100 mexendo no tempo projetado;
  - projeção em números e confiabilidade 0–95 (continua calculada por dentro);
  - gordura % no radar e na cobertura.
- **Mantido:** veto e alerta do extrato mensal.

## P0 · andamento

### Feito
- Baseline: v2.27.4, suíte interna (`rodarTestes()` no app, cópia com Firebase desligado) com 504 casos, todos passando.
- Item 2 (conclusões indevidas e privacidade):
  - `POLITICA_REL` aplicada na tela, nos três PDFs (mesma montagem), Marcas, cabeçalho, KPIs, quadro, "indicadores para decisão", texto da IA e relatório de águas abertas (síntese, cartão de ritmo, texto compartilhado).
  - Preparação: o cartão e o quadro mostram tomadas da prova (42 dias), sessões distintas, última data, última prova comparável e PB (com data, se houver).
  - Prioridade da semana → "A semana em números" + `sugestoesConversa` (sem VFC, sono ou exame; serve atleta e técnico).
  - Privacidade: o resumo do técnico (`montarSnapshotTecnico`) deixou de levar bioimpedância; o texto de "Enviar" (que oferece o técnico) deixou de levar exames e composição.
  - Testes que conferiam a lógica legada pela tela rodam com a exibição antiga ligada só enquanto rodam (`TESTES_LEGADO_EXIBICAO`).
  - Novos: T01, T02, T24, prioridade como conversa, projeção fora de vista, recuperação fora do tempo.

- Item 4 (PB estimado):
  - `pbDe` estrito: só o PB oficial da mesma distância, estilo e piscina. Acabaram a dedução a partir do 50 m e o recuo para outra piscina.
  - Tomada acima de 110% da velocidade do PB fica guardada e aparece em "tomadas a conferir" no relatório. Confirmada pelo atleta, volta às contas; o PB oficial nunca muda sozinho.
  - Testes T03, T04 e T05.
  - Efeito visível: tomadas sem PB na mesma piscina deixam de ter % e zona.

- Item 6 (CSS):
  - Só sai de **par** de esforços fortes de livre, mesma piscina, com data e até 14 dias entre eles (`calcularCssPar`, `cssDeMarcas`).
  - Acabou a estimativa de um esforço com D′ fixo de 20 m. PB sem data não forma par. D′ negativo devolve "revisar protocolo".
  - O ritmo crítico do relatório de águas abertas (`aaCritico`) lê o mesmo resultado do cartão e dos alvos (`cssCache`).
  - Faixas com corte fechado à esquerda (`zonaCSS`). "Limiar (CSS)" virou "Em torno da CSS".
  - Testes T14, T15, T16. Os 4 testes da regra antiga foram substituídos.

- Item 7 (águas abertas):
  - Roupa: com, sem ou desconhecida. A desconhecida não vira "sem neoprene" e fica fora das contas que separam as duas. O lançamento não vem com "Sem" pré-marcado, e objetivo sem roupa não projeta.
  - Experiência sem histórico nem declaração = "não informada" (não "estreante").
  - Marco "sem parar" só com série marcada como contínua. Nado por tempo não ganha "contínuo" sozinho; nado do relógio não conta.
  - "Ritmo até o fim" pela velocidade: `1 − vFinal/vInicial`.
  - Piscina × aberto: rótulo "diferença de ritmo para a CSS de piscina", tamanho dos grupos e aviso dos nados sem roupa informada.
  - "Ritmo sem parede" saiu de vista: o app não infere o ritmo no mar pelo ganho de viradas.
  - Neoprene: organização, categoria (faixa etária ou elite), edição (2026) e temperatura prevista. Fora da regra conhecida, "Confirmar com a organização".
  - Testes T18, T19, T20, T22, T23.

- Item 5 (carga):
  - Monotonia com desvio zero = "carga constante", sem a razão (acabou o 5 artificial); semana zerada não gera razão.
  - Cobertura da carga por sessões e minutos (`coberturaDe`, `coberturaCarga`), com "carga parcial" quando falta RPE. RPE zero informado conta.
  - Razão rotulada "aguda:crônica (descritiva)", calculada como 4 × soma7 / soma28.
  - Linha de base com desvio zero fica "sem faixa", sem classificar.
  - O eixo do radar virou "Constância" (dispersão, sem direção).
  - Associação recuperação × desempenho com uma observação por dia.
  - Testes T07 a T12. O T12 é fraco: confere que as dez tomadas não viram dez observações, e não o tamanho exato do grupo.

- Item 3 (sessões, só no módulo de águas abertas):
  - Sessões distintas somam (`aaNados`). A reimportação do mesmo identificador é duplicata certa.
  - Nado escrito e nado do relógio da mesma sessão (mesmo dia, distância e duração a até 10%) viram um registro, juntando os dados. Na dúvida, os dois ficam marcados "a conferir".
  - Volume do dia: treino escrito + nado no aberto de outra sessão somam. Treino escrito de **águas abertas** + relógio vale o maior e o dia fica "a conferir".
  - **Não mexi** em `metragemDoDia`, a regra geral de volume (escrito × relógio), que também serve aos treinos de piscina.
  - Teste T17.

## Revisão do P0 antes do merge (24/12/2026)

Base: `Meros360-Revisao-PR-P0.md`. O código foi conferido antes de cada edição, e só se usaram dados fictícios (cópia de teste com o Firebase desligado). Nada do P1 entra aqui.

**Decisão do Bruno (24/12):** se no mesmo dia há treino escrito (ou nado lançado à mão) e nado do relógio, sem horário para comparar, o dia fica **em conflito até o atleta resolver**. O app não junta as duas sessões só por distância ou duração parecida.

### A. Sessões e volume do dia

O que foi feito:
- `conciliacaoDoDia` virou a regra geral, dentro de `metragemDoDia`. Ela serve à piscina, às águas abertas (`aaNados`, `aaVolume`), à tabela da Recuperação, à carga (`cargaDasAtividades`, `coberturaCarga`) e ao relatório de águas abertas.
- Relógio contra relógio: o mesmo identificador é duplicata, e identificadores diferentes são sessões diferentes.
- Treino escrito contra relógio: só a mesma modalidade disputa (piscina contra piscina, aberto contra aberto). Sem a resposta do atleta, o dia fica "a conferir". O número provisório é o do treino escrito, marcado como parcial, e a tela mostra também quanto daria somando.
- A resposta ("é a mesma sessão" ou "são sessões diferentes") fica no registro do dia (`concil`). Ela vai junto com a Saúde, sobrevive à sincronia e pode ser reaberta.
- Carga: o nado do relógio que disputa com o treino escrito só soma quando a resposta é "diferentes". Dia a conferir deixa a carga da semana parcial.
- A importação passou a guardar o horário de início da atividade (`ini`). O treino escrito não tem hora, então isso ainda não resolve nada sozinho.

| Caso | Resultado |
|---|---|
| A1 | A conferir: provisório 3.000 m e 360 UA. Com "diferentes": 2 sessões, 6.000 m, 120 min, 780 UA. Passa. |
| A2 | 3.000 m e 2.900 m não se fundem: fica a conferir. Com "diferentes": 5.900 m. Passa. |
| A3 | Com "mesma" e a atividade importada três vezes: 1 sessão, 3.000 m, carga só do treino (RPE 6), roupa do lançamento manual mantida. Passa. |
| A4 | Conflito explícito na tela com os dois botões. "Mesma" dá 2.000, "diferentes" dá 4.000, reabrir volta ao conflito, e a semana fica parcial. Passa. |
| A5 | Piscina 2.500 m e aberto 3.000 m: 5.500 m no dia, 2.500 m de piscina e 3.000 m de aberto. Passa. |
| A6 | Piscina escrita 2.000 m e relógio 2.000 m: a conferir; com "diferentes", 4.000 m. Duas atividades do relógio com identificadores diferentes: 4.000 m. Passa. |

### B. Privacidade

Vazamentos encontrados e fechados nesta revisão:
- **"Enviar":** o texto, que oferece o técnico como destino, levava "Gordura corporal 31,37%" em "Onde concentrar". O foco agora é montado sem os dados de Saúde.
- **IA:** o pacote levava exames (datas) e a bioimpedância inteira num segundo campo. Os dois saíram.
- **Resumo antigo:** um resumo gravado antes do P0 ainda podia ter bioimpedância, e o técnico copiava para a tela dele. Agora só o administrador copia. A tela do técnico também limpa as sessões fora d'água (`secoParaTecnico`): observação, FC e anexo ficam com o atleta. Quando o atleta entra no app, um resumo antigo é regravado uma vez, já limpo.
- **Troca de conta:** `sair()` agora zera os dados do atleta, a consolidação dos treinos, a CSS e os nados da conta anterior.

| Caso | Resultado |
|---|---|
| B1/B2 | Atleta fictício com marcadores em exame, composição, VFC, sono, consulta e observação. Ficaram limpos: o resumo do técnico, o texto de "Enviar", o texto de águas abertas e a entrada da IA (teste automático). Ficaram limpos também os três PDFs gerados na conta do técnico, com 3.016, 6.363 e 11.511 caracteres. Neles só aparecem nomes de método ("Fonte relógio (VFC…)", "0 exame(s)"), nenhum valor. Depois de `sair()`, nada da conta anterior ficou em memória (verificação manual). |
| B3 | O resumo continua com PB, resultados, duração e RPE. A tela do próprio atleta mantém exames, composição e observações. |
| B4 | **Lacuna.** As regras do Firestore (técnico sem vínculo, vínculo revogado) não foram testadas: não há emulador aqui. Com o Firebase desligado, o teste cobre só o que o código do cliente percorre. O técnico continua recebendo o placar de recuperação (0–100) e a origem, sem VFC nem sono, como já estava decidido antes do P0. |

### C. CSS

O que foi feito:
- A CSS só usa esforço que o técnico declarou como teste ou máximo ("teste", "CSS" ou "máximo" no texto ou no título do bloco). Série só marcada "forte" não entra (C1).
- Esforço com nadadeira, palmar ou snorkel não entra.
- O par precisa ter o mesmo protocolo: prova com prova, ou tiro de treino com tiro de treino. Protocolo desconhecido não forma par (C3).
- A janela é de até 14 dias de calendário entre as duas datas, para os dois lados: 14 entra, 15 não (C4).
- A CSS guardada em memória é refeita quando se grava marca, tempo ou série (`invalidarCss` em `salvarPro`, `gravarReg` e `mutarRegistro`).

| Caso | Resultado |
|---|---|
| C1 | "2x200 forte" e "teste com nadadeira" não entram; "1x200 máximo" entra. Passa. |
| C2 | 80.000 ms/100 m, 1,25 m/s, D′ de 25 m; CSS+3 no 200 dá 166.000 ms. Passa. |
| C3 | Prova com tiro, protocolo desconhecido, outra piscina e 15 dias: sem par. Duas provas formam par. Passa. |
| C4 | 14 dias entra e 15 não, nos dois sentidos. A memória se apaga nos três caminhos de gravação. Passa. |

### Reforços e exceções

- **T12:** contagem exata. Dez tomadas num dia com VFC contam como 1; outro dia válido faz 2; zero continua zero. O corte agora é de 6 dias distintos, não de 6 tomadas.
- **T01/T02:** os testes legados ligam a exibição antiga só enquanto rodam e a restauram mesmo com erro. No fim da suíte, a política atual é conferida e o T02 roda de novo.
- **T07–T10:**
  - dia sem registro (sem treino, relógio, check-in ou fora d'água) não vira folga: a monotonia não se calcula e a razão fica parcial;
  - RPE zero informado conta como dado;
  - carga parcial aparece escrita na conversa;
  - a cobertura confere duas atividades com RPE no mesmo dia.
- **T21:** base de 10 km para alvo de 5 km: limites em ordem e extrapolação identificada (`extrap`). A projeção em número continua fora de vista.
- **T22:** temperatura prevista vira "cenário preliminar", não decisão oficial. Sem organização ou edição conhecida, o app pede para confirmar com a organização.
- **Terminologia:** "% da velocidade do PB" em legendas e explicações (31 trechos). Marca sem data aparece como "(sem data em Marcas)" e não forma par de CSS.
- **Extrato:** veto e alerta mantidos, por decisão do Bruno. A regra: a razão aguda:crônica do mês acima de 1,50, com cobertura e histórico suficientes, vira veto ("não é hora de subir carga"). Com cobertura abaixo do mínimo, o extrato recusa concluir. A leitura semanal só descreve; o extrato decide. Testes: 1,51 com dados completos dá veto, e com lacuna dá recusa.
  - **Proposta para o Bruno decidir:** o alerta de dissociação diz "vale verificar a possibilidade de overtraining". Uma versão descritiva seria: "a carga subiu, o desempenho nos tiros caiu e o corpo deu sinal contrário no mesmo mês; vale conversar com o técnico e, se persistir, procurar avaliação profissional". Não foi alterado.
- **T06:** os créditos de saída e polimento saíram da tela, mas o modelo interno legado ainda os aplica. As previsões dele ficam marcadas como legadas e fora da nova calibração. O caso da tomada de 60.000 ms sem crédito fica para o P2.3.
- **T13:** transferido para o P2.2 (congelar entradas e fazer uma avaliação por horizonte, sem reconstruir previsões antigas).

## Situação dos testes T01–T24 (P0)

| Teste | Situação | Onde o teste chega |
|---|---|---|
| T01, T02 | aprovado | cálculo e tela (atleta), mais a repetição depois da suíte legada |
| T03, T04, T05 | aprovado | cálculo; o T05 chega também à tela (tomadas a conferir) |
| T06 | parcial | tela sem crédito; modelo interno para o P2.3 |
| T07–T12 | aprovado | cálculo e texto da conversa |
| T13 | transferido (P2.2) | — |
| T14, T15, T16 | aprovado | cálculo; C1 também com leitura dos treinos gravados |
| T17 | aprovado (regra nova) | cálculo, tela do dia e carga |
| T18, T19, T20 | aprovado | cálculo |
| T21 | aprovado com a projeção fora de vista | cálculo e texto de águas abertas |
| T22, T23 | aprovado | cálculo e cartão do neoprene |
| T24 | aprovado no cliente; lacuna nas regras do Firestore | resumo, Enviar, IA, texto de águas abertas, PDFs e troca de conta |

**Contagem.** A suíte tem **540 casos, todos passando**: 25 da auditoria P0, 16 da revisão do P0 e o restante anterior.
- 6 testes antigos rodam com a exibição legada ligada (`TESTES_LEGADO_EXIBICAO`).
- Testes antigos reescritos para a regra nova: 3 de águas abertas (nado escrito × relógio), o da monotonia, o do volume do item 3, o T12 e o do glossário. Mais 7 linhas de testes de CSS ganharam o protocolo declarado.
- A diferença de 504 para 540 é saldo de casos, não equivale a requisitos.

**Testes manuais (demonstração com dados fictícios):** relatório de piscina e Saúde expandidos, sem NaN, undefined ou Infinity; os três PDFs do técnico; a limpeza ao sair da conta.

**Como repetir:**
1. Gerar a cópia de teste com o Firebase desligado: `sed "s/apiKey:'<chave>',/apiKey:'',/" index.html > _tmp_testes.html`.
2. Servir a pasta (porta 8790), limpar o service worker e o cache, e rodar `localStorage.clear()`.
3. Abrir `_tmp_testes.html` e, no console, rodar `await rodarTestes()`.

### Pendências conhecidas do P0
- Item 1: o mapa completo função → consumidor ficou só neste registro e nos commits, sem documento próprio.
- B4: as regras do Firestore precisam de teste em emulador ou ambiente local. A publicação de regras é do Bruno.
- ~~Horário do treino~~ **Resolvido (24/12, decisão do Bruno):** o técnico pode informar um horário opcional no lançamento. Com o horário do treino e o do relógio, até 1 h de diferença é a mesma sessão e mais de 2 h é outra; entre 1 h e 2 h, ou sem um dos horários, o atleta responde. A resposta do atleta vale acima do horário.
- ~~Texto do alerta do extrato~~ **Resolvido (24/12, decisão do Bruno):** o alerta de dissociação ficou descritivo, sem citar overtraining: "vale conversar com o técnico antes de subir a carga e, se persistir, procurar avaliação profissional. O app mostra o padrão, não faz diagnóstico." O veto continua como estava.
- T06 vai para o P2.3 e T13 vai para o P2.2.

## P1 · Análise de prova por trechos (24/12/2026)

### O que foi feito

**Onde fica**
- O botão "Analisar trechos" fica ao lado de cada resultado em Marcas.
- Nas águas abertas, o botão "trechos" fica em cada prova nadada.
- Tudo é gravado em `pro.analises`, ligado ao resultado (`chave`) ou à prova de águas abertas (`provaId`).
- O técnico recebe as análises no resumo, só para leitura.

**Piscina**
- Campos registrados: piscina, estilo, distância, fase, saída, cronometragem, resolução, data, fonte e protocolo (`janelas-v1`).
- Os tempos podem ser digitados como passagens acumuladas ou como duração de cada trecho. O app converte uma vez e guarda o que foi digitado, para editar depois.
- O formulário já vem preenchido com as parciais que o resultado tinha.
- O botão "usar janelas sugeridas" monta as janelas: saída 0–15 m, virada, chegada. Não há virada no 50 m em piscina de 50. Acima de 200 m, sugere parciais de 50 m.
- `trechosValidar` confere a cobertura de 0 à chegada. Ele aponta lacuna, sobreposição, trecho repetido, trecho invertido e trecho além da chegada.
- A soma só é publicada com a cobertura completa. A diferença para o tempo oficial aparece como resíduo, e o caso fica "revisar" quando passa da resolução declarada (ou qualquer diferença, se a resolução é desconhecida). O resíduo nunca é espalhado entre os trechos.
- Referência: a prova anterior do mesmo protocolo (piscina, distância, estilo, fase e saída), ou a escolhida pelo atleta, que fica registrada.
- A comparação trecho a trecho só acontece com as mesmas janelas. Δ = atual − referência.
- A síntese diz a maior perda e o maior ganho, sem atribuir causa.
- No nado limpo: velocidade sempre. Ciclos por minuto e metros por ciclo só com contagem de ciclos completos na mesma janela.

**Águas abertas e triatlo**
- Condições registradas, cada uma com a fonte (oficial, manual ou medida). O que não se sabe fica em branco.
- Controles na ordem oficial, com distância, tempo, posição, tempo do líder ou diferença oficial, e quem lidera.
- O app marca quando a diferença informada não bate com a calculada.
- Entre dois controles: posições ganhas, variação da diferença para o líder e troca de líder.
- Velocidade só com distância e tempo dos dois lados. Sem controle final, não há trecho de chegada.
- No triatlo, a natação, a posição na saída da água e a transição T1 aparecem separadas. A transição nunca é somada à natação.

**Relatório**
- **Síntese:** um bloco "Última prova analisada" na página um, com resultado, referência e principal diferença.
- **Resumido:** a seção "Análise de prova por trechos", com a tabela.
- **Completo:** o cartão de procedência (fonte, protocolo, cobertura, resíduo e limitação) no nível 3.
- Relatório de águas abertas: o cartão da análise entra na seção Provas.
- O texto é montado no app, sem IA.

### Testes T25–T34

| Teste | Situação |
|---|---|
| T25 | 60,30 s, +0,30 s, Δ por trecho, e a síntese exatamente igual ao texto de controle. Passa. |
| T26 | "Ganhou 4 posições e a diferença para a liderança aumentou 6 s." Sem posição, só a diferença. Passa. |
| T27 | Só o tempo oficial: salva, reabre, exporta sem trechos e vai no resumo do técnico. Passa. |
| T28 | Passagens de 30 e 62 s viram trechos de 30 e 32 s, e o digitado fica guardado. Passa. |
| T29 | Sobreposição de 10–15 m e lacuna de 15–20 m identificadas, sem soma. Passa. |
| T30 | Oficial preservado, +0,10 s sinalizado e nenhum trecho ajustado. Com resolução desconhecida, qualquer diferença sinaliza. Passa. |
| T31 | 1,50 m/s, 36 ciclos/min e 2,50 m/ciclo. Sem contagem, ou com braçadas isoladas, só a velocidade. Passa. |
| T32 | 50 m LC50 contra SC25 não se comparam, nem como referência automática. Sem virada no LC50. Passa. |
| T33 | Posição mantida (8ª), sem velocidade, e troca de líder informada. Passa. |
| T34 | Natação de 20:00 e T1 de 1:30 separadas, sem somar 21:30. Passa. |

Também há um teste da referência escolhida (vale acima da automática). Sem referência, o app mostra só o observado.

**Suíte:** 552 casos, todos passando.

**Teste manual na demonstração, com dados fictícios:**
- Em Marcas: abrir o resultado, que veio preenchido com as quatro parciais oficiais; salvar; reabrir.
- Os três PDFs: a Síntese mostra o bloco, o Resumido também a tabela, e o Completo também a procedência. Nenhum com NaN ou undefined.
- Celular (375 px): o cartão fica legível.

### Limites
- Não há estudo de repetibilidade. Por isso nenhuma diferença é declarada acima do erro de medida, e o texto diz isso.
- Medley: os trechos de cada estilo e as transições são registrados como tipos de trecho. Não há métrica própria por estilo.
- A referência só pode ser escolhida pelo atleta. O técnico vê a análise, mas não edita, porque a tela do técnico é só leitura.

## P2.1 · Referências individuais (24/12/2026)

### O que foi feito
- Funções reutilizáveis, versão `ref-v1`: `janelasRef`, `contrasteDiario`, `transformarSaude`, `refTempos`, `contrasteTempos`, `quantil`, `mediana`, `dpAmostral`, `resumoJanela`, `erroTipico`, `transferenciaPct` e `polimentoDeclarado`.
- **Janelas:** recente [D−7, D) e anterior [D−35, D−7), em dias civis. O dado de hoje aparece à parte.
- **Saúde (VFC, FC de repouso, sono):**
  - uma medida por dia e um protocolo só (o do registro mais recente); o resto fica fora e é avisado;
  - contraste só com 5 de 7 e 20 de 28 dias; média, DP amostral e diferença;
  - a VFC da noite do relógio é tratada como RMSSD e agregada em ln; a média semanal do relógio não entra na série diária.
- **Velocidade:** mediana por sessão, depois por dia. Tendência só com 2 dias ou mais em cada janela. Quartis por interpolação, p90 só com 10 dias ou mais.
- **Cartão "Seu estado atual":** reescrito com essas regras. Mostra a cobertura, e diz quando não há contraste. Peso e massa magra (dados esparsos) continuam com a regra antiga.
- **Treino → prova:** uma fórmula só, `transferenciaPct`. O cartão explica a fórmula e diz que o polimento é desconhecido quando a equipe não o declarou; o app não credita nem desconta nada por ele.
- **Privacidade (achado nesta etapa):** a linha de base mandada à IA levava VFC, FC, sono e peso. Agora leva só a velocidade, e o teste B confere isso.

### Testes T35–T42
Todos passam. A suíte tem 560 casos, todos passando.

| Teste | Resultado |
|---|---|
| T35 | Recente 29/01–04/02 e anterior 01/01–28/01, sem dia comum. |
| T36 | Média 51, DP √(28/27), +2 bpm, z ≈ 1,964. |
| T37 | 4 de 7 e 19 de 28 ficam sem contraste; 5 e 20 têm contraste. |
| T38 | Só o RMSSD recebe ln. Protocolos não se misturam. A média semanal fica fora. |
| T39 | 31 s, 11 tomadas, 2 dias. |
| T40 | Viés 0, DP 100 ms, erro típico 70,71 ms. |
| T41 | −1,67%, polimento desconhecido. |
| T42 | Q1 17,5, mediana 25, Q3 32,5; sem p90 com n = 4. |

### Efeito visível
Quem tem menos de 20 dias de relógio nos 28 dias anteriores, ou menos de 5 nos últimos 7, passa a ver "SEM CONTRASTE" com os valores e a cobertura. Antes via "NORMAL", "ACIMA" ou "ABAIXO" com 3 registros.

### Telas da equipe (decisão do Bruno, 24/12)
- Na tela Equipe, o técnico tem o bloco **"Polimento e repetibilidade"**.
- **Polimentos declarados:** competição (da lista ou digitada), início e fim, volume e intensidade realizados, cobertura e atletas (todos ou escolhidos). Gravado em `eq_<equipe>_polim`.
- **Pares de teste:** atleta, protocolo, data e tempo dos dois testes, e a confirmação de condições estáveis (obrigatória). Gravado em `eq_<equipe>_repet`.
- As regras do Firestore já cobrem esses dois documentos: o técnico grava e os atletas aprovados da equipe leem. Nenhuma regra mudou.
- No relatório, o atleta e o técnico veem o cartão "Repetibilidade e polimento declarados pela equipe" (nível 3):
  - por protocolo: número de pares, diferença média e erro típico preliminar (com um par só, não há erro típico);
  - os polimentos declarados, só como descrição.
- Na tabela treino → prova, a prova com polimento declarado mostra o período ao lado. O app não credita nem desconta nada por ele.
- Ao sair da conta, esses dados saem da memória.
- Teste automático das telas; teste manual na demonstração do técnico: 1 polimento e 2 pares gravados, e o cartão mostra erro típico de 0,20 s. A suíte tem 561 casos, todos passando.
- **Teste para a transferência:** "o último teste elegível" depende do protocolo de teste do P2.3. Até lá, a transferência continua usando o melhor tiro das 6 semanas.

## P2.2 · Registro automático e avaliação das previsões (24/12/2026)

### O que foi feito

**Objetivos e agenda**
- Os objetivos são as provas das competições do próprio atleta.
- Cada prova ganhou horário previsto, fase e fuso (o do aparelho), mais a versão da agenda.
- O horário pode ser informado ao cadastrar a prova ou pelo botão "horário" na linha dela. Sem horário, a prova fica "sem horário para previsão" e a inscrição não é bloqueada.
- Mudar o horário cria uma versão nova da agenda e guarda a anterior em `agendaHist`.

**Rotina dos cortes**
- `executarPrevisoes(agoraMs)` é idempotente e tem relógio injetável.
- Roda quando o atleta abre o app e a cada 5 minutos com o app aberto.
- Horizontes: 7 dias e 24 horas antes da largada, com tolerância de 15 minutos.
- Depois da tolerância, o horizonte fica **perdido**, com o motivo. Também ficam perdidos o objetivo cadastrado depois do corte e a prova com resultado já conhecido. Não há previsão retroativa.
- Candidatos gravados um por um, cada um com sua chave lógica:
  - `legado-v1`: o modelo suspenso, marcado como legado;
  - `ultima`: a última prova equivalente;
  - `melhorTemporada`: a melhor da temporada;
  - `mediana3`: a mediana das até três provas anteriores.
- Candidato sem dado vira abstenção com motivo.
- Entram só dados ocorridos e conhecidos até o corte. Resultados novos passam a ter `conhecidoEm`. A prova-alvo e a mesma competição ficam fora.
- Nenhum dado de saúde entra no registro.
- Gravações simultâneas convergem: a rotina tem trava, e duplicatas são resolvidas pela mais antiga.

**Abrir o relatório só consulta**
- O relatório deixou de gravar previsões (`registrarPrevisao` não é mais chamado ao abrir).
- O `projLog` antigo fica como histórico legado.

**Resultado**
- No lançamento do tempo há o campo **Situação**: nadou, não largou, não completou, desclassificado ou prova cancelada. Nenhuma dessas grava tempo zero.
- Corrigir um tempo cria uma revisão (`tempoRev`); a previsão gravada não muda.

**Avaliação e painel**
- `avaliarPrevisoes` calcula a partir do resultado vigente:
  - Erro = P − R; negativo é previsão otimista.
  - Fica de fora, com o motivo: situação, falta de resultado, fase diferente, agenda alterada e previsão feita depois da largada efetiva.
  - Revisões do resultado ficam auditadas.
- Métricas: `metricasErro` (viés, erro absoluto médio, mediana absoluta, p90 com 10 ou mais, % absoluto médio) e `coberturaFaixas` (cobertura, largura média, falhas de cada lado).
- No nível 3, um painel interno só para o administrador mostra:
  - oportunidades previstas, tentadas, emitidas, abstenções, perdidas e avaliadas;
  - os motivos de exclusão;
  - as métricas por prova, horizonte e modelo, sem juntar distâncias diferentes.

**Privacidade:** as previsões ficam em `pro.prevReg`, só do atleta. Não vão no resumo do técnico.

### Testes T43–T50
Todos passam. A suíte tem 569 casos, todos passando.

| Teste | Resultado |
|---|---|
| T43 | Dois disparos simultâneos: 4 registros únicos no corte de 24 h, 1 registro perdido no de 7 dias. Ler não grava. |
| T44 | Cadastro tardio, rotina depois da tolerância e resultado já conhecido: só registros perdidos, com a causa. |
| T45 | Resultado conhecido depois do corte fica fora, e a mesma competição também. |
| T46 | Quatro situações com motivos separados, mais a fase divergente; nenhum erro calculado. |
| T47 | Viés +0,50 s, erro absoluto médio 1,50 s, 2,50%. |
| T48 | Cobertura 50%, largura 2 s, uma falha de cada lado. |
| T49 | Previsão intacta, erro −0,50 s, revisão anterior com erro −1,00 s. |
| T50 | Agenda antiga preservada e fora das métricas, sem duplicar. Com a largada antecipada, a previsão fica inelegível. |

**Teste manual na demonstração (competição fictícia):** a linha da prova mostra o horário e o lançamento mostra a Situação. Simulando o corte de 7 dias, a rotina gravou 3 candidatos e 1 abstenção.

### Limites e pendências
- O app só roda quando está aberto. Sem servidor agendado, quem não abre o app perto do corte perde o horizonte, e isso aparece como "perdido". Rodar os cortes num servidor seria uma etapa à parte.
- A "largada efetiva" (`largadaEfetivaMs`) existe no modelo de dados, mas não tem campo na tela. Hoje a largada vigente é o horário da agenda.
- "Temporada" é o ano civil da competição.
- Tiros de treino não têm a hora em que foram lançados. Na rotina ao vivo, eles valem como conhecidos até o corte se ocorreram antes dele.
- As provas da equipe (programação do técnico) ainda não geram objetivos; só as competições do próprio atleta.

## P2.3 · Calibração adaptativa individual em avaliação interna (24/12/2026)

### O que foi feito
- `calibrarTempoIndividual` é exatamente a função da auditoria.
- **Base de piscina (`baseDeTeste`):** o teste confirmado mais recente nos 42 dias até o corte, de mesma distância, estilo e piscina, com saída da parede e sem equipamento. Empate: data, depois id.
- **Testes confirmados (`testesConfirmados`):** séries que o técnico marcou como teste, CSS ou máximo, sem nadadeira, palmar, snorkel, broken ou educativo.
- **Base de águas abertas (`baseAguasAbertas`):** exige a mesma distância oficial, percurso, tipo de prova e roupa conhecida; senão se abstém e não extrapola.
- **Pares (`paresCalibracao`):**
  - mesmo atleta, prova, piscina, fase, horizonte e método;
  - competição nos 365 dias antes do corte, com resultado conhecido até ele;
  - fora da competição-alvo, um par por competição e um uso por teste (o primeiro).
  - Os motivos das exclusões ficam registrados.
- **Candidatos novos na rotina dos cortes:**
  - `base-teste-v1`: o tempo bruto do teste, registrado desde o primeiro teste;
  - `calibrado-v1`: base × mediana das razões, com 3 pares ou mais. Abaixo disso, "histórico insuficiente".
- **Interruptor:** `POLITICA_REL.calibracaoInterna`. Desligado, não gera o calibrado e continua registrando as bases e os resultados.
- **Visibilidade:** a calibração não aparece na tela do atleta, do técnico nem nos PDFs. Só o painel interno do administrador mostra os erros por modelo.

### Ensaio cronológico local (dados fictícios, só em memória)
**Comando:** na cópia de teste, no console, rodar `ensaioCronologico(dadosFicticiosP23())`.

| Evento | Base | Calibrado | Resultado | Erro bruto | Erro calibrado | Erro "última prova" |
|---|---:|---:|---:|---:|---:|---:|
| e1 | 60,00 | — (0 pares) | 58,80 | +1,20 | — | +0,70 |
| e2 | 60,00 | — (1 par) | 59,40 | +0,60 | — | −0,60 |
| e3 | 60,00 | — (2 pares) | 60,60 | −0,60 | — | −1,20 |
| e4 | 62,00 | 61,38 (fator 0,99) | 61,50 | +0,50 | −0,12 | −0,90 |
| e5 | 61,00 | 60,45 (fator 0,991) | 61,30 | −0,30 | −0,85 | +0,20 |

No conjunto comum (n = 2):

| Candidato | Erro absoluto médio | Viés |
|---|---:|---:|
| Bruto | 0,40 s | +0,10 s |
| Calibrado | 0,49 s | −0,49 s |
| Última prova | 0,55 s | −0,35 s |

**A calibração piorou o erro no e5.** O caso fica no registro, sem escolher vencedor depois. O método continua experimental.

### Testes T51–T60
Todos passam. A suíte tem 580 casos, todos passando.

| Teste | Resultado |
|---|---|
| T51 | 0, 1 ou 2 pares: histórico insuficiente; o bruto é registrado na rotina. |
| T52 | Fator 0,99, 61.380 ms, erro −120 ms; o bruto erraria +500 ms. |
| T53 | Fator 1,00 pela média das duas centrais. |
| T54 | 61,20 s, com fator acima de 1. |
| T55 | O teste reaproveitado conta uma vez; outro atleta e outro horizonte ficam fora; as avaliações continuam. |
| T56 | 10 km sem roupa conhecida, ou só com histórico de 5 km: abstenção sem extrapolar. |
| T57 | Águas abertas: fator 1,01 e 7.272 s. |
| T58 | Outra ordem de entrada, com prova futura e outro atleta: linhas idênticas e nenhum vazamento. |
| T59 | Erro bruto 0, calibrado 1,20 s, e o caso fica na avaliação. |
| T60 | Desligado: sem calibrado, com a base mantida. O resumo do técnico não leva previsões, o painel é só do administrador, e a troca de conta limpa os dados. |

## Relatório de execução (P0 a P2.3)

**Versões.** Início em v2.27.4; o P2.2 entrou em v2.27.9. A versão é automática a cada merge.

**Arquivos modificados:** `index.html`, `aguas-abertas.js` e `docs/meros360-execucao.md`.

**Funções que já existiam e foram reaproveitadas:** `baselineSerie`, `transferenciaProva`, `registrarPrevisao`, `fecharPrevisoes` (legados mantidos), `predicao`, `raceEst`, `baseProva` e `cssDeMarcas`.

| Etapa | Estado | Demonstração no app |
|---|---|---|
| P0 | concluído, com pendências declaradas (T06 parcial; T13 foi atendido pelo P2.2; regras do Firestore sem emulador) | relatório e PDFs da demonstração, telas do técnico |
| P1 | concluído | Marcas → Analisar trechos; águas abertas → trechos; três PDFs |
| P2.1 | concluído | cartão "Seu estado atual"; Equipe → Polimento e repetibilidade |
| P2.2 | concluído no cliente (sem servidor agendado) | horário da prova, Situação, registro nos cortes, painel interno |
| P2.3 | concluído como avaliação interna; o método segue experimental | candidatos na rotina, ensaio cronológico, painel interno |

**Testes.** 504 casos antes, 580 depois, todos passando. Ambiente: cópia de teste com o Firebase desligado, servida na porta 8790, com `await rodarTestes()`.
- Não executado: as regras do Firestore em emulador.
- Verificação manual pendente: impressão real em papel e o compartilhamento pelo WhatsApp num aparelho.

**Relatórios fictícios.**
- 100 m peito: T25, mais o fluxo em Marcas na demonstração.
- 10 km: T26 e T33.
- Previsão → resultado → erro → nova previsão: T43, T49, T50 e o ensaio do P2.3.
- A versão do técnico não leva dados sensíveis: testes B, T24 e T60.

**Campos novos (todos opcionais; registros antigos continuam válidos):**
- No `pro`: `analises`, `prevReg` e `resultados[].conhecidoEm`.
- No dia do relógio: `concil`; nas atividades: `ini`.
- Na prova do atleta: `hora`, `fuso`, `fase`, `agendaVer`, `agendaHist`, `criadoEm`, `situacao`, `tempoRev` e `conhecidoEm`.
- No treino e no índice de treinos: `hora` e `piscina`.
- Documentos novos da equipe: `eq_<equipe>_polim` e `eq_<equipe>_repet`.
- Nenhum índice novo no Firestore.

**Tarefas agendadas.** Nenhuma no servidor. A rotina roda no app ao abrir e a cada 5 minutos, e grava no `pro` só quando há registro novo, uma escrita por corte.

**Custo de leitura.** Num corte aberto, a rotina lê os treinos dos últimos 52 dias para achar os testes.

**Como desligar cada recurso:**
- calibração: `POLITICA_REL.calibracaoInterna=false`;
- exibições suspensas: as chaves de `POLITICA_REL`;
- rotina de previsão: tirar a chamada de `executarPrevisoes` do carregamento e o `setInterval`.

**Reversão.** Reverter o merge do PR correspondente no GitHub. Os campos novos ficam nos documentos e são ignorados pelas versões antigas.

**Pré-requisitos para ir além:**
- regras do Firestore testadas em emulador;
- uma função agendada no servidor, para os cortes não dependerem do app aberto;
- avaliação independente do método por prova, população e horizonte antes de qualquer exibição.

**O sistema não está validado** para uso competitivo de alto rendimento.

## P2.4 · Homologação técnica (24/12/2026)

Base: `Meros360-Claude-Code-P2.4.md`. Decisão do Bruno: a projeção continua fora de vista até haver evidência. O trabalho vai em PRs pequenos, na ordem segurança → integridade temporal → persistência → agendamento → metodologia → interface.

### PR 1 · Segurança (A01, A09)

**Ambiente**
- Node 26.15.1, JDK Temurin 25 (o firebase-tools atual exige Java 25) e firebase-tools 16.0.1. Tudo instalado localmente.
- Comando, na pasta `firebase`:
  `npx firebase-tools emulators:exec --only firestore --config firebase.test.json --project parcial-regras-test "npm run test:rules"`

**Linha de base**
- As regras publicadas passavam nos 92 testes de regras que já existiam (2 arquivos).

**Risco confirmado (A01/A09)**
- O ramo "demais documentos da equipe" deixava qualquer atleta aprovado ler qualquer documento interno da equipe. Isso incluía:
  - o resumo de desempenho de cada colega (`eq_<eq>_perf_<uid>`);
  - os documentos coletivos de pares de teste e polimento.
- Evidência: com as regras publicadas, os testes novos T62a e T64 **falham**, ou seja, o colega consegue ler.

**Correção**
- **Regras** (`firebase/firestore.rules`):
  - `_perf_`, `_rp_` e `_pl_` são lidos só pelo próprio atleta aprovado e pelo técnico da equipe;
  - `_polim` e `_repet` (coletivos antigos) são lidos só pelo técnico;
  - os demais documentos da equipe não mudam.
- **App:**
  - pares de teste e polimento ficam num documento por atleta (`eq_<eq>_rp_<uid>`, `eq_<eq>_pl_<uid>`);
  - quando o técnico abre o app, a migração idempotente distribui os coletivos antigos, confere a gravação e só então os esvazia;
  - o atleta não pede mais a CSS de colega (o chip não aparece);
  - o técnico carrega os dados do atleta ao abrir o laudo dele;
  - sair da conta limpa tudo isso da memória.
- **Worker** (`backend/worker.js`): é só a ponte para a IA. Ele confere o token do Firebase, a origem e a cota, e não lê o banco. Nada a mudar.

**Testes**

| ID | Resultado |
|---|---|
| T61 | aprovado no emulador: o atleta lê os próprios dados e o técnico lê os do atleta |
| T62 | aprovado no emulador: colega, outra equipe, pendente, não autenticado e vínculo revogado são negados |
| T63 | aprovado no emulador: atleta, colega e outra equipe não gravam; o técnico grava só na própria equipe |
| T64 | aprovado: coletivos antigos só com o técnico (emulador); migração repetida sem duplicar e com o coletivo esvaziado (teste do app) |
| T65 | parcial: PDFs, IA, Enviar e troca de conta estão cobertos pelos testes automáticos do app (B, T24, T60); impressão real e WhatsApp num aparelho continuam pendentes, como verificação manual |

**Contagens**
- Regras: 92 → 102 casos no emulador, todos passando.
- App: 580 → 582 casos, todos passando. O teste das telas do P2.1 foi reescrito para o formato por atleta.

**Publicação**
- As regras novas precisam ser publicadas **pelo Bruno** (console do Firebase, ou `firebase deploy --only firestore:rules`).
- Ordem: primeiro o merge do app, depois as regras.
- Até a publicação, os documentos individuais funcionam, mas os colegas continuam podendo ler os resumos `_perf_` (risco que já existia antes).
- Reversão: publicar de novo `firestore.rules` da versão anterior. O app continua funcionando com as duas.

### PR 2 · Integridade temporal (A03, A04, A05)

**A03 — datas e revisões**
- Três tempos separados:
  - ocorrido: a data do fato;
  - conhecido: `conhecidoEm` nos resultados e nas provas; nos tempos de treino, o `em` de cada versão;
  - emitido: `criadoEm` da previsão.
- `gravarReg` guarda a versão anterior dos tempos em `hist` (até 10). `versaoNoCorte` devolve a versão que existia no corte.
- `testesConfirmados` gera uma entrada por versão, com o momento em que ela ficou conhecida e o momento em que foi substituída. `baseDeTeste` só aceita a versão conhecida até o corte e ainda não substituída.
- **Resultado antigo sem data de registro não ganha data inventada.** O app carimba `vistoEm`, a primeira vez que o viu, com `procedencia: 'legado'`, e grava isso uma vez. Sem `conhecidoEm` nem `vistoEm`, o resultado fica fora de qualquer corte (`conhecidoAte`).
- **Limite declarado:** o "conhecido" vem do relógio do aparelho que gravou. O servidor só carimba o documento inteiro, não cada registro.

**A04 — fuso da competição**
- Cada competição ganha um fuso IANA (`mc.tz`), escolhido e confirmado na tela de horário. O sugerido é o do aparelho, e a escolha vale para todas as provas daquela competição.
- `instanteLocal` converte data, hora local e fuso em instante UTC, e detecta:
  - hora **inexistente** (início do horário de verão);
  - hora **ambígua** (fim do horário de verão).
  Nesses casos a prova fica sem agenda, com o motivo, até o atleta confirmar.
- Trocar o fuso cria uma versão nova da agenda de cada prova cujo instante mudou, e guarda a anterior.
- O deslocamento fixo antigo (`pr.fuso`) continua lido como legado. Nada é migrado sem confirmação.

**A05 — largada real**
- No lançamento do resultado há o campo opcional "Largada real", com a fonte (anotada pelo atleta ou oficial). Correções guardam a versão anterior (`rev`).
- Toda avaliação diz se usou a largada **real** ou a **prevista** (`largadaBase`).
- Ficam fora da avaliação:
  - previsão emitida depois da largada real;
  - largada real a mais de **2 h** da prevista, porque o horizonte deixa de valer. É uma escolha de engenharia (`LARGADA_DESVIO_MAX_MS`), fixada antes de qualquer resultado.

**Testes**

| ID | Resultado |
|---|---|
| T66 | aprovado: teste lançado depois do corte fica fora; sem data de registro, também |
| T67 | aprovado: no corte vale a versão anterior; o `gravarReg` real guarda o `hist` |
| T68 | aprovado: sem procedência fica fora; `vistoEm` sem `conhecidoEm` inventado; não recarimba |
| T69 | aprovado: Lisboa no inverno e no verão, Manaus; a agenda segue o fuso da competição |
| T70 | aprovado: hora inexistente e ambígua em Nova York; a troca de fuso cria versão nova |
| T71 | aprovado: base real ou prevista; largada antecipada; desvio maior que 2 h |

**Contagem:** o app tem 588 casos, todos passando. Dados fictícios de testes antigos ganharam `conhecidoEm` para refletir a regra nova: os resultados do `_p22` e os testes do T51 e do T60.

**Teste manual na demonstração:**
- Horário 09:30 em Lisboa gravado como 09:30 UTC.
- O campo de largada real aparece.
- Os 3 resultados antigos foram carimbados com `vistoEm`.

**Compatibilidade e reversão:** todos os campos são opcionais. Registro antigo continua sendo lido (fica de fora dos cortes até ser carimbado). Para reverter, basta reverter o PR; os campos extras são ignorados.

### PR 3 · Persistência e concorrência (A06, A07)

**A06**
- A trava da rotina dos cortes era só local, e a lista morava dentro do `pro_`, que é regravado inteiro.
- Agora existe `gravarPrevAtomica`: um documento `prv_<uid>_<código da chave lógica>` criado numa transação que **só cria**. Se o documento já existe, fica o que está lá. Uma falha no meio é reconhecida na nova tentativa (`sincronizarPrevisoes`).
- **Regra nova de `prv_`:** só o dono cria e lê, ninguém altera, o técnico não lê, e o dono apaga ao apagar a conta.
- **Desligado** (`PREV_DOCS=false`) até o Bruno publicar a regra.

**A07**
- `orcamentoPro` mede o tamanho de cada campo do `pro_` contra o limite de 1 MiB, e o resultado aparece no painel do administrador.
- Um registro de previsão ocupa cerca de 500 bytes. São 12 registros por prova, então o `pro_` suporta mais de cem provas antes do limite seguro (sem contar o resto do documento).
- Quando `PREV_DOCS` for ligado, os registros novos passam a ir para documentos próprios.

**Testes**

| ID | Resultado |
|---|---|
| T72 | aprovado no app (fila por chave) e **no emulador** (dois clientes, uma emissão; sem sobrescrita; leitura só do dono) |
| T73 | aprovado: falha depois de gravar é reconhecida na nova tentativa |
| T74 | aprovado: migração repetida sem duplicidade |
| T75 | aprovado: cerca de 500 B por registro; mil registros com folga |

**Contagens:** regras 102 → 107 no emulador; app 609.

### PR 4 · Agendamento no servidor (A02): **implementado em 25/12** (decisão do Bruno: Apps Script)
- **App:** ao salvar o horário de uma prova, grava `agp_<uid>_<código>` com o corte em UTC (`dueAt`) de cada horizonte, e apaga os itens da agenda antiga. A gravação é silenciosa: se a regra ainda não estiver publicada, não grava e não mostra erro.
- **Apps Script** (`backend/previsoes.gs`, instalação em `backend/PREVISOES.md`):
  - a cada 5 minutos, congela no corte resultados, PBs e tomadas de tempo conhecidos até ali, num documento `cong_` criado uma vez só;
  - passados 15 minutos, grava "perdido por infraestrutura";
  - não calcula previsão e não escreve no `pro_`.
- **App aberto depois do corte:** calcula os candidatos a partir das entradas congeladas, com `fonte: 'servidor'`, `congeladoEm` e `atrasoMs`, e com a mesma chave de sempre, então app e servidor nunca geram duas emissões.
- **Motivos distintos:** cadastro tardio, resultado já conhecido, app aberto só depois da largada, falha de infraestrutura e falta de congelamento.
- `PREV_DOCS` foi ligado: a regra de `prv_` foi publicada pelo Bruno em 25/12 e conferida no console.

**Testes:**
- App: T76/T78, T77, T79 e T81 aprovados, com 613 casos ao todo.
- Regras: 110 no emulador (fila e congelado: só o dono; ninguém altera pelo app).
- Script: 8 casos em `node backend/previsoes.test.mjs`.
- Navegador: na demonstração, salvar 09:30 em São Paulo gerou dois itens na fila, com os cortes às 12:30 UTC.

**Ações do Bruno:**
1. Publicar a regra nova (`agp_` e `cong_`).
2. Colar `previsoes.gs` no projeto do Apps Script e rodar `previsoesVerFila` e depois `previsoesInstalarGatilho`.

**Pendente:** T80 e A14, as provas da equipe. Precisam de decisão de produto (sugestão: só com confirmação do atleta).

### (histórico) PR 4 · proposta
Depende de decisão e autorização do Bruno: onde rodar, conta de serviço e possível custo. A proposta, com as opções, os custos estimados e a recomendação (Apps Script, congelando só as entradas no corte), está em `docs/meros360-agendamento-proposta.md`. T76–T81 ficam como não executados.

### PR 5 · Revisão metodológica (A08, A10–A13)

| Item | O que foi feito | Teste |
|---|---|---|
| A08 | Veto mantido, com cobertura insuficiente levando à recusa; o texto não diagnostica | T82 aprovado |
| A10 | A resposta "mesma sessão" vale por atividade do relógio (`concil.porK`). A resposta do dia inteiro só vale sozinha com um nado, ou quando é "diferentes". Dois nados que o horário diria serem o mesmo treino ficam em conflito. Também vale no módulo de águas abertas | T83 aprovado |
| A11 | A calibração guarda exclusões e o período dos pares; o painel mostra fator, número de pares, quartis e exclusões como **experimental** | T84 aprovado |
| A12 | `comparacaoConjuntoComum`: modelos comparados nas mesmas oportunidades, por prova, piscina, fase e horizonte, com desempenho próprio, emitidas e abstenções; sem vencedor declarado | T85 aprovado |
| A13 | Teste de 60.000 ms fica 60.000 ms; previsão congelada não muda com resultado novo; legado rotulado | T86 e T87 aprovados |

### PR 6 · Exportações e travas (A15)

| ID | Resultado |
|---|---|
| T88 | aprovado no navegador: seis PDFs (piscina e águas abertas, nos três níveis) sem NaN, undefined, null ou Infinity |
| T89 | **pendente, manual:** impressão real e WhatsApp num aparelho; só o Bruno faz |
| T90 | aprovado: travas desligadas por padrão; nenhum caminho expõe previsão interna (quadro, KPIs, Marcas, resumo do técnico, IA, Enviar, águas abertas) |

### P2.5 · Assinatura de Sprint
Ver `docs/meros360-execucao-P2.5.md`: causa raiz, antes e depois, série de referência e P25-01 a P25-20.

## ⏸ PONTO DE PARADA DAS FÉRIAS (25/12/2026 → volta em 01/01/2027)

**Branch:** `relatorio-marca`. Todos os commits sobem num PR só.

**Estado:**

| Etapa | Situação |
|---|---|
| P0 a P2.3 | concluídos; aguardam auditoria independente |
| P2.4 PR 1 (segurança) e PR 2 (tempo) | concluídos, publicados e conferidos |
| P2.4 PR 3, PR 5 e PR 6 | concluídos neste PR |
| P2.4 PR 4 | implementado; aguarda publicação da regra e instalação do script pelo Bruno |
| P2.5 | concluído neste PR |

**Testes no fechamento:** app com 609 casos, todos passando; regras com 107 no emulador, todos passando.

**Ações do Bruno:**
1. Merge deste PR.
2. Publicar a regra nova de `prv_` (`firebase/firestore.rules`). Depois disso, um PR de uma linha liga `PREV_DOCS=true`.
3. Decidir o PR 4 (ver `docs/meros360-agendamento-proposta.md`) e o A14.
4. Fazer o T89 num aparelho (imprimir e enviar pelo WhatsApp).

**Não fazer até lá:** P3.1, liberar a projeção ou começar coleta prospectiva sistemática.

**Próximo comando seguro na volta:**
1. `git fetch && git merge origin/main`.
2. Rodar a suíte do app na cópia de teste.
3. Rodar a suíte de regras, na pasta `firebase`:
   `npx firebase-tools emulators:exec --only firestore --config firebase.test.json --project parcial-regras-test "npm run test:rules"`
   (precisa do JDK 25 em `JAVA_HOME`).

**Riscos que continuam:**
- A previsão só é registrada com o app aberto, até o PR 4.
- O "conhecido" vem do relógio do aparelho.
- O ritmo competitivo fica indisponível no uso real (saída da parede × PB do bloco).
- A Tendência é geral.

## Fechamento P2.4/P2.5 — revisão final da auditoria (25/12/2026)

- Base: `Meros360-Revisao-Final-P2.4-P2.5.md`.
- Commit inicial: `90b0c45` (v2.27.14). Branch: `relatorio-marca`. Sem merge.
- Arquivo alterado: `index.html`. Regras, Apps Script e `aguas-abertas.js` não mudaram nesta etapa.
- **Testes antes:** 613 (app) + 110 (regras) + 8 (script) = 731.
- **Testes depois:** 622 + 110 + 8 = 740, todos passando.
- Teste antigo reclassificado: "projeção vai no histórico da prova-alvo" agora roda com a exibição antiga ligada (`TESTES_LEGADO_EXIBICAO`), porque a coluna de projeção em Marcas foi tirada de vista (F08).

| ID | Estado | Origem confirmada e correção | Teste |
|---|---|---|---|
| F01 | atendido | **Confirmado.** O resultado guarda as parciais acumuladas, mas nada conferia o tipo contra o tempo oficial. Uma análise de trechos salva como "duração" com passagens acumuladas somava 12,91 + 30,06 = 42,97, enquanto o cartão de parciais mostrava 12,91 + 17,15 = 30,06. Agora `normalizarParciais` é a normalização única: acumulado se a última passagem é o oficial, intervalar se a soma é o oficial, e pendente nos outros casos. Ela é usada pelo cartão de parciais, por Marcas e pelo preenchimento da análise. `trechosValidar` marca "formato a confirmar" quando o formato salvo contradiz o oficial, e então não publica soma, Δ nem velocidade. | F01 |
| F02 | atendido | **Confirmado.** O cartão de evidência imprimia os componentes da nota suspensa, com o texto legado "nenhum ≥92%", ao lado de "ritmo competitivo indisponível". Agora ele usa a mesma `exposicaoProva` do quadro, com estados explícitos. | F02 |
| F03 | atendido | `velocidadeVsReferencia`: 100 × teste confirmado ÷ média das melhores 20% das tomadas diretas (treino contra treino, os dois da parede, mesma piscina declarada, sem equipamento). Sem referência, indisponível. Acima de 100% não é truncado. O PB oficial fica em Marcas. | F03 |
| F04 | atendido | `zonasDaSerie` e `zonaDaRepeticao`: uma zona declarada vale para a série; várias zonas só com "alternado" escrito e número de repetições múltiplo. A constância separa os grupos por zona. | F04 |
| F05 | atendido | `evolucaoProvaEspecifica` (mesma prova e piscina, sem DQ, DNS ou DNF): 100 × (primeiro − último) ÷ primeiro; com duas provas é "diferença", não tendência. **O radar com notas de 0 a 100 foi retirado.** A assinatura virou quadro descritivo (`assinaturaProva`, mesmo contrato para tela, PDF e IA). A recuperação é identificada como geral. O resumo não lista mais "pontos fortes e fracos" a partir de notas. | F05 (×2) |
| F06 | atendido | Saíram "carga sustentável", "faixa saudável", "mantenha/progrida" e "fitness/fadiga". Ficaram "carga habitual" e "carga aguda", a razão acoplada explicada e "(parcial)" na razão. A recuperação passou a ser estado, sem conduta. **O veto e o alerta mensal não mudaram.** | F06 |
| F07 | parcial | "Capacidade em queda" virou "velocidade observada caindo (pode ser composição de séries)". A frase da VFC sobre rendimento menor foi removida. **Não feito:** a reconciliação completa dos recortes 7×21, 7×28 e 28×28 e o custo do segundo 25. Fica proposto para o P2.6. | F07/F08 |
| F08 | parcial | Exames: "faixa do laboratório" era falso (é a tabela interna do app) e foi corrigido, com contagem de marcadores sem faixa. Projeção: título "Marcas e projeção" e coluna "projeção atual" fora de vista. Foco do diagnóstico sem causalidade. **Não feito:** a padronização global de termos ("tomada de tempo" em todo o app), as datas relativas e o denominador da cobertura de 90%. | F07/F08 |
| F09 | parcial | Bloco 6 da página um vem depois do 5. Minutos cobertos arredondados na exibição (era 237.29999999999998). Seis PDFs no navegador sem NaN, undefined ou textos proibidos. **Não feito:** página atual/total (o Chrome não oferece contador confiável na impressão pelo navegador) e a revisão das quebras de página num PDF real. | F09/F10 + navegador |
| F10 | atendido | O painel do administrador ficou `noprint` e não vai para PDF, compartilhamento nem IA. As regras e a segregação de dados individuais já estavam do PR 1, com testes no emulador. | F09/F10, B, T61–T64, T90 |
| F11 | pendente de decisão | Provas cadastradas pelo técnico. Proposta: só com aceite do atleta. Nenhuma oportunidade prospectiva criada sem confirmação. | — |
| V01 | atendido | ocorrido, conhecido, emitido e revisões (PR 2). | T66–T68 |
| V02 | atendido | Apps Script congela as entradas no corte (PR 4) e está instalado. Resíduo: provas salvas antes da instalação não têm fila. | T76–T79, T81 |
| V03 | atendido | Fuso IANA e largada real com fonte (PR 2). | T69–T71 |
| V04 | atendido | Criação atômica de `prv_` e `cong_`, provada no emulador com dois clientes. | T72–T74 |
| V05 | parcial | `orcamentoPro` mede o documento. As análises de prova continuam dentro do `pro_`. Sem migração em produção. | T75 |
| V06 | atendido | Conciliação por atividade, sem fusão por semelhança. | A1–A6, T83 |
| V07 | atendido | Conjunto comum, cobertura e nenhum vencedor declarado. | T85 |
| V08 | atendido | Legado rotulado; nenhum caminho expõe previsão. | T87, T90 |
| V09 | atendido | Mínimo de 3 pares só experimental; nada divulgado. | T84, T51–T60 |

**Políticas preservadas:**
- projeção numérica e nota de preparação suspensas;
- recuperação não altera previsão;
- calibração só interna;
- composição fora de qualquer escore;
- veto e alerta mensal inalterados;
- nenhum crédito de bloco ou taper em modelo novo.

**Efeito em dados históricos:** nenhum dado é alterado. Uma análise de trechos já salva com o formato errado passa a aparecer como "formato a confirmar", e o atleta só precisa trocar o formato na análise.

**Reversão:** reverter o commit desta etapa.

**Decisões do Bruno:**
1. Aceitar o fim do radar, trocado pelo quadro descritivo.
2. Decidir o F11.
3. Decidir se F07, F08 e F09 parciais ficam como exceção para o G0 ou viram um PR à parte.

**Recomendação de gate:** G0 condicionado aos três itens parciais e ao T89 manual. Não iniciar P2.6 nem P3.1.

### Fechamento — segunda rodada (decisões do Bruno, 25/12/2026)

**Decisões do Bruno**
- O radar **fica**.
- F08 e F09: executar.
- F11: só com aceite do atleta.
- V05: concordou que fique parcial.
- F07: pediu explicação antes de decidir.

**O que mudou**
- **Radar de volta, com escala documentada.** `eixosAssinatura` e `svgRadar`:
  - Velocidade = % contra o teste confirmado (teto 100 só no desenho, valor bruto na tabela);
  - Constância = 100 − 12 × CV;
  - Evolução = 50 + 10 × % de melhora (50 = sem mudança);
  - Recuperação = índice geral.
  - O "i" explica a escala. Eixo sem dado fica marcado com (—) e não fecha o polígono. A tabela de valores brutos continua.
- **F08: "tomada de tempo"** no texto visível do relatório e do extrato, trecho por trecho. O leitor de treinos, os valores gravados (`fonte:'tiro'`) e a tela de cronometragem do técnico não mudaram.
  - Um nome de teste dentro de `TESTES_LEGADO_EXIBICAO` tinha sido trocado por engano; foi restaurado.
- **F08: cobertura.**
  - Agora é medida sobre o máximo possível, com os componentes listados no "i" (`coberturaComp`). Antes, o teto real era 90 e o texto não dizia.
  - O texto diz que cobertura não é qualidade, representatividade nem acerto.
  - Os dois universos de tomadas ganharam nomes distintos: as que têm PB comparável e todas as de intensidade.
- **F08: datas relativas.** "Hoje", "ontem" e "há N dias" vêm com a data do último **dado**, e o rótulo virou "Último registro" (não é a data da sincronia).
- **F08: metodologia coerente com a política.** Com a projeção suspensa, o texto não descreve mais crédito de bloco ou taper, nem confiabilidade, como coisas que valem. "6.1 Projeção e aprendizado" virou "6.1 Modelo, dados e prova". A frase sobre "direção de carga, reduzir/manter/aumentar" foi trocada por sugestão de conversa.
- **F09: impressão.**
  - "Página X de Y" via `@page` com caixas de margem (`counter(page)` e `counter(pages)`).
  - Quebras controladas: cartão, linha de tabela e gráfico não se partem; título não fica sozinho no fim da página; cabeçalho de tabela se repete.
  - Percentuais exibidos com vírgula (46 trechos; só na exibição, a conta não muda).
  - Tempos de prova continuam no formato de súmula (30.34).
- **F09: conferido num PDF de verdade.** O Edge sem janela imprimiu a página de impressão da demonstração. Resultado:
  - Síntese com 3 páginas, Resumido com 7 e Completo com 12;
  - todas as páginas com "Página X de Y";
  - a página com menos texto tem mais de 700 caracteres (nenhuma quase vazia);
  - nenhum percentual com ponto, NaN, undefined, "taper" ou frase proibida.
  - **Não verificado:** a aparência visual (esta máquina não desenha as páginas do PDF); e se, no Chrome do celular com "cabeçalhos e rodapés" ligado, o cabeçalho do navegador volta junto com a margem nova. Isso fica no T89.
- **F11: provas da equipe só com aceite.**
  - Em Competições, o cartão "Provas da equipe em que você foi inscrito" traz o botão "Vou nadar".
  - Só a prova confirmada entra em "minhas competições" (com `origemEquipe` e `aceitoEm`) e daí na fila de cortes.
  - Não duplica prova que já existe nas competições pessoais (mesma data, piscina, distância e estilo).

**Testes:** app com 626, todos passando. Mais regras com 110 e script com 8 (não mudaram nesta rodada).
- Testes antigos atualizados porque o texto mudou de propósito (F08): "15 tomadas", "sem tomada medida", "Último registro", "sem tomadas recentes desta prova" e a contagem que aceita "tomada".

**Estado dos itens**

| Item | Estado |
|---|---|
| F01–F06, F10 | atendido |
| Radar | mantido com escala documentada |
| F08, F09 | atendido; o visual do PDF fica para o T89 |
| F11 | atendido |
| F07 | atendido (3ª rodada) |
| V05 | parcial aceito |

### Fechamento — terceira rodada (25/12/2026): F07 e o PDF real do celular

O Bruno imprimiu e mandou pelo WhatsApp; funcionou. Ele mandou o PDF (17 folhas) para revisar a formatação e pediu o F07.

**Descoberta.** No celular o PDF **não** sai da impressão do navegador. O app fotografa a página (html2canvas) e corta em folhas A4 (jsPDF). Por isso o "Página X de Y" e as quebras da 2ª rodada (que são `@page`) não chegaram ao PDF dele:
- o corte procurava uma "linha branca" de pixels, mas dentro de um cartão a borda lateral nunca é branca, e o corte caía no meio de gráfico e de tabela;
- o gradiente `.sup-brilho` (com `transparent`) saía como mancha cinza.

**PDF do celular**
- As posições de corte agora vêm do DOM (`m360Cortes`), medidas **dentro da cópia que o html2canvas fotografa** (`onclone`; a página aberta tem outra largura e dava posições erradas).
  - Podem servir de corte: o topo de cada bloco.
  - Não podem: dentro de linha de tabela, gráfico, parágrafo, nota ou número, nem nos 70 px depois de um título, incluindo o título de seção expansível.
- "Página X de Y" escrito em cada folha pelo jsPDF.
- Sem gradiente e sem setas de abrir e fechar na janela de impressão.
- Conferido gerando o PDF de verdade no navegador, com tela de celular emulada: 9 folhas numeradas, cortes entre blocos, sem mancha.

**F07**
- `tresJanelasVel` e `blocoTresJanelas`: as três janelas de velocidade observada (7×21, 7×28, 28×28) no mesmo quadro, com a mesma estatística (média das tomadas) e a mesma unidade (pontos de % do PB). Quando divergem, o texto explica que a causa pode ser a composição das séries e que nenhuma janela, sozinha, diz se a capacidade mudou.
- A leitura curta passou de "+14,9%" (relativo) para pontos, com o valor de antes e o de agora.
- "O que mudou": "Capacidade (%PB)" virou "Velocidade observada (% do PB)", com Δ em pontos. "Por quê: capacidade caiu… VFC acompanhou a queda" virou "Leitura:", sem causa.
- Custo da segunda metade:
  - treino e prova lado a lado, em segundos;
  - com menos de 3 provas não há conclusão ("amostra pequena");
  - com 3 ou mais, é descrição e lembra que a saída é diferente (parede × bloco);
  - saiu "a manutenção cede mais em competição".
- O "diferencial entre os 25" da síntese virou descrição do treino. Saíram "maior ponto de perda / limitador" e "margem de velocidade relativa".

**Formatação vista no PDF dele**
- Diferença de tempo sempre em segundos com vírgula: diferencial, custo, parciais, gráfico "onde a velocidade escapa" (agora com legenda "em segundos") e "piorou/melhorou" da evolução.
- Números que não são tempo em pt-BR via `nBR`: razões (1,49×), monotonia, km (4,7 km), sono (6,5 h), exames (224,5; 0,8566), bioimpedância, IMC/TMB (2.406), "o que mudou" (7.067).
- O bloco 6 da folha 1 aparecia como "6/5"; agora é "n/6" quando há prova analisada, e o texto diz "Seis blocos".
- Com a projeção suspensa, o bloco 5 não lista mais calibração nem faixa heurística, e a cobertura não promete "confiabilidade em cada projeção".
- Outros ajustes:
  - o tile "fadiga / fitness" virou "carga aguda ÷ habitual";
  - "Os últimos 15 tomadas" virou "As últimas 15 tomadas";
  - o rótulo "Recuperação" do radar não é mais cortado;
  - a coluna "uso" da idade dos dados ficou numa linha;
  - os rótulos do gráfico de evolução ganharam fundo, para a linha de grade não cruzar o número;
  - a tabela de exposição ganhou o cabeçalho "detalhe".

**Testes**
- App: 631, todos passando, incluindo 4 testes novos (F07 três janelas, custo sem conclusão, pt-BR, PDF do celular).
- Script: 8.
- Regras: não mudaram.


## Hotfix pré-P2.6 — seção 8.4 e velocidade observada (25/12/2026)

**Baseline:** `cc6d660` (v2.27.18), com a suíte do app em 631/631.
**Branch:** `hotfix-84-pre-p26`. O merge não foi feito.
**Escopo:** só o hotfix. P2.6 e P3.1 não foram iniciados, e a projeção continua suspensa.

### Causa raiz

**H01 · o histórico da 8.4 nunca esteve no relatório.**
- `git log -S`/`-G` em `cardHistoricoSaude` e `cardHistoricoBio` mostra que os dois cartões são chamados só da aba Saúde desde o commit inicial (`3a380d3`, v67).
- O bloco `rel_corpo` (criado em `a74ba63`, v115) sempre mostrou a última coleta, a última bioimpedância e uma linha de contagem de fora d'água.
- Nenhum commit suprimiu gráficos do relatório. Faltava levar o histórico para lá.

**H02 · velocidade observada.**
- O único indicador de velocidade da assinatura (F03) exige um teste confirmado da prova nos últimos 120 dias.
- Sem teste, o relatório não mostrava velocidade nenhuma, mesmo com dezenas de tomadas.

**H03 · última tomada 23/12 × 24/12.** Os dois campos usavam coleções diferentes:

| Campo | Coleção usada |
|---|---|
| Evidência (`evidenciaProva`) | só as tomadas com %PB (`comPct`), de qualquer piscina, em 42 dias |
| Quadro de exposição | o `ESF` inteiro, na piscina da prova, em 28 dias |

**H03 · carga 3.621 = 2.499 + 807 + 315.**
- O total já incluía as UA estimadas por FC, mas os KPIs mostravam só natação e fora d'água.
- O "fora d'água %" era calculado como 100 − natação%, então absorvia a fatia da FC.

**H03 · PB de 50 livre no relatório de peito.** `cardComposicaoRelativa` pegava o primeiro PB de 50 m que aparecesse.

### O que mudou (só `index.html`)

**Modelo único `historicoCorpo(pro, ate)` (`hist-v1`).**
- Alimenta a aba Saúde, o relatório na tela e o PDF.
- Deduplica por id: a versão mais nova vence e fica marcada como correção.
- Ordena por data e respeita a data de emissão.
- Não imputa, não interpola e não troca ausência por zero. Zero digitado é valor.
- Marca o estado "não carregado", que é diferente de "sem registro".
- Cartões da aba Saúde reescritos sobre o modelo, sem cálculo duplicado.

**Seção 8.4 do relatório.** Só aparece no relatório do próprio atleta (`!S.laudoAtleta`); o técnico não recebe saúde.
- **Exames:**
  - séries por marcador, agrupadas por categoria, com data, unidade e número de observações;
  - tabela compacta coleta × marcador, em blocos de 6 datas com continuação numerada;
  - valor não numérico preservado na tabela;
  - leitura por quantidade de pontos: 1 ponto = valor e data; 2 = diferença observada; 3 ou mais = trajetória descritiva, sem tendência clínica.
- **Bioimpedância:**
  - um gráfico por medida do aparelho, agrupado por unidade (kg, %, índice, kcal/dia);
  - "Massa muscular (como registrada)" não é tratada como massa magra;
  - gordura implausível aparece com anel vazado vermelho e fica fora da linha;
  - os derivados ficam em bloco separado, com fórmula: IMC, TMB estimada (que não usa medição suspeita) e massa magra pela água (só quando o app já fazia isso).
- **Fora d'água:**
  - por modalidade: sessões, duração, carga sRPE (n de sessões com RPE), RPE médio e última data;
  - por mês: barras e tabela.
  - Sem exercício com carga em kg, o cartão diz "Força muscular não foi medida".
- **Mantidos:** o quadro da última coleta, a última bioimpedância, o cartão de força e a evolução em competições.

**Velocidade observada (`velocidadeObservada` e `blocoVelObservada`, `velobs-v1`).**
- Fórmula: v = distância ÷ tempo, em 120 dias, mesma distância e estilo.
- Grupos por protocolo: piscina × saída × equipamento × zona declarada × teste/treino. Piscina não declarada fica num grupo à parte, sem %PB.
- Por grupo: melhor, mediana (tempo e m/s), tomadas, sessões e última data.
- %PB = 100 × PB ÷ tempo, só na mesma piscina. Com saída diferente da do PB, é "referência aritmética".
- Exclusões contadas por motivo: outra prova, outra piscina, fora da janela, tempo inválido, quebrada, quarentena.
- O eixo Velocidade do radar continua aceitando só teste confirmado.

**Coerência entre quadros.**
- `tomadasFonteRel()` é a fonte única da evidência e da exposição. A evidência conta a piscina da prova, sessão = treino (`tid`) ou dia, e diz quantas tomadas ficaram de fora por piscina.
- Carga total: tabela com natação RPE, fora d'água RPE, estimada por FC, estimada pela média e a linha de total. Os percentuais são sobre o mesmo total. A fórmula aprovada não mudou, e o ACWR acoplado já estava dito.
- Composição: usa o PB da prova em foco, com data e piscina, e diz "lado a lado, sem análise pareada".

**Contrato de não regressão.** `MANIFESTO_REL` (`rel-manifesto-v1`) lista os cartões obrigatórios, a fonte e a condição de exibição de cada um.

### Testes

| Teste | Resultado |
|---|---|
| App (cópia com Firebase desligado, navegador limpo) | **648/648** |
| HOTFIX-84-01 a 17 | 17 testes novos, dentro dos 648 |
| T01 (P0) | fixture ajustada: passa a preencher `ESF`, a fonte única |
| Script (`previsoes.test.mjs`) | 8 ok |
| Regras do Firestore (emulador) | 110/110; as regras não mudaram, e o teste 13 confere que o técnico não recebe saúde |

Todos os testes usam dados sintéticos.

Observação: com o estado da demo salvo no navegador, o teste de carga "dia sem registro não vira folga" falhou uma vez. Com o localStorage limpo, que é o protocolo da suíte, passou.

**Renderização conferida**, com a demo PRO e dados sintéticos (6 coletas e 6 bioimpedâncias com mais de 120 dias, 1 gordura implausível, 37 sessões fora d'água):
- relatório na tela;
- PDF do celular pelo caminho html2canvas, gerado de verdade no navegador:
  - 16 folhas, de "Página 1 de 16" a "16 de 16";
  - cortes entre blocos;
  - datas com ano;
  - valores legíveis;
  - suspeito marcado;
  - sem NaN nem undefined.

### Limitações e pendências
- **Homologação:** falta gerar de novo os dois relatórios reais (50 livre e 50 peito SC25) no celular e comparar com os PDFs v2.27.18. Conferir:
  - 6 coletas e 6 medições;
  - 37 registros fora d'água;
  - a contagem de tomadas.

  A evidência agora conta só a piscina da prova, então 31 e 18 podem mudar de forma legítima; a diferença aparece na linha "fora da contagem".
- **PDF do desktop:** a impressão do desktop (`@page`, Edge sem janela) não foi refeita nesta rodada. Os cartões novos usam as mesmas regras de quebra.
- **Celular físico:** o PDF foi gerado com o caminho do celular emulado, não num aparelho.
- **Schema:** o app não guarda a faixa de referência do laboratório nem a unidade por valor; o cartão diz isso.
- **Parser de bioimpedância:** quando o laudo diz "massa magra", o valor é gravado no campo `musculo`. O rótulo agora diz "como registrada". O parser não foi mudado, porque isso alteraria dados persistidos.

## Hotfix definitivo de velocidade observada (25/12/2026)

**Base:** `ed50724` (v2.27.19), com o PR #220 (hotfix 8.4) já no ar. Suíte do app em 648/648 na base.
**Branch:** `hotfix-velocidade`, um PR só. O merge não foi feito.
**Escopo:** P2.6 e P3.1 não foram iniciados. Projeção e nota de preparação continuam suspensas.

### Causa raiz (arquivo `index.html`, v2.27.19)
- `referenciaTreino` (~l. 27921) só aceita tomada com `teste:true`.
- `teste` só é ligado em `coletarEsforcos` (~l. 23745), quando o texto da série contém "teste", "CSS" ou "máx".
- `assinaturaProva` (~l. 27952) recebia só as tomadas de treino (`ESF`) e nunca `pro.resultados`, então competição oficial não entrava em nenhum caminho do eixo.
- `eixosAssinatura` (~l. 27968) desenhava a Velocidade só com `velocidadeVsReferencia` em `ok`.

Resultado: com competição em 03–05/12 e dezenas de tomadas, o eixo saía indisponível.

### Metodologia efetiva

**`velocidadeObservada(efs, alvo, pro, D)` (`velobs-v2`)** é pura e não lê teste confirmado nem calibração.

| Item | Regra |
|---|---|
| Entradas | competições oficiais (`pro.resultados`) e tomadas de treino |
| Janela | 120 dias corridos, inclusive (`maisDias(D,-119)` ≤ data ≤ D); futuro excluído; o que é anterior vira `historicoAnterior`, identificado e fora das contas |
| Prova | mesma distância, estilo e piscina; outra piscina declarada é excluída, sem conversão; tomada sem piscina declarada é grupo à parte, sem %PB |
| Competição válida | tempo > 0 e sem situação (DQ/DNS/DNF); não exige etiqueta de teste |
| Tomada válida | tempo positivo e finito; vale sem zona, sem etiqueta e com saída desconhecida |
| Quarentena | mantida: `suspeito`/`quarentena`, ou acima de `PCT_TIRO_MAX` do PB sem confirmação; quebrada em parciais fica fora |
| Velocidade | v = distância (m) ÷ tempo (s), sem arredondar por dentro; é a velocidade média da distância |
| Grupos | origem × piscina × saída (bloco/parede/desconhecida) × equipamento (assistivo/sem/não declarado) × zona declarada |
| Por grupo | n, sessões ou competições, melhor tempo e v, data, mediana de v, P90 (interpolação linear, só com n ≥ 10, limiar operacional), última data, histórico anterior do grupo |
| Deduplicação | só por identificador estável (`chave`/`id`); tempos iguais em sessões diferentes não se fundem |
| Exclusões | contadas por motivo |

**`eixoVelocidade(vo)` (`velaxis-v1`)** aplica a hierarquia do pedido:
1. Treino na piscina da prova, sem equipamento assistivo conhecido, com PB oficial: 100 × PB ÷ melhor tomada.
   - Prefere saída conhecida e o grupo mais veloz; desempate por data e depois por chave.
   - Saída diferente da do PB vira "comparação aritmética entre protocolos".
2. Sem esse treino, com competição na janela e PB: 100 × PB ÷ melhor competição. 100% = igual ao PB.
3. Sem PB: melhor tomada anterior do mesmo grupo. Se a melhor é a própria observação, não há percentual (seria autorreferência).
4. Só equipamento assistivo, ou sem referência: "Velocidade observada: X m/s — referência relativa indisponível".
5. Nenhuma observação válida: "Sem registros válidos de velocidade nos últimos 120 dias", com motivos e histórico anterior.

O radar só desenha a Velocidade no caso relativo, com teto 100 no desenho e valor bruto na tabela.

**Teste máximo confirmado.** Continua calculado (`velocidadeVsReferencia`, intocado) como uma linha à parte e não decide mais a velocidade. Calibração P2.3 (`baseDeTeste`), CSS, previsões, veto e históricos 8.4 não foram mexidos.

**Uma estrutura só.** O mesmo objeto (`assinatura.velocidade` e `assinatura.velObservada`, `assin-v4`) alimenta radar, tabela, quadro de grupos e PDF. O PDF é o clone da tela.

**`MANIFESTO_REL` v2.** Entrou o item `eixo-velocidade`, verificado por `verificaContratoVelocidade(a, html)` sobre o HTML renderizado:

| O contrato confere |
|---|
| estado coerente com o número de observações |
| % presente no caso relativo |
| m/s e o rótulo exigido no caso absoluto |
| nenhuma mensagem legada de indisponibilidade |
| desenho do radar igual ao valor |

### Testes

| Suíte | Resultado |
|---|---|
| App (cópia sem Firebase, armazenamento limpo) | **666/666** |
| Backend (`previsoes.test.mjs`) | 8 ok |
| Firestore (emulador) | 110/110 |

- **Novos (18):** HOTFIX-VEL-01 a 18, com dados sintéticos.
  - 01: competição de 30,06 s dá 1,66334 m/s.
  - 02: treino de 31,29 s dá 1,59795 m/s e 96,069% do PB.
  - Os demais cobrem 31 e 51 tomadas, sem PB, equipamento assistivo, protocolos e zonas, livre × peito, SC25 × LC50, limites de 120 dias, DQ/DNS/quarentena, deduplicação, sem registros, valor acima de 100%, P90 com n = 9 e n = 10, tela e PDF com o contrato, relatório inteiro, calibração e P0, 8.4 e privacidade, e águas abertas.
- **Atualizados porque o contrato mudou de propósito:** HOTFIX-84-08, 09 e 10 (a observada agora alimenta o eixo; quarentena e histórico têm novos nomes) e duas fixtures do radar (P2.5) no formato `velaxis-v1`.

### Evidência antes/depois (demo PRO, sem dado real)

| | Eixo Velocidade |
|---|---|
| Antes (v2.27.19) | "(—)", indisponível: "sem teste confirmado…" |
| Depois | **90,4%**: melhor tomada 33.40 = 1,50 m/s contra o PB 30.21, rotulada como comparação aritmética |

No quadro de grupos, depois:

| Grupo | Resultado |
|---|---|
| Competição oficial (bloco) | 1 resultado (15/12), 1,65 m/s, 99,6% |
| Treino | 30 tomadas, mediana 1,50 m/s, P90 1,50 m/s |

PDF do celular gerado no navegador: 10 folhas numeradas, eixo desenhado e nenhuma mensagem legada.

### Limitações e pendências
- **Homologação real:** falta gerar no celular os relatórios de 50 livre e 50 peito SC25 com os dados do Bruno e conferir:
  - a competição de 03–05/12 reconhecida;
  - o eixo com valor;
  - as contagens contra a origem.
- **Coortes diferentes:** "31 versus 51" podem ser coortes diferentes, por janela (42 × 120 dias) ou por piscina declarada; o quadro mostra cada contagem com a sua janela.
- **Saída não declarada:** na demo, as tomadas vêm sem saída declarada, então o eixo avisa "só há tomadas com saída não declarada". Isso é limitação do registro, não do cálculo.
- **Fora do escopo, sem mudança:** na demo, o índice de recuperação mostrou "há -1 dias (26/12)", porque o dado do relógio da demo tem data de amanhã.
