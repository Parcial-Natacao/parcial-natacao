# Relatório de Águas Abertas (v2.26.0)

Público: a maioria treina em águas abertas para fazer **triathlon**. Há quem
nunca fez prova, quem já fez algumas e quem nada 5 e 10 km. O código está em
`aguas-abertas.js`; os testes, no grupo "águas abertas" da suíte.

## 1. O que muda por experiência

Os cartões são os mesmos. A ordem segue a pergunta de cada um.

| nível | pergunta | começa por |
|---|---|---|
| Nunca fez prova | consigo completar? | etapas da primeira prova, volume, projeção |
| Já fez algumas | em quanto tempo? | projeção, piscina → aberto, volume |
| 5 e 10 km | onde melhoro? | projeção, volume, metros por batimento |

## 1.1 Mudanças da v2.27.0

- **Experiência deduzida.** Pelas provas de águas abertas registradas: nenhuma,
  estreante; uma de 5 km ou mais, ou cinco provas, experiente; o resto,
  intermediário. O atleta pode informar outra no objetivo, e o cabeçalho diz
  qual das duas vale.
- **Uma conta só para a CSS.** O ritmo crítico deste relatório usa a mesma
  função da CSS dos treinos (`cssDeMarcas`), exigindo par de distâncias na
  mesma piscina e CSS entre 1,00 e 1,15 vez o ritmo médio da distância longa.
- **Nado por tempo.** `1x 35'`, `2x15 min` e `35' contínuo` viram série por
  tempo; o atleta anota a metragem. Ela entra no volume do dia e, em treino de
  águas abertas, vira um nado do relatório (distância anotada, tempo = minutos).
- **Lançamento de águas abertas** com distância, tempo total, neoprene e
  condição da água; o neoprene marcado separa o nado na curva com neoprene.

## 1.2 Fase 2 (v2.27)

- **Só com a marcação do técnico.** Tudo o que é de águas abertas na leitura
  do treino (CSS+N, nado por tempo, etiquetas) só liga em treino lançado como
  Águas Abertas (nível ou tipo). Master e Condicionamento são lidos como
  sempre; conferido contra a v2.25.26. O relatório abre em águas abertas
  quando a maioria dos treinos recebidos em 60 dias é de Águas Abertas.
- **Ritmo até o fim.** Queda da primeira para a última repetição nas séries
  longas (3+ × 200 m+, livre) e nos nados por tempo repetidos (2x15 min), em
  treino de Águas Abertas. Mediana de 90 dias e tendência; sem nota de bom ou
  ruim, porque pausa e saída mudam o número.
- **Nadar a distância da prova sem parar.** Nova etapa do estreante, pelo
  maior nado contínuo (nado por tempo, 1 repetição contínua de 400 m+ ou nado
  no aberto).
- **Referência de piscina contínua.** Sem nado no aberto que sirva para
  projetar, o nado por tempo de 20 min+ na piscina dá uma referência, sempre
  marcada como piscina.

## 2. Fórmulas

| indicador | conta | exige |
|---|---|---|
| Ritmo no aberto | duração ÷ distância; aceito entre 0:55 e 5:00 /100 m | nado de 200 m ou mais |
| Ritmo crítico (CSS) | (t₂ − t₁) ÷ (d₂ − d₁) × 100, CSS entre 1,00 e 1,15 × ritmo da distância longa | par de livre na mesma piscina (400/200 primeiro): treino de 90 dias, senão marcas |
| Piscina → aberto | mediana dos 5 últimos nados ÷ ritmo crítico − 1 | 3 nados de 800 m+ sem neoprene; tendência com 6 |
| Ritmo sem parede | ritmo25 + 2 × (ritmo50 − ritmo25) | marca de 400, 800 ou 1.500 livre nas duas piscinas |
| Metros por batimento | distância ÷ (min × FC média), 1ª × 2ª metade dos nados | 4 nados de 800 m+ com FC |
| Projeção | T × (D₂/D₁)^1,03 a ^1,08, margem de 3% (prova) ou 5% (treino) | nado ou prova com 1/3 da distância |

**São heurísticos, à espera de revisão profissional:** os expoentes, as margens
e as etapas da primeira prova (3 nados em 90 dias, 2 dias por semana).

Regras de contagem: relógio e ritmo digitado no mesmo dia são **um** nado;
treino escrito e nado aberto no mesmo dia **não se somam** (vale o maior); nado
com e sem neoprene **não se misturam**.

## 3. A especificação de origem: o que entrou e o que não

O Bruno trouxe uma especificação feita por outra IA. Avaliação de 22/12/2026.

### Aproveitado
- Faixa em vez de tempo único na projeção.
- Neoprene separado do nado sem neoprene.
- Comparar o aberto com o que a piscina previa, para achar o ganho que não saiu da piscina.
- Não imputar dado que não existe e mostrar a origem do que existe.

### Corrigido
- **Ganho de parede.** O texto usava `ritmo25 + 1,5·Δ`, contando 3 viradas em
  100 m. Isso vale para um 100 m isolado. Em nado contínuo cada 100 começa com
  a impulsão da virada anterior: são 4 impulsões em 25 m e 2 em 50 m, logo
  `ritmo25 + 2·Δ`. No exemplo do texto (70,0 e 73,0 s), 76,0 s e não 74,5 s.
- **Desacoplamento com sinal trocado.** `E = ritmo ÷ (0,60 + 0,40·HRR)` diminui
  quando a FC sobe. Mantendo 1:30/100 m e subindo de 70% para 80% da reserva, E
  cai 4,3% e o texto lê melhora, quando é o contrário. Aqui se usa metros por
  batimento, que cai quando a FC sobe, e há teste travando o sinal.

### Recusado
- **Atleta de 57 anos como referência do grupo.** Uma pessoa não calibra as
  outras, e o teto de 72 h de recuperação vinha de um único episódio.
- **Lago a cada 15 dias e retenção `e^(−d/15)`.** É a rotina de uma equipe. Não
  achamos estudo que sustente perda de 61% da especificidade em 14 dias.
- **Score 30/20/20/15/15.** Esses pesos já existem na preparação competitiva de
  piscina, mas não há provas para conferir se funcionariam no mar.
- **Sinais que o app não recebe:** FC por trecho, levantadas de cabeça,
  ondulação e ida e volta do GPS. O relógio manda distância, duração e FC média.
- **Neoprene = 3%.** A revisão da literatura traz ganhos de 3,2% a 12,9%,
  conforme pessoa, traje e teste.
- **Notas técnicas** (`npx tsx`, tabelas, `backfill`): são de outro sistema. A
  validação por "replay de 45 dias" não veio com dados, então não foi conferida.

### Referências que não batem
- *Chatard & Wilson (2003)* é sobre **vácuo** (Drafting distance in swimming), não neoprene.
- *Kjendlie & Stallman (2008)* que localizamos é sobre **arrasto em crianças e
  adultos**, não sobre águas abertas nem levantar a cabeça.

## 4. Fontes consultadas
- [Regras da World Triathlon, 4.2](https://www.triathlon.org/uploads/docs/World-Triathlon_Competition-Rules_2024_20240416.pdf) (edição de 2024) e [guia de 2026](https://thetriathlete.co.uk/world-triathlon-competition-rules-2026-guide/), com os mesmos limites de neoprene
- [Neoprene: revisão sistemática](https://www.mdpi.com/2673-9488/2/4/16)
- [Piscina de 25 × 50 m](https://pmc.ncbi.nlm.nih.gov/articles/PMC3862862/): diferença média de 2,0%, contra cerca de 4% no exemplo da especificação
- [Chatard & Wilson 2003](https://pubmed.ncbi.nlm.nih.gov/12840639/) · [Kjendlie & Stallman 2008](https://www.sponet.de/sponet/Record/4014109)
- [Desacoplamento: definição](https://www.trainingpeaks.com/blog/efficiency-factor-and-decoupling/)
- [Paradas cardíacas e mortes no triathlon, EUA](https://clinician.nejm.org/nejm-jw.NA45084): 67% na natação; entre quem tinha histórico conhecido, quase 40% eram estreantes. É a razão do aviso de segurança na lista do estreante

## 5. Limites conhecidos
- A aba Relatório só existe para PRO ou para quem tem a permissão liberada.
- Quem escolhe **Triathlon** na primeira tela cai em "em desenvolvimento".
- O técnico não vê FC, e o volume dele não inclui nado de piscina que só o relógio registrou.
- Os nados chegam ao técnico quando o app do atleta grava, não no instante da sincronia do relógio.
