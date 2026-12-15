"use client";

import { useId, useState, type ReactNode } from "react";
import { baseCatalogoPI, CatalogoPI, type FiltrosIniciaisPI, type ModalidadeCatalogo } from "@/components/patentes";
import { MedidaGeral } from "@/components/visao-geral";
import { useConsulta } from "@/hooks/use-consulta";
import { numero } from "@/lib/apresentacao";
import { IconeModalidade } from "./icone-modalidade";
import { ResultadosModalidadesPI } from "./resultados-busca";
import styles from "./visao-geral.module.css";

const principais = [
  ["PTN", "Patentes"], ["PRG", "Programas de computador"],
  ["MRC", "Marcas"], ["OUTRAS", "Outras PI"],
] as const;
const outras = [
  ["DI", "Desenhos industriais", "DI"], ["IG", "Indicações geográficas", "IG"],
  ["TCI", "Topografias de circuitos integrados", "TCI"],
] as const;

type AreaPI = (typeof principais)[number][0];
type OutraPI = (typeof outras)[number][0];
type ContagemPI = { total: number; meta?: { estado_cobertura?: string } };

function useContagemPI(modalidade: ModalidadeCatalogo, ativo = true) {
  return useConsulta<ContagemPI>(ativo ? `${baseCatalogoPI(modalidade)}?por_pagina=1` : null);
}

function mostrarContagem(consulta: ReturnType<typeof useContagemPI>) {
  if (consulta.erro) return "Indisponível";
  if (!consulta.data) return "…";
  if (consulta.data.meta?.estado_cobertura === "SEM_ASSOCIACAO_INSTITUCIONAL_CONFIRMADA") {
    return "A confirmar";
  }
  return numero(consulta.data.total);
}

function CartaoModalidade({ rotulo, icone, indicador, selecionada, selecionar, painel }: {
  rotulo: string; icone: ReactNode; indicador: string; selecionada: boolean; selecionar: () => void; painel: string;
}) {
  const medidaId = useId();
  return <button type="button" className={styles.medida} aria-label={rotulo}
    aria-describedby={`${medidaId}-valor`}
    aria-pressed={selecionada} aria-controls={painel} onClick={selecionar}>
    <MedidaGeral id={medidaId} icone={icone} valor={indicador} rotulo={rotulo} />
  </button>;
}

export function ConsultaPI({ modalidadeInicial, anoInicial, filtrosIniciais, somenteOutras = false, outrasInicial = false, painelId }: {
  modalidadeInicial?: ModalidadeCatalogo; anoInicial?: string; somenteOutras?: boolean;
  filtrosIniciais?: FiltrosIniciaisPI; painelId?: string; outrasInicial?: boolean;
}) {
  const ehOutra = modalidadeInicial === "DI" || modalidadeInicial === "IG" || modalidadeInicial === "TCI";
  const [area, setArea] = useState<AreaPI | null>(somenteOutras || outrasInicial || ehOutra ? "OUTRAS" : (modalidadeInicial ?? null));
  const [outra, setOutra] = useState<OutraPI | null>(ehOutra ? modalidadeInicial : (somenteOutras ? "DI" : null));
  const idGerado = useId();
  const painel = painelId ?? idGerado;
  const modalidade = area === "OUTRAS" ? outra : area;
  const patentes = useContagemPI("PTN", !somenteOutras);
  const programas = useContagemPI("PRG", !somenteOutras);
  const marcas = useContagemPI("MRC", !somenteOutras);
  const desenhos = useContagemPI("DI");
  const indicacoes = useContagemPI("IG");
  const topografias = useContagemPI("TCI");
  const consultasOutras = [desenhos, indicacoes, topografias];
  const totalOutras = consultasOutras.reduce((total, consulta) => total + (consulta.data?.total ?? 0), 0);
  const indicadores = {
    PTN: mostrarContagem(patentes),
    PRG: mostrarContagem(programas),
    MRC: mostrarContagem(marcas),
    DI: mostrarContagem(desenhos),
    IG: mostrarContagem(indicacoes),
    TCI: mostrarContagem(topografias),
    OUTRAS: consultasOutras.some(consulta => consulta.erro) ? "Indisponível" :
      consultasOutras.every(consulta => consulta.data) ? numero(totalOutras) : "…",
  };

  function selecionarModalidade(codigo: ModalidadeCatalogo) {
    if (codigo === "DI" || codigo === "IG" || codigo === "TCI") {
      setArea("OUTRAS");
      setOutra(codigo);
    } else {
      setArea(codigo);
    }
  }

  const cartoes = <>
    {!somenteOutras && <nav className={`${styles.gradeMedidas} ${styles.gradePi} ${styles.seletorPi}`} aria-label="Modalidades de propriedade intelectual">
      {principais.map(([codigo, rotulo]) => <CartaoModalidade key={codigo} rotulo={rotulo} icone={<IconeModalidade modalidade={codigo} />}
        indicador={indicadores[codigo]} selecionada={area === codigo} selecionar={() => setArea(codigo)}
        painel={painel} />)}
    </nav>}
    {area === "OUTRAS" && <nav className={`${styles.gradeMedidas} ${styles.seletorPi}`} aria-label="Outras propriedades intelectuais">
      {outras.map(([codigo, rotulo, icone]) => <CartaoModalidade key={codigo} rotulo={rotulo} icone={<IconeModalidade modalidade={codigo} alternativa={icone} />}
        indicador={indicadores[codigo]} selecionada={outra === codigo} selecionar={() => setOutra(codigo)}
        painel={painel} />)}
    </nav>}
  </>;

  return <CatalogoPI modalidade={modalidade} tituloSecundario anoInicial={anoInicial}
    filtrosIniciais={filtrosIniciais} indicadores={cartoes} painelId={painel}
    modalidadesGerais={area === "OUTRAS" ? outras.map(([codigo]) => codigo) :
      ["PTN", "PRG", "MRC", ...outras.map(([codigo]) => codigo)]}
    voltarTodas={!somenteOutras && area ? () => {
      setArea(null);
      setOutra(null);
    } : undefined}
    resultadosGerais={params => <section className="jd-panel" aria-label="Resultados da busca">
        <h2>Resultados por modalidade</h2>
        <ResultadosModalidadesPI filtros={params.toString()} somenteOutras={area === "OUTRAS"} selecionar={selecionarModalidade} />
    </section>} />;
}

export function OutrasPI() {
  return <ConsultaPI somenteOutras />;
}
