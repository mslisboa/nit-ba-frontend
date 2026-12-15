"use client";
import Link from "next/link";
import { useConsulta as useData } from "@/hooks/use-consulta";
import { useEffect, useId, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { BarraBusca } from "@/components/barra-busca";
import { DetalheProcessoPI } from "@/components/detalhe-processo-pi";
import { AjudaCampoPI, AjudaStatusPatente } from "@/components/ajuda-campo-pi";
import type { AtosObservados } from "@/components/atos-pi";
import { ListaProcessosPI, type ItemCatalogoPI } from "@/components/lista-processos-pi";
import { GraficoAnual } from "@/components/grafico-anual";
import { SerieComparada } from "@/components/comparacao-institucional";
import { coresModalidadesPI, dimensaoClassificacao, situacaoPatente } from "@/lib/apresentacao";
import { descricaoClassificacao } from "@/lib/rotulos-patentes";
import { IconeModalidade } from "./icone-modalidade";
import styles from "./filtros-pi.module.css";
import comparacao from "./comparacao-institucional.module.css";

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
type ResumoComStatus = ResumoCatalogoPI & { series_por_status?: Record<string, ResumoCatalogoPI["series"]> };
type Lista = {total:number;items:ItemCatalogoPI[]};
export type ModalidadeCatalogo = "PTN"|"PRG"|"MRC"|"DI"|"IG"|"TCI";
export type FiltrosIniciaisPI = {
  instituicao?: string; territorio?: string; anoEvento?: string; busca?: string; anoDe?: string; anoAte?: string;
  status?: string; somenteAtos?: boolean; classe?: string; municipio?: string; evento?: string;
  natureza?: string; apresentacao?: string; tipoIG?: string; servico?: string;
  instituicoesOcultas?: string[];
};
export const baseCatalogoPI = (modalidade: ModalidadeCatalogo) =>
  modalidade === "PTN" ? "/api/jd/patentes" : `/api/jd/pi-catalogos/${modalidade}`;
const configs:Record<ModalidadeCatalogo,{titulo:string;classificacao:string;busca:string}> = {
 PTN:{titulo:"Patentes",classificacao:"IPC / campo tecnológico",busca:"Título, resumo, número do pedido, inventor ou IPC"},
 PRG:{titulo:"Programas de computador",classificacao:"Tipo de programa",busca:"Nome do programa, número do pedido ou autor"},
 MRC:{titulo:"Marcas",classificacao:"Classe Nice e revisão",busca:"Nome da marca, número do pedido ou classe Nice"},
 DI:{titulo:"Desenhos industriais",classificacao:"Classificação Locarno e versão",busca:"Título, número do pedido ou classe Locarno"},
 IG:{titulo:"Indicações geográficas",classificacao:"Classificação WIPO",busca:"Nome da indicação geográfica ou número do pedido"},
 TCI:{titulo:"Topografias de circuitos integrados",classificacao:"Classificação não disponível nesta fonte",busca:"Número do pedido de topografia"}
};
const opcoesStatusPatente = Object.entries(situacaoPatente);
const coresStatus = ["#17734c", "#2055d4", "#087190", "#6c4fa3", "#926400", "#7145af",
  "#af2e3a", "#a74c16", "#8b3e73", "#476177", "#177c79", "#83422c", "#566477"];
const seriesStatusPatente = opcoesStatusPatente.map(([id, { rotulo }], indice) =>
  ({ id, sigla: rotulo, nome: rotulo, cor: coresStatus[indice] ?? "#566477" }));

function SerieStatusPatentes({ dados, selecionarAno, destino, carregando, titulo, temFiltro, limparFiltros }: {
  dados?: ResumoComStatus["series_por_status"];
  selecionarAno: (ano: number | null, status?: string) => void;
  destino: (ano: number | null, status?: string) => string;
  carregando: boolean;
  titulo: string;
  temFiltro: boolean;
  limparFiltros: () => void;
}) {
  const tituloId = useId();
  const [ocultos, setOcultos] = useState<string[]>([]);
  const series = seriesStatusPatente.flatMap(instituicao => {
    const pontos = dados?.[instituicao.id];
    return pontos?.length && !ocultos.includes(instituicao.id) ? [{ instituicao, pontos }] : [];
  });
  const legenda = <div className={styles.statusSerie}>
    <b>Por Status:</b>
    <ul className={`${comparacao.legenda} ${styles.legendaStatus}`} aria-label="Legenda de status das patentes">
    {seriesStatusPatente.map(({ id, nome, cor }) => <li key={id} style={{ "--cor-serie": cor } as CSSProperties}>
      <button type="button" aria-pressed={!ocultos.includes(id)}
        onClick={() => setOcultos(atuais => atuais.includes(id) ? atuais.filter(item => item !== id) : [...atuais, id])}>
        {nome}
      </button>
    </li>)}
    </ul>
  </div>;
  const mensagemVazia = carregando ? "Consultando série por status…" :
    Object.keys(dados ?? {}).length ? "Selecione um status com registros na legenda." : "Sem série disponível neste filtro.";
  const limpar = <button type="button" disabled={!temFiltro && !ocultos.length} onClick={() => {
    setOcultos([]);
    limparFiltros();
  }}>Limpar filtros do gráfico</button>;
  return <SerieComparada series={series} titulo={titulo} tituloId={tituloId}
    modalidade="PTN" controlesPeriodo={limpar} legenda={legenda} mensagemVazia={mensagemVazia}
    notaSobrepostas={null} destino={(status, ano) => destino(ano, status)}
    destinoAno={destino} selecionarAno={selecionarAno} />;
}

function CopiarLinkConsulta({ caminho }: { caminho: string }) {
  const [copiado, setCopiado] = useState(false);
  const [linkManual, setLinkManual] = useState("");

  async function copiar() {
    const link = new URL(caminho, window.location.origin).href;
    try {
      await navigator.clipboard.writeText(link);
      setLinkManual("");
      setCopiado(true);
    } catch {
      setCopiado(false);
      setLinkManual(link);
    }
  }

  return <div className={styles.compartilharConsulta}>
    <button type="button" className="jd-button-secundario" onClick={copiar}>Copiar link da consulta</button>
    {copiado && <span role="status">Link copiado.</span>}
    {linkManual && <label>
      Copie o endereço da consulta
      <input type="url" readOnly value={linkManual} onFocus={event => event.currentTarget.select()} />
    </label>}
  </div>;
}

export function Patentes(){return <CatalogoPI modalidade="PTN"/>;}
export function CatalogoPI({modalidade="PTN",tituloSecundario=false,anoInicial,filtrosIniciais,indicadores,painelId,modalidadesGerais,voltarTodas,resultadosGerais}:{
 modalidade?:ModalidadeCatalogo|null; tituloSecundario?:boolean;
 anoInicial?:string; filtrosIniciais?:FiltrosIniciaisPI;
 indicadores?:ReactNode; painelId?:string;
 modalidadesGerais?:readonly ModalidadeCatalogo[];
 voltarTodas?:() => void; resultadosGerais?:(params: URLSearchParams) => ReactNode;
}){
 const Titulo = tituloSecundario ? "h2" : "h1";
 const [somenteAtos, setSomenteAtos] = useState(filtrosIniciais?.somenteAtos ?? !!filtrosIniciais?.anoEvento);
 const cfg = modalidade ? configs[modalidade] : undefined;
 const base = modalidade ? baseCatalogoPI(modalidade) : null;
 const [natureza, Snatureza] = useState(filtrosIniciais?.natureza ?? "");
 const [apresentacao, Sapresentacao] = useState(filtrosIniciais?.apresentacao ?? "");
 const [tipoIG, StipoIG] = useState(filtrosIniciais?.tipoIG ?? "");
 const [servico, Sservico] = useState(filtrosIniciais?.servico ?? "");
 const anoExato = anoInicial === "SEM_ANO" ? "" : anoInicial;
 const [de,Sde]=useState(anoExato ?? filtrosIniciais?.anoDe ?? "");
 const [ate,Sate]=useState(anoExato ?? filtrosIniciais?.anoAte ?? "");
 const [cob,Scob]=useState(anoInicial === "SEM_ANO" ? "SEM_ANO" : "");
 const [statusPatente, setStatusPatente] = useState(filtrosIniciais?.status ?? "");
 const idStatusPatente = useId();
 const tituloResultados = useRef<HTMLHeadingElement>(null);
 const [instituicao, setInstituicao] = useState(filtrosIniciais?.instituicao ?? "");
 const [instituicoesOcultas, setInstituicoesOcultas] = useState(filtrosIniciais?.instituicoesOcultas ?? []);
 const [ti,Sti]=useState(filtrosIniciais?.territorio ?? "");
 const [evAno,SevAno]=useState(filtrosIniciais?.anoEvento ?? "");
 const [textoBusca, setTextoBusca] = useState(filtrosIniciais?.busca ?? "");
 const [q, setBusca] = useState(textoBusca);
 const [classe, Sclasse] = useState(filtrosIniciais?.classe ?? "");
 const [mun, Smun] = useState(filtrosIniciais?.municipio ?? "");
 const [ev, Sev] = useState(filtrosIniciais?.evento ?? "");
 const [pagina, Spag] = useState(1);
 const [pid, Spid] = useState("");
 const retornoPedido = useRef<{ pedido: string; url: string; topo: number } | null>(null);

 useEffect(() => {
   function voltarOuAvancar(evento: PopStateEvent) {
     const retorno = retornoPedido.current;
     if (!retorno || retorno.url !== window.location.href) return;
     if (evento.state?.jdPedidoAberto === retorno.pedido) {
       Spid(retorno.pedido);
       return;
     }
     Spid("");
     requestAnimationFrame(() => {
       const botao = document.getElementById(`abrir-${retorno.pedido}`);
       if (!botao) return;
       window.scrollTo({ top: retorno.topo, behavior: "instant" });
       botao.focus({ preventScroll: true });
     });
   }
   window.addEventListener("popstate", voltarOuAvancar);
   return () => window.removeEventListener("popstate", voltarOuAvancar);
 }, []);

 function abrirPedido(pedido: string) {
   retornoPedido.current = { pedido, url: window.location.href, topo: window.scrollY };
   window.history.pushState({ ...window.history.state, jdPedidoAberto: pedido }, "");
   Spid(pedido);
 }

 function fecharPedido() {
   if (window.history.state?.jdPedidoAberto === pid) {
     window.history.back();
     return;
   }
   Spid("");
   requestAnimationFrame(() => document.getElementById(`abrir-${pid}`)?.focus({ preventScroll: true }));
 }

 const [modalidadeAnterior, setModalidadeAnterior] = useState(modalidade);
 if (modalidadeAnterior !== modalidade) {
   setModalidadeAnterior(modalidade);
   if (modalidadeAnterior && modalidade) Sclasse("");
   Snatureza(""); Sapresentacao(""); StipoIG(""); Sservico("");
   setStatusPatente("");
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
 if (modalidade === "PTN" && statusPatente) params.set("status", statusPatente);
 instituicoesOcultas.forEach(id => params.append("ocultar_instituicao", id));
 if (instituicao) params.set("instituicao", instituicao);
 const classeSelecionada = classe ? JSON.parse(classe) as [string, string, string | null] : null;
 if (classeSelecionada) {
   const [dimensao, codigo, versao] = classeSelecionada;
   params.set("dimensao", dimensao);
   params.set("codigo", codigo);
   if (versao !== null) params.set("versao", versao);
 }
 if(natureza)params.set("natureza",natureza);if(apresentacao)params.set("apresentacao",apresentacao);if(tipoIG)params.set("tipo_ig",tipoIG);if(servico)params.set("servico",servico);
 const paramsLink = new URLSearchParams(params);
 if (modalidade) paramsLink.set("modalidade", modalidade);
 else if (modalidadesGerais?.includes("DI") && !modalidadesGerais.includes("PTN")) paramsLink.set("modalidade", "OUTRAS");
 if (evAno && !somenteAtos) paramsLink.set("medida", "PEDIDOS");
 const caminhoConsulta = `/propriedade-intelectual?${paramsLink}#consulta-pi`;
 const copiarLink = <CopiarLinkConsulta key={caminhoConsulta} caminho={caminhoConsulta} />;
 const paramsResumo = new URLSearchParams(params);
 if (modalidade === "PTN") paramsResumo.set("por_status", "true");
 const resumo = useData<ResumoComStatus>(base ? `${base}/resumo?${paramsResumo}` : null);
 const list = useData<Lista>(base ? `${base}?${params}&pagina=${pagina}&por_pagina=20` : null);
 const tituloSerie = somenteAtos ? "Ano de entrada dos processos com ato" : "Série por ano de entrada no INPI";
 function selecionarAnoDaSerie(anoEntrada: number | null, status?: string) {
   const ano = anoEntrada === null ? "" : String(anoEntrada);
   Sde(ano); Sate(ano); Scob(ano ? "" : "SEM_ANO"); Spag(1); Spid("");
   if (modalidade === "PTN") setStatusPatente(status ?? "");
   requestAnimationFrame(() => tituloResultados.current?.focus());
 }
 function destinoAnoDaSerie(ano: number | null, status?: string) {
   const destino = new URLSearchParams(paramsLink);
   for (const campo of ["ano_de", "ano_ate", "cobertura", "status"]) destino.delete(campo);
   if (ano === null) destino.set("cobertura", "SEM_ANO");
   else {
     destino.set("ano_de", String(ano));
     destino.set("ano_ate", String(ano));
   }
   if (status) destino.set("status", status);
   return `/propriedade-intelectual?${destino}#consulta-pi`;
 }
 function change<T>(fn:(v:T)=>void,v:T){fn(v);Spag(1);Spid("");}
 function limparPeriodo() {
   Sde(""); Sate(""); change(Scob, "");
 }
 function limparFiltros() {
   setSomenteAtos(false);
   setInstituicao("");
   setInstituicoesOcultas([]);
   setTextoBusca("");
   setBusca("");
   [Sde, Sate, Sclasse, Scob, Smun, Sti, Sev, SevAno, Snatureza, Sapresentacao, StipoIG, Sservico, setStatusPatente]
     .forEach(limpar => limpar(""));
   Spag(1);
   Spid("");
 }
 const err=resumo.erro || list.erro || opcoes.find(consulta => consulta.erro)?.erro;
 const vinculosPendentes = resumo.data?.meta?.estado_cobertura === "SEM_ASSOCIACAO_INSTITUCIONAL_CONFIRMADA";
 const especificos = dadosOpcoes[0]?.especificos;
 const municipios = [...new Map(referencias.map(r => [r.codigo_ibge, r])).values()];
 const instituicaoDoAtalho = referencias.find(ref => ref.id === instituicao);
 const rotuloPeriodo = cob ? "Sem ano de entrada" : de && ate ? (de === ate ? de : `${de}–${ate}`) :
   de ? `A partir de ${de}` : ate ? `Até ${ate}` : "";
 const rotuloStatus = modalidade === "PTN" ? opcoesStatusPatente.find(([estado]) => estado === statusPatente)?.[1].rotulo : undefined;
 const filtrosAtivos = [
   { chave: "busca", rotulo: q && `Busca: ${q}`, remover: () => { setTextoBusca(""); change(setBusca, ""); } },
   { chave: "status", rotulo: rotuloStatus, remover: () => change(setStatusPatente, "") },
   { chave: "periodo", rotulo: rotuloPeriodo, remover: limparPeriodo },
   { chave: "instituicao", rotulo: instituicao && `Instituição: ${instituicaoDoAtalho?.sigla ?? instituicao}`, remover: () => change(setInstituicao, "") },
   ...instituicoesOcultas.map(id => ({
     chave: `oculta-${id}`, rotulo: `Ocultar: ${referencias.find(ref => ref.id === id)?.sigla ?? id}`,
     remover: () => change(setInstituicoesOcultas, instituicoesOcultas.filter(oculta => oculta !== id)),
   })),
   { chave: "classe", rotulo: classeSelecionada?.filter(Boolean).join(" · "), remover: () => change(Sclasse, "") },
   { chave: "municipio", rotulo: mun && `Município: ${municipios.find(ref => ref.codigo_ibge === mun)?.municipio ?? mun}`, remover: () => change(Smun, "") },
   { chave: "territorio", rotulo: ti && `Território: ${ti}`, remover: () => change(Sti, "") },
   { chave: "medida", rotulo: somenteAtos ? "Processos com ato publicado" : "", remover: () => change(setSomenteAtos, false) },
   { chave: "evento", rotulo: ev && `Evento: ${ev}`, remover: () => change(Sev, "") },
   { chave: "ano-evento", rotulo: evAno && `Ano do evento: ${evAno}`, remover: () => change(SevAno, "") },
   { chave: "natureza", rotulo: natureza && `Natureza: ${natureza}`, remover: () => change(Snatureza, "") },
   { chave: "apresentacao", rotulo: apresentacao && `Apresentação: ${apresentacao}`, remover: () => change(Sapresentacao, "") },
   { chave: "tipo-ig", rotulo: tipoIG && `Tipo de IG: ${tipoIG}`, remover: () => change(StipoIG, "") },
   { chave: "servico", rotulo: servico && `Serviço: ${servico}`, remover: () => change(Sservico, "") },
 ].filter(filtro => filtro.rotulo);
 const controlesAtivos = filtrosAtivos.length > 0 && <ul className={styles.filtrosAtivos} aria-label="Filtros ativos">
   {filtrosAtivos.map(({ chave, rotulo, remover }) => <li key={chave}>
     <button type="button" aria-label={`Remover filtro ${rotulo}`} onClick={() => {
       remover();
       tituloResultados.current?.focus({ preventScroll: true });
     }}>
       <span>{rotulo}</span><span aria-hidden="true">×</span>
     </button>
   </li>)}
 </ul>;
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
       <BarraBusca className={styles.buscaGeral}
         ajuda={<AjudaCampoPI campo="a busca">
           Use aspas para frases exatas (ex: &quot;IF BAIANO&quot;), AND/E para exigir termos (ex: UNEB AND UESC) e OR/OU para buscar alternativas (ex: UNEB OR UESC).
         </AjudaCampoPI>}
         campo={{ value: textoBusca, maxLength: 200,
         "aria-label": cfg ? `Buscar em ${cfg.titulo.toLowerCase()}` : "Buscar pedidos de propriedade intelectual",
         placeholder: cfg?.busca ?? "Título, número do pedido, instituição ou criador", onChange: e => {
           const valor = e.target.value;
           setTextoBusca(valor);
           if (!indicadores || !valor.trim()) change(setBusca, valor.trim());
         } }} />
     {modalidade === "PTN" && <div className={styles.status}>
       <div className={styles.rotuloStatus}>
         <label htmlFor={idStatusPatente}>Status</label>
         <AjudaStatusPatente />
       </div>
       <select id={idStatusPatente} value={statusPatente} onChange={e => change(setStatusPatente, e.target.value)}>
         <option value="">Todos os status</option>
         {opcoesStatusPatente.map(([estado, { rotulo }]) =>
           <option key={estado} value={estado}>{rotulo}</option>)}
       </select>
     </div>}
     <div className={styles.anos}>
       <SeletorAno rotulo="Ano inicial" valor={de} anos={anos} maximo={ate ? Number(ate) : undefined}
         alterar={ano => { Scob(""); change(Sde, ano); }} />
       <SeletorAno rotulo="Ano final" valor={ate} anos={anos} minimo={de ? Number(de) : undefined}
         alterar={ano => { Scob(""); change(Sate, ano); }} />
     </div>
     <div className={styles.acoes}>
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
 <section className="jd-processo-secao" aria-label="Dados Gráficos">
   {modalidade === "PTN" ? resumo.data && !resumo.data.series_por_status ?
     <p role="alert">Série por status indisponível. <button type="button" onClick={resumo.retry}>Tentar novamente</button></p> :
     <SerieStatusPatentes dados={resumo.data?.series_por_status} carregando={!resumo.data}
       titulo={tituloSerie} selecionarAno={selecionarAnoDaSerie}
       temFiltro={!!(rotuloPeriodo || statusPatente)}
       limparFiltros={() => { limparPeriodo(); setStatusPatente(""); }}
       destino={destinoAnoDaSerie} /> :
     <>
       <h3>{tituloSerie}</h3>
       <div hidden={!resumo.data?.series.length}>
         <GraficoAnual key={modalidade} itens={resumo.data?.series ?? []} rotulo={tituloSerie} cor={coresModalidadesPI[modalidade]}
           selecionar={selecionarAnoDaSerie} />
       </div>
       {!resumo.data ? <p role="status">Consultando dados gráficos…</p> :
         !resumo.data.series.length && <p role="status">Sem série disponível neste filtro.</p>}
     </>}
 </section>
 <div className={styles.cabecalhoResultados}>
   <h2 ref={tituloResultados} tabIndex={-1} aria-live="polite">
     Processos encontrados{list.data && ` (${list.data.total})`}{filtrosAtivos.length > 0 && ":"}
   </h2>
   {controlesAtivos}
   {copiarLink}
 </div>
 {list.data ? <>
   {!list.data.total && <p>{somenteAtos ? "Sem processo com ato documentado neste filtro. Consulte o período da fonte em Dados Gráficos." : "Sem ocorrência elegível neste filtro. Isso não comprova ausência de produção ou atividade institucional."}</p>}
   <ListaProcessosPI itens={list.data.items} abrir={abrirPedido} rotulo={modalidade === "PTN" ? "Patentes encontradas" : cfg.titulo} />
   <nav className="jd-pagination" aria-label="Paginação de processos">
     <button disabled={pagina === 1} onClick={() => Spag(p => p - 1)}>Anterior</button>
     <span>Página {pagina} de {Math.max(1, Math.ceil(list.data.total / 20))}</span>
     <button disabled={pagina * 20 >= list.data.total} onClick={() => Spag(p => p + 1)}>Próxima</button>
   </nav>
 </> : <p role="status">Consultando lista…</p>}</>}
 {pid&&<DetalheProcessoPI key={pid} pid={pid} base={base} titulo={cfg.titulo} filtros={params.toString()} fechar={fecharPedido}/>}
 </section> : <>
 {err && <div role="alert" className="jd-error"><p>{err}</p><button type="button"
   onClick={() => opcoes.filter(consulta => consulta.erro).forEach(consulta => consulta.retry())}>Tentar novamente</button></div>}
 {params.size > 0 && resultadosGerais && <>
   <div className={styles.cabecalhoResultados}>{controlesAtivos}{copiarLink}</div>
   {resultadosGerais(params)}
 </>}
 </>}
 </div>
 </>;
}
