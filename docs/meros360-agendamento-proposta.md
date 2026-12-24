# Meros360 — PR 4 (A02, A14): proposta para decisão do Bruno

Escrito em 25/12/2026. **Nada foi implementado nem ligado.** Para seguir, o Bruno escolhe uma opção e autoriza a conta de serviço. Tudo aqui é estimativa.

## O problema
Hoje a previsão de 7 dias e de 24 horas antes da largada só é registrada com o app aberto, e com no máximo 15 minutos de atraso. Quem não abre o app perto do corte perde aquele horizonte, e o painel mostra "perdido". A auditoria pede uma rotina no servidor que não dependa do aparelho.

## Ideia central (vale para qualquer opção)
O servidor **não precisa calcular a previsão**. Calcular exigiria copiar para o servidor todos os modelos que hoje vivem no `index.html`.

O servidor só **congela as entradas** no instante do corte:
1. lê os resultados e os testes conhecidos até ali;
2. grava um documento imutável `cong_<uid>_<chave>`, com o carimbo de tempo do servidor.

Depois, o app calcula os candidatos a partir dessas entradas congeladas, com a versão do modelo registrada. A previsão continua prospectiva, porque nada que chegou depois do corte entra, e o modelo não é duplicado.

Peças necessárias:
- **Fila de cortes:** ao salvar o horário de uma prova, o app grava `fila_prev_<uid>_<chave>` com o horário do corte (`dueAt`, em UTC) de cada horizonte.
- **Rotina:** a cada 5 minutos, busca os itens vencidos e não processados, congela as entradas e marca como feito. É idempotente, com a mesma chave e documento que só pode ser criado uma vez (a regra `prv_` do PR 3 é o modelo).
- **Prazo vencido:** depois de 15 minutos do corte, o item fica **perdido por falha de infraestrutura**. Isso é diferente de cadastro tardio, abstenção ou resultado já conhecido.

## Opções

| Opção | Como | Custo estimado | Prós | Contras |
|---|---|---|---|---|
| **A. Google Apps Script** (recomendada) | Gatilho por tempo a cada 5 min, usando a conta de serviço que já existe para o Garmin e as notificações | Zero, dentro das cotas gratuitas (90 min/dia de gatilhos numa conta pessoal) | Já existe no projeto, sem cartão, sem serviço novo | Cota diária limitada; precisa de atenção a falhas silenciosas (pôr alerta por e-mail) |
| B. Cloudflare Worker (Cron Triggers) | O mesmo Worker da IA ganha uma rotina agendada e fala com o Firestore pela API REST, usando a conta de serviço | Zero no plano gratuito, nesse volume | Já existe; relógio confiável | Põe a chave da conta de serviço junto da chave da IA (mais coisa exposta se vazar) |
| C. Firebase Cloud Functions (agendadas) | Função agendada no próprio Firebase | Exige o plano Blaze (cartão). Cloud Scheduler: 3 tarefas grátis, depois cerca de US$ 0,10 por tarefa por mês. Leituras e escritas dentro do gratuito nesse volume | Código e regras no mesmo lugar | Liga cobrança no projeto |

## Volume estimado (por atleta e por prova com horário)
- **Cortes:** 2 por prova (7 dias e 24 horas).
- **Leituras por corte:** cerca de 1 da ficha do atleta + 1 da ficha de cadastro + até 20 documentos de treino dos últimos 52 dias.
- **Escritas por corte:** 1 documento congelado + 1 marca na fila.
- **Exemplo:** 30 atletas × 4 provas por mês ≈ 240 cortes por mês, o que dá menos de 6 mil leituras e 500 escritas por mês. O limite gratuito do Firestore é 50 mil leituras **por dia**.

## O que o Bruno precisa decidir
1. **A, B ou C.** A recomendação é A.
2. **Conta de serviço:** criar ou reutilizar com o menor privilégio possível (ler e escrever só em `kv`), e guardar a chave numa propriedade do script ou num segredo do Worker. Nunca no repositório nem no chat.
3. **Publicar as regras de `fila_prev_` e `cong_`,** que serão escritas no PR 4.
4. **A14, provas da equipe:** as provas da programação do técnico viram objetivo de previsão do atleta? Sugestão: só se o atleta **confirmar** a inscrição (botão "vou nadar") ou se o técnico inscrever explicitamente. Nunca por suposição. Deduplicar com as competições pessoais pela mesma prova e data.

## Riscos
- Relógio e fuso: a rotina usa o horário do servidor, em UTC, e o instante calculado com o fuso IANA da prova (PR 2).
- Falha da rotina: fica registrada como perdida por infraestrutura, sem emissão retroativa.
- Desligar: apagar o gatilho ou a rotina. O app continua funcionando como hoje.
