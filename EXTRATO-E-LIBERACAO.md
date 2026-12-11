# Extrato do mês e liberação de atleta

Duas mudanças da v2.21 que mexem em quem vê o quê. Estão no mesmo documento
porque respondem à mesma pergunta: **o que pertence ao atleta e o que pertence
à equipe.**

---

## 1. O técnico passa a ver o fechamento de mês — só a parte de treino

### O problema

O extrato mensal mora no `pro_<uid>`, e a regra do Firestore trata esse
documento como **privado do dono**:

```
allow read: if dono == request.auth.uid
```

Nem o técnico lê. Isso não é limite técnico, é decisão de produto: ali dentro
estão sono, VFC, peso, exames e a leitura narrativa do mês.

### O que foi feito

Não é o extrato que sobe. É um **recorte de treino** dele, gravado num
documento da equipe que o técnico lê:

```
eq_<slug>_ext_<atletaId>
```

**A fronteira é por inclusão, não por exclusão.** `resumoParaEquipe(x)` lista
nominalmente o que vai:

| Vai | Não vai |
|---|---|
| sessões na água e fora d'água | sono |
| carga da semana e variação vs mês anterior | VFC e prontidão |
| cobertura de RPE | peso e composição |
| nº de tiros, %PB médio, %PB do mês anterior | exames |
| ACWR | a lista crua de tiros |
| %PB por semana | a leitura narrativa do mês |

Campo novo no extrato **não vaza sozinho** porque alguém esqueceu de
bloquear: ele só chega ao técnico se alguém escrever o nome dele dentro dessa
função. Há um teste que falha se um campo de saúde aparecer no recorte.

### Três coisas que não são óbvias

1. **Um documento por atleta, nunca um da equipe inteira.** A sincronia é
   último-que-escreve-vence. Num documento compartilhado, dois atletas
   fechando o mês ao mesmo tempo se apagariam em silêncio.

2. **A gravação é silenciosa e não pode falhar para cima.** Quem abriu o
   extrato queria ler o próprio mês; o recorte é efeito colateral útil, não o
   que a pessoa pediu. Erro ali não interrompe nada.

3. **Quem não aparece na lista do técnico não é quem "não treinou".** É quem
   ainda não abriu o extrato daquele mês no aparelho dele — o recorte é feito
   no fechamento do mês, que roda no app do atleta. A tela do técnico diz
   isso, senão a ausência vira conclusão errada sobre o atleta.

### Onde fica

Na tela **Equipe** do técnico, numa seção recolhida. As leituras (uma por
atleta) acontecem quando ele abre a seção, não a cada render: a tela Equipe é
consultada o tempo todo, e trinta leituras em cada passagem seriam trinta
leituras à toa.

### Compartilhar o extrato

Botão **Compartilhar** ao lado de **Salvar em PDF**, no mesmo padrão do
relatório de performance: monta o texto e abre a folha de compartilhamento.

⚠️ **O que sai dali é texto, não o arquivo.** Compartilhar o PDF em si pediria
gerar o arquivo dentro do app — hoje quem gera é o diálogo de impressão do
navegador, que entrega o arquivo ao aparelho e não ao app. Isso exigiria uma
biblioteca de PDF no cliente, e não foi feito.

---

## 2. Atleta pendente vê que está na equipe, não o que é da equipe

### O problema

Só o **técnico** dependia de aprovação para entrar. Quem se cadastrava como
atleta escolhia a equipe e **já lia os treinos**. A liberação existia e o
pedido aparecia na tela Equipe — mas o atleta já estava dentro quando o
técnico tomava conhecimento. A liberação chegava tarde demais para liberar
coisa alguma.

### O que foi feito

O técnico continua barrado por inteiro (tela de espera, sem app nenhum):
quem o libera é o administrador, e ele ainda não é de ninguém.

O atleta, não. Ele já é dono de um espaço próprio, e esse espaço funciona
desde o primeiro dia:

| Aberto desde o cadastro | Fechado até a liberação |
|---|---|
| treino que ele mesmo lança | conteúdo do treino da equipe |
| Marcas, Saúde, Relatório | competições da equipe |
| o calendário, com os dias marcados | — |
| saber em que equipe está | — |

**Saber que existe treino na terça não é o treino.** O calendário continua
visível de propósito: ele mostra que a equipe está ali e que a liberação vale
a pena, sem entregar nada.

### Onde está no código

- `equipeTrancada()` — pendente, com equipe, e não é gestor nem admin.
- `treinoDaEquipe(t)` — não é `_pessoal`, não é `_extra`, e `criadoPor` não é
  ele. Treino que o próprio atleta lançou nunca tranca.
- `cardTreinoAtleta` mostra a data e um cadeado no lugar do conteúdo.
- `telaTreinoDetalhe` fecha a entrada direta — por voltar no histórico ou por
  um id que ficou em `S.treino`, que a lista com cadeado não cobriria.
- Em `telaCompAtleta`, só o bloco **competições da equipe** fecha; as
  competições que o próprio atleta cadastrou continuam ali.
