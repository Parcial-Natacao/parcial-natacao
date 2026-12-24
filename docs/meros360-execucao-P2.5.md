# Meros360 — Execução do P2.5 (Assinatura de Sprint e especificidade)

Data: 25/12/2026.
Base: `Meros360-Claude-Code-P2.5.md`.
Branch: `relatorio-marca`, commit `0209a5c` (P2.5) e seguintes.
Ambiente: cópia de teste com o Firebase desligado, porta 8790, `await rodarTestes()`.

**Isto não é homologação independente.**

## Causa raiz (demonstrada)
O radar recebia a prova escolhida, mas três dos cinco eixos a ignoravam:

| Eixo | Antes | Efeito |
|---|---|---|
| Velocidade (`velocFingerprint`) | média dos melhores 20% de **todas** as provas-alvo, sem olhar a piscina | não mudava com a prova |
| Constância (`manutencaoCV`) | todas as distâncias, estilos e piscinas do período; desvio-padrão populacional; A1 e A3 juntos | não mudava com a prova |
| Especificidade (`especificidadeProva`) | nota de 0 a 100 com pesos sem base (65 + 35); só contava tomadas a 92% ou mais; somava distância vizinha; ignorava a piscina | número sem fundamento |
| Desenho | eixo sem dado ia ao centro (`score\|\|0`) | o polígono fechado parecia nota zero |

Não era cache: o `motorPerformance` é recalculado a cada desenho da tela, a partir de `provaEmFoco`.

## O que mudou (arquivo `index.html`)

**Chave da prova:** `chaveProvaCanon(d, e, pis)`. Cada repetição agora carrega:
- `pisDecl`: a piscina declarada no treino; sem declaração, null (antes era assumida SC25);
- `zona`: só a escrita na série (`zonaDeclarada`); mais de uma zona na série, null;
- `saida: 'parede'`.

**Velocidade:** `velocidadeProva` usa os melhores 20% das tomadas da prova (mesma distância, estilo e piscina), em % da velocidade do PB dessa piscina. O texto diz "tomadas saem da parede, o PB sai do bloco".

**Constância:** `constanciaProva` calcula o desvio-padrão **amostral** dividido pela média, em grupos homogêneos (mesma sessão e data, zona declarada), com no mínimo 3 tomadas. Sem zona declarada, vale o bloco até 8% do mais rápido, como antes. O texto diz quantas séries e tomadas entraram.

**Recuperação e Tendência:** continuam gerais, e o texto diz isso.

**Especificidade sai do radar** e vira o quadro `exposicaoProva` / `blocoExposicao`:
- janela de 28 dias, que é a que já existia (`ESPEC_JANELA_D`, versão `espec-v2`);
- **direta:** mesma distância, estilo e piscina;
- **relacionada:** mesmo estilo, com outra distância ou outra piscina, contadas à parte;
- **piscina não declarada:** linha separada;
- repetições, metros, sessões, dias, zonas declaradas e última exposição;
- **ritmo competitivo:** só com tempo individual, PB da mesma prova e piscina, e a mesma saída do PB. O corte de 92% é descrição operacional, não limiar fisiológico.
  - **No uso real ele fica indisponível**, porque as tomadas saem da parede e o PB sai do bloco. Isso segue o contrato do P2.5: "sem comparabilidade, indisponível".
- "sem registros" é diferente de "zero observado".

**Desenho:** o polígono só fecha com todos os eixos medidos. Com menos de 3 eixos, o cartão fica sem gráfico, mostra a tabela com o motivo e mantém o quadro de exposição.

**Termos:** "tomada de tempo" e "repetição cronometrada" no cartão, no lugar de "tiro".

**Demonstração:** os treinos fictícios passam a gravar a piscina, como o formulário real faz.

## Antes e depois (demonstração, atleta PRO fictício)

| Prova | Antes | Depois |
|---|---|---|
| 50m peito SC25 | mesmos Velocidade e Constância em qualquer prova | Velocidade 96 (3 de 14 tomadas), Constância 86 (2 séries, 14 tomadas), exposição direta 14 repetições / 700 m |
| 100m peito SC25 | iguais | Velocidade 89 (1 de 4), Constância 89 (1 série, 4 tomadas), exposição direta 4 / 400 m |
| 50m peito LC50 | iguais | sem gráfico (faltam dados nessa piscina); exposição relacionada 38 (24 por distância, 14 por piscina) |

## Série de referência (P25-04)
4×50 peito (39,60 A1; 36,34 A3; 41,49 A1; 36,22 A3), PB fictício de 30,00:
- média 38,4125 s; A1 40,545 s; A3 36,28 s; amplitude do A3 0,12 s;
- 4 repetições, 200 m, 1 sessão;
- velocidade relativa da média 78,10%, que é diferente da média das velocidades individuais;
- exposição direta para o 50 peito; relacionada para o 100 peito e para a piscina longa; nada para o livre;
- ritmo competitivo: zero (com o protocolo da série declarado igual ao do PB).

## Testes
- **P25-01 a P25-19:** automatizados, todos passando.
- **P25-20:** a regressão é a suíte inteira, com 609 casos passando no fim desta sessão.
- Testes antigos alterados:
  - "eixo sai do radar": a Especificidade não é mais eixo;
  - T17: resposta por atividade, do PR 5.
- Navegador: os PDFs de piscina e de águas abertas nos três níveis saíram sem valores inválidos (T88).

## Riscos e pendências
- **Tendência** continua geral (todas as provas). Uma tendência por prova fica como proposta separada.
- **Zona declarada** só é lida quando a série tem uma zona escrita (A1, A2 ou A3). Séries com zonas alternadas ficam como "zona não declarada".
- **Ritmo competitivo** fica indisponível no uso real enquanto treino e PB tiverem saídas diferentes. Mudar isso é decisão de produto.
- **Firebase e aparelho real:** não testados nesta etapa.

## Reversão
Reverter o commit `0209a5c`. Os campos `pisDecl`, `zona` e `saida` são só de memória: são recalculados a cada consolidação e não são gravados.
