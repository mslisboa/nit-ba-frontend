"use client";

import Link from "next/link";
import { useState, type CSSProperties } from "react";
import { numero, plural } from "@/lib/apresentacao";
import styles from "./grafico-anual.module.css";

type Ano = number | string | null;
type Ponto<T extends Ano> = { ano: T; total: number };

export function GraficoAnual<T extends Ano>({ itens, rotulo, unidade = ["processo", "processos"],
  destino, selecionar, idPonto }: {
  itens: Ponto<T>[];
  rotulo: string;
  unidade?: [string, string];
  destino?: (ano: T) => string;
  selecionar?: (ano: T) => void;
  idPonto?: (ano: T) => string;
}) {
  const [modo, setModo] = useState<"barras" | "linha">("barras");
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

  return <div className={styles.grafico}>
    {anos.length > 0 && <>
      <div className={styles.controles} role="group" aria-label={`Visualização de ${rotulo.toLowerCase()}`}>
        <button type="button" aria-pressed={modo === "barras"} onClick={() => setModo("barras")}>Barras</button>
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
              const estilo = { "--valor": altura(ponto.total), "--proximo": altura(proximo?.total ?? 0) } as CSSProperties;
              const legenda = `${ano} · ${quantidade(ponto.total)}`;
              const coluna = <>
                <span className={styles.area} aria-hidden="true">
                  <span className={styles.valor}>{numero(ponto.total)}</span>
                  <span className={modo === "barras" ? styles.barra : styles.ponto} />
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
    {semAno.map(({ ano, total }) => {
      const legenda = `Sem ano informado · ${quantidade(total)}`;
      return <div key={String(ano)} className={styles.semAno}>
        {destino ? <Link href={destino(ano)}>{legenda}</Link> :
          selecionar ? <button type="button" id={idPonto?.(ano)} onClick={() => selecionar(ano)}>{legenda}</button> : legenda}
      </div>;
    })}
  </div>;
}
