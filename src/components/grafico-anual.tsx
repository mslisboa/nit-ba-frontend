"use client";

import Link from "next/link";
import { useState, type CSSProperties } from "react";
import { numero, plural } from "@/lib/apresentacao";
import styles from "./grafico-anual.module.css";

type Ano = number | string | null;
type Ponto<T extends Ano> = { ano: T; total: number; totaisPorCategoria?: Record<string, number> };
type Categoria<C extends string = string> = { id: C; rotulo: string; cor: string };

export function GraficoAnual<T extends Ano, C extends string = string>({ itens, rotulo, unidade = ["processo", "processos"],
  categorias = [], cor, destino, selecionar, selecionarCategoria, idPonto }: {
  itens: Ponto<T>[];
  rotulo: string;
  unidade?: [string, string];
  categorias?: Categoria<C>[];
  cor?: string;
  destino?: (ano: T) => string;
  selecionar?: (ano: T) => void;
  selecionarCategoria?: (ano: T, categoria: C) => void;
  idPonto?: (ano: T) => string;
}) {
  const [modo, setModo] = useState<"barras" | "lado-a-lado" | "linha">("barras");
  const ladoALado = modo === "lado-a-lado";
  const emBarras = modo !== "linha";
  const porAno = new Map<number, Ponto<T>>();
  const semAno: Ponto<T>[] = [];
  for (const ponto of itens) {
    if (/^[1-9]\d{3}$/.test(String(ponto.ano))) porAno.set(Number(ponto.ano), ponto);
    else semAno.push(ponto);
  }
  const anosRegistrados = [...porAno.keys()];
  const anoInicial = Math.min(...anosRegistrados);
  const anos = porAno.size ? Array.from({ length: Math.max(...anosRegistrados) - anoInicial + 1 }, (_, i) => anoInicial + i) : [];
  const maior = Math.max(1, ...[...porAno.values()].map(ponto => ponto.total));
  const ordem = 10 ** Math.floor(Math.log10(maior / 4));
  const passo = Math.max(1, ([1, 2, 5, 10].find(n => n * ordem >= maior / 4) ?? 10) * ordem);
  const teto = Math.ceil(maior / passo) * passo;
  const marcas = Array.from({ length: teto / passo + 1 }, (_, i) => (teto / passo - i) * passo);
  const altura = (total: number) => `${total / teto * 100}%`;
  const quantidade = (total: number) => `${numero(total)} ${plural(total, ...unidade)}`;
  const categoriasComPedidos = categorias.map(categoria => ({
    ...categoria,
    total: itens.reduce((soma, ponto) => soma + (ponto.totaisPorCategoria?.[categoria.id] ?? 0), 0),
  })).filter(categoria => categoria.total > 0);
  const legendaCategoria = (categoria: Categoria, total: number) => `${categoria.rotulo} · ${numero(total)}`;
  const segmentosDoPonto = (ponto: Ponto<T>) => categoriasComPedidos.map(categoria => ({
    ...categoria,
    total: ponto.totaisPorCategoria?.[categoria.id] ?? 0,
  })).filter(segmento => segmento.total > 0);
  const acionarCategoria = selecionar && !destino ? selecionarCategoria : undefined;

  return <div className={styles.grafico} style={cor ? { "--cor-modalidade": cor } as CSSProperties : undefined}>
    {emBarras && categoriasComPedidos.length > 0 &&
      <ul className={styles.categorias} aria-label="Modalidades no gráfico">
        {categoriasComPedidos.map(categoria => <li key={categoria.id}>
          <span className={styles.corCategoria} style={{ background: categoria.cor }} aria-hidden="true" />
          {legendaCategoria(categoria, categoria.total)}
        </li>)}
      </ul>}
    {anos.length > 0 && <>
      <div className={styles.controles} role="group" aria-label={`Visualização de ${rotulo.toLowerCase()}`}>
        <button type="button" aria-pressed={modo === "barras"} onClick={() => setModo("barras")}>
          {categoriasComPedidos.length > 1 ? "Barras empilhadas" : "Barras"}
        </button>
        {!!categoriasComPedidos.length &&
          <button type="button" aria-pressed={ladoALado} onClick={() => setModo("lado-a-lado")}>Barras lado a lado</button>}
        <button type="button" aria-pressed={modo === "linha"} onClick={() => setModo("linha")}>Linha</button>
      </div>
      <div className={styles.eixos}>
        <div className={styles.escala} aria-hidden="true">
          {marcas.map(valor => <span key={valor} style={{ bottom: altura(valor) }}>{numero(valor)}</span>)}
        </div>
        <div className={styles.rolagem}>
          <ul className={styles.anos} role="list" aria-label={rotulo}
            style={{ "--anos": anos.length } as CSSProperties}>
            {marcas.map(valor => <li className={styles.guia} key={`guia-${valor}`} aria-hidden="true"
              style={{ bottom: `calc(var(--rotulo-ano) + var(--altura) * ${valor / teto})` }} />)}
            {anos.map(ano => {
              const ponto = porAno.get(ano);
              if (!ponto) return <li key={ano} className={styles.lacuna} aria-label={`${ano} · sem registro na série`}>{ano}</li>;
              const proximo = porAno.get(ano + 1);
              const segmentos = emBarras ? segmentosDoPonto(ponto) : [];
              const maiorSegmento = Math.max(0, ...segmentos.map(segmento => segmento.total));
              const estilo = {
                "--valor": altura(ladoALado && segmentos.length ? maiorSegmento : ponto.total),
                "--proximo": altura(proximo?.total ?? 0),
                "--categorias": categoriasComPedidos.length,
              } as CSSProperties;
              const barraComposta = segmentos.length > 0 && <span
                className={ladoALado ? styles.barrasLadoALado : `${styles.barra} ${styles.barraComposta}`}>
                {segmentos.map(segmento => {
                  const props = {
                    className: styles.parteBarra,
                    style: ladoALado ? {
                      background: segmento.cor, height: altura(segmento.total),
                      gridColumn: categoriasComPedidos.findIndex(categoria => categoria.id === segmento.id) + 1,
                    } : { background: segmento.cor, flexGrow: segmento.total },
                    title: legendaCategoria(segmento, segmento.total),
                  };
                  return acionarCategoria ? <button key={segmento.id} type="button" {...props}
                    aria-label={`${segmento.rotulo} em ${ano} · ${quantidade(segmento.total)}`}
                    onClick={() => acionarCategoria(ponto.ano, segmento.id)} />
                    : <span key={segmento.id} {...props} />;
                })}
              </span>;
              if (selecionar && acionarCategoria && barraComposta) {
                return <li key={ano} className={styles.coluna} style={estilo}>
                  <div className={styles.area}>
                    <button type="button" className={styles.areaAno} data-lado-a-lado={ladoALado} tabIndex={-1}
                      aria-label={`Todos os pedidos de ${ano}`}
                      onClick={() => selecionar(ponto.ano)} />
                    <span className={styles.valor} aria-hidden="true">{numero(ponto.total)}</span>
                    {barraComposta}
                  </div>
                  <button className={`${styles.ano} ${styles.botaoAno}`} type="button" id={idPonto?.(ponto.ano)}
                    aria-label={`Todos os pedidos de ${ano} · ${quantidade(ponto.total)}`}
                    onClick={() => selecionar(ponto.ano)}>{ano}</button>
                </li>;
              }
              const legenda = [`${ano} · ${quantidade(ponto.total)}`, ...segmentos.map(segmento => legendaCategoria(segmento, segmento.total))].join(", ");
              const coluna = <>
                <span className={styles.area} aria-hidden="true">
                  <span className={styles.valor}>{numero(ponto.total)}</span>
                  {barraComposta || <span className={emBarras ? styles.barra : styles.ponto} />}
                  {modo === "linha" && proximo && <span className={styles.segmento} />}
                </span>
                <span className={styles.ano}>{ano}</span>
              </>;
              return <li key={ano} className={styles.coluna} style={estilo}>
                {destino ? <Link className={styles.anoAcionavel} href={destino(ponto.ano)} aria-label={legenda}>{coluna}</Link> :
                  selecionar ? <button className={styles.anoAcionavel} type="button" id={idPonto?.(ponto.ano)} aria-label={legenda}
                    onClick={() => selecionar(ponto.ano)}>{coluna}</button> :
                  <div className={styles.anoTexto}><span className={styles.sr}>{legenda}</span><div aria-hidden="true">{coluna}</div></div>}
              </li>;
            })}
          </ul>
        </div>
      </div>
      {anos.length > porAno.size && <p className={styles.legenda}>As faixas hachuradas indicam anos sem registro na série.</p>}
    </>}
    {semAno.map(ponto => {
      const { ano, total } = ponto;
      const segmentos = emBarras ? segmentosDoPonto(ponto) : [];
      const legenda = [`Sem ano informado · ${quantidade(total)}`, ...segmentos.map(segmento => legendaCategoria(segmento, segmento.total))].join(", ");
      return <div key={String(ano)} className={styles.semAno}>
        {destino ? <Link href={destino(ano)}>{legenda}</Link> :
          selecionar ? <button type="button" id={idPonto?.(ano)} onClick={() => selecionar(ano)}>{legenda}</button> : legenda}
      </div>;
    })}
  </div>;
}
