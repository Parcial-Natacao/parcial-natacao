# Menores de idade e responsáveis — plano

Decisão de 15/12: atender **equipes de base**. Hoje o cadastro bloqueia menor
de 18 anos (`IDADE_MINIMA`) e manda falar com o administrador.

Este documento é plano. Ele mexe no modelo de dados e nas regras do Firestore,
e por isso nada será construído antes da sua aprovação.

---

## 1. O que a lei pede (para revisão jurídica)

- **LGPD art. 14**: dado de criança e adolescente é tratado no **melhor
  interesse** dele. Para **criança** (até 12 anos incompletos, pelo ECA), o
  consentimento precisa ser **específico e em destaque**, dado por pelo menos um
  dos pais ou pelo responsável legal.
- O app guarda **dado de saúde** (check-in, exames, e logo medicamentos). Menor
  + saúde é o caso mais protegido que existe.
- Recomendação, por prudência: **consentimento do responsável para todo menor
  de 18**, não só para criança. Confirmar com advogado.

## 2. Dois modelos possíveis

### A. O responsável tem a conta; o atleta é um perfil dentro dela *(recomendado para começar)*
- O responsável (adulto, e-mail confirmado) cria a conta e cadastra um ou mais
  atletas dependentes — irmãos na mesma equipe cabem numa conta só.
- O menor **não tem login próprio**. Quem usa o app é o responsável.
- O técnico vê o atleta no elenco como vê qualquer outro.
- **Prós**: cobre o caso típico da base (pais acompanham), o consentimento é
  natural (quem cria é o responsável), nenhuma conta de menor no Auth.
- **Contra**: o adolescente não usa o app sozinho.

### B. O menor tem login, vinculado a um responsável que aprova
- O adolescente se cadastra; o app manda um convite ao e-mail do responsável,
  que aprova. Até lá, a conta fica parada.
- **Prós**: o adolescente usa o app no próprio celular.
- **Contras**: dois e-mails, conta de menor no Auth, fluxo de aprovação novo,
  e o que fazer se o responsável nunca aprovar.

**Recomendação**: A agora; B depois, se houver demanda de adolescentes de 16–17.

## 3. O que muda no modelo de dados (modelo A)

| Hoje | Com dependentes |
|---|---|
| `u_<email>` é uma pessoa | o responsável continua sendo `u_<email>`, com `dependentes:[...]` |
| `pro_<uid>` / `pro_<uid>_sau` só do dono | cada dependente tem os seus, com `dono` = uid do **responsável** e um id próprio do atleta |
| elenco lista contas | elenco lista contas **e** dependentes |

As regras do Firestore mudam: o dono do `pro_` de um dependente passa a ser o
responsável. Isso precisa de testes novos no emulador (o workflow do GitHub já
roda), e de publicação no console — sua.

## 4. Proteções

- **Contato**: o WhatsApp de um atleta menor é o do **responsável**. O técnico
  não manda mensagem direta ao menor pelo app.
- **Saúde**: igual ao adulto — o técnico não abre. O responsável vê tudo.
- **Consentimento**: registrado (quem, quando, versão do termo), e revogável:
  revogar apaga os dados do dependente.
- **Termo do responsável**: texto próprio, para revisão jurídica, na linha do
  `termos.html`.

## 5. Categorias de base

`faixaMaster` hoje devolve vazio abaixo de 20 anos. Equipe de base precisa das
categorias da CBDA (Mirim, Petiz, Infantil, Juvenil, Júnior). As idades de
cada uma variam por regulamento e ano — **a tabela será confirmada antes**, não
inventada.

## 6. Ordem de construção (modelo A)

1. Termo do responsável (rascunho para revisão jurídica)
2. Regras do Firestore para dependentes, com testes no emulador
3. Cadastro: "Sou responsável por um atleta menor" → dados do responsável →
   dados do(s) atleta(s) → consentimento
4. Troca de perfil dentro da conta (responsável ↔ cada dependente)
5. Elenco e competição reconhecendo dependentes
6. Categorias de base

## 7. Decisões pendentes

- **Modelo A ou B** para começar (recomendo A).
- **Consentimento para todo menor de 18** ou só para criança (recomendo todo).
- **Revisão jurídica** do termo do responsável — com quem?
- **Categorias de base**: qual regulamento vale (CBDA, federação estadual)?
