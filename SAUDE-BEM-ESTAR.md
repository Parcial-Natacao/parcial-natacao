# Saúde para todos — desenho

Decisão de 15/12: a Saúde deixa de ser só do PRO e passa a ser de **todo
atleta**. A ideia é o app virar o lugar onde o atleta organiza o próprio
cuidado, do condicionamento físico ao alto rendimento.

**Situação (v2.25.0):** fases 1, 2 e 3 construídas — Saúde aberta a todo atleta, consentimento,
profissionais, consultas (remarcar pelo WhatsApp, `.ics`, exames antes), medicamentos e
suplementos (estoque, previsão de fim, aviso, "tomou hoje?" no check-in, adesão, AUT, `.ics` com
repetição), calendário da saúde (medições em qualquer dia) e relatório para a consulta. A fase 4
(notificação push) não foi feita, por decisão.

**Reorganização (v2.25.2, pedido do Lucas ao usar):** não há calendário próprio da Saúde; consulta,
marcador e exame aparecem no calendário dos Treinos (♡ no dia, bloco "Saúde" no dia aberto, e o
dia de hoje já vem aberto). Seções só com o nome, nesta ordem: Check-in diário, Marcadores
fisiológicos (eram "Medições do dia"), Índice de recuperação (era "Prontidão"), Medicamentos e
suplementos, Equipe multidisciplinar (consultas + profissionais), Exames laboratoriais,
Bioimpedância, Lançar à mão. "Tomou seus medicamentos hoje?" é pergunta do check-in. O aceite
do consentimento é o botão "Concordo" (a caixa de marcar travava com duas seções abertas). Texto
de tela fala em relógio/smartwatch, não em marca; o crédito da Garmin fica só onde há dado dela.

⚠️ **Pendência que veio à tona:** a seção de exames, que já existia, mostra mensagens
interpretativas para alguns marcadores ("possível anemia", "reserva de ferro baixa" — ver
`MARC_LAB`). Isso contradiz o "registrar, não interpretar" da seção 3.3, e abrir a Saúde para
todos aumenta o alcance. Não foi mexido: é decisão do Lucas se essas mensagens saem, ficam só no
PRO, ou viram "converse com o seu médico sobre este valor". O relatório para a consulta não
as inclui.

---

## 1. O que já existe

A aba Saúde (hoje liberada por usuário, pela flag `podeSaude`) tem:

| Seção | O que faz |
|---|---|
| Check-in diário | sono, cansaço, dor, humor — vira a prontidão |
| Medições do dia | o que o atleta mede no dia |
| Prontidão | o resumo do dia a partir do check-in e do relógio |
| Importar / lançar | dados do Garmin (VFC, sono) ou à mão |
| Exames laboratoriais | resultados de exames |
| Bioimpedância | composição corporal |

Tudo mora em `pro_<uid>_sau`, que **só o dono lê e grava** — regra do
Firestore, não só da tela. O técnico vê, no máximo, o escore de prontidão,
nunca o dado cru.

## 2. O que entra

### 2.1 Medicamentos e suplementos
- Cadastro: nome, dose, horários, uso contínuo ou com data de fim.
- **Estoque**: quantas unidades restam e quantas cada dose usa. Com isso o app
  prevê o fim e avisa: "acaba em 5 dias".
- **No check-in diário**: "tomou hoje?" para cada item. Vira um histórico de
  adesão.
- **Campo de AUT** (autorização de uso terapêutico), para atleta federado. É
  só um registro do atleta: o app não consulta a lista da WADA nem diz se uma
  substância é proibida.

### 2.2 Profissionais
Médico, nutricionista, fisioterapeuta: nome, especialidade e WhatsApp do
consultório.

### 2.3 Consultas no calendário
- Data, hora, profissional, motivo, situação (agendada, feita, remarcada).
- **Remarcar pelo WhatsApp**: abre a conversa com o consultório com a mensagem
  pronta. O app já sabe fazer isso (`enviar`).
- **Exames antes da consulta**: lista do que fazer, com prazo, que some
  quando marcada.

### 2.4 Medições no calendário
Peso, pressão, frequência cardíaca de repouso, glicemia, urinálise e exames de
sangue, num calendário só. Exames e bioimpedância já existem: passam a
aparecer nele.

### 2.5 Relatório para levar à consulta
Um PDF do período escolhido: medições, adesão aos medicamentos, sono e VFC
(se houver), observações. É provavelmente o que mais gera valor: o atleta
chega à consulta com tudo organizado.

## 3. Três limites que moldam o desenho

### 3.1 Lembrete com o app fechado é o ponto difícil
O app é estático (GitHub Pages), sem servidor. No iPhone, notificação só com o
app instalado na tela inicial. Por isso, em camadas:

1. **Dentro do app** — o check-in pergunta; o aviso de estoque aparece ao abrir.
2. **No calendário do celular** — exportar `.ics` com alarme: consultas e
   horários de remédio (com repetição). O celular lembra sozinho, mesmo com o
   app fechado. Não precisa de servidor.
3. **Notificação de verdade** (push) — precisa de um servidor que dispare na
   hora certa. Dá para fazer com o Apps Script que já existe chamando o Firebase
   Cloud Messaging, mas é infraestrutura nova, com segredo novo. **Fase
   separada, decisão separada.**

### 3.2 LGPD: é dado sensível
Medicamento, consulta e exame são dado de saúde — a categoria mais protegida
(art. 11). Então:
- tudo continua em `pro_<uid>_sau`, que o técnico não abre;
- na primeira vez que o atleta abrir Medicamentos ou Consultas, um
  **consentimento específico e em destaque**, registrado com data e versão;
- a Política de Privacidade ganha a seção correspondente antes do lançamento;
- a exclusão de conta já apaga o `pro_` — continua valendo.

### 3.3 Regulação: registrar, não interpretar
O app registra, lembra e mostra gráficos. **Não** interpreta exame, **não**
diz se um valor está alterado, **não** sugere dose, **não** dá diagnóstico.
Faixa de referência só aparece se o atleta digitar a do laboratório. É o que
mantém o app fora da regulação de software médico da Anvisa. Os Termos já
dizem que o app não substitui orientação profissional.

## 4. O que muda entre Atleta e PRO

| | Atleta | PRO |
|---|---|---|
| Saúde (check-in, medições, exames, medicamentos, consultas) | **passa a ter** | tem |
| Garmin | — | tem |
| Marcas e relatório de análise | — | tem |

Quando a Saúde para todos for lançada, a apresentação (`LP_COMPARA`) muda
junto — ela só descreve o que existe.

## 5. Ordem de construção

| Fase | Entrega |
|---|---|
| **1** | Saúde aberta a todo atleta · consentimento · Profissionais · Consultas (calendário, remarcar pelo WhatsApp, `.ics`, exames antes da consulta) |
| **2** | Medicamentos: estoque, previsão de fim, aviso, pergunta no check-in, adesão, `.ics` com repetição |
| **3** | Medições no calendário (urinálise etc.) · Relatório para a consulta |
| **4** | Notificação push — só se a camada do calendário não bastar |

## 6. Decisões pendentes

- **AUT**: incluir o campo? Recomendo sim — é só registro.
- **Fase 4**: decidir depois de ver se o `.ics` resolve.
- **Técnico**: continua sem ver nada disto. Recomendo manter assim.
