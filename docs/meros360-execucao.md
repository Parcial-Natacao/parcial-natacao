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

### Próximo
Item 3 (sessões e duplicatas), depois o PR do P0.
