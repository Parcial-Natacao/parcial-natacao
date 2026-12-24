/* ══ RELATÓRIO DE ÁGUAS ABERTAS (v2.26.0) ═══════════════════════════════════
   Extensão clássica, como inicio-e-grupos.js: funções globais, sem build, tudo
   é chamado em tempo de execução pelo index.html. O porquê de cada decisão —
   inclusive o que foi recusado da proposta original — está em AGUAS-ABERTAS.md.

   ⚠️ TRÊS REGRAS QUE ESTE ARQUIVO NÃO QUEBRA
   1. Só usa o que o app TEM: distância, duração e FC MÉDIA por atividade, ritmo
      por 100 m digitado, volume, RPE. Não existe FC por trecho, contagem de
      levantadas de cabeça nem ondulação — logo, nenhum indicador fala disso.
   2. Falta de dado é dita, com o caminho para resolver. Nunca vira zero.
   3. Nenhuma conversão de tabela entre piscina e mar. A diferença é MEDIDA nos
      nados do próprio atleta, ou não aparece. */
const AA_DIST={
  triathlon:[[750,'Sprint'],[1500,'Olímpico'],[1900,'Meio Ironman (70.3)'],[3800,'Ironman']],
  aguas:[[1000,'1 km'],[2500,'2,5 km'],[5000,'5 km'],[10000,'10 km']]};
const AA_EXP={
  iniciante:['Nunca fiz uma prova','estreante'],
  intermediario:['Já fiz algumas','intermediário'],
  experiente:['Várias, inclusive 5 ou 10 km','experiente']};
/* o que o app não tem como medir e o atleta confirma sozinho */
const AA_PRATICA=[
  ['mira','Levantar a cabeça e mirar a boia sem perder o ritmo'],
  ['grupo','Nadar perto de outras pessoas, com contato'],
  ['calma','Parar, boiar, recuperar o fôlego e pedir ajuda']];
/* Nados de treino em águas abertas com ritmo digitado. Preenchido por
   coletarEsforcos, junto de SESSOES e VOLDIA. */
let AATREINOS=[];
/* séries longas e nados contínuos dos treinos de Águas Abertas (sustentoDoTreino) */
let AASERIES=[], AACONT=[];

/* ── EXPERIÊNCIA ────────────────────────────────────────────────────────────
   Deduzida das provas de águas abertas registradas, como o Bruno pediu: é
   mais fácil e mais assertivo que perguntar. Nenhuma prova = estreante; uma
   de 5 km ou mais, ou cinco provas = experiente; o resto, intermediário. O
   atleta pode corrigir no objetivo — e a tela diz qual das duas vale. */
function aaExpDeduzida(pro){
  const l=(aaCfg(pro).provas||[]).filter(p=>p&&+p.dist>0);
  /* sem prova registrada nem declaração, a experiência é DESCONHECIDA, não
     "estreante" (auditoria P0, T23): quem nunca registrou pode ter dez provas */
  if(!l.length)return{exp:null,n:0,max:0};
  const max=Math.max(...l.map(p=>+p.dist));
  return{exp:(max>=5000||l.length>=5)?'experiente':'intermediario',n:l.length,max};
}
function aaExp(pro){
  const c=aaCfg(pro),d=aaExpDeduzida(pro);
  return(c.expManual&&AA_EXP[c.exp])?{...d,exp:c.exp,origem:'informada'}:{...d,origem:'deduzida'};
}
const aaAberta=t=>/open.?water|águas|aguas/i.test(String(t||''));
const aaCfg=pro=>(pro&&pro.aa)||{};
/* ⚠️ ROUPA DESCONHECIDA NÃO É "SEM NEOPRENE" (auditoria P0, T18). Só vale o
   que foi marcado; o resto fica fora das contas que separam com e sem. */
const aaRoupa=x=>{const r=x&&x.roupa; return r==='neo'?'neo':r==='pele'?'pele':null;};
const aaMediana=l=>{const a=l.filter(x=>x!=null&&isFinite(x)).sort((x,y)=>x-y);
  if(!a.length)return null; const m=a.length>>1; return a.length%2?a[m]:(a[m-1]+a[m])/2;};
const aaDias=d=>difDias(d,hoje());
const aaKm=m=>(m/1000).toFixed(m%1000&&m<10000?(m%100?2:1):(m%1000?1:0)).replace('.',',')+' km';
const aaNum=(x,c)=>x.toFixed(c==null?1:c).replace('.',',');
/* tempo sem centésimo: em 40 minutos de mar, centésimo é precisão inventada */
function aaTempo(ms){ if(ms==null)return'—';
  const s=Math.round(ms/1000),h=Math.floor(s/3600),m=Math.floor(s%3600/60),g=String(s%60).padStart(2,'0');
  return h?`${h}:${String(m).padStart(2,'0')}:${g}`:`${m}:${g}`; }
const aaRitmo=ms=>ms==null?'—':aaTempo(ms)+'/100 m';
/* entre 55 s e 5 min por 100 m: fora disso é GPS perdido ou distância errada */
const aaPlausivel=r=>r>=55000&&r<=300000;

/* ── OS NADOS ───────────────────────────────────────────────────────────────
   No mar o relógio é a fonte primária (TREINOS-E-RELOGIO.md, princípio 6). O
   ritmo digitado no treino entra só nos dias SEM atividade do relógio: os dois
   no mesmo dia são o mesmo nado visto duas vezes. */
/* ⚠️ SESSÕES: SEMELHANÇA NÃO JUNTA (revisão do P0, ponto A). Reimportar o
   mesmo identificador do relógio é duplicata certa. Duas atividades do relógio
   com identificadores diferentes são duas sessões. Treino escrito e nado do
   relógio no mesmo dia: o app não sabe se é a mesma sessão (o treino não tem
   hora), e distância e duração parecidas não autorizam juntar. Sem a resposta
   do atleta (`rec.concil`), os dois ficam guardados e o dia fica "a conferir";
   o provisório usa o do relógio, que é medido. "mesma" junta (vale o escrito
   para metros, com roupa e RPE manuais); "diferentes" conta as duas. */
function aaNados(pro){
  const out=[], chaves=new Set(), recDia={};
  for(const g of ((pro&&pro.garmin)||[]))if(g&&g.data)recDia[g.data]=g;
  for(const g of ((pro&&pro.garmin)||[]))for(const x0 of ((g&&g.ativs)||[])){
    const x=atividadeEfetiva(x0);
    if(!x||x.fora||!aaAberta(x.tipo)||!(x.dist>=200)||!(x.min>0))continue;
    const chave=x0.k||x0.id||null;
    if(chave){ if(chaves.has(chave))continue; chaves.add(chave); }   /* reimportação do mesmo nado */
    const ritmo=x.min*60000/(x.dist/100);
    out.push({data:g.data,dist:x.dist,maior:x.dist,min:x.min,ritmo,fc:x.fc||null,roupa:aaRoupa(x),
      fonte:'relógio',nome:x.nome||'',suspeito:!aaPlausivel(ritmo),chave,ini:x0.ini||null});
  }
  for(const t of (AATREINOS||[])){
    const n={...t,fc:null,roupa:aaRoupa(t),fonte:'treino',nome:'',suspeito:!aaPlausivel(t.ritmo)};
    const rel=out.filter(o=>o.fonte==='relógio'&&o.data===n.data);
    /* resposta por atividade (P2.4, A10); a do dia só vale sozinha com um nado */
    const rc=recDia[n.data], porK=(rc&&rc.concil&&rc.concil.porK)||{}, esc_=concilDoDia(rc);
    const mesmaO=rel.find(o=>porK[o.chave]==='mesma')||(rel.length===1&&esc_==='mesma'&&!porK[rel[0].chave]?rel[0]:null);
    if(mesmaO){ if(n.roupa)mesmaO.roupa=n.roupa; mesmaO.complemento='treino'; continue; }
    const todosDif=rel.every(o=>porK[o.chave]==='diferentes'||(!porK[o.chave]&&esc_==='diferentes'));
    if(rel.length&&!todosDif){ n.conferir=true; n.provisorioFora=true; rel.forEach(o=>o.conferir=true); }
    out.push(n);
  }
  /* espelho do técnico: a lista resumida que o app do atleta enviou, sem FC */
  for(const s of (aaCfg(pro).sess||[]))
    if(!out.some(o=>o.data===s.data&&o.dist===s.dist))
      out.push({...s,maior:s.maior||s.dist,fc:null,suspeito:!aaPlausivel(s.ritmo)});
  return out.sort((a,b)=>a.data.localeCompare(b.data));
}
const aaBons=(pro,dias,min)=>aaNados(pro).filter(n=>!n.suspeito&&!n.provisorioFora&&n.dist>=(min||0)&&aaDias(n.data)>=0&&aaDias(n.data)<dias);

/* ── RITMO CRÍTICO DE PISCINA ───────────────────────────────────────────────
   (400−200)/(t400−t200): dois tempos que o nadador consegue tirar sozinho.
   Tiros de treino dos últimos 90 dias primeiro; sem eles, as marcas — que não
   têm data, e a tela diz isso. As duas distâncias na MESMA piscina. */
function aaCritico(pro,esf){
  /* ⚠️ UMA CSS SÓ (auditoria P0, item 6): o relatório lê o MESMO resultado do
     cartão dos treinos e dos alvos (cssCache), em vez de escolher outro par
     com outra janela. Enquanto o cálculo não chega, pede e volta sem valor. */
  const id=(typeof _alvoId==='function')?_alvoId():null, c=id?cssCache(id):null;
  if(!c){ if(id)pedirCSS(id); return null; }
  const v=c.v; if(!v||v.tipo!=='par')return null;
  const[a,b]=v.usados;
  return{ritmo:v.pace,pis:v.pis,d1:a.dist,d2:b.dist,t400:b.tempo,
    fonte:(a.fonte==='prova'&&b.fonte==='prova')?'provas':'treino',data:a.data>b.data?a.data:b.data};
}
/* ── RITMO SEM PAREDE ───────────────────────────────────────────────────────
   Nadando contínuo, a cada 100 m há 4 impulsões na piscina de 25 e 2 na de 50.
   A diferença Δ entre as duas vale 2 impulsões; tirar as 4 custa 2Δ. (A
   proposta original somava 1,5Δ: contava 3 viradas de um 100 m ISOLADO e
   esquecia a impulsão com que cada 100 começa dentro de um nado longo.)
   Só com marcas do próprio atleta nas duas piscinas. */
function aaSemParede(pro){
  const p=(pro&&pro.pbs)||{};
  for(const d of [1500,800,400]){
    const c=p[d+' livre SC25'],l=p[d+' livre LC50']; if(!c||!l)continue;
    const r25=c/(d/100),r50=l/(d/100),delta=r50-r25;
    if(delta<=0||delta/r25>0.06)continue;     /* marcas de épocas diferentes */
    return{d,r25,r50,delta,ritmo:r25+2*delta};
  }
  return null;
}

/* ── PROJEÇÃO ───────────────────────────────────────────────────────────────
   Parte do que ele JÁ nadou no aberto e estica até a distância da prova. O
   quanto o ritmo cai com a distância não é conhecido para este atleta, então
   entra como intervalo (expoente 1,03 a 1,08) e ALARGA a faixa em vez de
   escolher um número. Margem extra: 3% vindo de prova, 5% vindo de treino.
   Limites heurísticos, declarados na tela.
   Nada é projetado de um nado menor que um terço da prova. */
function aaProjecao(pro){
  const cfg=aaCfg(pro), D=+cfg.dist; if(!D)return{motivo:'objetivo'};
  const rp=aaRoupa(cfg); if(!rp)return{motivo:'roupa'};   /* roupa da prova não informada: não mistura curvas */
  const serve=n=>aaRoupa(n)===rp&&n.maior>=D/3;
  const provas=(cfg.provas||[]).filter(p=>p.tempo&&p.dist&&aaDias(p.data)>=0&&aaDias(p.data)<365)
    .map(p=>({data:p.data,dist:p.dist,maior:p.dist,ritmo:p.tempo/(p.dist/100),roupa:p.roupa})).filter(serve);
  const treinos=aaBons(pro,120).filter(serve);
  const base=provas.length?provas:treinos, daProva=!!provas.length;
  if(!base.length)return{motivo:aaBons(pro,120).length||(cfg.provas||[]).length?'curto':'semnado'};
  const usa=base.sort((a,b)=>b.data.localeCompare(a.data)).slice(0,3), mg=daProva?.03:.05;
  const est=n=>{const t=n.ritmo*n.maior/100,k=D/n.maior,a=t*Math.pow(k,1.03),b=t*Math.pow(k,1.08);
    return{lo:Math.min(a,b)*(1-mg),hi:Math.max(a,b)*(1+mg),c:(a+b)/2};};
  const es=usa.map(est);
  /* ⚠️ EXTRAPOLAÇÃO IDENTIFICADA (auditoria P0, T21): base de 10 km para alvo de
     5 km (D/d = 0,5) inverte a ordem dos expoentes; os limites são ordenados
     depois da conta e o sentido da extrapolação viaja junto. */
  let low=Math.min(...es.map(e=>e.lo)), high=Math.max(...es.map(e=>e.hi)); if(low>high)[low,high]=[high,low];
  const maior=Math.max(...usa.map(n=>n.maior));
  return{low,high,central:aaMediana(es.map(e=>e.c)),
    n:usa.length,daProva,dist:D,maior,extrap:usa.some(n=>n.maior>D)?'para_menos':(maior<D?'para_mais':null)};
}
/* ── PISCINA → ABERTO ─────────────────────────────────────────────────────── */
function aaPerda(pro,esf){
  const c=aaCritico(pro,esf), n=aaBons(pro,120,800).filter(x=>x.roupa==='pele');
  if(!c||n.length<3)return{c,n:n.length,pct:null};
  const pct=l=>(aaMediana(l.map(x=>x.ritmo))/c.ritmo-1)*100;
  const h=Math.floor(n.length/2);
  return{c,n:n.length,ritmo:aaMediana(n.slice(-5).map(x=>x.ritmo)),pct:pct(n.slice(-5)),
    antes:n.length>=6?pct(n.slice(0,h)):null, depois:n.length>=6?pct(n.slice(-h)):null, nA:h, nD:h,
    semRoupa:aaBons(pro,120,800).filter(x=>!x.roupa).length};
}
/* ── METROS POR BATIMENTO ───────────────────────────────────────────────────
   Distância ÷ (minutos × FC média). Sobe quando se anda mais com o mesmo
   coração. É entre NADOS, porque só há FC média: queda dentro de um nado
   exigiria a série completa do relógio, que o app não recebe. */
function aaMpb(pro){
  const l=aaBons(pro,120,800).filter(n=>n.fc&&n.roupa==='pele').map(n=>({...n,mpb:n.dist/(n.min*n.fc)}));
  if(l.length<4)return{n:l.length,l};
  const k=Math.floor(l.length/2),a=aaMediana(l.slice(0,k).map(x=>x.mpb)),b=aaMediana(l.slice(-k).map(x=>x.mpb));
  return{n:l.length,l,antes:a,depois:b,pct:(b/a-1)*100};
}
/* ── VOLUME ─────────────────────────────────────────────────────────────────
   Metragem do dia pela precedência que já existe. Treino escrito e nado aberto
   no mesmo dia NÃO se somam (podem ser o mesmo nado): vale o maior. */
function aaVolume(pro){
  const ow={}; for(const n of aaBons(pro,120))if(n.fonte!=='treino')ow[n.data]=(ow[n.data]||0)+n.dist;
  const dias=new Set([...diasDaProntidao(pro&&pro.garmin),...Object.keys(ow)]), dia={}, conferir=new Set();
  for(const d of dias){ const m=metragemDoDia(d,((pro&&pro.garmin)||[]).find(g=>g&&g.data===d)||null);
    /* dia com treino escrito: a regra geral (metragemDoDia) já concilia o
       escrito com o relógio, e marca conflito sem a resposta do atleta. Dia só
       com relógio: o total do relógio já inclui o aberto, vale o maior. */
    let v;
    if(m&&m.fonte==='treino'){ v=m.cent*100; if(m.conflito)conferir.add(d); }
    else v=Math.max(m?m.cent*100:0,ow[d]||0);
    if(v>0)dia[d]=v; }
  const sem=[]; for(let s=7;s>=0;s--)sem.push({s,m:0,ow:0,dias:0});
  let maiorDia=0;
  for(const d in dia){ const k=aaDias(d); if(k<0)continue;
    if(k<120)maiorDia=Math.max(maiorDia,dia[d]);
    const w=sem[7-Math.floor(k/7)]; if(w){w.m+=dia[d];w.ow+=Math.min(ow[d]||0,dia[d]);w.dias++;} }
  const nados=aaBons(pro,120);
  return{sem,media4:sem.slice(-4).reduce((t,w)=>t+w.m,0)/4,ow4:sem.slice(-4).reduce((t,w)=>t+w.ow,0)/4,
    maiorDia,maiorOw:nados.length?Math.max(...nados.map(n=>n.maior)):0,diasSem:sem.slice(-4).map(w=>w.dias),
    diasConferir:[...conferir].sort()};
}
/* ── TEMPO POR MODALIDADE (28 dias) ─────────────────────────────────────────
   Atividade adotada já virou sessão: conta a sessão. Na natação do mesmo dia,
   treino com duração e atividade do relógio são o mesmo nado: vale o maior. */
function aaModalidades(pro){
  const M={nat:0,bike:0,cor:0,out:0}, nat={}, ok=d=>aaDias(d)>=0&&aaDias(d)<28;
  const qual=t=>/nata|swim/i.test(t)?'nat':/bici|bike|cicl|cycl|pedal/i.test(t)?'bike':/corrid|run/i.test(t)?'cor':'out';
  for(const s of (SESSOES||[]))if(s.dur&&ok(s.data))(nat[s.data]=nat[s.data]||[0,0])[0]+=s.dur;
  for(const g of ((pro&&pro.garmin)||[]))if(g&&ok(g.data))for(const x0 of (g.ativs||[])){
    const x=atividadeEfetiva(x0); if(!x||x.fora||!x.min||ativAdotada(x.k))continue;
    const q=ehNado(x.tipo)||aaAberta(x.tipo)?'nat':qual(x.tipo||'');
    if(q==='nat')(nat[g.data]=nat[g.data]||[0,0])[1]+=x.min; else M[q]+=x.min; }
  for(const d in nat)M.nat+=Math.max(...nat[d]);
  for(const s of ((pro&&pro.seco)||[]))if(s&&s.dur&&ok(s.data))M[qual(s.tipo||'')]+=s.dur;
  const tot=M.nat+M.bike+M.cor+M.out;
  return tot?{...M,tot}:null;
}
/* ── PRIMEIRA PROVA ─────────────────────────────────────────────────────────
   Critérios de ORGANIZAÇÃO do treino, não liberação médica nem técnica. */
/* o maior nado sem parar: nado por tempo, contínuo de piscina, ou no aberto */
function aaMaiorContinuo(pro,dias){
  dias=dias||90;
  /* só conta o que tem EVIDÊNCIA de continuidade: série marcada como contínua
     / sem parar. Nado do relógio ou nado anotado no aberto pode ter pausas que
     o app não vê, então não concede o marco (auditoria P0, T23). */
  const l=(AACONT||[]).filter(c=>c.continuo&&aaDias(c.data)>=0&&aaDias(c.data)<dias).map(c=>c.dist);
  return l.length?Math.max(...l):0;
}
function aaSustentado(){
  const l=(AASERIES||[]).filter(x=>aaDias(x.data)>=0&&aaDias(x.data)<90&&isFinite(x.queda)).sort((a,b)=>a.data.localeCompare(b.data));
  if(!l.length)return null;
  const h=l.length>=6?Math.floor(l.length/2):0;
  return{n:l.length,mediana:aaMediana(l.map(x=>x.queda)),lista:l.slice(-6).reverse(),
    antes:h?aaMediana(l.slice(0,h).map(x=>x.queda)):null,depois:h?aaMediana(l.slice(h).map(x=>x.queda)):null};
}
function aaCardSustentado(pro){
  const x=aaSustentado();
  if(!x)return`<div class="card" data-dom="perf"><div class="eyebrow">ritmo até o fim</div><div class="small">Ainda não há série longa com tempos em treino de Águas Abertas. Entram as séries de 3 ou mais repetições de 200 m ou mais (ex.: <b>4x400 livre</b>) e os nados por tempo repetidos (ex.: <b>2x15 min</b>), com os tempos ou metros anotados.</div></div>`;
  return`<div class="card" data-dom="perf"><div class="eyebrow">ritmo até o fim${info('Ritmo até o fim',
      'Quanto a última repetição saiu mais lenta que a primeira, nas séries longas e nos nados por tempo dos treinos de Águas Abertas. É o que, numa prova, aparece como o ritmo caindo no fim.'
      +'<br><br>Pausa, saída e o que o técnico pediu na série mudam esse número. Por isso o app compara você com você mesmo, sem nota de bom ou ruim.')}</div>
    <div class="t" style="font-size:26px;margin:4px 0">${x.mediana>=0?'+':''}${aaNum(x.mediana)}%</div>
    <div class="xs muted">mediana de ${x.n} série(s) nos últimos 90 dias · da primeira para a última repetição</div>
    ${x.antes!=null?`<div class="note ${x.depois<=x.antes-1?'ok':x.depois>=x.antes+1?'warn':''}" style="margin-top:10px">${Math.abs(x.depois-x.antes)<1?'Estável no período.':x.depois<x.antes?`Melhorando: a queda passou de ${aaNum(x.antes)}% para ${aaNum(x.depois)}%.`:`Piorando: a queda passou de ${aaNum(x.antes)}% para ${aaNum(x.depois)}%.`}</div>`:''}
    <table style="margin-top:8px;width:100%"><thead><tr><th>data</th><th>série</th><th class="n">queda</th></tr></thead><tbody>
    ${x.lista.map(s=>`<tr><td>${brCurta(s.data)}</td><td>${esc(s.rotulo)}</td><td class="n">${s.queda>=0?'+':''}${aaNum(s.queda)}%</td></tr>`).join('')}</tbody></table></div>`;
}
function aaMarcos(pro){
  const cfg=aaCfg(pro),D=+cfg.dist||0,v=aaVolume(pro),n=aaBons(pro,90),neo=aaRoupa(cfg)==='neo';
  const l=[{t:'Nadar 3 vezes em águas abertas',ok:n.length>=3,v:`${Math.min(n.length,3)} de 3 nos últimos 90 dias`},
    {t:'Nadar pelo menos 2 dias por semana, 4 semanas seguidas',ok:v.diasSem.every(d=>d>=2),
      v:`${v.diasSem.filter(d=>d>=2).length} de 4 semanas`}];
  if(D){ l.push({t:`Somar ${aaKm(D)} num dia de treino`,ok:v.maiorDia>=D,v:v.maiorDia?`maior dia: ${aaKm(v.maiorDia)}`:'sem metragem registrada'});
    { const mc=aaMaiorContinuo(pro,90); l.push({t:`Nadar ${aaKm(D)} sem parar`,ok:mc>=D,v:mc?`maior nado contínuo confirmado: ${aaKm(mc)}`:'nenhum nado marcado como contínuo (ex.: 1x800 contínuo, 1x 35\' sem parar)'}); }
    l.push({t:`Nadar ${aaKm(D)} em águas abertas`,ok:v.maiorOw>=D,v:v.maiorOw?`maior nado: ${aaKm(v.maiorOw)}`:'nenhum nado registrado'}); }
  if(neo){const q=n.filter(x=>x.roupa==='neo').length; l.push({t:'Testar o neoprene antes da prova',ok:q>0,v:q?`${q} nado(s)`:'marque o neoprene na atividade'});}
  const pr=cfg.pratica||{};
  return{auto:l,pratica:AA_PRATICA.map(([k,t])=>({k,t,ok:!!pr[k]}))};
}
/* ── NEOPRENE ───────────────────────────────────────────────────────────────
   World Triathlon, regra 4.2 (faixa etária): proibido a partir de 22 °C até
   1.500 m e de 24,6 °C acima disso; aos 60+ vale 24,6 em qualquer distância;
   obrigatório até 15,9 °C. Conferido em 22/12/2026. */
function aaNeopreneTri(dist,idade){ return{proibido:(dist>1500||idade>=60)?24.6:22,obrigatorio:15.9}; }

/* ══ TELA ══════════════════════════════════════════════════════════════════ */
function aaAlvoU(){ return S.laudoAtleta?((S.elenco||[]).find(a=>a.id===S.laudoAtleta)||null):S.u; }
/* ⚠️ QUEM DECIDE O RELATÓRIO É A MARCAÇÃO DO TÉCNICO. Se a maior parte dos
   treinos que o atleta recebeu nos últimos 60 dias foi lançada como Águas
   Abertas (nível ou tipo), o relatório abre em águas abertas; Master e
   Condicionamento abrem o relatório de piscina de sempre. Sem treino recebido
   no período, vale o cadastro do atleta. O seletor no topo continua valendo. */
function relVistaPelosTreinos(id){
  const ts=(S.tridx||[]).filter(t=>(t.para||[]).includes(id)&&aaDias(t.data)>=0&&aaDias(t.data)<60);
  if(!ts.length)return null;
  const aa=ts.filter(t=>t.nivel==='Águas Abertas'||t.piscina==='AA').length;
  return aa*2>ts.length?'aa':'piscina';
}
function relVista(){
  const id=_alvoId();
  if(S.relVista&&S.relVista.id===id)return S.relVista.v;
  const pt=relVistaPelosTreinos(id); if(pt)return pt;
  const u=aaAlvoU(); return u&&u.tipo==='aguas'?'aa':'piscina';
}
function trocarRelVista(v){ S.relVista={id:_alvoId(),v}; render(); }
function relSeletor(){
  const v=relVista(), b=(k,t)=>`<button class="${v===k?'on':''}" aria-pressed="${v===k}" onclick="trocarRelVista('${k}')">${t}</button>`;
  return`<div class="opt noprint" style="margin:12px 0 0">${b('piscina','Piscina')}${b('aa','Águas abertas')}</div>`;
}
const aaVazio=t=>`<div class="card"><div class="small muted">${t}</div></div>`;
const aaKpi=(v,l,mini)=>`<div class="kpi"><div class="v${mini?' mini':''}">${v}</div><div class="l">${l}</div></div>`;
const AA_COMO='Os nados chegam sozinhos do relógio. Sem relógio, crie o treino com o tipo <b>Águas abertas</b>, marque como feito e lance o ritmo por 100 m.';
function aaNomeObjetivo(cfg){
  if(!cfg.dist)return null;
  const l=(AA_DIST[cfg.mod]||[]).find(x=>x[0]===+cfg.dist);
  return cfg.mod==='triathlon'?`Triathlon${l?' · '+l[1]:''} · ${aaKm(cfg.dist)} de natação`:`Prova de ${aaKm(cfg.dist)} em águas abertas`;
}
function aaCabecalho(pro){
  const cfg=aaCfg(pro),u=aaAlvoU(),idade=u?anos(u):null,n=aaBons(pro,120),sus=aaNados(pro).filter(x=>x.suspeito).length;
  const k=cfg.data?-aaDias(cfg.data):null, li=(r,v)=>`<tr><td class="rot">${r}</td><td><b>${v}</b></td></tr>`;
  return`<div class="doc-cap"><div class="doc-logo"><img src="./icone-m360-512.png" alt="${APP_NOME}" width="512" height="512">
      <div><b>${APP_NOME}</b><span>Swim Performance &amp; Analytics</span></div></div>
    <h1>Relatório de águas abertas</h1>
    <div class="doc-sub">Emitido em ${brData(hoje())} · performance e treinos dos últimos 120 dias</div>
    <table class="doc-ident"><tbody>
      ${li('Atleta',esc(nomeLaudo())+(idade>0?` (${idade} anos)`:''))}
      ${S.u.equipeNome?li('Equipe',esc(S.u.equipeNome)):''}
      ${li('Objetivo',aaNomeObjetivo(cfg)||'<span style="font-weight:400">não definido</span>')}
      ${cfg.data?li('Data da prova',`${cfg.nome?esc(cfg.nome)+' · ':''}${brData(cfg.data)}${k>0?` · faltam ${k} dia(s)`:k===0?' · é hoje':' · já passou'}`):''}
      ${(e=>li('Experiência',e.exp?AA_EXP[e.exp][1]+`<span style="font-weight:400"> · ${e.origem==='informada'?'informada pelo atleta':`deduzida de ${e.n} prova(s) registrada(s)`}</span>`
        :'<span style="font-weight:400">não informada · registre suas provas ou informe no objetivo</span>'))(aaExp(pro))}
      ${li('Base de dados',`${n.length} nado(s) em águas abertas · ${(cfg.provas||[]).length} prova(s)`)}
    </tbody></table>
    ${sus?`<div class="note warn" style="margin-top:10px">${sus} nado(s) com ritmo implausível ficaram fora das contas. Costuma ser GPS perdido: corrija a distância em Treinos, no dia do nado.</div>`:''}
    ${S.laudoAtleta?'':`<button class="${cfg.dist?'ghost':'primary'} full noprint" style="margin-top:12px" onclick="abrirAaObjetivo()">${cfg.dist?'Mudar objetivo':'Definir meu objetivo'}</button>`}</div>`;
}
function aaSintese(pro){
  const cfg=aaCfg(pro),p=aaProjecao(pro),v=aaVolume(pro),D=+cfg.dist||0;
  let tit,txt; const mc=aaMarcos(pro), falta=mc.auto.filter(m=>!m.ok);
  if(!D){tit='Comece pelo objetivo';txt='Com a distância da prova, o relatório compara o seu treino com o que ela pede.';}
  else if(aaExp(pro).exp==='iniciante'){
    tit=falta.length?`${mc.auto.length-falta.length} de ${mc.auto.length} etapas da primeira prova`:'Etapas de treino completas';
    txt=falta.length?`Próxima etapa: ${falta[0].t.charAt(0).toLowerCase()+falta[0].t.slice(1)} (${falta[0].v}).`:'Os treinos registrados cobrem a distância da prova. Combine os últimos ajustes com o técnico.';}
  else if(v.maiorOw){tit=`Maior nado: ${Math.round(v.maiorOw/D*100)}% da prova`;
    txt=`Você nadou até ${aaKm(v.maiorOw)} em águas abertas nos últimos 120 dias, para uma prova de ${aaKm(D)}.`;}
  else{tit='Falta nado em águas abertas';txt='Nenhum nado em águas abertas registrado nos últimos 120 dias. Sem ele não há projeção nem comparação com a piscina.';}
  return`<div class="card report-lead"><div><h2 style="margin:0 0 8px">${tit}</h2><p style="margin:0">${txt}</p></div></div>
  <div class="grid3" style="margin-top:10px">
    ${POLITICA_REL.projecaoNumerica?aaKpi(p.low?`${aaTempo(p.low)}–${aaTempo(p.high)}`:'—',D?`projeção ${aaKm(D)}`:'projeção',!!p.low)
      :aaKpi(D?aaKm(D):'—','distância da prova')}
    ${aaKpi(v.maiorOw?aaKm(v.maiorOw):'—','maior nado aberto')}
    ${aaKpi(v.media4?aaKm(Math.round(v.media4/100)*100):'—','por semana (4 sem.)')}</div>`;
}
function aaCardMarcos(pro){
  const m=aaMarcos(pro),eu=!S.laudoAtleta;
  const li=(ok,t,v)=>`<div class="row" style="padding:9px 0;border-top:1px solid var(--line);align-items:baseline;gap:9px">
    <b style="color:${ok?'var(--ok)':'var(--ink-3)'}" aria-label="${ok?'feito':'falta'}">${ok?'✓':'○'}</b>
    <span class="grow small">${t}${v?`<span class="xs muted" style="display:block">${v}</span>`:''}</span></div>`;
  return`<div class="card" data-dom="prova"><div class="eyebrow">pelos seus treinos${info('Etapas da primeira prova',
      'O app marca estas etapas sozinho, pelo que está registrado. São uma forma de <b>organizar o treino</b>. Não são liberação médica nem garantia de completar a prova: isso é conversa com o técnico e com o seu médico.')}</div>
    ${m.auto.map(x=>li(x.ok,x.t,x.v)).join('')}
    <div class="eyebrow" style="margin-top:14px">na prática</div>
    ${m.pratica.map(x=>eu?`<label class="row lbl-texto" style="padding:9px 0;border-top:1px solid var(--line);gap:9px;cursor:pointer">
      <input type="checkbox" style="width:20px;height:20px;flex:none" ${x.ok?'checked':''} onchange="marcarAaPratica('${x.k}',this.checked)"><span class="small">${x.t}</span></label>`:li(x.ok,x.t)).join('')}
    <div class="note warn" style="margin-top:12px"><b>Nunca nade sozinho em águas abertas.</b> Use boia de sinalização, vá com quem conhece o local e faça uma avaliação médica antes da primeira prova.</div></div>`;
}
function aaCardRitmo(pro){
  const cfg=aaCfg(pro),p=aaProjecao(pro),D=+cfg.dist||0,neo=aaRoupa(cfg)==='neo'; let h='';
  if(p.low&&!POLITICA_REL.projecaoNumerica)h=`<div class="small">${MOTIVO_SEM_PROJ}</div><div class="xs muted" style="margin-top:6px">Base que ela usaria: ${p.n} ${p.daProva?'prova(s) sua(s)':'nado(s) de treino'} de pelo menos ${aaKm(Math.ceil(D/300)*100)}.</div>`;
  else if(p.low)h=`<div class="t" style="font-size:26px;margin:4px 0">${aaTempo(p.low)} a ${aaTempo(p.high)}</div>
    <div class="small">${aaKm(D)} · ritmo entre ${aaTempo(p.low/(D/100))} e ${aaRitmo(p.high/(D/100))}</div>
    <div class="xs muted" style="margin-top:6px">Calculada de ${p.n} ${p.daProva?'prova(s) sua(s)':'nado(s) de treino'} ${neo?'com':'sem'} neoprene.${p.daProva?'':' Treino costuma sair mais lento que prova.'}${info('Projeção em águas abertas',
      `Parte do que você já nadou no aberto e estica até a distância da prova. Usa os três nados mais recentes que tenham pelo menos um terço dela; se houver prova sua no último ano, só as provas contam.`
      +`<br><br>A faixa junta a diferença entre esses nados, o quanto o ritmo pode cair com a distância e uma margem de ${p.daProva?3:5}%. Esses limites são <b>heurísticos</b>: ainda não foram conferidos contra resultados reais.`
      +`<br><br>Correnteza, onda, temperatura e percurso fora da medida não entram na conta.`)}</div>`;
  else{
    const m={objetivo:'Defina a distância da prova para ver a projeção.',
      roupa:'Informe no objetivo se a prova é com ou sem neoprene: o app não mistura nados com e sem.',
      semnado:'Sem nado em águas abertas nos últimos 120 dias, o app não projeta tempo de prova. '+AA_COMO,
      curto:`Nenhum nado ${neo?'com':'sem'} neoprene chegou a um terço da prova (${aaKm(Math.ceil(D/300)*100)}). Projetar de um nado menor seria chute.`}[p.motivo];
    h=`<div class="small">${m}</div>`;
  }
  const c=aaCritico(pro,ESF), n=aaBons(pro,120).slice(-8);
  { const cp=(AACONT||[]).filter(x=>!x.aberto&&x.min>=20&&aaDias(x.data)>=0&&aaDias(x.data)<90&&aaPlausivel(x.ritmo)).sort((a,b)=>a.ritmo-b.ritmo)[0];
    if((!p.low||!POLITICA_REL.projecaoNumerica)&&D&&cp)h+=`<div class="note" style="margin-top:10px">Referência de piscina, nado contínuo: no seu nado de ${Math.round(cp.min)} min (${aaRitmo(cp.ritmo)}, ${brCurta(cp.data)}), ${aaKm(D)} sairiam em <b>${aaTempo(D/100*cp.ritmo)}</b> <b>na piscina</b>. No aberto, sem parede e com navegação, espere mais.</div>`; }
  if((!p.low||!POLITICA_REL.projecaoNumerica)&&D&&c)h+=`<div class="note" style="margin-top:10px">Referência de piscina: no seu ritmo crítico, ${aaKm(D)} sairiam em <b>${aaTempo(D/100*c.ritmo)}</b>. No aberto, espere mais que isso. O quanto a mais depende de você, e só os seus nados vão mostrar.</div>`;
  return`<div class="card" data-dom="prova"><div class="eyebrow">projeção para a prova</div>${h}</div>
  ${n.length?`<div class="card" data-dom="perf"><div class="eyebrow">últimos nados em águas abertas</div>
    <table style="margin-top:6px;width:100%"><thead><tr><th>data</th><th class="n">distância</th><th class="n">tempo</th><th class="n">ritmo /100 m</th></tr></thead><tbody>
    ${[...n].reverse().map(x=>`<tr><td>${brCurta(x.data)}${x.nome?` <span class="xs muted">${esc(x.nome)}</span>`:''}${x.roupa==='neo'?' <span class="xs muted">neoprene</span>':x.roupa?'':' <span class="xs muted">roupa não informada</span>'}</td><td class="n">${aaKm(x.dist)}</td><td class="n">${aaTempo(x.min*60000)}</td><td class="n"><b>${aaTempo(x.ritmo)}</b></td></tr>`).join('')}</tbody></table></div>`:''}`;
}
function aaCardPerda(pro){
  const x=aaPerda(pro,ESF),c=x.c,sp=aaSemParede(pro);
  let h=c?`<div class="small">Ritmo crítico (CSS) na piscina de ${c.pis==='LC50'?50:25} m: <b>${aaRitmo(c.ritmo)}</b><span class="xs muted" style="display:block">dos seus ${c.d1} e ${c.d2} livre fortes (${c.fonte}), até ${brData(c.data)}</span></div>`
      :`<div class="small">Falta a CSS: nade um <b>200 e um 400 livre fortes</b>, na mesma piscina e na mesma quinzena, e lance os tempos no treino.</div>`;
  if(x.pct!=null){
    h+=`<div class="small" style="margin-top:10px">Ritmo no aberto (mediana dos últimos ${Math.min(x.n,5)} nados): <b>${aaRitmo(x.ritmo)}</b></div>
      <div class="t" style="font-size:24px;margin:8px 0 2px">${x.pct>=0?'+':''}${aaNum(x.pct)}%</div>
      <div class="xs muted">diferença de ritmo para a CSS de piscina: ${x.pct>=0?'mais lento':'mais rápido'} no aberto${x.antes!=null?` · grupos de ${x.nA} e ${x.nD} nados`:''}</div>`;
    if(x.antes!=null){const d=x.depois-x.antes;
      h+=`<div class="note ${d<=-1.5?'ok':d>=1.5?'warn':''}" style="margin-top:10px">${Math.abs(d)<1.5?'A diferença está estável nos últimos 120 dias.'
        :d<0?`A diferença diminuiu ${aaNum(-d)} pontos nos últimos 120 dias: você está levando mais do ritmo da piscina para o aberto.`
        :`A diferença aumentou ${aaNum(d)} pontos nos últimos 120 dias. Pode ser nado mais leve, condição do mar ou navegação: vale conferir com o técnico.`}</div>`;}
  }else if(c)h+=`<div class="small muted" style="margin-top:8px">Para comparar faltam nados de 800 m ou mais em águas abertas, marcados como sem neoprene: ${x.n} de 3 nos últimos 120 dias.</div>`;
  if(x.semRoupa)h+=`<div class="xs muted" style="margin-top:6px">${x.semRoupa} nado(s) sem a roupa informada ficaram fora. Marque com ou sem neoprene na atividade.</div>`;
  if(sp&&false)h+=`<div class="sep"></div><div class="small">Ritmo estimado sem paredes: <b>${aaRitmo(sp.ritmo)}</b><span class="xs muted" style="display:block">pelas suas marcas de ${sp.d} livre nas piscinas de 25 e 50 m (${aaTempo(sp.r25)} e ${aaTempo(sp.r50)} por 100 m)</span></div>`;
  return`<div class="card" data-dom="perf"><div class="eyebrow">da piscina para o aberto${info('Da piscina para o aberto',
    `O <b>ritmo crítico</b> é o ritmo que você tende a sustentar por muito tempo na piscina, calculado dos seus 200 e 400 livre.`
    +`<br><br>A diferença para o aberto mistura a falta de paredes, a navegação, a água, o erro do GPS e o fato de treino ser mais leve que teste. Por isso <b>o valor sozinho não é nota</b>: olhe se ele diminui com o tempo.`
    +`<br><br>O <b>ritmo sem paredes</b> usa as suas marcas nas duas piscinas. Em nado contínuo são 4 impulsões por 100 m na de 25 e 2 na de 50; o app desconta as 4. Só vale se as duas marcas forem da mesma época.`)}</div>${h}</div>`;
}
function aaBarras(sem){
  const mx=Math.max(...sem.map(w=>w.m)); if(!mx)return'';
  const W=600,H=170,P=24,bw=(W-2*P)/8,y=m=>m/mx*(H-58);
  return`<svg class="chart" role="img" aria-label="Volume por semana, da mais antiga para a atual: ${sem.map(w=>aaKm(w.m)).join(', ')}" viewBox="0 0 ${W} ${H}">
    ${sem.map((w,i)=>{const x=P+i*bw,h=y(w.m),o=y(w.ow),cx=(x+bw/2).toFixed(1);return`
      <rect x="${(x+bw*.16).toFixed(1)}" y="${(H-28-h).toFixed(1)}" width="${(bw*.68).toFixed(1)}" height="${h.toFixed(1)}" fill="var(--water)" opacity=".35" rx="4"/>
      <rect x="${(x+bw*.16).toFixed(1)}" y="${(H-28-o).toFixed(1)}" width="${(bw*.68).toFixed(1)}" height="${o.toFixed(1)}" fill="var(--water)" rx="4"/>
      ${w.m?`<text x="${cx}" y="${(H-33-h).toFixed(1)}" font-size="13" fill="var(--ink)" text-anchor="middle">${aaNum(w.m/1000)}</text>`:''}
      <text x="${cx}" y="${H-10}" font-size="12" fill="var(--ink-2)" text-anchor="middle">${w.s?'−'+w.s:'atual'}</text>`;}).join('')}
    <line x1="${P}" y1="${H-28}" x2="${W-P}" y2="${H-28}" stroke="var(--line-forte)"/></svg>`;
}
function aaCardVolume(pro){
  const v=aaVolume(pro),D=+aaCfg(pro).dist||0;
  if(!v.media4&&!v.maiorDia)return aaVazio('Nenhuma metragem registrada nos últimos 120 dias. Marque os treinos como feitos. '+AA_COMO);
  const li=(a,b)=>`<tr><td>${a}</td><td class="n"><b>${b}</b></td></tr>`, pc=m=>D&&m?` <span class="xs muted">${Math.round(m/D*100)}% da prova</span>`:'';
  return`<div class="card" data-dom="carga"><div class="eyebrow">quilômetros por semana</div>${aaBarras(v.sem)}
    <div class="xs muted">Barra clara: total nadado. Parte escura: em águas abertas. Semanas de 7 dias contadas a partir de hoje.</div>
    <table style="margin-top:10px;width:100%"><tbody>
      ${li('Média das últimas 4 semanas',aaKm(Math.round(v.media4/100)*100)+pc(v.media4))}
      ${li('Em águas abertas, por semana',v.ow4?aaKm(Math.round(v.ow4/100)*100):'—')}
      ${li('Maior nado em águas abertas',v.maiorOw?aaKm(v.maiorOw)+pc(v.maiorOw):'—')}
      ${li('Maior dia de natação',v.maiorDia?aaKm(v.maiorDia)+pc(v.maiorDia):'—')}</tbody></table></div>`;
}
function aaCardMpb(pro){
  if(S.laudoAtleta&&!(pro.garmin||[]).length)return aaVazio('A frequência cardíaca é privada do atleta e não aparece para o técnico.');
  const x=aaMpb(pro);
  if(x.pct==null)return aaVazio(`Para acompanhar os metros por batimento são precisos 4 nados de 800 m ou mais, sem neoprene e com frequência cardíaca. Há ${x.n}.`);
  return`<div class="card" data-dom="perf"><div class="eyebrow">metros por batimento${info('Metros por batimento',
      `Distância dividida pelos batimentos do nado (minutos × FC média). Sobe quando você anda mais com o mesmo esforço do coração.`
      +`<br><br>O sensor de pulso erra mais dentro da água, e calor, correnteza e intensidade mudam o número. Compare tendências, nunca dois nados isolados.`)}</div>
    <div class="t" style="font-size:24px;margin:4px 0 2px">${x.pct>=0?'+':''}${aaNum(x.pct)}%</div>
    <div class="small">de ${aaNum(x.antes,2)} para ${aaNum(x.depois,2)} m por batimento, comparando a primeira e a segunda metade dos ${x.n} nados dos últimos 120 dias</div>
    <div class="note ${x.pct>=3?'ok':''}" style="margin-top:10px">${x.pct>=3?'Você está andando mais com o mesmo coração.':x.pct<=-3?'Você está andando menos por batimento. Calor, mar mexido e cansaço também causam isso.':'Sem mudança relevante no período.'}</div></div>`;
}
function aaCardModalidades(pro){
  const m=aaModalidades(pro); if(!m)return'';
  const h=x=>{const t=Math.round(x);return`${Math.floor(t/60)}h${String(t%60).padStart(2,'0')}`};
  return`<div class="card" data-dom="carga"><div class="eyebrow">tempo por modalidade · 28 dias</div>
    <table style="margin-top:6px;width:100%"><tbody>${[['Natação',m.nat],['Bicicleta',m.bike],['Corrida',m.cor],['Força e outros',m.out]].filter(x=>x[1]>0)
      .map(x=>`<tr><td>${x[0]}</td><td class="n"><b>${h(x[1])}</b></td><td class="n">${Math.round(x[1]/m.tot*100)}%</td></tr>`).join('')}</tbody></table>
    <div class="xs muted" style="margin-top:6px">Só entra sessão com duração registrada.</div></div>`;
}
/* ⚠️ NEOPRENE POR ORGANIZAÇÃO, CATEGORIA E EDIÇÃO (auditoria P0, T22). A tabela
   abaixo é a da World Triathlon (regra 4.2), conferida para 2026. Elite e faixa
   etária têm limites diferentes; outra organização, outra edição ou dado que
   falta → "Confirmar com a organização". O plano do app não define categoria. */
const AA_NEO_EDICAO=2026;
function aaRegraNeoprene(cfg,idade){
  const D=+cfg.dist||0, ano=cfg.data?+String(cfg.data).slice(0,4):null;
  if(cfg.mod!=='triathlon'||cfg.ent!=='wt'||!cfg.cat)return{confirmar:true};
  if(ano&&ano!==AA_NEO_EDICAO)return{confirmar:true,edicao:true};
  if(cfg.cat==='elite'){ if(D>1500)return{confirmar:true}; return{proibido:20,obrigatorio:null,cat:'elite'}; }
  const r=aaNeopreneTri(D,idade); return{proibido:r.proibido,obrigatorio:r.obrigatorio,cat:'faixa etária'};
}
function aaNeoprenePara(regra,temp){
  if(regra.confirmar||!Number.isFinite(temp))return null;
  if(temp>=regra.proibido)return'proibido';
  if(regra.obrigatorio!=null&&temp<=regra.obrigatorio)return'obrigatório';
  return regra.obrigatorio==null&&regra.cat==='elite'?'permitido (obrigatoriedade: confirmar)':'permitido';
}
function aaCardNeoprene(pro){
  const cfg=aaCfg(pro); if(!cfg.dist)return'';
  const u=aaAlvoU(),r=aaRegraNeoprene(cfg,u?anos(u):0),g=x=>aaNum(x,x%1?1:0)+' °C', temp=cfg.temp!=null&&cfg.temp!==''?+cfg.temp:null;
  const dec=aaNeoprenePara(r,temp);
  return`<div class="card" data-dom="prova"><div class="eyebrow">neoprene na prova</div>
    ${r.confirmar?`<div class="small"><b>Confirmar com a organização.</b> ${r.edicao?`A tabela do app é a da edição ${AA_NEO_EDICAO}; a sua prova é de outra edição.`
        :cfg.mod!=='triathlon'?'Em maratonas aquáticas a permissão depende da temperatura da água e do regulamento da prova.'
        :'Informe no objetivo a organização (World Triathlon) e a categoria (faixa etária ou elite) para ver a regra.'}</div>`
      :`<div class="small">World Triathlon, ${r.cat}, ${aaKm(cfg.dist)} (edição ${AA_NEO_EDICAO}): <b>proibido a partir de ${g(r.proibido)}</b>${r.obrigatorio!=null?` e obrigatório até ${g(r.obrigatorio)}`:''}.</div>
        ${dec?`<div class="note" style="margin-top:8px"><b>Cenário preliminar</b>, com a água prevista a ${g(temp)}: ${dec}. Não é decisão oficial: vale a temperatura medida pela organização no dia.</div>`:''}`}
    <div class="xs muted" style="margin-top:6px">Ironman e provas locais podem ter regra própria. O neoprene muda o ritmo, então o app não mistura nados com e sem. Marque com ou sem neoprene na atividade, em Treinos.</div></div>`;
}
function aaCardProvas(pro){
  const l=[...(aaCfg(pro).provas||[])].sort((a,b)=>b.data.localeCompare(a.data)),eu=!S.laudoAtleta;
  return`<div class="card" data-dom="prova"><div class="eyebrow">provas nadadas</div>
    ${l.length?`<table style="margin-top:6px;width:100%"><thead><tr><th>prova</th><th class="n">distância</th><th class="n">tempo</th><th class="n">/100 m</th></tr></thead><tbody>
      ${l.map(p=>`<tr><td>${eu?`<button class="sm ghost noprint" style="float:right" aria-label="Editar ${esc(p.nome)}" onclick="abrirAaProva('${esc(p.id)}')">✎</button>`:''}${(eu||analiseDaProvaAA(pro,p.id))?`<button class="sm ghost noprint" style="float:right;margin-right:4px" onclick="abrirAnaliseAA('${esc(p.id)}')">${analiseDaProvaAA(pro,p.id)?'trechos ✓':'trechos'}</button>`:''}<b>${esc(p.nome)}</b><span class="xs muted" style="display:block">${brData(p.data)}${p.roupa==='neo'?' · neoprene':''}</span></td><td class="n">${aaKm(p.dist)}</td><td class="n">${aaTempo(p.tempo)}</td><td class="n"><b>${aaTempo(p.tempo/(p.dist/100))}</b></td></tr>`).join('')}</tbody></table>
      <div class="xs muted" style="margin-top:6px">Percurso, correnteza e onda mudam de uma prova para outra. Compare com cuidado.</div>`
    :`<div class="small muted" style="margin-top:4px">${eu?'Nenhuma prova registrada. No triathlon, lance só o trecho de natação.':'Nenhuma prova registrada pelo atleta.'}</div>`}
    ${eu?'<button class="ghost full noprint" style="margin-top:10px" onclick="abrirAaProva()">+ Prova nadada</button>':''}</div>`;
}
function telaRelatorioAA(){
  const pro=S.pro||proVazio(),exp=aaExp(pro).exp;
  const X={
    marcos:['Rumo à primeira prova','O que já está treinado e o que falta.',()=>aaCardMarcos(pro),'prova'],
    ritmo:['Ritmo e projeção','O que você já sustentou em águas abertas, levado para a distância da prova.',()=>aaCardRitmo(pro),'prova'],
    volume:['Volume','Quanto você nada, e quanto disso é em águas abertas.',()=>aaCardVolume(pro),'carga'],
    sust:['Ritmo até o fim','Quanto o ritmo cai do começo para o fim das séries longas.',()=>aaCardSustentado(pro),'perf'],
    perda:['Da piscina para o aberto','Quanto do seu ritmo de piscina chega às águas abertas.',()=>aaCardPerda(pro),'perf'],
    mpb:['Coração e ritmo','Quanto você anda por batimento.',()=>aaCardMpb(pro),'perf'],
    carga:['Carga e modalidades','Natação, bicicleta, corrida e força na mesma conta.',()=>aaCardModalidades(pro)+cardFadiga(),'carga'],
    provas:['Provas','O seu histórico, a análise da última prova e a regra do neoprene.',()=>aaCardProvas(pro)+cardAnaliseAA(pro,'completo')+aaCardNeoprene(pro),'prova']};
  /* a ordem segue a pergunta de cada um: posso fazer, em quanto faço, onde melhoro */
  const ordem={iniciante:['marcos','volume','ritmo','sust','carga','provas'],
    experiente:['ritmo','sust','volume','mpb','perda','provas','carga']}[exp]
    ||(exp?['ritmo','sust','perda','volume','carga','mpb','provas']:['ritmo','sust','volume','marcos','perda','carga','provas']);
  return`${S.laudoAtleta?'<div class="row noprint" style="margin:16px 0 4px"><button class="sm ghost" onclick="voltarLaudo()">‹ Equipe</button></div>':''}
  ${relSeletor()}
  <div class="row noprint" style="margin:10px 0 0"><div class="grow"></div><button class="sm ghost" onclick="imprimirRelatorio('completo')">PDF</button>
    ${S.laudoAtleta?'':'<button class="sm ghost" onclick="compartilharRelatorioAA()">Enviar</button>'}</div>
  ${sc('cabeçalho',()=>aaCabecalho(pro))}
  <div style="margin-top:14px">${sc('síntese',()=>aaSintese(pro))}</div>
  ${montarSecoes(ordem.map(k=>[X[k][0],X[k][1],sc(X[k][0],X[k][2]),X[k][3]])).html}
  <div class="doc-meta"><h3>Como ler este relatório</h3>
    <p>Nado sem marcação de neoprene conta como nado sem neoprene. Ritmo e distância em águas abertas vêm do GPS do relógio ou do que você digitou, e o GPS erra dentro da água.</p>
    <p>Este relatório não dá nota de 0 a 100: ainda não há provas suficientes registradas para conferir se uma nota acertaria.</p>
    <p><b>O app não prescreve treino</b> e não substitui o técnico nem avaliação médica.</p></div><div style="height:20px"></div>`;
}

/* ══ GRAVAÇÃO — pro_<uid>.aa, privado do dono pelas regras ═════════════════ */
async function aaGravar(fn,msg){
  /* no espelho do técnico S.pro é do atleta; salvarPro recusa, mas o objeto em
     memória já estaria alterado */
  if(S.laudoAtleta)return false;
  S.pro=S.pro||proVazio(); const antes=S.pro.aa;
  const novo=JSON.parse(JSON.stringify(antes||{})); fn(novo); S.pro.aa=novo;
  if(await salvarPro()===false){ if(antes===undefined)delete S.pro.aa; else S.pro.aa=antes; render(); return false; }
  if(msg)toast(msg); return true;
}
let AAF={};
function abrirAaObjetivo(){ const c=aaCfg(S.pro);
  AAF={mod:c.mod||'triathlon',dist:c.dist||null,exp:(c.expManual&&c.exp)||'auto',roupa:aaRoupa(c),ent:c.ent||null,cat:c.cat||null,temp:c.temp!=null?c.temp:'',nome:c.nome||'',data:c.data||'',outra:false};
  AAF.outra=!!AAF.dist&&!AA_DIST[AAF.mod].some(x=>x[0]===+AAF.dist); desenharAaObjetivo(); }
function aaEscolher(k,v){ AAF.nome=val('aaNome');AAF.data=val('aaData'); if(document.getElementById('aaTemp'))AAF.temp=val('aaTemp'); if(document.getElementById('aaOutra'))AAF.dist=+soDig(val('aaOutra'))||null;
  if(k==='dist'){AAF.outra=v==='outra';AAF.dist=AAF.outra?null:+v;}
  else{ if(k==='mod'&&v!==AAF.mod){AAF.dist=null;AAF.outra=false;} AAF[k]=v; }
  desenharAaObjetivo(); }
function desenharAaObjetivo(){
  const b=(k,v,t,on)=>`<button type="button" class="${on?'on':''}" aria-pressed="${!!on}" onclick="aaEscolher('${k}','${v}')">${t}</button>`;
  sheet(`<h2>Meu objetivo em águas abertas</h2>
    <div class="field"><label>Prova</label><div class="opt">${b('mod','triathlon','Triathlon',AAF.mod==='triathlon')}${b('mod','aguas','Só natação',AAF.mod==='aguas')}</div></div>
    <div class="field"><label>Distância da natação</label><div class="opt">${AA_DIST[AAF.mod].map(([d,n])=>b('dist',d,AAF.mod==='triathlon'?`${n}<span class="xs muted" style="display:block">${aaKm(d)}</span>`:n,!AAF.outra&&+AAF.dist===d)).join('')}${b('dist','outra','Outra',AAF.outra)}</div>
      ${AAF.outra?`<input id="aaOutra" inputmode="numeric" style="margin-top:8px" placeholder="em metros, ex.: 3000" value="${AAF.dist||''}">`:''}</div>
    <div class="field"><label>Experiência em provas de águas abertas</label><div class="opt">${b('exp','auto','Deduzir pelas provas registradas',AAF.exp==='auto')}${Object.keys(AA_EXP).map(k=>b('exp',k,AA_EXP[k][0],AAF.exp===k)).join('')}</div>
      <div class="xs muted" style="margin-top:4px">Deduzindo, o app olha as provas que você registrar em <b>Provas</b>: nenhuma, estreante; uma de 5 km ou mais, ou cinco provas, experiente.</div></div>
    <div class="field"><label>Vai nadar</label><div class="opt">${b('roupa','pele','Sem neoprene',AAF.roupa==='pele')}${b('roupa','neo','Com neoprene',AAF.roupa==='neo')}</div></div>
    ${AAF.mod==='triathlon'?`<div class="field"><label>Organização</label><div class="opt">${b('ent','wt','World Triathlon',AAF.ent==='wt')}${b('ent','outra','Outra / não sei',AAF.ent==='outra')}</div></div>
    <div class="field"><label>Categoria</label><div class="opt">${b('cat','fe','Faixa etária',AAF.cat==='fe')}${b('cat','elite','Elite',AAF.cat==='elite')}</div></div>`:''}
    <div class="field"><label>Temperatura da água prevista <span class="xs muted">°C, opcional</span></label><input id="aaTemp" inputmode="decimal" value="${esc(String(AAF.temp??''))}"></div>
    <div class="grid2"><div class="field"><label>Nome da prova <span class="xs muted">opcional</span></label><input id="aaNome" maxlength="60" value="${esc(AAF.nome)}"></div>
      <div class="field"><label>Data <span class="xs muted">opcional</span></label><input id="aaData" type="date" value="${esc(AAF.data)}"></div></div>
    <button class="primary full" onclick="salvarAaObjetivo()">Salvar</button><button class="ghost full" style="margin-top:8px" onclick="fecharSheet()">Cancelar</button>`);
}
async function salvarAaObjetivo(){
  const d=document.getElementById('aaOutra')?+soDig(val('aaOutra')):+AAF.dist;
  if(!(d>=200&&d<=50000))return toast('Escolha a distância da natação (200 m a 50 km)');
  const manual=AAF.exp&&AAF.exp!=='auto';
  const tp=String(val('aaTemp')||'').replace(',','.'), temp=tp&&isFinite(+tp)?+tp:null;
  const novo={mod:AAF.mod,dist:d,exp:manual?AAF.exp:null,expManual:!!manual,roupa:AAF.roupa,nome:val('aaNome').slice(0,60),data:val('aaData')||null,
    ent:AAF.mod==='triathlon'?AAF.ent:null,cat:AAF.mod==='triathlon'?(AAF.cat==='fe'?'fe':AAF.cat):null,temp};
  if(await aaGravar(c=>Object.assign(c,novo),'Objetivo salvo')){fecharSheet();render();}
}
async function marcarAaPratica(k,on){ await aaGravar(c=>{c.pratica=c.pratica||{}; if(on)c.pratica[k]=true; else delete c.pratica[k];}); render(); }
function abrirAaProva(id){
  const p=(aaCfg(S.pro).provas||[]).find(x=>x.id===id)||{};
  sheet(`<h2>${id?'Editar prova':'Prova nadada'}</h2>
    <div class="field"><label>Nome</label><input id="apNome" maxlength="60" value="${esc(p.nome||'')}" placeholder="ex.: Travessia do Lago"></div>
    <div class="grid2"><div class="field"><label>Data</label><input id="apData" type="date" max="${hoje()}" value="${esc(p.data||hoje())}"></div>
      <div class="field"><label>Distância <span class="xs muted">metros</span></label><input id="apDist" inputmode="numeric" value="${p.dist||''}" placeholder="1500"></div></div>
    <div class="field"><label>Tempo da natação</label>${campoTempoCasas('apT',p.tempo!=null?p.tempo:null,3000,true)}</div>
    <div class="field"><label>Roupa</label><select id="apRoupa"><option value="pele">Sem neoprene</option><option value="neo" ${p.roupa==='neo'?'selected':''}>Com neoprene</option></select></div>
    <button class="primary full" onclick="salvarAaProva('${esc(id||'')}')">Salvar</button>
    ${id?`<button class="danger full" style="margin-top:8px" onclick="apagarAaProva('${esc(id)}')">Apagar prova</button>`:''}
    <button class="ghost full" style="margin-top:8px" onclick="fecharSheet()">Cancelar</button>`);
}
async function salvarAaProva(id){
  const nome=val('apNome'),data=val('apData'),dist=+soDig(val('apDist')),tempo=lerTempoCasas('apT',3000,true);
  if(!nome)return toast('Informe o nome da prova');
  if(!data||data>hoje())return toast('Informe a data em que você nadou');
  if(!(dist>=200&&dist<=50000))return toast('Informe a distância em metros');
  if(!tempo||!aaPlausivel(tempo/(dist/100)))return toast('Confira o tempo e a distância: o ritmo não fecha');
  const p={id:id||uid(),nome:nome.slice(0,60),data,dist,tempo,roupa:val('apRoupa')==='neo'?'neo':'pele'};
  if(await aaGravar(c=>{c.provas=[...(c.provas||[]).filter(x=>x.id!==p.id),p];},'Prova salva')){fecharSheet();render();}
}
async function apagarAaProva(id){
  if(!confirm('Apagar esta prova?'))return;
  if(await aaGravar(c=>{c.provas=(c.provas||[]).filter(x=>x.id!==id);},'Prova apagada')){fecharSheet();render();}
}
/* ── O QUE O TÉCNICO RECEBE ─────────────────────────────────────────────────
   Campo a campo, por inclusão: objetivo, provas e nados (data, distância,
   duração, ritmo). FC não vai: Saúde continua privada do atleta. */
function aaParaTecnico(pro){
  const c=aaCfg(pro);
  return{mod:c.mod||null,dist:c.dist||null,exp:c.exp||null,expManual:!!c.expManual,roupa:c.roupa||null,nome:c.nome||'',data:c.data||null,pratica:c.pratica||{},
    provas:(c.provas||[]).map(p=>({id:p.id,nome:p.nome,data:p.data,dist:p.dist,tempo:p.tempo,roupa:p.roupa})),
    sess:aaNados(pro).filter(n=>n.fonte==='relógio').slice(-60)
      .map(n=>({data:n.data,dist:n.dist,min:n.min,ritmo:Math.round(n.ritmo),roupa:n.roupa,fonte:n.fonte}))};
}
function textoRelatorioAA(pro){
  const c=aaCfg(pro),p=aaProjecao(pro),v=aaVolume(pro),x=aaPerda(pro,ESF),l=[`*Relatório de águas abertas — ${nomeLaudo()}*`,brData(hoje()),''];
  if(c.dist)l.push(`Objetivo: ${aaNomeObjetivo(c)}${c.data?` em ${brData(c.data)}`:''}`);
  if(p.low&&POLITICA_REL.projecaoNumerica)l.push(`Projeção: ${aaTempo(p.low)} a ${aaTempo(p.high)}`);
  if(v.media4)l.push(`Volume: ${aaKm(Math.round(v.media4/100)*100)} por semana (4 semanas)`);
  if(v.maiorOw)l.push(`Maior nado em águas abertas: ${aaKm(v.maiorOw)}`);
  if(x.pct!=null)l.push(`Aberto × ritmo crítico de piscina: ${x.pct>=0?'+':''}${aaNum(x.pct)}%`);
  if(aaExp(pro).exp==='iniciante'){const m=aaMarcos(pro);l.push('','*Rumo à primeira prova*',...m.auto.map(a=>`${a.ok?'✓':'○'} ${a.t} (${a.v})`),...m.pratica.map(a=>`${a.ok?'✓':'○'} ${a.t}`));}
  return l.concat('','_Análise automática de apoio — não substitui o técnico nem avaliação médica._',`${APP_NOME} ${VER}`).join('\n');
}
function compartilharRelatorioAA(){ enviar(textoRelatorioAA(S.pro||proVazio()),S.tecnico?[{nome:S.tecnico.nome+' (técnico)',tel:S.tecnico.telefone}]:[]); }
