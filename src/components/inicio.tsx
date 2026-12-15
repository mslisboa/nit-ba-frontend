"use client";

import Link from "next/link";
import { BuscaGeral } from "./busca-geral";
import { AtualizacoesInicio } from "./atualizacoes-inicio";
import { IconeModalidade } from "./icone-modalidade";
import { IconePanorama, type CategoriaPanorama } from "./icone-panorama";
import { useConsulta } from "@/hooks/use-consulta";
import { numero } from "@/lib/apresentacao";
import type { CatalogoCriadoresData } from "@/lib/criadores";
import type { PresencaTerritorialData } from "@/lib/types";
import { PresencaTerritorial } from "./presenca-territorial";
import { MedidaGeral } from "./visao-geral";
import mapa from "@/lib/territorios-mapa.json";
import styles from "./inicio.module.css";
import geral from "./visao-geral.module.css";

function Indicador({ destino, valor, repetir, categoria, ...medida }: {
  destino: string; valor: string; repetir?: () => void;
  rotulo: string; categoria: CategoriaPanorama; detalhe: string;
}) {
  return <article className={styles.indicador}>
    <Link className={`${geral.medida} ${styles.cartaoIndicador}`} href={destino}>
      <MedidaGeral {...medida} icone={<IconePanorama categoria={categoria} />} valor={valor} />
    </Link>
    {repetir && <button type="button" onClick={repetir}>Tentar novamente</button>}
  </article>;
}

function useTotal(caminho: string) {
  const separador = caminho.includes("?") ? "&" : "?";
  return useConsulta<{ total: number }>(`/api/jd/${caminho}${separador}por_pagina=1`);
}

function valorIndicador(total: number | undefined, erro?: string) {
  return total === undefined ? erro ? "Indisponível" : "…" : numero(total);
}

function Panorama() {
  const nits = useTotal("instituicoes?estrutura_documentada=true");
  const instituicoes = useTotal("instituicoes");
  const criadores = useConsulta<Pick<CatalogoCriadoresData, "totais">>("/api/jd/criadores?por_pagina=1");
  const territorios = useConsulta<PresencaTerritorialData>("/api/jd/presenca-territorial");
  const patentes = useTotal("patentes");
  const programas = useTotal("pi-catalogos/PRG");
  const marcas = useTotal("pi-catalogos/MRC");
  const desenhos = useTotal("pi-catalogos/DI");
  const modalidades = [patentes, programas, marcas, desenhos];
  const falhasPi = modalidades.filter(modalidade => modalidade.erro);
  const totalPi = modalidades.every(modalidade => modalidade.data)
    ? modalidades.reduce((total, modalidade) => total + (modalidade.data?.total ?? 0), 0)
    : undefined;
  const totalTerritorios = territorios.data && new Set(territorios.data.items.map(item => item.territorio)).size;

  return <section className={styles.panorama} aria-labelledby="titulo-panorama">
    <h2 id="titulo-panorama">Panorama do recorte</h2>
    <div className={`${geral.gradeMedidas} ${styles.gradePanorama}`}>
      <Indicador rotulo="NITs" categoria="nit-n" destino="/instituicoes" detalhe="Instituições com NIT ou estrutura de inovação documentada"
        valor={valorIndicador(nits.data?.total, nits.erro)} repetir={nits.erro ? nits.repetir : undefined} />
      <Indicador rotulo="Instituições" categoria="instituicoes" destino="/instituicoes" detalhe="Referências institucionais mapeadas"
        valor={valorIndicador(instituicoes.data?.total, instituicoes.erro)} repetir={instituicoes.erro ? instituicoes.repetir : undefined} />
      <Indicador rotulo="Territórios com presença" categoria="territorios" destino="/#presenca-territorial" detalhe="Com vínculo publicado de sede, campus ou unidade"
        valor={territorios.data ? `${totalTerritorios} de ${mapa.length}` : valorIndicador(undefined, territorios.erro)} repetir={territorios.erro ? territorios.repetir : undefined} />
      <Indicador rotulo="Criadores" categoria="criadores" destino="/pesquisadores" detalhe="Nomes documentados em pedidos de propriedade intelectual"
        valor={valorIndicador(criadores.data?.totais.nomes, criadores.erro)} repetir={criadores.erro ? criadores.repetir : undefined} />
      <Indicador rotulo="Ativos de PI" categoria="ativos-pi" destino="/propriedade-intelectual" detalhe="Pedidos de patentes, software, marcas e desenhos industriais no recorte baiano"
        valor={valorIndicador(totalPi, falhasPi[0]?.erro)} repetir={falhasPi.length ? () => falhasPi.forEach(modalidade => modalidade.repetir()) : undefined} />
    </div>
  </section>;
}

export function Inicio() {
  return <div className={styles.inicio}>
    <section className={styles.hero}>
      <div className={styles.apresentacao}>
        <h1>Explore os Núcleos de Inovação na <span className={styles.bahia}>Bahia</span></h1>
        <BuscaGeral />
        <nav className={styles.atalhos} aria-label="Atalhos por categoria">
          <Link href="/instituicoes?estrutura_documentada=true"><IconePanorama categoria="nit-n" inline />NITs</Link>
          <Link href="/instituicoes"><IconePanorama categoria="instituicoes" inline />Instituições</Link>
          <Link href="/propriedade-intelectual"><IconePanorama categoria="ativos-pi" inline />Propriedade intelectual</Link>
          <Link href="/pesquisadores"><IconePanorama categoria="criadores" inline />Criadores</Link>
          <Link href="/propriedade-intelectual?modalidade=PTN#consulta-pi"><IconeModalidade modalidade="PTN" inline />Patentes</Link>
          <Link href="/propriedade-intelectual?modalidade=PRG#consulta-pi"><IconeModalidade modalidade="PRG" inline />Programas de computador</Link>
          <Link href="/propriedade-intelectual?modalidade=MRC#consulta-pi"><IconeModalidade modalidade="MRC" inline />Marcas</Link>
          <Link href="/indicadores"><IconePanorama categoria="dados-graficos" inline />Dados Gráficos</Link>
        </nav>
      </div>
      <aside className={styles.destaqueTerritorial}>
        <div className={styles.orbita} aria-hidden="true">
          <i><span /></i><i><span /></i><i><span /></i><b>BA</b>
        </div>
        <strong>Um estado.<br />Muitas conexões.</strong>
        <p>{mapa.length} Territórios de Identidade para descobrir.</p>
        <a href="#presenca-territorial">Explorar os territórios</a>
      </aside>
    </section>
    <Panorama />
    <AtualizacoesInicio />
    <PresencaTerritorial id="presenca-territorial" />
  </div>;
}
