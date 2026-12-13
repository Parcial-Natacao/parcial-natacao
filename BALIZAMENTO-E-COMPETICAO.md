# Desenho — o balizamento e a competição do técnico

**Status: o leitor está feito e testado (v2.19.24). A tela, não.** Escrito em
29/11/2026, a partir de um balizamento real do Estadual Master de Inverno e de
uma planilha com a estrutura pedida.

> O técnico lança o balizamento em PDF na aba Competição, o app puxa todos os
> atletas da equipe — **mesmo os que não estão no app** —, ele anota as parciais
> e os tempos finais durante a prova, e compartilha no WhatsApp. Para os que
> estão no app, o balizamento vai para a aba Competições de cada um.

---

## 1. O que já está provado

O leitor do formato **SGE / "Piscina"** — o software de apuração dos estaduais
brasileiros — foi escrito e rodado contra o arquivo real. Resultado:

| | |
|---|---|
| provas lidas | **20** |
| inscrições | **334** |
| dias | **29, 30 e 31/05** |
| inscrições do clube do técnico | **150**, de **31 atletas** |

E as seis provas de um atleta saíram com série, raia, dia e tempo de inscrição
corretos, conferidos linha a linha contra o PDF.

Três armadilhas do formato que o leitor já trata, e que não são óbvias:

**O tempo e o número de balizamento vêm grudados.** `00:29.2021` é o tempo
`00:29.20` seguido do `21`. O tempo tem largura fixa, e é só isso que permite
separar sem adivinhar.

**`99:99.99` não é um tempo, é a ausência dele** — quem se inscreveu sem índice.
Guardar 99 minutos estragaria a ordenação das séries e qualquer comparação.

**Revezamento tem a mesma forma de linha**, mas o "nome" é o do clube e o
registro leva letra (`60005a`). Importar criaria uma pessoa chamada
"RADIO CLUBE/MS (A)" no elenco.

E o filtro é **pelo clube, não pelo elenco cadastrado** — é isso que traz o
atleta que ainda não usa o app, que num estadual é a maioria e que o técnico
cronometra igual.

---

## 2. A decisão que precisa ser tomada antes da tela

**As parciais que você pediu divergem das que o app usa hoje, e elas têm de
convergir — senão os dois lados gravam formatos diferentes no mesmo campo.**

Você pediu:

| prova | parciais |
|---|---|
| 50m | 25m + final |
| 100m ou mais | de 50 em 50 + final |

O app hoje (`passoDe`), em piscina de 25m:

| prova | passo | passagens |
|---|---|---|
| até 100m | 25m | **4 no 100m** |
| 101 a 400m | 50m | 4 no 200m |
| acima de 400m | 100m | 8 no 800m |

No 50m os dois concordam. **No 100m não:** o app quer 25/50/75/100, você quer
50/100.

Isto não é detalhe de tela. O mesmo array `parciais` é escrito pelo técnico
aqui e pelo atleta em `abrirTempoCompEquipe`; se um grava 2 valores e o outro
espera 4, a prova fica com parciais que ninguém sabe ler.

**Recomendo adotar a sua regra, em todo lugar.** O passo de 25m no 100m foi
pensado para treino, onde alguém está parado com cronômetro em cada parede. Numa
competição, quem pega os 25m intermediários não existe. Mudar `passoDe` para
`dist===50 ? 25 : 50` em prova de competição alinha os dois lados e simplifica
a tela.

⚠️ Mas isso **muda a leitura de provas já gravadas** com 4 parciais. Elas
continuam legíveis (o app desenha o que existe), mas o passo inferido mudaria.
É a decisão que eu não tomo sozinho.

---

## 3. Como fica a estrutura

```
Competição  (c)
├─ nome · local · piscina · raias · de/até
├─ dias[]                      ← ABAS, como planilha
└─ provas[]
   ├─ codigo (1ª, 2ª…) · dist · estilo · sexo · data
   └─ inscritos[]
      ├─ serie · raia
      ├─ nome · reg · nasc · clube
      ├─ atletaId                ← só quando casou com alguém do app
      ├─ inscricao               ← o índice, ou null
      └─ parciais[]              ← o que o técnico anota
```

A prova **recolhe e abre**, com a seta que o app já usa nas sanfonas. Fechada,
mostra `1ª Prova · 50m livre fem. · 3 do seu clube`. Aberta, mostra as séries e,
dentro delas, as linhas de atleta com as colunas de parcial certas para a
distância — exatamente a planilha que você mandou.

---

## 4. O que ainda não existe, em ordem

**E1 — importar e ver.** O PDF entra, o técnico escolhe o clube numa lista
(`clubesDoBalizamento` já devolve os clubes do arquivo com a contagem, para ele
não digitar sigla e errar), e a competição nasce com dias, provas, séries e
raias. Só leitura. É o que dá para usar nesta semana se for construído primeiro.

**E2 — as abas por dia e a prova recolhível.** Forma, não dado.

**E3 — lançar os tempos.** As colunas de parcial por distância, gravando em
`inscritos[].parciais`. Depende da decisão da seção 2.

**E4 — casar com o elenco e empurrar.** Para cada inscrito, procurar um atleta
do app pelo nome; quando casar, gravar `atletaId` e fazer a competição aparecer
na aba Competições dele. Fica por último porque é o único ponto que **escreve
no documento de outra pessoa**, e isso merece ser construído com a cabeça fria.

**E5 — compartilhar no WhatsApp.** O app já tem `compartilharMinhasProvas` para
o atleta; a do técnico é a mesma ideia com a lista inteira.

---

## 5. O que ainda não sabemos

**Como casar nome do balizamento com atleta do app.** O balizamento traz
"BRUNO  BARBATO" em caixa alta, sem acento e com espaço duplo; o cadastro traz
"Bruno Barbato". Dá para normalizar, mas homônimo existe, e casar errado põe a
prova de um atleta na tela de outro. Provavelmente precisa de confirmação do
técnico na primeira vez, e aí fica guardado pelo **registro CBDA**, que é único
e está no arquivo.

**Se o atleta pode editar o que o técnico lançou.** Dois cronômetros, dois
números. Vale a mesma regra do relógio: um manda, o outro fica ao lado e se
declara — mas qual manda numa competição oficial é decisão sua.

**Quantas provas o técnico acompanha ao mesmo tempo.** Num estadual as provas
se sobrepõem e ele corre entre duas pontas da piscina. Se for comum, a tela
precisa de um jeito de ir para "a próxima prova do meu clube" sem voltar para a
lista — e isso muda o desenho de E3.

---

## 6. O erro que custou duas tentativas suas

O leitor do formato SGE foi escrito e validado contra a extração do **`pypdf`**,
que junta a linha inteira do inscrito:

```
6 BRUNO  BARBATO 040167 1983 SEST SENAT/A3 00:31.5823
```

O app não usa `pypdf`. Usa **pdf.js** (`pdfTextos`), que agrupa os pedaços de
texto por coordenada Y e reparte o mesmo inscrito em até quatro linhas:

```
 6
040167   1983
BRUNO   BARBATO   SEST SENAT/A3   00:31.58
```

E o cabeçalho da prova sai em outra ordem: `2 ª PROVA    50M LIVRE MASC.` em
vez de `50M LIVRE MASC.ª PROVA2`. O leitor passava nos testes e devolvia "não
reconheci o formato" na sua mão, duas vezes.

Então não há mais "regex da linha do atleta". Há uma **máquina de estados sobre
os pedaços** (separados por dois ou mais espaços, que é o que sobra da largura
da coluna): número curto é raia, cinco a sete dígitos é registro, `19xx/20xx` é
nascimento, `mm:ss.cc` fecha o registro, e o último pedaço de texto do grupo é
o clube — o que vem antes é o nome, que o pdf.js pode ter partido em dois.

E o fixture do teste passou a ter **a forma que o pdf.js entrega**. Teste que
exercita um formato que a produção não produz não testa nada.

---

## 7. O que a v2.19.28 mudou

**A competição abria sozinha.** `carregarDados` tinha um `else` que, quando
nenhuma competição estava aberta, carregava a primeira do índice. Essa função
roda a cada sincronização — então a tela abria uma competição a cada poucos
segundos, sem ninguém tocar em nada. Atualizar a que está aberta é certo;
escolher uma por conta própria, não.

**A grade do atleta e a do técnico eram duas.** As duas escrevem em
`i.parciais`, mas a folha do atleta usava `nPassagens`/`passoDe` (a régua do
TREINO: 25m no 100m, quatro campos) e o painel do técnico usa
`nPassComp`/`passoComp` (a régua da PROVA: 50m no 100m, dois campos). O mesmo
vetor lido com duas réguas. Agora é a mesma função nas duas telas,
`gradeProva(c,ip,soEu)`, e com `soEu` ela mostra só a linha do próprio usuário.

**Confirmar e apagar.** Os campos gravam ao sair, o que é certo na borda da
piscina, mas não havia como dizer "esta prova está pronta" nem como desfazer
uma prova digitada errada. O rodapé é do técnico: na tela do atleta ele
apagaria o trabalho de toda a equipe. O atleta apaga só a linha dele.

**Revezamento.** O cabeçalho `4X50M` não casava com o padrão da prova
individual e as equipes caíam fora. Agora:

- `RE_REV` é testada **antes** de `RE_PROVA` — senão "4X50M" casaria como um
  50 livre, com oito equipes inscritas nele.
- No revezamento o registro CBDA não é obrigatório (o código da equipe varia de
  federação para federação) e quem descarta o cabeçalho de página repetido é a
  **raia**: equipe balizada tem, cabeçalho não.
- `incorporar` compara **tipo + distância**: um 4x50m e um 200m livre têm os
  mesmos 200m, e sem o tipo as equipes entrariam como inscritas do 200 livre.
- Equipe de revezamento não vira atleta: `atletaId` fica nulo, o elenco da
  competição a ignora e a lista de clubes a conta como inscrição, não como
  pessoa.
- O tempo é **de cada nadador**, não acumulado: `i.rev[k] = {nome, t:[passagem,
  percurso]}`, 25m e 50m num 4x50, 50m e 100m num 4x100. `i.parciais` continua
  existindo como acumulado da equipe, derivado — é o que o resto do app lê.

**Datas.** A competição passa a ter início e encerramento (`dataFim`), e o
período vem preenchido do próprio balizamento quando o arquivo o traz. As
competições que já existem editam as datas pelo botão **datas**, sem precisar
apagar e recriar.

---

## 8. Como o revezamento trata o nome da equipe (v2.19.29)

**O app não tenta entender o rótulo.** A equipe pode estar registrada como
`SEST SENAT/A3 A`, como `SEST SENAT/A3` sozinho, ou com a faixa etária no meio
(`SEST SENAT/A3 200+ B`). Nada no código procura um "A", um "B" ou um "200+":
o nome é guardado **verbatim**, como o arquivo trouxe, e aparece assim.

Quem identifica uma equipe é **prova + série + raia**, que é o que o
balizamento garante único. Três consequências:

1. **De-duplicação por raia, não por nome.** Duas equipes do mesmo clube podem
   ter exatamente o mesmo nome no arquivo. `incorporar` compara série+raia para
   revezamento (e matrícula/nome para prova individual) — senão a segunda
   equipe seria descartada como repetida.
2. **Sem coluna de clube, o nome serve de clube.** Na prova individual há nome e
   clube em colunas separadas; no revezamento o nome **já é** o clube, e às
   vezes a coluna não se repete. Sem isso, `filtrarPorClube` descartaria a
   equipe de um arquivo em que ela está. O clube inferido fica marcado
   (`clubeInferido`) para não virar uma linha na lista de clubes do técnico.
3. **Renomear é um botão.** Dentro da equipe há `renomear`, que muda nome,
   série e raia sem tocar em tempo nenhum. É onde o técnico escreve o rótulo do
   jeito dele, ou corrige o A com o B depois do sorteio.

**Os nadadores mudam até a hora da largada.** Cada percurso tem um campo de
nome, com a lista do elenco como sugestão e digitação livre para quem não está
no app. Trocar o nome de um percurso não apaga o tempo dele — são campos
independentes.

---

## 9. O ✓ é de um atleta, não da prova

A primeira versão tinha um botão só, no pé da prova. Ele dizia a coisa errada:
numa série de oito, o técnico confere o tempo de quem acabou de chegar enquanto
a próxima série já está na água. Agora cada linha tem o seu ✓ e o seu ✕, como o
lançamento do treino.

O ✓ **não é o que grava**. Os campos continuam gravando ao sair, porque perder o
tempo de alguém por um toque esquecido na beira da piscina seria pior que
qualquer outra coisa. O ✓ é a conferência: "este eu olhei e está certo". Mexer
no número depois apaga o ✓, senão ele afirmaria algo que ninguém conferiu.
Conferir uma sequência de passagens que anda para trás é recusado — no campo o
número do técnico nunca é recusado, mas assinar embaixo dele é outra coisa.

A prova inteira ainda pode ser apagada, num botão discreto no rodapé.

---

## 10. A grade tinha de caber no celular

Era uma tabela dentro de `overflow-x:auto` com `min-width:max-content`. Num
monitor funcionava; num celular um nome como "ALESSANDRA GOMES FRAZAO"
esticava a linha inteira e a coluna do tempo final ficava fora da tela — o
técnico tinha de rolar de lado a cada atleta, de pé, com o celular na mão.

Agora a linha é um flex que **quebra** (`.cp-l`): num monitor o nome e os campos
ficam lado a lado, num celular os campos descem para a segunda linha alinhados
ao nome. Nenhuma rolagem horizontal, e os campos continuam com 40px de altura
para o dedo molhado.

---

## 11. O que o arquivo real mostrou (v2.19.30)

Três defeitos que só apareceram lendo o balizamento de verdade com o `pdfTextos`
do próprio app. Os dois primeiros valem como lição: **um fixture inventado só
testa o que quem o inventou já imaginou.**

**1. O revezamento tem um prefixo, e ele varia dentro do mesmo arquivo.**

```
17 ª PROVA    REV. 4x50M LIVRE FEM. ABSOLUTO   30/05/2026   Final
23 ª PROVA    R 4x50M MEDLEY MISTO ABSOLUTO    30/05/2026   Final
```

"REV." em quatro provas e "R" numa quinta. O leitor exigia o `4x` logo depois de
`PROVA` e por isso não reconhecia nenhuma das cinco: o técnico importava o
balizamento e os revezamentos simplesmente não vinham. O prefixo passou a ser
uma palavra opcional — e não pega prova individual por engano, porque depois
dele ainda é preciso casar `<n>x<dist>M`.

**2. O estilo pode vir abreviado com ponto.** No mesmo arquivo:
`50M BORBOL FEM.` e `100M BORBOL. MASC.`. O ponto derrubava a **prova inteira**,
com os seus inscritos — a 14ª prova nunca existiu para o app, e como a outra
borboleta entrava normalmente, o defeito parecia aleatório.

**3. O tempo às vezes vem colado no clube, com um espaço só.** A coluna do PDF
ficou estreita e o pdf.js não viu separação:
`SEJUVEL TRES LAGOAS 99:99.99`. Isso criava um **clube novo** na lista de
escolha do técnico e deixava o atleta sem tempo e fora do clube dele.

### Conferência contra o arquivo real

| | antes | depois |
|---|---|---|
| provas | 20 | 26 (21 individuais + 5 revezamentos) |
| inscrições individuais | 311 | 316 |
| equipes de revezamento | 0 | 25 |
| clubes na lista | 8 (2 eram lixo) | 6 |

Contagem independente: a sigla do clube do técnico aparece **150 vezes** como
campo isolado no texto bruto, e o leitor devolve exatamente 140 inscrições
individuais + 10 equipes de revezamento. As seis provas dele saem com série,
raia, dia e tempo de inscrição corretos.

---

## 12. O vínculo pelo primeiro nome (v2.19.31)

`acharAtleta` casava assim:

```js
S.elenco.find(x => x.nome.toLowerCase().startsWith(n.split(' ')[0]))
```

Num balizamento com **BRUNO PAES MATOSO** e **BRUNO BARBATO**, os dois
receberam o id do Bruno Barbato. Ele abria a competição e via cada prova duas
vezes — o sintoma leve. O grave é que `consolidarMinhasMarcas` filtrava por
`i.atletaId === S.u.id`: o tempo de um iria para o Marcas do outro, e
apareceria meses depois como um recorde pessoal que nunca aconteceu.

A regra agora:

1. nome inteiro igual, e **um só** candidato;
2. senão, primeiro nome + último sobrenome iguais, e **um só** candidato;
3. senão, sem vínculo. Homônimo não se adivinha — o técnico cronometra igual.

E o vínculo **não vale contra o nome**: `ehMeuInscrito` só aceita um
`atletaId` gravado quando o nome do balizamento não o contradiz. É o que faz a
prova do outro Bruno sumir da tela deste Bruno mesmo antes de qualquer conserto.

**Os vínculos errados já estão gravados**, e reimportar o PDF não os conserta
(o inscrito já existe e não é tocado). Então `revincularInscritos` roda uma vez
por competição, quando quem administra a abre, refaz todos os vínculos com a
regra nova e marca `vincV`.

---

## 13. Dois técnicos na mesma equipe

Funciona, e já funcionava: toda escrita na competição passa por `transacao`,
que é uma transação do Firestore — lê a versão do servidor, aplica a mudança
sobre ela e grava. Dois técnicos lançando atletas diferentes, ou revezamentos
diferentes, não se sobrescrevem: cada um escreve no seu inscrito e o documento
resultante tem os dois. O atleta lançando o próprio tempo entra pelo mesmo
caminho.

O limite real é outro: as funções endereçam o inscrito por **índice**
(`ip`/`ii`). Se um técnico INCLUIR uma prova enquanto o outro digita, os
índices do segundo saem do lugar até ele recarregar. Importação de balizamento
e inclusão de prova são coisas de antes da competição; durante, ninguém mexe na
lista. Se isso virar problema, a saída é endereçar por `p.id`/`i.id`, que já
existem.

---

## 14. Marcas: quem escreve é o dono

O Marcas de um atleta vive em `pro_<uid>`, e a regra do Firestore exige
`dono == request.auth.uid`. **O técnico não consegue escrever ali, por
construção** — e é o que impede que um app desatualizado, ou um erro de
vínculo como o do Bruno acima, despeje tempo de um atleta na ficha de outro.

O que existe é o caminho inverso: o atleta abre a competição da equipe e toca
em **Consolidar meus tempos no Marcas**. Ele escreve no próprio documento, com
os tempos que o técnico lançou.

Se for preciso que o técnico empurre, o molde existe e é o do currículo ABMN:
o técnico grava `eq_<slug>_abmn_<atletaId>` (uma caixa de entrada por atleta) e
o app do atleta incorpora sozinho no próximo sync (`receberABMNdoTecnico`),
uma vez só, comparando o carimbo de tempo. Copiar esse molde para os resultados
de competição é um trabalho pequeno — e continua respeitando a regra: quem
escreve no `pro_` é sempre o dono.

---

## 15. O empurrão do técnico para o Marcas (v2.19.32)

**O técnico continua não escrevendo no `pro_` de ninguém.** A regra do
Firestore exige `dono == request.auth.uid` para gravar ali, e é essa trava que
impediu o casamento por primeiro nome (§12) de virar tempo de um atleta na
ficha de outro. Afrouxá-la para fazer o empurrão seria trocar uma garantia do
servidor por uma promessa do cliente.

O empurrão é uma **caixa de entrada**, no mesmo molde do currículo ABMN:

```
técnico  →  eq_<slug>_rescmp_<atletaId>   (documento da EQUIPE, ele escreve)
atleta   →  lê a caixa no sync e grava no PRÓPRIO pro_
```

Sob as regras hoje publicadas, qualquer logado escreve documento que não seja
`pro_`. Sob as regras da v2 (`firebase/firestore.rules`), a criação cai em
`ehEq() && !ehEqRaiz() && tecnicoDe(...)` e a atualização em
`ehEq() && !ehEqAtleta() && tecnicoDe(...)` — as duas valem para o técnico, e
`rescmp` não é `_tr_` nem `_cmp_`. Nenhuma regra precisa mudar.

### A caixa guarda LOTES, não um lote

Um por competição. Se o técnico mandar duas competições antes de o atleta abrir
o app, as duas têm de chegar. Cada lote leva o seu carimbo de tempo, e o atleta
aplica os que ainda não aplicou (`pro.rescmpAplic[compId]`). Reenviar a mesma
competição **substitui** o lote dela e mantém os outros: corrigir um tempo e
reenviar corrige, não soma.

### O que não pode acontecer, e por quê

- **Duplicar.** A chave de cada resultado é `compId|dist|estilo|piscina`, a
  mesma que a consolidação feita pelo próprio atleta usa. Quem já consolidou na
  mão não ganha segunda cópia.
- **Piorar um recorde.** O PB só cai se o tempo for melhor. Receber uma
  competição antiga depois de uma recente não estraga nada.
- **Revezamento virar marca individual.** A marca ali é da equipe. Fica de fora.
- **Chegar na ficha errada.** Só vai para quem tem vínculo, e o vínculo depois
  da §12 não sai mais de um primeiro nome.

### O que o atleta vê

Nada para fazer: ao abrir o app, um toast diz quantos resultados entraram e
quantos viraram recorde pessoal. O botão **Consolidar meus tempos no Marcas**,
que ele já tinha, continua existindo e não conflita — as duas vias usam a mesma
chave.

---

## 16. O WhatsApp é do atleta, não da prova (v2.19.33)

O botão estava no rodapé da prova, e mandava a prova inteira. Numa série de
oito isso é uma mensagem com oito nomes que nenhum dos oito quer inteira — e o
técnico teria de reencaminhar oito vezes de qualquer jeito.

Agora ele vive **na linha do nome**, dentro do *Elenco na competição*, e só
aparece para quem já tem tempo lançado. Um toque manda todas as provas daquele
atleta nesta competição, na conversa dele.

Dois detalhes que custaram atenção:

- O botão está dentro de um `<summary>`, e qualquer clique num summary alterna
  o `<details>`. Sem `preventDefault` + `stopPropagation`, tocar no WhatsApp
  abriria a ficha em vez de abrir o compartilhamento.
- **O revezamento dele é dele.** A marca da equipe não vai para o Marcas de
  ninguém (§15), mas o percurso que ele nadou é um tempo que ele quer saber — e,
  tirado o botão da prova, sem isto o revezamento não teria envio nenhum. A
  mensagem traz o percurso, a passagem dentro dele e a soma da equipe.

Exemplo do que sai:

```
*Estadual de Inverno* — 29/05/2026 a 31/05/2026
ADRIANA PITTA RONDON DE OLIVEIRA

1ª · 50m livre — *38.42*
  25m 19.10 · 50m 19.32
  +0.36 vs inscrição
9ª · 4x50m livre — 1º percurso: *27.00* (25m 13.00)
  A3 SWIM TEAM A — equipe 1:54.00
```

Quem está no app tem telefone no cadastro e o link abre a conversa certa; para
quem não está, abre o WhatsApp com o texto pronto e o técnico escolhe o
contato. Quem ainda não nadou não abre folha nenhuma — uma mensagem vazia é
pior que dizer que não há o que mandar.

---

## 17. O botão que não fazia nada (v2.19.34)

```html
onclick="…compartilharAtletaComp("040167")"
```

`JSON.stringify` devolve a string **com aspas duplas**, e o atributo `onclick`
é delimitado por aspas duplas. O navegador lê `onclick="…compartilharAtletaComp("`
e o resto vira lixo: o botão fica sem handler e o toque não faz nada.

O resto do app já escapava assim — `JSON.stringify(x).replace(/"/g,'&quot;')` —
e este botão é que não. Agora escapa o `&` antes e o `"` depois.

**E a verificação que eu tinha feito era falsa.** Cliquei o botão e conferi se
existia um `#shTxt` na tela; existia, mas vindo de uma chamada manual anterior
— `fecharSheet()` esconde a folha e deixa o conteúdo no DOM. Testar "a folha
abriu" olhando o DOM não distingue aberta de restante. A verificação certa é
espiar a FUNÇÃO: trocar `window.compartilharAtletaComp` por um espião, clicar,
e ver o que chegou.

---

## 18. O PDF de resultados é outro documento (v2.19.34)

Não é o balizamento com os tempos preenchidos. Outro cabeçalho, outra ordem de
colunas (nomes abaixo são inventados, como nos fixtures):

```
1 ª PROVA    50 METROS LIVRE FEMININO - PRÉ MASTER 29/05/2026
 Col.   S   R   Nome   Patrocínio   Reg.   C. Nasc.   Entidade Pts. IT
1º  3   7   436213
2004   35,00 202
ATLETA UMA DE TESTE   CLUBE BETA   00:38.85
 RT:   0
 50M: 00:45.72 (00.00)   100M: 01:36.07 (50.35)
```

"METROS" por extenso, FEMININO em vez de FEM., a faixa etária depois do traço —
e o **mesmo número de prova repetido para cada faixa**, o que é certo: a 1ª
prova é uma só, nadada por várias categorias. O leitor que existia é de outro
formato e devolvia vazio: *"Não achei resultados da sua equipe no PDF"*.

Quatro coisas que só o arquivo real mostrou:

1. **O rodapé de página cai no meio do registro.** Numa quebra entre o registro
   e o nome, `Piscina - Versão: 3.15.0.0` virava o NOME do atleta e
   `Resultados da Final` virava o CLUBE — e os dois apareciam na lista de
   clubes do técnico. O bloco começa sempre na mesma linha e termina no
   `Obtido` do cabeçalho da tabela; é por aí que se pula.
2. **O tempo pode vir colado nos pontos**: `00:34.18 25,00 297`. Exigir o
   pedaço inteiro igual a um tempo deixava **28 atletas sem resultado**.
3. **As passagens vêm em pares `<metros>M: <tempo>` e algumas vêm vazias.**
   Casar com uma regex corrida fazia o 50M vazio pegar o tempo do 100M — e,
   pior, o corte sem exigir o espaço antes do número partia `100M:` no segundo
   dígito e gerava uma passagem de `0m`.
4. **Passagem que não cresce não é passagem.** Sem cronometragem intermediária,
   o arquivo repete o tempo final no primeiro campo (`50M: 02:21.18 … 200M:
   02:21.18`). Guardar isso mostraria uma passagem de 2:21 nos 50m de um 200.
   Sem confiança na série inteira, fica só o final.

E o mesmo seletor de clube do balizamento entrou aqui: o nome no arquivo é o
que a federação registrou e quase nunca é o nome da equipe no app.

### Conferência contra o arquivo real

139 blocos de prova, 309 resultados, 6 clubes (nenhum deles rodapé), 138
resultados do clube do técnico, 90 atletas com passagens — todas em múltiplos
de 25m. As seis provas do técnico saem com colocação, tempo e passagens; a que
ele não nadou sai como `N/C`, sem tempo inventado.

---

## 19. O tempo de prova em casas separadas (v2.19.35)

Os campos de tempo da competição eram **um input só** com
`inputmode="decimal"`. No celular esse teclado abre com dígitos e **um**
separador: quem tentava lançar `1:08.96` só conseguia escrever `108.96`, que o
leitor entende como 108 segundos. Na beira da piscina, de mão molhada, era
impossível.

O lançamento de treino já tinha resolvido isso na v185, e a competição ficou
para trás: `campoTempoCasas` dá **uma caixa por unidade** — `min : seg . cent`
— com o nome em cima, pulo automático ao completar dois dígitos, o ponto
servindo de pulo para quem digita "1.08.96" de hábito, e um dígito no centésimo
fechando com zero à direita (`1:06.8` é oito décimos, como todo mundo escreve).

**Quantas caixas aparecem depende da passagem, não da prova**: nos 25m de um
50 não existe minuto; nos 350m de um 400, existe. Por isso o que se passa a
`campoTempoCasas` é a metragem daquela passagem.

Entrou nas três telas que pedem tempo de competição: a grade da prova (técnico
e atleta), os dois campos de cada percurso do revezamento, a tabela de detalhe
da prova e o campo de inscrição ao incluir um atleta à mão.

**E a tela de detalhe lia o mesmo vetor com outra régua.** `nPassagens`/
`passoDe` são a régua do TREINO (25m no 100m, quatro colunas); a grade usa
`nPassComp`/`passoComp` (50m no 100m, duas). O técnico lançava os 50m na grade
e via 25m aqui, no mesmo `i.parciais` — o mesmo defeito que já havia entre a
tela do técnico e a do atleta (§12 da v2.19.31). Agora é uma régua só nas três.

### Efeito colateral bem-vindo

As caixas são estreitas (42px), então o número ocupa menos espaço que o campo
largo de antes — era a queixa do ajuste 1 da v2.19.31, que eu só tinha podido
atender encolhendo a caixa, porque a **fonte** não pode descer de 16px sem o
Safari do iPhone dar zoom na página ao tocar o campo.

---

## 20. O tempo final é a última passagem (v2.19.36)

`i.parciais` é um vetor de passagens **acumuladas**: num 200m são 50/100/150/
200, e o tempo da prova mora no índice 3. A importação de resultados fazia
`parc = [tempo]` quando o PDF não trazia passagens — e o tempo caía no índice
0, que é a **primeira** passagem:

- um 50m com 25.39 aparecia como passagem dos 25m, com o campo do final vazio;
- um 200m com 2:21.18 virava passagem dos 50m, e como a caixa dos 50m não tem
  minuto (`casasTempo(50)` é só `seg`+`cent`), o número aparecia como **141.18**
  — 141 segundos espremidos numa caixa de dois dígitos.

Agora cada passagem vai para o índice da **metragem dela**
(`idx = m/passo - 1`) e o tempo final para `np-1`. Num 400m onde a súmula traz
só os 50m e os 200m, as duas entram nos índices 0 e 3 e o final no 7.

`provaCompleta` passou a contar quem tem **tempo final**, não quem tem todas as
passagens: o técnico que cravou só o final não fica com 0/8 na sanfona.

---

## 21. O tempo final na linha, as passagens numa folha (v2.19.36)

A v2.19.35 pôs `min:seg.cent` de **cada** passagem na mesma linha. Resolveu a
digitação e estragou o resto: no 100m já ficava apertado, no 200m a terceira
passagem saía pela borda da tela e no 400m eram vinte e quatro caixas numa
linha só.

O que o técnico crava na borda é o **tempo final** — as passagens
intermediárias de um 400 vêm da súmula, não do cronômetro dele. Então:

- **na linha**, uma caixa de tempo só, a do final, com `min:seg.cent` do
  tamanho da prova;
- **em `passagens`**, uma folha com uma linha por passagem — as oito de um 400
  cabem sem empurrar nada;
- a tabela de **detalhe da prova** virou leitura: mostra as passagens e manda
  digitar na mesma folha. Um lugar só escreve no mesmo vetor.

### Tempo oficial não se digita

O que veio da súmula (`i.oficial`) aparece como número, com a colocação e a
etiqueta **oficial** — sem campo. Campo editável ali só convida a estragar o
dado por engano, e conferir com ✓ o que a federação apurou não é trabalho de
ninguém. Quando a importação errar, a saída é o **✕**: ele apaga **e destrava**,
limpando `oficial`, `oficialTempo` e `colocacao`, e a linha volta a ter campo.

---

## 22. Quando o pdf.js engole letras (v2.19.37)

Um balizamento do SGE chegou com o texto furado:

```
"BALIZAMENTO"        →  " A L   A M E N T O"
"100 METROS PEITO"   →  " 1   M E T R O S   P E   T O"
"RAFAELA JUNQUEIRA"  →  "R A   A E L A   U N   U E   R A"
```

Não era PDF escaneado, nem arquivo corrompido: **ele imprime perfeito**. A
fonte marca cada glifo com um **separador invisível** (U+2063) colado ao
caractere, e o `getTextContent` do pdf.js trata glifo com marca invisível como
glifo a descartar — jogando a letra fora junto. Trezentos e oito dos mil e
quatrocentos pedaços da primeira página voltavam vazios.

Testado e descartado antes de achar a saída: `cMapUrl` + `standardFontDataUrl`,
`disableNormalization`, `normalizeWhitespace`, `includeMarkedContent`, e as
versões 4.10 e 5.4 do pdf.js. Todas devolvem exatamente os mesmos 2111
caracteres furados — o comportamento é deliberado e estável na biblioteca.

**A saída é a `getOperatorList`**, que entrega os mesmos glifos sem esse filtro
e com o unicode certo em cada um. O que ela não dá de graça é a posição: é
preciso andar com a matriz de texto à mão (`Tm`, `Tlm`, `Td`, `TD`, `T*`, `Tz`,
`Tc`, `Tw`) e somar a largura de cada glifo para saber onde o pedaço seguinte
começa. É o que `textoViaOperadores` faz, devolvendo o mesmo `{linhas,colunas}`
de sempre — inclusive os três espaços de coluna que os leitores já esperam.

Ela é cara, então só roda quando a leitura normal se mostra furada: **mais de
12% dos pedaços de texto vazios**. E só substitui se o resultado for ao menos
10% maior, para nunca piorar um arquivo que já ia bem.

### E o SGE tem DOIS layouts de balizamento

O que já era lido põe tudo no cabeçalho (`2 ª PROVA  50M LIVRE MASC.`); este
põe o número numa linha, a prova na seguinte, e espalha o inscrito por até
quatro linhas em ordem que muda de atleta para atleta:

```
Prova nº 1
100 METROS PEITO FEMININO
Etapa: 1 (03/12/2026)
R   Atleta   Patrocínio   Reg.   Cl.   País   Nasc.   Entidade   T. Baliz.
Série 1
3
SR   BRA   1966   PB 2:01.71
ATLETA UMA DE TESTE   CLUBE ALFA   NT
```

Não há regex de linha possível. O que é estável é que a **raia abre um
registro** e tudo até a próxima raia pertence a ele. Depois se resolve o saco
de pedaços: nascimento, `T. Baliz.` (o `PB`/`SB` é recorde pessoal, não
inscrição), nome e clube.

**Qual texto é o clube não se sabe numa linha só.** Na maioria dos registros
ele vem logo antes do tempo, mas em alguns a ordem troca e a regra pegaria o
nome do atleta — foi o que encheu a lista de clubes de gente. O arquivo inteiro
resolve: clube é o que se repete, ou o que nunca aparece como nome de ninguém,
nem como pedaço de um nome (`HENRIQUE CASTRO` saiu da linha de
`PEDRO HENRIQUE CASTRO`, que quebrou em duas).

`parseSGE` é o ponto único: o resto do app não precisa saber qual layout veio.

### Conferência contra o arquivo real

36 provas (30 individuais + 6 revezamentos), 334 inscrições, 7 clubes — todos
de verdade, nenhum nome de atleta entre eles —, 138 inscrições do clube do
técnico, e as provas do atleta achadas pelo nome com série, raia, dia e tempo
de inscrição.

**O que isto não resolve:** PDF escaneado, que é imagem e não tem camada de
texto nenhuma. Para esse caso só OCR serve, e OCR é outra conversa — alguns
megabytes de biblioteca e de dados de idioma para baixar.

---

## 23. O rodapé da CBDA grudado no nome (v2.19.38)

Dois atletas apareceram duas vezes no elenco da competição, um deles com o
nome assim (nome trocado por um inventado):

> ATLETA QUATRO DE TESTE ACESSE PELO CELULAR O APLICATIVO OFICIAL DA NATAÇÃO
> BRASILEIRA cbda.org.br/vida-atleta Tempos, rankings e resultados sempre com
> você. Documento de acesso restrito. (…)

**A causa.** No layout 2 o registro de um inscrito se espalha por várias linhas
e só fecha quando aparece a **raia seguinte**. Na última raia de cada página a
linha seguinte não é uma raia: é o rodapé. Tudo aquilo entrava no saco de
pedaços do registro e virava parte do nome. Com o nome diferente, o elenco —
que agrupa por nome — listava a mesma pessoa duas vezes.

Não eram dois: eram **treze**, em dois sabores — o rodapé da CBDA e a **tabela
de recordes**, que aparece no meio do arquivo depois da última série de uma
prova.

**Três barreiras, porque uma só não basta:**

1. **Fim de página é fim de registro.** `pdfTextos` passou a marcar o fim de
   cada página (`\f`), e os três leitores do SGE fecham o registro ali. É a
   correção estrutural: vale para qualquer rodapé, inclusive os que eu não
   conheço.
2. **A tabela de recordes liga o modo "pulando"**, que só desliga na próxima
   prova, série ou página.
3. **Pedaço com mais de 44 caracteres não é nome nem clube.** O mais comprido
   de verdade neste arquivo tem 31. É a rede que segura o próximo rodapé novo.

**E o que já entrou sujo** não se conserta reimportando — o inscrito já existe
e não é tocado. `limparNomeImportado` corta o nome no primeiro marcador de
rodapé e anda junto com o conserto de vínculos, uma vez por competição, quando
quem administra a abre (`vincV` foi para 3 para o passe rodar de novo).

Conferência: 36 provas, 334 inscrições, **nenhum nome com mais de 44
caracteres**, 7 clubes e 85 atletas distintos — cada um aparecendo uma vez só.

**Um erro meu no caminho:** a linha do filtro de cabeçalho tinha sido gravada
com um caractere de BACKSPACE literal no lugar de `\b`, porque um escape foi
comido pelo shell numa edição anterior. O filtro nunca casava. Está corrigido,
e é mais um motivo para os patches passarem por arquivo `.py` em vez de linha
de comando.

---

## 24. O nome do cadastro é mais curto que o da federação (v2.19.39)

Um atleta cadastrado como **"Alexandre Maluf"** não casava com
**"ALEXANDRE MALUF BARCELOS"** do balizamento. A regra olhava primeiro nome +
**último** sobrenome: `barcelos ≠ maluf`. Quem perdia era ele, que ficava sem
vínculo, sem a etiqueta e sem ver a própria prova na tela.

`nomesCompativeis(a,b)` agora diz que são a mesma pessoa quando:

1. o nome inteiro é igual; **ou**
2. o primeiro nome bate **e** o último sobrenome bate; **ou**
3. o primeiro nome bate **e** um dos nomes está **inteiro dentro** do outro.

O caso 3 é o do Alexandre, e vale nos dois sentidos — o arquivo também pode vir
mais curto que o cadastro.

**O que continua não casando**, e o técnico concordou: "Rafael Cordeiro" (app)
e "RAFAEL MARTINEZ SOUZA" (balizamento). Primeiro nome igual e nada mais;
`cordeiro` não aparece do outro lado. Nome de uma palavra também nunca casa, e
com **mais de um candidato compatível, nenhum** é escolhido — pôr o tempo na
ficha de um irmão seria pior que deixar sem vínculo.

A mesma função passou a validar o vínculo gravado em `ehMeuInscrito`: sem isso,
o Alexandre ganharia o vínculo e ainda assim não veria a prova, porque a
validação da tela usava a regra antiga. `vincV` foi para 4, e o passe de
conserto refaz os vínculos quando quem administra abre a competição.

### A etiqueta

Era `<span class="tag" style="border-color:var(--rope);color:var(--rope)">`.
`.tag` nasce com **fundo `--ink`** — quase preto no tema claro, quase branco no
escuro. Trocando só a cor da letra, o resultado era âmbar sobre preto num tema
e âmbar sobre branco no outro: ilegível nos dois.

Agora é uma classe de verdade, `.tag.app`: sem fundo, contorno e letra em
`--ok`, que já é calibrado para os três temas (claro, escuro e alto contraste).
E o texto virou **"usa o app"** — em caixa alta, "NO APP" se lia como *sem* o
app, que é o contrário do que a etiqueta quer dizer.

---

## 25. A passagem é a rotina, não a exceção (v2.19.40)

A v2.19.36 pôs o tempo final na linha e mandou as passagens para uma folha.
Partiu de uma premissa errada minha: que o técnico crava o final e as passagens
são eventuais. É o contrário — ele anota os 25m e o final num 50, e os 50 em
50 num 100. **Abrir uma folha a cada raia trava a mão dele no meio da série**,
e competição não espera.

Agora **tudo o que cabe fica na linha**:

| prova | campos na linha |
|---|---|
| 50m | 25m + final — uma linha só no celular |
| 100m | 50m + final — uma linha só |
| 200m | quatro passagens, quebra em duas linhas |
| 400m e acima | tempo final na linha, passagens na folha (são oito) |

O limite é `PASS_LINHA = 4`. De 400 para cima nenhuma tela segura os campos, e
aí a folha — uma linha por passagem — continua sendo o lugar certo.

Duas correções de layout que faltavam: a faixa de campos **quebra**
(`flex-wrap`), em vez de sair pela borda como saía no 200m; e as caixas
encolheram de 42 para 38px, o que faz um 100m inteiro caber numa linha de
375px.

### O teclado anda sozinho até a raia de baixo

É o que devolve a velocidade de verdade. `avancaCasa` já pulava de casa em casa
dentro de um tempo; agora, fechado o centésimo, o salto continua para o
**próximo tempo**: a passagem seguinte e, no fim da raia, a primeira casa da
raia de baixo. A série inteira vira uma digitação só, sem tocar em campo
nenhum.

O salto entre tempos vale apenas dentro de um bloco marcado com `data-fluxo`,
que é a grade da prova. No lançamento de treino cada linha é uma série
diferente e tem um ✓ próprio — pular sozinho lá atrapalharia.

---

## 26. Casa de minuto em toda passagem, e respiro entre os tempos (v2.19.42)

Dois pedidos da beira da piscina, e uma armadilha entre eles.

**A casa de minuto some nos 50m.** `casasTempo` decide por distância: abaixo de
100m, só segundo e centésimo. Serve ao lançamento de treino, onde caixa vazia é
trabalho à toa — mas na competição cortava gente: **um 50m peito de atleta de
70+ passa de um minuto**, e não havia onde escrever. `comMin` liga a casa
sempre, e só a competição a liga.

**Os tempos estavam colados.** Entre as casas de um mesmo tempo o espaço é
mínimo (elas são uma coisa só); entre um tempo e o seguinte agora é largo, para
a passagem dos 50 não se confundir com a dos 100 na hora de digitar. Os botões
✓ e ✕ subiram para a linha do nome: com seis caixas por raia eles desciam para
uma terceira linha, longe do nome a que pertencem.

**A armadilha:** com o minuto sempre aberto, `12.39` virava **"0 : 12 . 39"** —
um zero que ninguém digitou, em trinta raias. Minuto zero passou a ficar vazio,
com o rótulo `min` à mostra; a leitura de volta já tratava campo vazio como
zero.

**E a segunda:** o salto automático do teclado passava a parar numa casa de
minuto que quase nunca se usa. Agora a casa de minuto de uma passagem **curta**
(abaixo de 100m) é marcada como opcional: fica na tela e continua clicável para
quem precisa dela, mas o salto a atravessa **enquanto estiver vazia**. Nos 100m
e acima o salto pára nela, porque ali ela é a regra.

---

## 27. O dia de competição não precisa gritar (v2.19.42)

A célula inteira pintada de âmbar dominava o mês e competia com o dia de hoje e
com o selecionado, que são navegação. Virou um **triângulo pequeno** — o mesmo
símbolo da aba Competição —, e a legenda acompanha. O círculo vazado continua
marcando o dia que tem atividade do relógio sem treino escrito; os dois cabem
na mesma célula sem brigar.

---

## v2.21 — o tempo volta a ser uma caixa só

Houve duas tentativas antes desta, e cada uma trocou um problema por outro.

A primeira tinha **caixa única com separador digitado**. Resolveu o teclado,
mas deixou uma regra para decorar — "de todos os separadores, só o último é
decimal" — e regra decorada é regra esquecida na borda da piscina, de mão
molhada.

A segunda respondeu com **três caixas**, uma por unidade, cada uma com o nome
em cima. Acabou a regra. Em troca apareceram três alvos para o dedo em cada
tempo: uma série de dez raias virou sessenta toques, e o salto automático
entre caixas existia só para remendar isso.

A terceira tira as duas coisas ao mesmo tempo: **o atleta digita só dígitos e
a máscara põe os separadores**, da direita para a esquerda.

```
2 8 1 0        → 28.10
1 0 6 7 4      → 1:06.74
1 0 6 3 0 5 0  → 1:06:30.50   (águas abertas)
```

Não há regra para decorar porque não há separador para digitar. E quem tem o
hábito de teclar `1.06.74` continua acertando: o ponto é descartado na
entrada e a máscara o devolve no lugar certo.

**O que se perde, e é de propósito.** O centésimo precisa vir com dois
dígitos. `1:06.8` querendo dizer oito décimos agora lê `10.68`, porque a
máscara conta da direita e não tem como adivinhar onde o número acaba. Súmula,
placar e cronômetro sempre imprimem dois decimais, então é o que o dedo copia
— e o que a caixa mostra é exatamente o que vai ser salvo, então o engano
aparece na hora, não no histórico.

**O salto deixou de ser automático e passou a ser pedido.** Com uma caixa só
não existe "caixa cheia": o app não sabe se `28.10` terminou ou se ainda vem
minuto. **Enter** leva ao próximo tempo do bloco — passagem seguinte, depois a
primeira da raia de baixo — e a série continua sendo uma digitação só.

O componente é compartilhado (`campoTempoCasas`), então a mudança vale também
no lançamento de treino e no **+ Tempo** de Marcas. Deixar uma tela com quatro
caixas e o resto com uma seria pior que qualquer das duas.

## v2.21 — o nome da competição passa a ser editável

O botão `datas` virou `editar` e o painel ganhou o campo de nome.

⚠️ **O nome mora em dois lugares**: no documento da competição e na linha do
índice (`kCIdx`), que é o que a lista desenha sem abrir cada competição.
Salvar só num deles deixa a lista com o nome velho até alguém reconstruir o
índice — e ninguém reconstrói.

## v2.21 — o revínculo rodava uma vez só, e depois nunca mais

`revincularInscritos()` era disparado quando `c.vincV !== VINC_V`, ou seja,
uma vez por versão do algoritmo de casamento de nomes.

O vínculo, porém, depende de **duas** coisas: de como o casamento funciona
**e de quem está no elenco**. A segunda muda sozinha, toda vez que um atleta
entra na equipe. Um atleta que se cadastrou **depois** de o balizamento ser
importado ficava para sempre com `atletaId: null` na inscrição dele — e some
de `destinatariosMarcas()`, que filtra por `i.atletaId`. Resultado prático: o
técnico não conseguia compartilhar os tempos com o atleta novo, sem nenhuma
mensagem explicando.

Agora a competição guarda também `vincE`, uma assinatura ordenada dos ids do
elenco, e o revínculo roda de novo quando ela muda. Ordenada para não variar
à toa e disparar escrita a cada abertura.

**Atenção à segunda metade do mesmo sintoma:** mesmo vinculado, o atleta só
recebe as marcas se tiver perfil **PRO** (ou `podeMarcas`) — é o que
`temPro()` decide em `destinatariosMarcas`. Atleta comum aparece na lista
como "sem app".

---

## v2.22 — a competição em vistas, no desenho do Nataflow

O Bruno trouxe o Nataflow como referência para a aba Competições: um link por
equipe com **Programação, Fichas, Dia da prova, Geral e Pontos**. Decisões dele
em 13/12: quem anota é **auxiliar com conta na equipe** (as regras fechadas de
23/11 continuam fechadas), e a competição deve ser **uma para todas as
equipes**.

Esta versão é a **fase 1**: as cinco vistas e a anotação, sobre o mesmo
documento de competição de sempre (`eq_<slug>_cmp_<id>`). Não exige regra nova.
A grade de cronometragem do técnico continua igual, na aba **Lançar tempos**.

| Vista | O que mostra |
|---|---|
| Programação | todas as provas por dia, com horário previsto, etapas e aquecimento; quantos inscritos, quantas séries, quantos da equipe |
| Fichas | um cartão por atleta: faixa master e as provas dele, inclusive revezamento |
| Dia da prova | só as provas da equipe, na ordem; toca no atleta e anota |
| Geral | tabela única — rola dentro da própria caixa, não a página |
| Pontos | pela tabela da competição (FAP por padrão), feminino, masculino e total |
| Relatório | números da equipe, destaques e um quadro por atleta, com as observações |

### O que o documento de competição ganhou

| Campo | Onde | O que é |
|---|---|---|
| `programa[]` | competição | todas as provas do balizamento, **só agregado**: código, distância, estilo, gênero, dia, inscritos, séries, duração estimada |
| `etapas{dia:[...]}` | competição | início de cada etapa, a prova em que ela começa, aquecimento |
| `pontuacao` | competição | tabela de pontos; ausente = FAP |
| `faixa` | inscrito | já existia, só vinha do resultado oficial; agora sai do balizamento |
| `dq` · `nn` · `obs` · `anot` | inscrito | desclassificado, não nadou, observação, quem anotou e quando |

### ⚠️ Nada de gente de outro clube vai para o banco

A programação completa precisa do balizamento **inteiro** — sem as provas em
que a equipe não nada, não dá para saber a que horas começa a próxima. Mas o
balizamento tem centenas de pessoas de outros clubes, que nunca usaram o app.
`programaDoBalizamento` só deixa sair **contagem**: nenhum nome, nenhum clube,
nenhum ano de nascimento. Tem teste que procura nomes, clubes e anos no JSON
gerado e falha se achar.

O mesmo vale para o próprio clube: o leitor SGE lê o ano de nascimento, e ele
passa a seguir até `incorporar` **só para virar faixa** (“45+”). Não é gravado.

### A faixa master

Idade de 31/12 do ano da competição — ano menos ano, sem mês nem dia. 20 a 24 é
Pré-master; de 25 em diante, faixas de cinco anos. Abaixo de 20, sem faixa.
Reimportar o balizamento completa a faixa de quem entrou antes da v2.22, sem
apagar tempo nenhum.

### O horário previsto

Cada série dura o balizado **mais lento** dela mais a troca: 40 s no
individual, 70 s no revezamento. Sem balizado, vale um padrão da distância,
propositalmente lento — errar para cedo faria o atleta aquecer tarde.
Calibrado contra a programação oficial de um Paulista Master: dá 09:16 e
10:07 onde a organização deu 09:16 e 10:07.

O técnico informa o início de cada etapa (até três por dia). O relógio **não
anda para trás**: se a manhã atrasar, a tarde começa quando ela acabar. E
**para** quando uma prova não tem duração conhecida, em vez de repetir o
horário. Sem etapa definida, nenhum horário é mostrado.

### A anotação

Qualquer membro **aprovado** da equipe anota — é o que a regra `ehEqAtleta`
do Firestore já permite em `eq_*_cmp_*`, e a tela diz o mesmo que o banco.
Grava por transação (`mutarComp`), localizando a linha **por id**: três
auxiliares anotando ao mesmo tempo não se atropelam, e um que inclua uma prova
não desloca o tempo de outro para a linha errada.

O **resultado oficial manda**: tempo e lugar vindos do PDF da organização
abrem travados. A observação continua editável. Não nadou apaga o tempo;
desclassificado mantém.

### O que NÃO está nesta versão

**Competição compartilhada entre equipes (fase 2).** Hoje cada equipe importa
o próprio balizamento e o próprio resultado. Para A3 e TNT verem a mesma
competição a partir de uma importação só, é preciso uma família de documentos
nova (`meet_*`) legível por membros de **mais de uma** equipe — e as regras de
produção não têm isso: documento de equipe só é lido por quem é daquela
equipe. Isso exige **regra nova publicada no console**, testada no emulador
antes. As vistas desta versão já leem `programa` e `provas` do jeito que o
documento compartilhado vai entregar, então a fase 2 troca a origem dos dados
sem refazer a tela.

Também ficam para depois: o **link com QR** que leva o auxiliar ao cadastro já
apontando para a equipe; um perfil próprio de **auxiliar** (hoje ele entra
como atleta aprovado, e aparece no elenco como tal); e o aviso de **comissão
na água**, que precisa saber quem é da comissão técnica.

---

## v2.23 — fase 2: a competição compartilhada entre equipes

Um balizamento e um resultado oficial passam a servir todas as equipes do app
que estão na mesma competição. A A3 importa o PDF; a TNT entra sem PDF, escolhe
o clube dela numa lista e recebe só as inscrições dele. Quem sobe o resultado
oficial sobe para todas.

### Dois documentos, duas naturezas

| Documento | O que guarda | Quem lê |
|---|---|---|
| `meet_<16 hex>` | o OFICIAL: balizamento de todos os clubes, programação, horário, pontuação, resultado | membro aprovado de equipe participante; técnico aprovado de qualquer equipe (para decidir entrar) |
| `eq_<slug>_cmp_<id>` | o da EQUIPE: inscritos do clube, tempos de beira de piscina, observações. Ganha `meetId`, `clube`, `meetResEm` | membro aprovado da equipe |
| `meetidx` | lista das competições compartilhadas (este ano e o anterior), para achar sem o PDF | técnico aprovado |

### ⚠️ O id nasce do conteúdo

É um resumo de 64 bits das datas, do local e da lista de provas do
balizamento. Duas equipes que sobem o MESMO arquivo caem no MESMO documento sem
precisar se conhecer — e sem o app precisar listar a coleção, que as regras
fecharam. Local com outra caixa ou outro espaçamento não separa a competição.

### ⚠️ O que o documento compartilhado NÃO leva

O ano de nascimento. Vira faixa (“45+”) na hora de montar, e o campo some. O
balizamento tem centenas de pessoas que nunca usaram o app; a faixa é o que a
competição usa. Nome e clube vão, porque são o próprio balizamento — documento
que a federação publica — e é por eles que cada equipe acha a sua parte.

### Quem pode o quê (regras, com teste)

- **Criar**: técnico aprovado, assinado por ele, só com a equipe dele dentro.
- **Alterar**: técnico aprovado. A lista de equipes **só cresce**, e **só com a
  equipe de quem grava** — entrar é gravar. O dono não muda. Sem a segunda
  trava, um técnico abriria a leitura para uma equipe que não pediu.
- **Apagar**: quem criou (o administrador sempre pode).
- **Atleta** de equipe participante lê; não altera. Pendente não lê.

18 casos no emulador (M1–M18), rodando no GitHub a cada mudança em `firebase/`.

### O que cada equipe faz com ele

- **Horário e pontuação** são UM para todos: quem ajusta, ajusta para todas as
  equipes, e a tela avisa “compartilhados com N equipe(s)”.
- **Resultado oficial**: a equipe que sobe o PDF grava o arquivo inteiro no
  compartilhado. Cada equipe, ao abrir a competição, puxa a parte do próprio
  clube. É idempotente e vai por transação: três celulares abrindo juntos não
  se atrapalham, e abrir de novo não reincorpora.
- Se o documento passar do teto, as **passagens** saem primeiro — tempo final e
  colocação são o que todas as equipes usam.

### ⚠️ Funciona antes de a regra ser publicada

Sem a regra nova, o Firestore recusa `meet_*`. O app percebe, liga
`S.meetOff`, e volta calado ao comportamento da v2.22: cada equipe com a sua
competição. Não aparece “Falha ao salvar” para ninguém — por isso o
compartilhado não usa `transacao`, que nesse caso regravaria pelo caminho
antigo e avisaria. O administrador vê, em Lançar tempos, que a fase 2 está
desligada e por quê.

Publicar a regra liga a fase 2 sem precisar de outra versão do app.

### Limites conhecidos

- Só o formato **SGE** cria competição compartilhada; HY-TEK e ABMN seguem por
  equipe.
- Competição importada antes da v2.23 passa a compartilhar quando o técnico
  **reenvia o balizamento**.
- Apagar a competição da equipe não a tira do compartilhado (a regra não deixa
  ninguém sair da lista).
