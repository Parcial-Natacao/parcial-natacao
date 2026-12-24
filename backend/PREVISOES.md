# Congelamento dos cortes de previsão — instalação (Apps Script)

O arquivo `previsoes.gs` roda no **mesmo projeto do Apps Script** do `notificacoes.gs` e do `garmin.gs`. Ele reaproveita a conta de serviço (`SA_EMAIL` e `SA_KEY`) que já está nas propriedades do script. **Nada novo para configurar nas propriedades.**

## O que ele faz
- A cada 5 minutos, lê a fila (`agp_*`, categoria `agenda_prev`, status `pendente`) que o app grava quando o atleta salva o horário de uma prova.
- No corte (7 dias e 24 horas antes da largada), congela num documento imutável `cong_<uid>_<código>` o que era conhecido até ali:
  - os resultados com `conhecidoEm` ou `vistoEm` até o corte;
  - os PBs;
  - as tomadas de tempo dos treinos, na versão que existia no corte.
- Passados 15 minutos do corte sem ter rodado, grava "perdido por infraestrutura". Não congela nada depois do corte.
- Não calcula previsão e não escreve no `pro_` do atleta. Quem calcula é o app, a partir do congelado.

## Instalação (uma vez)
Faça na ordem:
1. **Publicar a regra nova** do Firebase: o conteúdo de `firebase/firestore.rules`, que agora inclui `agp_` e `cong_`. Sem ela, o app não grava a fila; ele só ignora, sem erro na tela.
2. No editor do Apps Script (o mesmo projeto das notificações), clique em **+ › Script**, dê o nome `previsoes` e cole o conteúdo de `backend/previsoes.gs`.
3. Rode **`previsoesVerFila`** uma vez. Ele deve mostrar no registro "N item(ns) pendente(s)". Na primeira vez, o Google pede autorização, igual aos outros scripts.
4. Rode **`previsoesInstalarGatilho`** uma vez. Ele instala o gatilho de 5 minutos. Para conferir, abra **Acionadores** (o ícone de relógio) e veja se aparece `congelarCortes`.

## Conferir que está funcionando
- **Registro de execuções:** cada rodada escreve `cortes: X congelado(s), Y perdido(s), Z erro(s)`.
- **Teste real:** salve uma prova com horário daqui a pouco mais de 24 horas. No horário do corte, o item muda de `pendente` para `feito` e aparece um `cong_…` no Firestore.
- **Desligar:** apague o acionador `congelarCortes`. O app volta a registrar só quando está aberto, como antes.

## Custo
É gratuito dentro das cotas do Apps Script e do Firestore. A estimativa está em `docs/meros360-agendamento-proposta.md`.

## Testes
- As funções que decidem o que congelar são testadas fora do Apps Script com `node backend/previsoes.test.mjs` (8 casos).
- As regras de `agp_` e `cong_` são testadas no emulador (`firebase/regras.test.mjs`).
