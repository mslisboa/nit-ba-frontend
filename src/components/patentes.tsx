"use client";
import Link from "next/link";
import { useConsulta as useData } from "@/hooks/use-consulta";
import { useId, useState, type ReactNode } from "react";
import { DetalheProcessoPI } from "@/components/detalhe-processo-pi";
import { AjudaCampoPI } from "@/components/ajuda-campo-pi";
import { IndicadorAtos, type AtosObservados } from "@/components/atos-pi";
import { ListaProcessosPI, type ItemCatalogoPI } from "@/components/lista-processos-pi";
import { GraficoAnual } from "@/components/grafico-anual";
import { dimensaoClassificacao } from "@/lib/apresentacao";
import { descricaoClassificacao } from "@/lib/rotulos-patentes";
import { IconeModalidade } from "./icone-modalidade";
import styles from "./filtros-pi.module.css";

type Ref = {id:string;sigla:string;nome:string;municipio:string;codigo_ibge:string;territorio:string|null};
type Opcoes = {instituicoes:Ref[];territorios:string[];classificacoes:{dimensao:string;codigo:string;versao:string|null;descricao?:string}[];eventos:string[];anos_entrada:number[];especificos?:Record<string,string[]>};

function SeletorAno({ rotulo, valor, anos, alterar, minimo, maximo }:{
  rotulo:string; valor:string; anos:number[]; alterar:(ano:string)=>void; minimo?:number; maximo?:number;
}) {
  return <label>{rotulo}
    <select value={valor} onChange={e => alterar(e.target.value)} disabled={!anos.length && !valor}>
      <option value="">Todos</option>
      {valor && !anos.includes(Number(valor)) && <option value={valor} hidden>{valor}</option>}
      {anos.map(ano => <option key={ano} value={ano}
        disabled={(minimo !== undefined && ano < minimo) || (maximo !== undefined && ano > maximo)}>{ano}</option>)}
    </select>
  </label>;
}

export type ResumoCatalogoPI = {meta?:{limites_modalidade:string[];estado_cobertura:string};total:number;series:{ano:number|null;total:number}[];cobertura:{sem_titulo:number;sem_classificacao:number;sem_eventos:number};pendentes_no_piloto:number;pedidos_no_filtro:number;atos_observados:AtosObservados;compartilhados_no_filtro:number;territorios:{nome:string;total:number}[]};
type Lista = {total:number;items:ItemCatalogoPI[]};
export type ModalidadeCatalogo = "PTN"|"PRG"|"MRC"|"DI"|"IG"|"TCI";
export type FiltrosIniciaisPI = {
  instituicao?: string; territorio?: string; anoEvento?: string; busca?: string; anoDe?: string; anoAte?: string;
  instituicoesOcultas?: string[];
};
export const baseCatalogoPI = (modalidade: ModalidadeCatalogo) =>
  modalidade === "PTN" ? "/api/jd/patentes" : `/api/jd/pi-catalogos/${modalidade}`;
const configs:Record<ModalidadeCatalogo,{titulo:string;classificacao:string}> = {
 PTN:{titulo:"Patentes",classificacao:"IPC / campo tecnológico"},
 PRG:{titulo:"Programas de computador",classificacao:"Tipo de programa"},
 MRC:{titulo:"Marcas",classificacao:"Classe Nice e revisão"},
 DI:{titulo:"Desenhos industriais",classificacao:"Classificação Locarno e versão"},
 IG:{titulo:"Indicações geográficas",classificacao:"Classificação WIPO"},
 TCI:{titulo:"Topografias de circuitos integrados",classificacao:"Classificação não disponível nesta fonte"}
};
export function Patentes(){return <CatalogoPI modalidade="PTN"/>;}
export function CatalogoPI({modalidade="PTN",tituloSecundario=false,anoInicial,filtrosIniciais,indicadores,painelId,modalidadesGerais,voltarTodas,resultadosGerais}:{
 modalidade?:ModalidadeCatalogo|null; tituloSecundario?:boolean;
 anoInicial?:string; filtrosIniciais?:FiltrosIniciaisPI;
 indicadores?:ReactNode; painelId?:string;
 modalidadesGerais?:readonly ModalidadeCatalogo[];
 voltarTodas?:() => void; resultadosGerais?:(params: URLSearchParams) => ReactNode;
}){
 const Titulo = tituloSecundario ? "h2" : "h1";
 const idBusca = useId();
 const [somenteAtos, setSomenteAtos] = useState(!!filtrosIniciais?.anoEvento);
 const cfg = modalidade ? configs[modalidade] : undefined;
 const base = modalidade ? baseCatalogoPI(modalidade) : null;
 const [natureza,Snatureza]=useState("");const [apresentacao,Sapresentacao]=useState("");const [tipoIG,StipoIG]=useState("");const [servico,Sservico]=useState("");
 const anoExato = anoInicial === "SEM_ANO" ? "" : anoInicial;
 const [de,Sde]=useState(anoExato ?? filtrosIniciais?.anoDe ?? "");
 const [ate,Sate]=useState(anoExato ?? filtrosIniciais?.anoAte ?? "");
 const [cob,Scob]=useState(anoInicial === "SEM_ANO" ? "SEM_ANO" : "");
 const [instituicao, setInstituicao] = useState(filtrosIniciais?.instituicao ?? "");
 const [instituicoesOcultas, setInstituicoesOcultas] = useState(filtrosIniciais?.instituicoesOcultas ?? []);
 const [ti,Sti]=useState(filtrosIniciais?.territorio ?? "");
 const [evAno,SevAno]=useState(filtrosIniciais?.anoEvento ?? "");
 const [textoBusca, setTextoBusca] = useState(filtrosIniciais?.busca ?? "");
 const [q, setBusca] = useState(textoBusca);
 const [classe,Sclasse]=useState("");const [mun,Smun]=useState("");const [ev,Sev]=useState("");const [pagina,Spag]=useState(1);const [pid,Spid]=useState("");
 const [modalidadeAnterior, setModalidadeAnterior] = useState(modalidade);
 if (modalidadeAnterior !== modalidade) {
   setModalidadeAnterior(modalidade);
   if (modalidadeAnterior && modalidade) Sclasse("");
   Snatureza(""); Sapresentacao(""); StipoIG(""); Sservico("");
   Spag(1);
   Spid("");
 }
 const rotaOpcoes = (codigo: ModalidadeCatalogo) =>
   (modalidade ? modalidade === codigo : modalidadesGerais?.includes(codigo)) ? baseCatalogoPI(codigo) + "/opcoes" : null;
 const opcoes = [
   useData<Opcoes>(rotaOpcoes("PTN")), useData<Opcoes>(rotaOpcoes("PRG")),
   useData<Opcoes>(rotaOpcoes("MRC")), useData<Opcoes>(rotaOpcoes("DI")),
   useData<Opcoes>(rotaOpcoes("IG")), useData<Opcoes>(rotaOpcoes("TCI")),
 ];
 const dadosOpcoes = opcoes.flatMap(consulta => consulta.data ? [consulta.data] : []);
 const referencias = [...new Map(dadosOpcoes.flatMap(dados => dados.instituicoes.map(ref => [ref.id, ref] as const))).values()];
 const classificacoes = [...new Map(dadosOpcoes.flatMap(dados => dados.classificacoes
   .map(item => [JSON.stringify([item.dimensao, item.codigo, item.versao]), item] as const)))];
 const territorios = [...new Set(dadosOpcoes.flatMap(dados => dados.territorios))].sort();
 const eventos = [...new Set(dadosOpcoes.flatMap(dados => dados.eventos))].sort();
 const anos = [...new Set(dadosOpcoes.flatMap(dados => dados.anos_entrada ?? []))].sort((a, b) => a - b);
 const params=new URLSearchParams();if(q.trim())params.set("q",q.trim());if(de)params.set("ano_de",de);if(ate)params.set("ano_ate",ate);if(cob)params.set("cobertura",cob);if(mun)params.set("municipio",mun);if(ti)params.set("territorio",ti);if(ev)params.set("evento",ev);if(evAno)params.set("ano_evento",evAno);if(somenteAtos)params.set("medida","ATOS");
 instituicoesOcultas.forEach(id => params.append("ocultar_instituicao", id));
 if (instituicao) params.set("instituicao", instituicao);
 if(classe){const [d,c,v]=JSON.parse(classe) as [string,string,string|null];params.set("dimensao",d);params.set("codigo",c);if(v!==null)params.set("versao",v);}
 if(natureza)params.set("natureza",natureza);if(apresentacao)params.set("apresentacao",apresentacao);if(tipoIG)params.set("tipo_ig",tipoIG);if(servico)params.set("servico",servico);
 const resumo=useData<ResumoCatalogoPI>(base ? `${base}/resumo?${params}` : null);const list=useData<Lista>(base ? `${base}?${params}&pagina=${pagina}&por_pagina=20` : null);
 function change<T>(fn:(v:T)=>void,v:T){fn(v);Spag(1);Spid("");}
 function limparFiltros() {
   setSomenteAtos(false);
   setInstituicao("");
   setInstituicoesOcultas([]);
   setTextoBusca("");
   setBusca("");
   [Sde, Sate, Sclasse, Scob, Smun, Sti, Sev, SevAno, Snatureza, Sapresentacao, StipoIG, Sservico]
     .forEach(limpar => limpar(""));
   Spag(1);
   Spid("");
 }
 const err=resumo.erro || list.erro || opcoes.find(consulta => consulta.erro)?.erro;
 const vinculosPendentes = resumo.data?.meta?.estado_cobertura === "SEM_ASSOCIACAO_INSTITUCIONAL_CONFIRMADA";
 const especificos = dadosOpcoes[0]?.especificos;
 const municipios = [...new Map(referencias.map(r => [r.codigo_ibge, r])).values()];
 const instituicaoDoAtalho = referencias.find(ref => ref.id === instituicao);
 const filtros = <form role="search" aria-label="Propriedade intelectual" onSubmit={event => {
   event.preventDefault();
   change(setBusca, textoBusca.trim());
 }}>
 <fieldset className={indicadores ? styles.filtros + " " + styles.buscaPrincipal : styles.filtros}>
   <legend>Filtros</legend>
   {!!instituicoesOcultas.length && <p>Instituições ocultas em Dados Gráficos: {referencias
     .filter(referencia => instituicoesOcultas.includes(referencia.id)).map(referencia => referencia.sigla).join(", ") || instituicoesOcultas.length}</p>}
   {instituicao && <p>Instituição selecionada em Dados Gráficos{instituicaoDoAtalho && ` · ${instituicaoDoAtalho.sigla}`}</p>}
   <div className={styles.topo}>
       <div className={styles.rotuloBusca}>
         <label htmlFor={idBusca}>Buscar</label>
         <AjudaCampoPI campo="a busca">Use aspas para frases exatas, AND para exigir termos e OR para buscar alternativas.</AjudaCampoPI>
       </div>
       <input className={styles.buscaGeral} id={idBusca} type="search" value={textoBusca} maxLength={200}
         placeholder="O que você busca?" onChange={e => {
           const valor = e.target.value;
           setTextoBusca(valor);
           if (!indicadores || !valor.trim()) change(setBusca, valor.trim());
         }} />
     <div className={styles.anos}>
       <SeletorAno rotulo="Ano inicial" valor={de} anos={anos} maximo={ate ? Number(ate) : undefined}
         alterar={ano => change(Sde, ano)} />
       <SeletorAno rotulo="Ano final" valor={ate} anos={anos} minimo={de ? Number(de) : undefined}
         alterar={ano => change(Sate, ano)} />
     </div>
     <div className={styles.acoes}>
       {indicadores && <button className={styles.limpar} type="submit">Buscar</button>}
       {voltarTodas && <button className="jd-button-secundario" type="button" onClick={() => {
         change(setBusca, textoBusca.trim());
         voltarTodas();
       }}>Todas as modalidades</button>}
       <button className={styles.limpar} type="button" onClick={limparFiltros}>Limpar filtros</button>
     </div>
   </div>
   <details className={styles.maisFiltros}>
     <summary>Mais filtros</summary>
     <div className={styles.campos}>
     <label>{cfg?.classificacao ?? "Classificação"}
       <select value={classe} disabled={!classificacoes.length && !classe} onChange={e => change(Sclasse, e.target.value)}>
         <option value="">{dadosOpcoes.length > 0 && !classificacoes.length ? "Sem classificação disponível" : "Todas as classificações"}</option>
         {classe && !classificacoes.some(([chave]) => chave === classe) &&
           <option value={classe}>{(JSON.parse(classe) as string[])[1]}</option>}
         {classificacoes.map(([chave, c]) => {
           const descricao = descricaoClassificacao(c.dimensao, c.codigo, c.descricao);
           return <option key={chave} value={chave}>
             {dimensaoClassificacao(c.dimensao)}: {c.codigo}{c.versao && ` · ${c.versao}`}{descricao && ` · ${descricao}`}
           </option>;
         })}
       </select>
     </label>
     {modalidade === "MRC" && <>
       <label>Natureza da marca
         <select value={natureza} disabled={!especificos?.CD_NATUREZ_MARCA?.length} onChange={e => change(Snatureza, e.target.value)}>
           <option value="">Todas</option>
           {especificos?.CD_NATUREZ_MARCA?.map(v => <option key={v}>{v}</option>)}
         </select>
       </label>
       <label>Apresentação da marca
         <select value={apresentacao} disabled={!especificos?.CD_APRESEN_MARCA?.length} onChange={e => change(Sapresentacao, e.target.value)}>
           <option value="">Todas</option>
           {especificos?.CD_APRESEN_MARCA?.map(v => <option key={v}>{v}</option>)}
         </select>
       </label>
     </>}
     {modalidade === "IG" && <label>Tipo de IG
       <select value={tipoIG} disabled={!especificos?.TIPO_IG?.length} onChange={e => change(StipoIG, e.target.value)}>
         <option value="">{especificos?.TIPO_IG?.length ? "Todos os tipos" : "Sem tipo disponível"}</option>
         {especificos?.TIPO_IG?.map(v => <option key={v}>{v}</option>)}
       </select>
     </label>}
     {modalidade === "TCI" && <label>Serviço protocolado
       <select value={servico} disabled={!especificos?.CODSERVICO?.length} onChange={e => change(Sservico, e.target.value)}>
         <option value="">{especificos?.CODSERVICO?.length ? "Todos os serviços" : "Sem serviço disponível"}</option>
         {especificos?.CODSERVICO?.map(v => <option key={v}>{v}</option>)}
       </select>
     </label>}
     <label>Município da referência
       <select value={mun} onChange={e => change(Smun, e.target.value)}>
         <option value="">Todos</option>
         {mun && !municipios.some(ref => ref.codigo_ibge === mun) && <option value={mun}>{mun}</option>}
         {municipios.map(r => <option key={r.codigo_ibge} value={r.codigo_ibge}>{r.municipio}</option>)}
       </select>
     </label>
     <label>Território da referência
       <select value={ti} disabled={!territorios.length && !ti} onChange={e => change(Sti, e.target.value)}>
         <option value="">{dadosOpcoes.length > 0 && !territorios.length ? "Validação territorial pendente" : "Todos os territórios"}</option>
         {ti && !territorios.includes(ti) && <option>{ti}</option>}
         {territorios.map(t => <option key={t} value={t}>{t}</option>)}
       </select>
     </label>
     <label>Lacuna
       <select value={cob} onChange={e => change(Scob, e.target.value)}>
         <option value="">Todas</option>
         <option value="SEM_TITULO">Sem título</option>
         <option value="SEM_CLASSE">Sem classificação</option>
         <option value="SEM_EVENTO">Sem eventos</option>
         <option value="SEM_ANO">Sem ano de entrada</option>
       </select>
     </label>
     <label>Medida
       <select value={somenteAtos ? "ATOS" : "PEDIDOS"} disabled={vinculosPendentes} onChange={e => {
         setSomenteAtos(e.target.value === "ATOS"); Spag(1); Spid("");
       }}>
         <option value="PEDIDOS">Pedidos</option>
         <option value="ATOS">Processos com ato publicado</option>
       </select>
     </label>
     <label>Código de evento
       <select value={ev} onChange={e => change(Sev, e.target.value)}>
         <option value="">Todos</option>
         {ev && !eventos.includes(ev) && <option>{ev}</option>}
         {eventos.map(c => <option key={c}>{c}</option>)}
       </select>
     </label>
     <label>Ano de publicação do evento
       <input type="number" min="1000" max="9999" value={evAno} onChange={e => change(SevAno, e.target.value)} />
     </label>
     </div>
   </details>
 </fieldset>
 </form>;
 return <>
 {indicadores && <>{filtros}{indicadores}</>}
 <div id={painelId}>
 {modalidade && cfg && base ? <section className="jd-panel jd-patentes"><Titulo><IconeModalidade modalidade={modalidade} inline />{cfg.titulo}</Titulo>
 {vinculosPendentes && <p><strong>Vínculos institucionais a confirmar.</strong> {modalidade === "IG"
   ? "Há nove processos com participante de UF Bahia declarada em revisão no console."
   : "A edição da BADEPI não trouxe participante com UF Bahia declarada para TCI."}{" "}
   <Link className="jd-source" href="/cobertura">Consultar fontes e cobertura</Link>
 </p>}
 {!indicadores && filtros}
 {err?<div role="alert" className="jd-error"><p>{err}</p><button onClick={()=>{resumo.retry();list.retry();opcoes.filter(consulta => consulta.erro).forEach(consulta => consulta.retry());}}>Tentar novamente</button></div>:<>
 <details className="jd-processo-secao"><summary>Dados Gráficos</summary>
 {resumo.data ? <><IndicadorAtos atos={resumo.data.atos_observados} pedidos={vinculosPendentes ? null : resumo.data.pedidos_no_filtro} />
   <details><summary>{somenteAtos ? "Ano de entrada dos processos com ato" : "Série por ano de entrada no INPI"}</summary>
     {resumo.data.series.length ? <GraficoAnual itens={resumo.data.series} rotulo="Série por ano de entrada no INPI"
       selecionar={anoEntrada => {
         const ano = anoEntrada === null ? "" : String(anoEntrada);
         Sde(ano); Sate(ano); Scob(ano ? "" : "SEM_ANO"); Spag(1); Spid("");
       }} /> : <p>Sem série disponível neste filtro.</p>}
     <p>Mesmos filtros da lista. A série conta processos; categorias e instituições podem se sobrepor.</p>
   </details>
 <p>{resumo.data.compartilhados_no_filtro.toLocaleString("pt-BR")} processos compartilhados neste filtro.</p>
 {!!resumo.data?.territorios.length && <details><summary>Processos por território validado</summary>
   <div className="jd-patentes-serie">{resumo.data.territorios.map(t=><button key={t.nome} type="button" onClick={()=>change(Sti,t.nome)}>{t.nome} · {t.total}</button>)}</div>
 </details>}
 </> : <p role="status">Consultando dados gráficos…</p>}
 </details>
 {list.data?<><h2>Processos encontrados ({list.data.total})</h2>{!list.data.total&&<p>{somenteAtos ? "Sem processo com ato documentado neste filtro. Consulte o período da fonte em Dados Gráficos." : "Sem ocorrência elegível neste filtro. Isso não comprova ausência de produção ou atividade institucional."}</p>}<ListaProcessosPI itens={list.data.items} abrir={Spid} rotulo={modalidade === "PTN" ? "Patentes encontradas" : cfg.titulo} /><nav className="jd-pagination" aria-label="Paginação de processos"><button disabled={pagina===1} onClick={()=>Spag(p=>p-1)}>Anterior</button><span>Página {pagina} de {Math.max(1,Math.ceil(list.data.total/20))}</span><button disabled={pagina*20>=list.data.total} onClick={()=>Spag(p=>p+1)}>Próxima</button></nav></>:<p role="status">Consultando lista…</p>}</>}
 {pid&&<DetalheProcessoPI key={pid} pid={pid} base={base} titulo={cfg.titulo} filtros={params.toString()} fechar={()=>{Spid("");requestAnimationFrame(()=>document.getElementById(`abrir-${pid}`)?.focus());}}/>}
 </section> : <>
 {err && <div role="alert" className="jd-error"><p>{err}</p><button type="button"
   onClick={() => opcoes.filter(consulta => consulta.erro).forEach(consulta => consulta.retry())}>Tentar novamente</button></div>}
 {params.size > 0 && resultadosGerais?.(params)}
 </>}
 </div>
 </>;
}
