# Meros360 — Sistema visual

Documento das decisões de aparência do app. Mora aqui porque elas estavam
espalhadas por trinta regras de CSS e por `style=` inline, e por isso ninguém
conseguia afiná-las: mexer numa densidade significava caçar `font-size` pelo
arquivo e torcer para não ter esquecido um lugar.

A origem desta passada foi um conjunto de cinco DESIGN.md de referência
(Apple, Claude, Coda, Framer, Notion). Vale registrar a ressalva, porque ela
muda como usar esses arquivos: **os cinco descrevem páginas de marketing, não
ferramentas de trabalho.** Um display de 110px, uma faixa de herói navy ou um
produto por viewport não sobrevivem numa tela usada de pé na borda da piscina,
com o celular molhado e uma série saindo. O que transfere são os princípios.

A direção escolhida foi **A no tema claro** (a voz que o app já tinha,
disciplinada) e **C no tema escuro** (elevação de superfície no lugar de
linha). As duas convivem no mesmo arquivo porque a camada de token separa
*ação* de *domínio*, e é essa separação que faz a ponte.

---

## 1. As três famílias de cor

A confusão que esta passada resolveu: o app tinha quatro acentos fazendo dois
trabalhos ao mesmo tempo. O vermelho queria dizer "carga" no trilho de um
cartão e "aba ativa" na barra de baixo, na mesma tela. O olho não tem como
saber qual dos dois está sendo dito.

Agora há três famílias, e elas não se misturam.

### Domínio — cor de DADO

Dizem de que assunto o cartão fala. Aparecem em trilho de borda, ponto de
calendário, chip e etiqueta. **Nunca** em botão.

| Token | Claro | Escuro | Assunto |
|---|---|---|---|
| `--rope` | `#E8A900` | `#F5C33B` | prova (a raia) |
| `--water` | `#0E6E8C` | `#56B6D6` | performance |
| `--clock` | `#D92D23` | `#FF6257` | carga |
| `--ok` | `#157F58` | `#43C293` | corpo |

### Ação — cor de CLIQUE

Uma só. É o único acento que pode dizer "toque aqui".

| Token | Claro | Escuro | Papel |
|---|---|---|---|
| `--acao` | `#0E6E8C` | `#4FC3E8` | o sinal: aba ativa, contorno de selecionado, foco de campo |
| `--acao-fundo` | `#0E6E8C` | `#FFFFFF` | o preenchimento do botão principal |
| `--sobre-acao` | `#fff` | `#0A0B0D` | o texto por cima dele |

**Por que `--acao` e `--acao-fundo` são dois tokens.** No claro eles
coincidem. No escuro não: lá o azul é cor-sinal e, pela regra da direção C,
nunca preenche nada — um ciano claro num bloco de 44px de altura vira lanterna
e rouba a tela inteira. Então o botão principal do escuro é **branco**, que é
a única forma de ser a ação mais forte sem gastar a cor-sinal num fundo.

### Semântico — cor de CONSEQUÊNCIA

Confirmar e apagar. Vêm por último de propósito: não são marca, são aviso.

- ✓ confirmar usa `--ok`, ✕ e `button.danger` usam `--clock`.
- Sim, são os mesmos hexadecimais do domínio "corpo" e "carga". É uma
  exceção consciente, não um descuido: verde-confirma e vermelho-apaga são
  convenção forte o bastante para valer o empate, e um par confirmar/apagar
  precisa ser lido sem leitura. O caso da barra de navegação era diferente —
  lá o vermelho não significava nada, era só a cor da marca enfeitando.

---

## 2. Selecionado não é ação

Doze lugares usavam `.primary` — a classe do **botão principal** — só para
dizer "esta é a aba / rodada / atleta escolhido". No claro os dois eram tinta
quase preta e ninguém reparou. No escuro o preenchimento principal virou
branco, e a mesma tela passou a ter três blocos brancos disputando: `+ Novo`,
o filtro ativo e a vista ativa. Qual deles é a ação?

A regra, que vale nos dois temas:

- **Preenchimento cheio é de UMA coisa por tela** — o botão principal.
- **Selecionado sobe de superfície** (`--card-2`) e ganha o contorno de
  `--acao`. Classe `button.sel`, mesma regra de `.opt button.on`.

---

## 3. Escada de superfície

### Claro — a borda desenha, a sombra não existe

O cartão é branco sobre creme, com fio de 1px. Não tem sombra: quem separa é a
cor do fundo.

```
--deck #F4F2EE  →  --card #FFF  →  borda --card-borda #E4E0D8
```

Existe **uma** sombra no sistema inteiro (`--sh-2`), e ela é do cartão-herói
(`.hero`, `.report-lead`) — a única coisa que de fato repousa sobre a
superfície. `--sh` é `none`.

### Escuro — a elevação desenha, a borda quase não

O escuro antigo desenhava borda em volta do cartão: a técnica do tema claro
aplicada no escuro, e por isso ele ficava chapado. Agora a hierarquia é uma
escada de luminosidade.

```
faixa da equipe 7%  →  --deck #0A0B0D  →  --card #141619  →  --card-2 #1C1F24
```

Três consequências que não são óbvias:

1. **`--card-borda` ≠ `--line`.** A borda do cartão (`#1C1F24`) é uma aresta
   de elevação e some de perto. `--line` (`#242931`) continua legível, porque
   separador de lista *precisa* aparecer. Eram o mesmo token e não podiam ser.

2. **A faixa da equipe teve que descer para 7%.** Ela é pintada no `body` por
   cima do `--deck` (`corEquipe()`), e vinha em 15% de luminosidade — acima do
   cartão na escada. O fundo flutuava por cima do conteúdo, exatamente ao
   contrário do que a elevação está dizendo. O matiz continua lá, que é o que
   identifica a equipe; o que mudou foi a profundidade.

3. **Campo é poço, não caixa com contorno.** No claro o cartão é branco e a
   borda é a única coisa capaz de desenhar um campo. No escuro o campo afunda
   até `--deck` e vira um poço dentro do cartão — a profundidade já diz
   "escreva aqui", e a borda cai para aresta.

---

## 4. Forma e tipo

- **Raio:** `--r` 10px (cartão), `--r-sm` 8px (botão e campo), `--r-lg` 14px
  (folha e herói). Retângulo sóbrio, não pílula de app de consumo. A pílula
  (`999px`) fica para a etiqueta e o toast, que são rótulo, não superfície.
- **Tracking negativo no display:** `h1` em `-.012em`, `h2` em `-.008em`.
  Barlow Condensed em caixa alta pede o aperto; sem ele o título fica frouxo
  no tamanho grande.
- **Foco:** `--foco` é tinta no claro e branco no escuro. Contrasta com o
  cartão **e** com o botão principal cheio, que é o caso que o contorno em
  `--water` não resolvia (anel azul em cima de botão azul).

---

## 5. O que ainda não foi feito

- **A camada de componente ainda vaza para `style=`.** Cinco cartões tinham a
  mão do `.card` repetida inline (`border`, `border-radius`, `box-shadow`) e
  por isso não acompanhavam o token; foram corrigidos. Restam outros `style=`
  com valores soltos pelo arquivo. Enquanto existirem, qualquer passada de
  aparência vira caça ao `style=`.
- **`--t-corpo` está em 15px.** A referência da Apple defende 17px e explica
  bem: o pixel a mais muda o ritmo de "escanear" para "ler". Numa tela de
  digitar tempo isso não importa; no Relatório importa. Não mexido porque
  afeta densidade em todas as telas de uma vez.
- **`--ink` no escuro é branco puro.** É o que a direção C pede e é ótimo para
  número e nome. Para parágrafo longo (descrição de treino) pode cansar. Se
  cansar, o ajuste é `#F2F4F6`, e só.
- **Uma landing para `meros360.com`.** Hoje o domínio abre direto no app. Os
  cinco DESIGN.md de referência foram escritos para esse tipo de página — é
  ali que a direção B (Claude: creme, serifa, editorial) serve, e não dentro
  do app.

---

## 6. A marca da Garmin no lugar do nome

O §6.4 do contrato de desenvolvedor pede atribuição, e a marca é a forma que
a própria Garmin especifica. `marcaGarmin()` devolve o SVG inline — sem
arquivo, sem rede, funciona offline e escala com o texto.

Três coisas que o desenho impôs:

1. **O `viewBox` de origem é 24×24, mas o traçado ocupa só a faixa
   y 8,75–15,26** — 6,5 de 24. Usado inteiro, a marca sairia minúscula dentro
   de um quadrado de ar e empurraria a linha de texto para longe. O `viewBox`
   usado é recortado na caixa real (proporção 3,5:1), e por isso
   `height:1.05em` alinha com o texto ao lado.

2. **A cor não é `currentColor` solto.** Dentro de `.note ok` o texto é verde,
   e marca registrada não se pinta de verde. Ela fica presa em `--ink` —
   preta no claro, branca no escuro — e inverte para `--sobre-acao` quando
   está sobre preenchimento cheio, onde `--ink` sumiria. Monocromática nos
   dois casos, que é o que as diretrizes de uso admitem.

3. **`role="img"` + `aria-label="Garmin"`.** Trocar texto por imagem não pode
   custar o nome para quem usa leitor de tela.

**Onde ela entra e onde não entra.** Entra em posição de **rótulo**: faixa de
conectado, aviso de coleta parada, botão de conectar, subtítulo da seção de
importação, crédito. **Não** entra dentro de frase corrida — "porque a Garmin
reenvia a atividade quando você a edita" continua com a palavra. Marca não é
substituta de palavra no meio de uma oração, nem pela tipografia nem pelas
diretrizes de uso.

## 7. A logo da equipe na faixa

A faixa colorida que diz em qual equipe o atleta está passou a aceitar a
marca do clube. Duas decisões de desenho:

**A logo entra no lugar do ponto, não ao lado dele.** Os dois dizem a mesma
coisa — "esta é a sua equipe" —, e lado a lado virariam dois marcadores
disputando a mesma linha. Sem logo, o ponto colorido continua fazendo o
trabalho; a cor dele vem de `corEquipe(nome)`, que não mudou.

**`alt=""`, de propósito.** O nome da equipe está escrito ao lado, em texto.
Repetir "Raia Azul Swim Team" no leitor de tela seria ouvir duas vezes a mesma
coisa: aqui a logo é decoração de uma informação que já foi dada.

Fora do visual, duas coisas que o armazenamento impôs e que estão em
ARQUITETURA.md: a imagem mora num documento separado (`eq_<slug>_logo`)
porque o documento da equipe é relido a cada 12 segundos, e o que entra no
`src=` passa por uma lista de permitidos — sem SVG, que pode carregar script
dentro.

### A logo onde o dono do app alcança

A primeira versão pôs o envio na tela **Equipe do técnico**, atrás de
`ehGestor()`. Parecia o lugar óbvio e deixava de fora justamente quem pediu:
a conta do Lucas tem perfil `pro` — atleta —, então `ehGestor()` é falso e
ele não tem essa aba. O botão existia num lugar que a conta dele não alcança.

Agora a logo tem dois caminhos, e os dois são legítimos: o técnico troca a da
**sua** equipe, na tela Equipe; o administrador troca a de **qualquer** equipe,
na linha dela em **Equipes**, que é onde ele já cria, funde e apaga equipes.

Duas correções vieram junto, e nenhuma é sobre a logo:

- **O aviso de administrador engolia a faixa da equipe.** Quem assume uma
  equipe faz isso para conferir o que o técnico e o atleta veem; com a faixa
  substituída pelo aviso, via uma tela que ninguém mais vê. Agora o aviso vem
  primeiro e a faixa continua embaixo.
- **Recusar saía calado.** `ehGestor()` falso devolvia `return` sem dizer
  nada: escolher o arquivo não produzia reação alguma, e quem clicou não
  tinha como saber por quê. Agora diz o motivo.

## 8. Revisão externa de 15/12 (v2.24)

Uma revisão das telas públicas apontou 12 itens. Antes de corrigir, cada um
foi conferido na tela real: várias frases citadas pelo revisor nunca existiram
no app, então o que valeu foi o problema de fundo, não a redação dele.

**Decisões do Lucas**, que valem daqui em diante:

- **WhatsApp**: opcional para atleta e PRO, obrigatório para técnico. A regra
  mora em `telefoneCadastroOk()`.
- **CPF**: fica no cadastro, com a explicação ao lado. Ele alimenta a
  liberação automática por CPF; movê-lo quebraria esse fluxo.
- **Endereços**: `#/entrar`, `#/criar-conta`, `#/criar-conta/<perfil>`. O site
  é estático; caminho de verdade exigiria uma página de erro que redireciona.
- **Menores de 18**: continuam bloqueados. O fluxo com autorização do
  responsável, para atender equipes de base, é o próximo passo.
- **Saúde**: passa a ser para todos os perfis de atleta — a ser construída.

**O que mudou no desenho:**

- O **aviso (toast) fica no alto**, não a 88px do pé, onde caía em cima do
  botão que a pessoa ia tocar. E é da tela em que nasceu: navegar apaga.
- **Ícone de interface segue a cor do texto.** Emoji colorido só quando é
  conteúdo (o 🔹 que o técnico cola no treino).
- **A apresentação descreve o que existe hoje**, perfil por perfil. Sem preço
  enquanto não houver plano.
- **O nome da equipe tem duas formas**: a chave (o nome da ABMN, que vira
  `eq_<slug>`) e a exibição (`nomeEquipeExib`). Nunca corrigir a grafia na
  fonte — desligaria a equipe dos dados dela.
- **O #app nunca começa vazio**: a marca aparece em HTML puro até o primeiro
  render.
