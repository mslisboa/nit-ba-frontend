"use client";

import Link from "next/link";
import { useConsulta } from "@/hooks/use-consulta";
import { dataLegivel, modalidadesGraficosPI, numero } from "@/lib/apresentacao";
import type { CatalogoCriadoresData } from "@/lib/criadores";
import type { CoberturaData, Lista, PresencaTerritorialData } from "@/lib/types";
import type { ResumoCatalogoPI } from "./patentes";
import { FaixaGeral } from "./visao-geral";
import { InventarioFontes } from "./inventario-fontes";

function valorCobertura(valor: number | undefined, erro?: string) {
  return valor === undefined ? erro ? "Indisponível" : "Consultando…" : numero(valor);
}

function useResumoPI(modalidade: (typeof modalidadesGraficosPI)[number][0]) {
  const catalogo = modalidade === "PTN" ? "patentes" : `pi-catalogos/${modalidade}`;
  return useConsulta<Pick<ResumoCatalogoPI, "total" | "meta">>(`/api/jd/${catalogo}/resumo`);
}

export function Cobertura({ consoleJd = false }: { consoleJd?: boolean }) {
  const base = useConsulta<CoberturaData>("/api/jd/cobertura");
  const instituicoes = useConsulta<Pick<Lista, "total">>("/api/jd/instituicoes?por_pagina=1");
  const campi = useConsulta<Pick<Lista, "total">>("/api/jd/instituicoes?tipo=UNIDADE&por_pagina=1");
  const presenca = useConsulta<PresencaTerritorialData>("/api/jd/presenca-territorial");
  const criadores = useConsulta<Pick<CatalogoCriadoresData, "totais">>("/api/jd/criadores?por_pagina=1");
  const consultasPI = {
    PTN: useResumoPI("PTN"), PRG: useResumoPI("PRG"), MRC: useResumoPI("MRC"),
    DI: useResumoPI("DI"), IG: useResumoPI("IG"), TCI: useResumoPI("TCI"),
  };
  const totaisPI = Object.values(consultasPI);
  const totalPedidos = totaisPI.every(consulta => consulta.data)
    ? totaisPI.reduce((soma, consulta) => soma + (consulta.data?.total ?? 0), 0) : undefined;
  const totalTerritorios = presenca.data && new Set(presenca.data.items.map(item => item.territorio)).size;
  const baseLocal = base.data?.ambiente === "JD" ? base.data : undefined;
  const dataExportacao = base.data?.ambiente === "AMOSTRA" ? dataLegivel(base.data.data) : null;
  const autoria = criadores.data?.totais;

  return <>
    <FaixaGeral titulo="Fontes e cobertura" />

    {dataExportacao && <p>Recorte público do JD exportado em <strong>{dataExportacao}</strong>.</p>}
    {baseLocal && <p>Consulta na base local do JD. Cadastro institucional carregado em{" "}
      <strong>{new Date(baseLocal.atualizado_em_utc).toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" })}</strong>.</p>}
    {base.erro && <p role="status">A informação sobre a carga está indisponível.{" "}
      <button className="jd-button" type="button" onClick={base.repetir}>Tentar novamente</button></p>}

    <section className="jd-panel" aria-labelledby="fonte-pi">
      <h2 id="fonte-pi">Propriedade intelectual</h2>
      <p>Os pedidos vêm da Base de Dados de Propriedade Intelectual do INPI (BADEPI).
        O recorte baiano reúne processos com vínculo institucional elegível. Cada processo é contado uma vez no catálogo geral
        e pode aparecer em mais de um perfil institucional.</p>
      <div className="jd-table-wrap">
        <table>
          <thead><tr><th scope="col">Modalidade</th><th scope="col">Pedidos no recorte</th></tr></thead>
          <tbody>
            {modalidadesGraficosPI.map(([codigo, rotulo]) => {
              const { data, erro } = consultasPI[codigo];
              return <tr key={codigo}><th scope="row">{rotulo}</th>
                <td>{data?.meta?.estado_cobertura === "SEM_ASSOCIACAO_INSTITUCIONAL_CONFIRMADA"
                  ? "Vínculo institucional a confirmar" : valorCobertura(data?.total, erro)}</td></tr>;
            })}
          </tbody>
          <tfoot><tr><th scope="row">Total</th>
            <td><strong>{valorCobertura(totalPedidos, totaisPI.find(consulta => consulta.erro)?.erro)}</strong></td></tr></tfoot>
        </table>
      </div>
      <p>Os gráficos agrupam os pedidos pelo ano de entrada. O histórico dos processos reúne atos com referência à Revista
        da Propriedade Industrial (RPI), quando disponível. A situação jurídica atual exige consulta ao INPI.</p>
      <p className="jd-inline">
        <a className="jd-source" href="https://www.gov.br/inpi/pt-br/inpi-data/dados-e-series-temporais/badepi">BADEPI · INPI</a>
        <a className="jd-source" href="https://revistas.inpi.gov.br/rpi/">Revista da Propriedade Industrial · INPI</a>
        <Link className="jd-source" href="/propriedade-intelectual">Consultar os pedidos</Link>
      </p>
    </section>

    <section className="jd-panel" aria-labelledby="fonte-criadores">
      <h2 id="fonte-criadores">Criadores</h2>
      <p>{autoria ? <><strong>{numero(autoria.nomes)} nomes</strong> em <strong>{numero(autoria.pedidos)} pedidos com autoria</strong>,
        vinculados a {numero(autoria.instituicoes)} instituições.</> : valorCobertura(undefined, criadores.erro)}</p>
      <p>O catálogo combina os inventores de patentes da BADEPI com os arquivos de autores de programas de computador
        e desenhos industriais dos Dados Abertos do INPI. Os registros são agrupados pelo nome documentado e podem reunir homônimos.
        O vínculo institucional é o do pedido. Um nome pode aparecer em mais de um perfil institucional.</p>
      <p className="jd-inline">
        <a className="jd-source" href="https://dadosabertos.inpi.gov.br/index/programas_de_computador/">Autores de programas de computador · INPI</a>
        <a className="jd-source" href="https://dadosabertos.inpi.gov.br/index/desenhos_industriais/">Autores de desenhos industriais · INPI</a>
        <Link className="jd-source" href="/pesquisadores">Consultar criadores</Link>
      </p>
    </section>

    <section className="jd-panel" aria-labelledby="fonte-instituicoes">
      <h2 id="fonte-instituicoes">NITs, instituições e territórios</h2>
      <ul>
        <li>Instituições mapeadas <strong>{valorCobertura(instituicoes.data?.total, instituicoes.erro)}</strong></li>
        <li>Campi e unidades referenciados separadamente <strong>{valorCobertura(campi.data?.total, campi.erro)}</strong></li>
        <li>Territórios de Identidade com presença documentada{" "}
          <strong>{totalTerritorios === undefined ? valorCobertura(undefined, presenca.erro) : `${numero(totalTerritorios)} de 27`}</strong></li>
      </ul>
      <p>Os perfis reúnem informações de portais institucionais, páginas dos NITs e documentos de políticas de inovação.
        O mapa associa as sedes e unidades documentadas aos Territórios de Identidade da SEI e da SEPLAN.
        A cobertura de atendimento do NIT e seu acompanhamento de pedidos exigem evidências específicas.</p>
      <p className="jd-inline">
        <Link className="jd-source" href="/instituicoes">Consultar perfis e fontes institucionais</Link>
        <a className="jd-source" href="https://www.ba.gov.br/seplan/iniciativas/acesse-informacoes-sobre-territorios-de-identidade-planejamento-e-gestao-territorial-0">Territórios de Identidade · SEI Bahia / SEPLAN</a>
      </p>
    </section>

    <section className="jd-panel" aria-labelledby="integracoes-pendentes">
      <h2 id="integracoes-pendentes">Integrações pendentes</h2>
      <p>Os perfis de criadores oferecem busca externa no SIMCC. Formação, pós-graduação, Currículo Lattes e ORCID aguardam integração.</p>
      <p>Os catálogos de tecnologias, serviços e equipe, formação e eventos dos NITs ainda estão pendentes. A busca com a MarIA aguarda conexão com a API.</p>
    </section>

    {(consoleJd || !!base.data?.limites.length) && <section className="jd-panel" aria-labelledby="cobertura-tecnica">
      <h2 id="cobertura-tecnica">Detalhes técnicos</h2>
      {!!base.data?.limites.length && <details>
        <summary>Limites da base e critérios do recorte</summary>
        <ul>{base.data.limites.map(limite => <li key={limite}>{limite}</li>)}</ul>
      </details>}
      {consoleJd && <InventarioFontes />}
    </section>}
  </>;
}
