"use client";

import Link from "next/link";
import { useEffect, useId, useMemo, useRef, useState, type CSSProperties, type MouseEvent, type ReactNode } from "react";
import { coresModalidadesPI, modalidadesGraficosPI, numero } from "@/lib/apresentacao";
import type { ModPI } from "@/lib/pi-types";
import { AjudaCampoPI } from "./ajuda-campo-pi";
import { IconeModalidade } from "./icone-modalidade";
import styles from "./comparacao-institucional.module.css";

export type InstituicaoComparada = { id: string; sigla: string; nome: string; cor: string };
type Ponto = { ano: number | null; total: number };
type Serie = { instituicao: InstituicaoComparada; pontos: Ponto[] };
export type SeriesInstitucionais = Record<string, { pedidos: Ponto[] }>;
export type IntervaloAnual = { inicial: string; final: string };
const modos = ["Barras empilhadas", "Barras lado a lado", "Linhas"] as const;
const graduacoes = [0, .25, .5, .75, 1];
type Modo = (typeof modos)[number];
type Destino = (id: string, ano: number | null) => string;
type CliqueAno = (event: MouseEvent, ano: number | null, serieId?: string) => void;
type Destaque = { ano: number; altura: number; rotulo?: string; total?: number; posicao?: number };

export function FiltrosPeriodo({ anos, periodo, alterar }: {
  anos: string[]; periodo: IntervaloAnual; alterar: (periodo: IntervaloAnual) => void;
}) {
  return <div className={styles.periodo} role="group" aria-label="Período compartilhado dos gráficos">
    <label>Ano inicial
      <select value={periodo.inicial} disabled={!anos.length} onChange={event => alterar({ ...periodo, inicial: event.target.value })}>
        <option value="">Todos</option>
        {anos.filter(ano => !periodo.final || ano <= periodo.final).map(ano => <option key={ano}>{ano}</option>)}
      </select>
    </label>
    <label>Ano final
      <select value={periodo.final} disabled={!anos.length} onChange={event => alterar({ ...periodo, final: event.target.value })}>
        <option value="">Todos</option>
        {anos.filter(ano => !periodo.inicial || ano >= periodo.inicial).map(ano => <option key={ano}>{ano}</option>)}
      </select>
    </label>
    {(periodo.inicial || periodo.final) && <button type="button" onClick={() => alterar({ inicial: "", final: "" })}>Limpar período</button>}
  </div>;
}

export function pontosNoPeriodo<T extends Ponto>(pontos: T[], periodo: IntervaloAnual) {
  if (!periodo.inicial && !periodo.final) return pontos;
  return pontos.filter(({ ano }) => ano !== null && (!periodo.inicial || ano >= Number(periodo.inicial)) &&
    (!periodo.final || ano <= Number(periodo.final)));
}

export function anosDoPeriodo(anos: number[]) {
  if (!anos.length) return [];
  const primeiro = Math.min(...anos);
  return Array.from({ length: Math.max(...anos) - primeiro + 1 }, (_, indice) => String(primeiro + indice));
}

function GraficoComparado({ series, modo, anos, teto, somaPorAno, destino, destinoAno, aoClicarAno, lacunas, expandido = false }: {
  series: Serie[]; modo: Modo; anos: number[]; teto: number; destino: Destino; expandido?: boolean;
  destinoAno: (ano: number) => string;
  somaPorAno: ReadonlyMap<number, number>;
  aoClicarAno?: CliqueAno;
  lacunas: number[];
}) {
  const areaGrafico = useRef<HTMLDivElement>(null);
  const padraoLacuna = useId();
  const [espaco, setEspaco] = useState({ largura: 0, altura: 0 });
  const [mouse, setMouse] = useState<Destaque | null>(null);
  const [foco, setFoco] = useState<Destaque | null>(null);
  useEffect(() => {
    const caixa = areaGrafico.current;
    if (!caixa) return;
    const observador = new ResizeObserver(([{ contentRect }]) => {
      setEspaco({ largura: Math.floor(contentRect.width), altura: Math.floor(contentRect.height) });
    });
    observador.observe(caixa);
    return () => observador.disconnect();
  }, []);

  const empilhadas = modo === "Barras empilhadas";
  const ladoALado = modo === "Barras lado a lado";
  const rotulosLinhas = useMemo(() => {
    if (modo !== "Linhas") return new Map<string, string>();
    const porPonto = new Map<string, { siglas: string[]; ano: number; total: number }>();
    for (const { instituicao, pontos } of series) {
      for (const { ano, total } of pontos) {
        if (ano === null) continue;
        const chave = `${ano}:${total}`;
        const ponto = porPonto.get(chave) ?? { siglas: [], ano, total };
        ponto.siglas.push(instituicao.sigla);
        porPonto.set(chave, ponto);
      }
    }
    return new Map([...porPonto].map(([chave, { siglas, ano, total }]) =>
      [chave, `${siglas.join(", ")} · ${ano} · ${numero(total)}`]));
  }, [modo, series]);
  const larguraEixo = 48;
  const inicio = 4;
  const fim = 16;
  const topo = 24;
  const altura = expandido ? Math.max(150, espaco.altura) : 320;
  const base = altura - 37;
  const passoMinimo = ladoALado ? Math.max(40, series.length * 6 + 12) : 39;
  const largura = Math.max(espaco.largura, inicio + fim + anos.length * passoMinimo);
  const passoX = (largura - inicio - fim) / anos.length;
  const y = (valor: number) => base - valor / teto * (base - topo);
  const x = (ano: number) => inicio + (ano - anos[0] + .5) * passoX;
  const espessura = ladoALado ? Math.min(23, (passoX - 8) / series.length) : Math.min(43, passoX * .65);
  const totaisEmpilhados = new Map<number, number>();
  const candidato = mouse ?? foco;
  const destaque = candidato && anos.includes(candidato.ano) && candidato.altura <= base ? candidato : null;
  const totalDestacado = destaque?.total;
  const totalBarra = empilhadas && destaque ? somaPorAno.get(destaque.ano) : undefined;
  const rotuloDestacado = destaque && totalDestacado !== undefined
    ? rotulosLinhas.get(`${destaque.ano}:${totalDestacado}`) ?? destaque.rotulo : undefined;

  return <div className={`${styles.rolagem}${expandido ? ` ${styles.rolagemExpandida}` : ""}`}>
    <div className={styles.eixoFixo}>
      <svg className={styles.grafico} viewBox={`0 0 ${larguraEixo} ${altura}`} width={larguraEixo} height={altura}
        aria-label="Eixo Y">
        <line x1={larguraEixo - 1} x2={larguraEixo - 1} y1={topo} y2={base} className={styles.guia} aria-hidden="true" />
        {graduacoes.map(parte => (totalDestacado === undefined || !destaque || Math.abs(destaque.altura - y(teto * parte)) >= 11) &&
          <text key={parte} x={larguraEixo - 8} y={y(teto * parte) + 4} textAnchor="end">{numero(teto * parte)}</text>)}
        {destaque && totalDestacado !== undefined && <text className={styles.totalAno} x={larguraEixo - 8} y={destaque.altura + 4}
          textAnchor="end" aria-label={`${empilhadas ? "Total acumulado" : "Valor destacado"} em ${destaque.ano}: ${numero(totalDestacado)}`}>
          {numero(totalDestacado)}
        </text>}
      </svg>
    </div>
    <div className={styles.areaGrafico} ref={areaGrafico}>
    <svg className={styles.grafico} viewBox={`0 0 ${largura} ${altura}`} width={largura} height={altura} aria-label="Séries anuais"
      onPointerLeave={() => setMouse(null)} onPointerMove={event => {
        if (event.pointerType === "touch") return;
        const caixa = event.currentTarget.getBoundingClientRect();
        const horizontal = (event.clientX - caixa.left) * largura / caixa.width;
        const vertical = (event.clientY - caixa.top) * altura / caixa.height;
        const ano = anos[Math.floor((horizontal - inicio) / passoX)];
        const ponto = event.target instanceof Element ? event.target.closest("a[data-valor]") : null;
        if (ano === undefined || (!ponto && (vertical < topo || vertical > base))) setMouse(null);
        else setMouse({ ano, altura: ponto ? Number(ponto.getAttribute("data-valor")) : vertical,
          rotulo: ponto?.getAttribute("aria-label") ?? undefined,
          total: ponto ? Number(ponto.getAttribute("data-total")) : undefined,
          posicao: ponto ? Number(ponto.getAttribute("data-posicao")) : undefined });
      }}>
      {!!lacunas.length && <defs><pattern id={padraoLacuna} width="7" height="7"
        patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
        <line x1={0} x2={0} y1={0} y2={7} className={styles.guia} />
      </pattern></defs>}
      {lacunas.map(ano => <rect key={ano} aria-hidden="true" x={x(ano) - passoX / 2}
        y={topo} width={passoX} height={base - topo} fill={`url(#${padraoLacuna})`} />)}
      {destaque && <rect aria-hidden="true" className={styles.faixaAno} x={x(destaque.ano) - passoX / 2}
        y={topo} width={passoX} height={base - topo} rx="3" />}
      {graduacoes.map(parte => <line key={parte} aria-hidden="true" x1={0} x2={largura - fim}
        y1={y(teto * parte)} y2={y(teto * parte)} className={styles.guia} />)}
      {destaque && <g className={styles.guiasAtivas} aria-hidden="true">
        <line x1={x(destaque.ano)} x2={x(destaque.ano)} y1={topo} y2={base} />
        <line x1={0} x2={largura - fim} y1={destaque.altura} y2={destaque.altura} />
      </g>}
      {anos.map(ano => <a key={ano} className={styles.linkAno} href={destinoAno(ano)}
        aria-label={`Todos os pedidos de ${ano}`}
        onClick={aoClicarAno && (event => aoClicarAno(event, ano))}>
        <rect x={x(ano) - passoX / 2} y={0} width={passoX} height={altura} fill="transparent" />
        <text x={x(ano)} y={base + 23} textAnchor="middle"
          className={destaque?.ano === ano ? styles.anoAtivo : undefined}>{ano}</text>
      </a>)}
      {series.map(({ instituicao, pontos }, indice) => {
        const valores = new Map(pontos.map(ponto => [ponto.ano, ponto.total]));
        return <g key={instituicao.id}>
          {anos.map(ano => {
            const valor = valores.get(ano);
            if (valor === undefined) return null;
            const legenda = `${instituicao.sigla} · ${ano} · ${numero(valor)}`;
            const seguinte = valores.get(ano + 1);
            const posicao = x(ano) + (ladoALado ? (indice - (series.length - 1) / 2) * espessura : 0);
            const anterior = empilhadas ? totaisEmpilhados.get(ano) ?? 0 : 0;
            if (empilhadas) totaisEmpilhados.set(ano, anterior + valor);
            const ponto = { ano, altura: y(anterior + valor), rotulo: legenda, total: anterior + valor, posicao };
            return <g key={ano}>
              {modo === "Linhas" && seguinte !== undefined && <path aria-hidden="true" className={styles.curva}
                d={`M ${x(ano)} ${y(valor)} C ${x(ano) + passoX / 2} ${y(valor)}, ${x(ano) + passoX / 2} ${y(seguinte)}, ${x(ano + 1)} ${y(seguinte)}`}
                stroke={instituicao.cor} />}
              <a href={destino(instituicao.id, ano)} aria-label={legenda}
                onClick={aoClicarAno && (event => aoClicarAno(event, ano, instituicao.id))}
                data-valor={ponto.altura} data-total={ponto.total} data-posicao={ponto.posicao}
                data-destaque={destaque?.rotulo === legenda} onFocus={() => { setMouse(null); setFoco(ponto); }} onBlur={() => setFoco(null)}>
                <title>{rotulosLinhas.get(`${ano}:${valor}`) ?? legenda}</title>
                {modo === "Linhas" ? <circle fill={instituicao.cor} cx={x(ano)} cy={y(valor)} r="3.6" /> :
                  <rect fill={instituicao.cor} x={posicao - espessura / 2 + 1} y={y(anterior + valor)} width={espessura - 2}
                    height={y(anterior) - y(anterior + valor)} rx={empilhadas ? 0 : 2} />}
              </a>
            </g>;
          })}
        </g>;
      })}
      {destaque && totalBarra !== undefined &&
        <text className={`${styles.totalAno} ${styles.valorNaPonta}`} x={x(destaque.ano)} y={y(totalBarra) - 9}
          textAnchor="middle" aria-label={`Total da barra em ${destaque.ano}: ${numero(totalBarra)}`}>{numero(totalBarra)}</text>}
      {!empilhadas && destaque?.posicao !== undefined && totalDestacado !== undefined &&
        <text aria-hidden="true" className={`${styles.totalAno} ${styles.valorNaPonta}`}
          x={destaque.posicao} y={destaque.altura - 9} textAnchor="middle">{numero(totalDestacado)}</text>}
    </svg>
    </div>
    <div className={styles.leitura} aria-hidden="true">{rotuloDestacado ?? destaque?.ano}</div>
  </div>;
}

export function SerieComparada({ series, titulo, tituloId, modalidade, destino, destinoAno, mensagemVazia, controlesPeriodo, legenda,
  selecionarAno, mostrarLacunas, notaSobrepostas = "Um pedido compartilhado aparece uma vez na série de cada instituição vinculada. No catálogo geral de Propriedade intelectual, ele conta uma única vez." }: {
  series: Serie[]; titulo: string; tituloId: string; modalidade?: ModPI; destino: Destino; mensagemVazia: string;
  destinoAno: (ano: number) => string;
  controlesPeriodo: ReactNode; legenda?: ReactNode;
  selecionarAno?: (ano: number | null, serieId?: string) => void;
  mostrarLacunas?: boolean;
  notaSobrepostas?: string | null;
}) {
  const [modo, setModo] = useState<Modo>("Barras empilhadas");
  const [expandido, setExpandido] = useState(false);
  const dialogo = useRef<HTMLDialogElement>(null);
  const tituloExpandido = useId();
  useEffect(() => {
    const painel = dialogo.current;
    if (!expandido || !painel) return;
    painel.showModal();
    return () => painel.close();
  }, [expandido]);
  const pontosDatados = series.flatMap(serie => serie.pontos.filter(ponto => ponto.ano !== null));
  const anosRegistrados = pontosDatados.map(ponto => Number(ponto.ano));
  const minimo = Math.min(...anosRegistrados);
  const anos = pontosDatados.length ? Array.from({ length: Math.max(...anosRegistrados) - minimo + 1 }, (_, i) => minimo + i) : [];
  const somaPorAno = new Map<number, number>();
  for (const { ano, total } of pontosDatados) {
    if (ano !== null) somaPorAno.set(ano, (somaPorAno.get(ano) ?? 0) + total);
  }
  const lacunas = mostrarLacunas ? anos.filter(ano => !somaPorAno.has(ano)) : [];
  const maximo = modo === "Barras empilhadas" ? Math.max(1, ...somaPorAno.values()) :
    Math.max(1, ...pontosDatados.map(ponto => ponto.total));
  const ordem = 10 ** Math.max(0, Math.floor(Math.log10(maximo / 4)));
  const teto = Math.ceil(maximo / (4 * ordem)) * 4 * ordem;
  const semAno = series.flatMap(({ instituicao, pontos }) => pontos.filter(ponto => ponto.ano === null).map(ponto => ({ instituicao, ...ponto })));
  const aoClicarAno: CliqueAno | undefined = selecionarAno && ((event, ano, serieId) => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    setExpandido(false);
    selecionarAno(ano, serieId);
  });

  const modosGrafico = <div className={styles.modos} role="group" aria-label={`Visualização de ${titulo.toLowerCase()}`}>
    {modos.map(opcao => <button key={opcao} type="button"
      aria-pressed={modo === opcao} onClick={() => setModo(opcao)}>{opcao}</button>)}
  </div>;
  const semAnoLinks = semAno.map(({ instituicao, total }) => <p key={instituicao.id} className={styles.nota}>
    <Link href={destino(instituicao.id, null)} onClick={aoClicarAno && (event => aoClicarAno(event, null, instituicao.id))}>
      {instituicao.sigla} · sem ano informado · {numero(total)}</Link>
  </p>);
  const ajudaContagem = notaSobrepostas && <AjudaCampoPI campo="a contagem de pedidos por instituição">{notaSobrepostas}</AjudaCampoPI>;
  const notaLacunas = !!lacunas.length && <p className={styles.nota}>As faixas hachuradas indicam anos sem registro na série.</p>;

  const acoesSerie = <div className={styles.acoes}>
    {controlesPeriodo}
    {!!anos.length && <button type="button" aria-haspopup="dialog" aria-label={`Abrir gráfico em tela cheia: ${titulo}`}
      onClick={() => setExpandido(true)}>Tela cheia</button>}
  </div>;

  return <>
    <div className={`${styles.cabecalhoSerie} ${styles.cabecalhoModalidade}`}>
      <div className={styles.tituloSerie}>
        <h3 id={tituloId} tabIndex={selecionarAno ? -1 : undefined}>{modalidade && <IconeModalidade modalidade={modalidade} inline />}{titulo}</h3>
        {ajudaContagem}
      </div>
      {acoesSerie}
    </div>
    {legenda}
    {!!anos.length && <>
      {modosGrafico}
      <GraficoComparado {...{ series, modo, anos, teto, somaPorAno, destino, destinoAno, aoClicarAno, lacunas }} />
      {notaLacunas}
    </>}
    {semAnoLinks}
    {!anos.length && !semAno.length && <p>{mensagemVazia}</p>}
    {expandido && <dialog ref={dialogo} className={styles.expandido} aria-labelledby={tituloExpandido}
      onCancel={event => { event.preventDefault(); setExpandido(false); }}>
      <div className={styles.cabecalhoSerie}>
        <div className={styles.tituloSerie}>
          <h2 id={tituloExpandido}>{modalidade && <IconeModalidade modalidade={modalidade} inline />}{titulo}</h2>
          {ajudaContagem}
        </div>
        <div className={styles.acoes}>
          {controlesPeriodo}
          <button type="button" autoFocus onClick={() => setExpandido(false)}>Sair da tela cheia</button>
        </div>
      </div>
      {legenda}
      {!!anos.length && <>
        {modosGrafico}
        <GraficoComparado {...{ series, modo, anos, teto, somaPorAno, destino, destinoAno, aoClicarAno, lacunas }} expandido />
        {notaLacunas}
      </>}
      {semAnoLinks}
      {!anos.length && !semAno.length && <p>{mensagemVazia}</p>}
    </dialog>}
  </>;
}

export function SeriePorModalidade({ tituloId, dados, periodo, controlesPeriodo, consulta, selecionarAno,
  mostrarLacunas, totaisNaLegenda }: {
  tituloId: string;
  dados: Partial<Record<ModPI, Ponto[]>>;
  periodo?: IntervaloAnual;
  controlesPeriodo?: ReactNode;
  consulta: (ano: number | null, modalidade?: ModPI) => string;
  selecionarAno?: (ano: number | null, modalidade?: ModPI) => void;
  mostrarLacunas?: boolean;
  totaisNaLegenda?: boolean;
}) {
  const [ocultas, setOcultas] = useState<string[]>([]);
  const series = modalidadesGraficosPI.flatMap(([id, rotulo]) => {
    const pontos = (periodo ? pontosNoPeriodo(dados[id] ?? [], periodo) : dados[id] ?? []).filter(ponto => ponto.total > 0);
    return pontos.length ? [{ instituicao: { id, sigla: rotulo, nome: rotulo, cor: coresModalidadesPI[id] }, pontos }] : [];
  });
  const visiveis = series.filter(({ instituicao }) => !ocultas.includes(instituicao.id));
  const legenda = !!series.length && <ul className={styles.legenda} aria-label="Modalidades no gráfico">
    {series.map(({ instituicao, pontos }) => <li key={instituicao.id} style={{ "--cor-serie": instituicao.cor } as CSSProperties}>
      <button type="button" aria-pressed={!ocultas.includes(instituicao.id)} onClick={() => {
        setOcultas(atuais => atuais.includes(instituicao.id) ? atuais.filter(id => id !== instituicao.id) : [...atuais, instituicao.id]);
      }}>
        {instituicao.nome}{totaisNaLegenda && ` · ${numero(pontos.reduce((soma, ponto) => soma + ponto.total, 0))}`}
      </button>
    </li>)}
  </ul>;
  return <SerieComparada titulo="Pedidos por ano de entrada e modalidade" series={visiveis}
    {...{ tituloId, controlesPeriodo, legenda, mostrarLacunas }}
    mensagemVazia={series.length ? "Selecione uma modalidade na legenda." : "Sem série disponível no período selecionado."}
    notaSobrepostas={null}
    selecionarAno={selecionarAno && ((ano, modalidade) => selecionarAno(ano, modalidade as ModPI | undefined))}
    destino={(modalidade, ano) => consulta(ano, modalidade as ModPI)} destinoAno={ano => consulta(ano)} />;
}

export function ComparacaoInstitucional({ instituicoes, idsLegenda, dados, titulo, tituloId, modalidade, periodo, controlesPeriodo, destino, destinoAno,
  pedidosPendentes, ocultas, alternarInstituicao }: {
  instituicoes: InstituicaoComparada[];
  idsLegenda: ReadonlySet<string>;
  dados: SeriesInstitucionais;
  titulo: string;
  modalidade: ModPI;
  tituloId: string;
  periodo: IntervaloAnual;
  controlesPeriodo: ReactNode;
  destino: Destino;
  destinoAno: (ano: number) => string;
  pedidosPendentes: boolean;
  ocultas: string[];
  alternarInstituicao: (id: string) => void;
}) {
  const visiveis = instituicoes.filter(item => !ocultas.includes(item.id));
  const pedidos = visiveis.map(instituicao => ({ instituicao, pontos: pontosNoPeriodo(dados[instituicao.id]?.pedidos ?? [], periodo) }));
  const semRegistros = visiveis.length ? "Sem registros no período para as instituições visíveis." : "Selecione uma instituição na legenda.";

  const grupoLegenda = (sigla: string) => sigla.startsWith("U") ? 0 : sigla.startsWith("IF") ? 1 : 2;
  const itensLegenda = instituicoes.filter(item => idsLegenda.has(item.id))
    .sort((a, b) => grupoLegenda(a.sigla) - grupoLegenda(b.sigla) || a.sigla.localeCompare(b.sigla, "pt-BR"));
  const legenda = !pedidosPendentes && !!itensLegenda.length && <ul className={styles.legenda} aria-label="Instituições no gráfico">
    {itensLegenda.map(item => <li key={item.id} style={{ "--cor-serie": item.cor } as CSSProperties}>
      <button type="button" aria-label={item.nome} aria-pressed={!ocultas.includes(item.id)} title={item.nome}
        onClick={() => alternarInstituicao(item.id)}>
        {item.sigla}
      </button>
    </li>)}
  </ul>;

  return <SerieComparada series={pedidos} {...{ titulo, tituloId, modalidade, controlesPeriodo, destino, destinoAno, legenda }}
    mensagemVazia={pedidosPendentes ? "Vínculos institucionais a confirmar." : semRegistros} />;
}
