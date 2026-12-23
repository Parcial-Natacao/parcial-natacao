# Como contribuir — Meros360

Guia rápido para quem for desenvolver o app. Leia isto **antes** de começar.

---

## 1. Visão geral do projeto

O **Meros360** é um app de performance de natação. Características importantes:

- **PWA sem build**: HTML + CSS + JS puro em [`index.html`](index.html), com extensões clássicas [`persistencia-segura.js`](persistencia-segura.js) e [`inicio-e-grupos.js`](inicio-e-grupos.js). Sem framework ou instalação para usar o app.
- **Sync na nuvem**: usa **Firebase / Firestore** (projeto `parcial-cdb0e`) para sincronizar dados entre usuários.
- **Deploy automático**: todo push na branch `main` publica em **https://meros360.com** (GitHub Pages).

Antes de tocar no código, leia nesta ordem:

0. [`SDD.md`](SDD.md) — **o contrato**: invariantes que não podem quebrar, decisões já tomadas, testes obrigatórios antes de cada merge e armadilhas conhecidas. Quem muda o app atualiza o SDD no mesmo commit.
1. [`ARQUITETURA.md`](ARQUITETURA.md) — o mapa do app (estado global `S`, `render()`, helpers do Firestore, motor de performance, histórico de versões). **É a leitura mais importante.**
2. [`README.md`](README.md) — visão geral e setup.
3. [`ESPECIFICACAO.md`](ESPECIFICACAO.md) — regras de negócio.

---

## 2. Setup do ambiente

```bash
git clone https://github.com/parcial-natacao/parcial-natacao.github.io.git
cd parcial-natacao.github.io
```

Não há dependências do app para instalar. Sirva a pasta com um servidor estático
(convites usam Web Crypto, disponível em HTTPS e localhost):

```bash
python -m http.server 8000
```

E acessar `http://localhost:8000`.

---

## 3. Fluxo de trabalho (Git)

Trabalhe sempre em uma branch por tarefa e abra Pull Request. **Não commite direto na `main`** — ela vai direto para produção.

```bash
git checkout main
git pull origin main          # sempre parta da versão mais recente
git checkout -b minha-tarefa  # uma branch por tarefa
# ... edições ...
git commit -am "descrição curta e clara"
git push -u origin minha-tarefa
```

Depois, abra um **Pull Request** no GitHub para revisão antes do merge em `main`.

### Convenção de commits

- Mensagens curtas, no imperativo, em português: `corrige parsing de duração hh:mm`, `adiciona check-in diário`.
- Um assunto por commit sempre que possível.

### ⚠️ Mudou ícone, manifest ou outro arquivo estático?

A constante `VERSAO` do [`sw.js`](sw.js) agora sobe sozinha a cada merge (veja
"Versão do app"). O nome do cache do service worker deriva dela: sem ela
mudar, o cache antigo continua sendo servido e **o arquivo novo nunca chega
ao usuário**. Já aconteceu — o ícone foi
trocado, a `VERSAO` não, e o app seguiu mostrando o ícone velho.

Para ícones há um segundo detalhe: o iOS guarda o ícone da tela de início fora
do alcance do service worker. Por isso as URLs levam `?v=NN` no `index.html` e
no `manifest.webmanifest` — mudar esse número é o que faz o iPhone buscar de
novo. Os três lugares (`index.html`, `manifest.webmanifest` e a lista
`ESSENCIAIS` do `sw.js`) precisam usar o **mesmo** número.

### Versão do app — automática, não mexa

**PR não muda a versão.** Não edite `const VER` no `index.html`, os `?v=` das
tags `<script>` nem a `VERSAO` do `sw.js`. Depois de cada merge no main, a
automação [`versao.yml`](.github/workflows/versao.yml) aumenta a versão nos
quatro lugares e grava no main (script: [`tools/versao.py`](tools/versao.py)).

Antes era manual, e dois PRs abertos ao mesmo tempo **sempre** entravam em
conflito nessas mesmas linhas.

| quer | escreva no título do PR | exemplo |
|---|---|---|
| correção (padrão) | nada | 2.27.0 → 2.27.1 |
| recurso novo | `[menor]` | 2.27.1 → 2.28.0 |
| mudança grande | `[maior]` | 2.28.0 → 3.0.0 |

Mudança só em `.md` não gera versão. Se alguém aumentar à mão, a automação
mantém o número e só alinha os quatro lugares.

---

## 4. Regras de segurança e dados (LEIA)

- **Nunca** commite segredos: chaves de API, `.env`, service accounts do Firebase, tokens ou dados pessoais. O [`.gitignore`](.gitignore) já bloqueia os padrões comuns, mas confira o `git status` antes de commitar.
- **Nunca** commite códigos de recuperação, senhas ou dados de atletas reais.
- Os dados dos atletas no Firestore são privados. As **regras de segurança em produção** ficam em [`firebase/firestore.rules`](firebase/firestore.rules); `firestore.rules.v1-rollback` é apenas o rollback legado.
  - Só o dono escreve seus próprios documentos `pro_<uid>`.
  - O técnico vê performance/fadiga/composição/prontidão (score), mas **não** vê Saúde bruta (Garmin VFC/sono, exames, respostas cruas do check-in).
  - A conta de desenvolvedor tem leitura total; escrita em `pro_` continua exclusiva do dono.
  - **Mudou uma regra? Tem que publicá-la no console do Firebase** — o arquivo no repositório é só a fonte; ele não se aplica sozinho.
- A chave da IA (Anthropic) fica como **variável de ambiente no Cloudflare Worker** (`ANTHROPIC_API_KEY`), nunca no código. Veja [`backend/BACKEND-IA.md`](backend/BACKEND-IA.md).

---

## 5. Padrões de código

Siga o estilo já existente no `index.html`:

- Estado global em `S`; a UI é reconstruída chamando `render()`, que reescreve `#app`.
- Handlers via `onclick` inline chamando funções globais.
- Acesso ao Firestore pelos helpers `DB.get(k)` / `DB.set(k, v)` e pelas funções `k*` (`kUser`, `kEq`, `kPerf`, etc.). Não fale com o Firestore direto sem necessidade.
- Persistência offline está ativada. Não confundir confirmação local com confirmação no servidor. Saúde usa fila de diferenças por uid; gestão de grupos exige conexão. Toda mensagem de sucesso precisa respeitar retorno `false`.
- Mantenha a densidade de comentários e a nomenclatura do código ao redor.

---

## 6. Antes de abrir o Pull Request

- [ ] Testei a mudança no navegador (inclusive em largura de celular, ~400px).
- [ ] Não deixei `console.log` de depuração nem código morto.
- [ ] Não há segredos nem dados pessoais no diff (`git status` / revisão do diff).
- [ ] Incrementei `VER` se a mudança é visível ao usuário.
- [ ] Se mexi em regras, rodei o emulador e registrei o plano de publicação coordenada; não publico produção sem autorização.
- [ ] Atualizei `ARQUITETURA.md` se mudei a arquitetura ou adicionei um recurso relevante.

---

Dúvidas de arquitetura? Comece pelo [`ARQUITETURA.md`](ARQUITETURA.md). Bom trabalho! 🏊

Para validar início, grupos, gerador, concorrência e offline, siga
[`docs/VALIDACAO-INICIO-GRUPOS.md`](docs/VALIDACAO-INICIO-GRUPOS.md).
