"use client";

import Link from "next/link";
import { useConsulta } from "@/hooks/use-consulta";
import { dataLegivel, modalidadesGraficosPI, numero } from "@/lib/apresentacao";
import styles from "./inventario-fontes.module.css";

type ArquivoBadepi = {
  dataset_id: string;
  arquivo: string | null;
  pacote: string | null;
  estado: "PROJETADO" | "RAW_NAO_EXTRAIDO";
  registros: number | null;
};

type CargaInpi = {
  modalidade: string;
  conjunto: string;
  edicao: string;
  arquivos: string[];
  registros: number;
  url_fonte: string;
};

type Inventario = {
  badepi: { versao: string | null; verificado_utc: string; url_fonte: string; arquivos: ArquivoBadepi[] } | null;
  rpi: { url_fonte: string; edicoes: {
    numero: number; data_publicacao: string; arquivo: string; registros: number;
  }[] };
  dados_abertos: CargaInpi[];
  ipc: { edicao: string; fonte_en: string; fonte_pt_br: string } | null;
};

const usos: Record<string, string> = {
  BIBLIOGRAFIA: "Título, publicação, números internacionais e vínculos entre pedidos",
  HISTORICO: "Despachos e conferência de inventores",
  IPC: "Classificação IPC",
  IPC_RECLASSIFICACAO: "Reclassificações IPC com histórico dos códigos anteriores",
  SIGILO: "Indicação de sigilo do pedido",
  RESUMOS: "Resumos oficiais e conferência do número e do depósito",
  AUTORIAS: "Nomes dos autores por pedido",
  MRC: "Publicação, concessão, vigência, situação e classificação de Viena",
  DI: "Protocolo, publicação e classificação de Locarno",
};

function LinkFonte({ href, rotulo = "Link oficial" }: { href: string; rotulo?: string }) {
  return <a className={styles.fonte} href={href} target="_blank" rel="noreferrer">{rotulo}</a>;
}

export function InventarioFontes() {
  const { data, erro, repetir } = useConsulta<Inventario>("/api/admin/fontes-cobertura");
  if (!data) return <p role="status">{erro ? <>O inventário de fontes está indisponível.{" "}
    <button className="jd-button" type="button" onClick={repetir}>Tentar novamente</button></> : "Consultando o inventário das fontes…"}</p>;

  const { badepi, rpi, dados_abertos: dadosAbertos, ipc } = data;
  return <>
    <p>O inventário acompanha as cargas ativas no JD. As edições em conferência ficam em{" "}
      <Link href="/admin/atualizacoes">Atualizações dos dados</Link>.</p>
    <details>
      <summary>Arquivos operacionais da BADEPI na base local</summary>
      {badepi ? <>
        <p className="jd-inline">
          {badepi.versao && <strong>Versão {badepi.versao}</strong>}
          <LinkFonte href={badepi.url_fonte} rotulo="Link oficial da BADEPI" />
        </p>
        <p>{numero(badepi.arquivos.filter(arquivo => arquivo.estado === "PROJETADO").length)} de{" "}
          {numero(badepi.arquivos.length)} arquivos com extração e projeção completas. Conferência da carga em{" "}
          {new Date(badepi.verificado_utc).toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" })}.
          As ocorrências são as linhas processadas no ETL de origem.</p>
        <div className={`jd-table-wrap ${styles.tabela}`}>
          <table aria-label="Arquivos da BADEPI na carga ativa">
            <thead><tr><th scope="col">Arquivo BADEPI</th><th scope="col">Cobertura</th><th scope="col">Ocorrências</th></tr></thead>
            <tbody>{badepi.arquivos.map(arquivo => <tr key={arquivo.dataset_id}>
              <th scope="row">{arquivo.arquivo ?? arquivo.dataset_id}{arquivo.pacote && <>
                <br /><small className="jd-muted">{arquivo.pacote}</small></>}</th>
              <td>{arquivo.estado === "PROJETADO" ? "Extração e projeção completas" : "Extração pendente"}</td>
              <td>{arquivo.registros == null ? "Não avaliado" : numero(arquivo.registros)}</td>
            </tr>)}</tbody>
          </table>
        </div>
      </> : <p>O inventário da carga ativa da BADEPI está indisponível.</p>}
    </details>

    <details>
      <summary>Cargas diretas da Revista da Propriedade Industrial (RPI)</summary>
      <p>A tabela mostra os XMLs de patentes carregados diretamente no JD. O histórico também reúne despachos de outras edições da RPI recebidos pela BADEPI e pelos Dados Abertos do INPI.</p>
      <p><LinkFonte href={rpi.url_fonte} rotulo="Link oficial da RPI" /></p>
      {rpi.edicoes.length ? <div className={`jd-table-wrap ${styles.tabela}`}>
        <table aria-label="Edições da RPI carregadas no JD">
          <thead><tr><th scope="col">Revista</th><th scope="col">Publicação</th><th scope="col">Arquivo</th>
            <th scope="col">Despachos carregados</th></tr></thead>
          <tbody>{rpi.edicoes.map(edicao => <tr key={edicao.numero}>
            <th scope="row">RPI {edicao.numero}</th>
            <td className={styles.edicao}>{dataLegivel(edicao.data_publicacao)}</td>
            <td>{edicao.arquivo}</td><td>{numero(edicao.registros)}</td>
          </tr>)}</tbody>
        </table>
      </div> : <p>Sem edições carregadas para o recorte ativo.</p>}
      <p>O JD também usa edições em conferências pontuais. A RPI 2814 documenta a retificação de inventores do pedido 102022010701, e a RPI 2906 confirma a extinção publicada do pedido MU9002752.</p>
    </details>

    <details>
      <summary>Arquivos operacionais dos Dados Abertos do INPI</summary>
      <p>Edições usadas nas fichas e nas autorias. A contagem por pedido inclui os registros conferidos com campos vazios.</p>
      {dadosAbertos.length ? <div className={`jd-table-wrap ${styles.tabela}`}>
        <table aria-label="Arquivos dos Dados Abertos usados no JD">
          <thead><tr><th scope="col">Modalidade e uso</th><th scope="col">Arquivos</th><th scope="col">Edição</th>
            <th scope="col">Cobertura da carga</th><th scope="col">Fonte</th></tr></thead>
          <tbody>{modalidadesGraficosPI.flatMap(([codigo, rotulo]) => dadosAbertos.filter(carga => carga.modalidade === codigo)
            .map(carga => <tr key={`${codigo}-${carga.conjunto}-${carga.edicao}-${carga.url_fonte}`}>
              <th scope="row">{rotulo}<br /><small className="jd-muted">
                {usos[carga.conjunto === "FICHA" ? codigo : carga.conjunto] ?? carga.conjunto}</small></th>
              <td>{carga.arquivos.map(arquivo => <div key={arquivo}>{arquivo}</div>)}</td>
              <td className={styles.edicao}>{dataLegivel(carga.edicao)}</td>
              <td>{numero(carga.registros)} {carga.conjunto === "AUTORIAS" ? "vínculos de autoria" : "pedidos"}</td>
              <td><LinkFonte href={carga.url_fonte} rotulo={carga.conjunto === "AUTORIAS" ? `CSV oficial · ${rotulo}` : `Link oficial · ${rotulo}`} /></td>
            </tr>))}</tbody>
        </table>
      </div> : <p>Sem cargas dos Dados Abertos para o recorte ativo.</p>}
    </details>

    <details>
      <summary>Classificações e fontes de conferência</summary>
      {ipc && <>
        <p><strong>Catálogo IPC {ipc.edicao}</strong> usado nas descrições dos códigos de patentes.</p>
        <p className="jd-inline">
          <LinkFonte href={ipc.fonte_pt_br} rotulo="IPC em português · INPI" />
          <LinkFonte href={ipc.fonte_en} rotulo="IPC em inglês · OMPI" />
        </p>
      </>}
      <p><strong>Locarno</strong> para conferir descrições de desenhos industriais na edição indicada.</p>
      <p><LinkFonte href="https://www.wipo.int/en/web/classification-locarno/" rotulo="Edições de Locarno · OMPI" /></p>
      <p><strong>Arquivos anuais de pedidos de patentes de 2018 a 2020</strong> consultados para conferência histórica.</p>
      <p><LinkFonte href="https://www.gov.br/inpi/pt-br/acesso-a-informacao/dados-abertos/arquivos/documentos/pedidos-de-patentes"
        rotulo="Arquivos anuais · INPI" /></p>
      <p><strong>Tabelas completas dos indicadores de propriedade industrial</strong> consultadas como referência estatística nacional.</p>
      <p><LinkFonte href="https://www.gov.br/inpi/pt-br/inpi-data/dados-e-series-temporais/tabelas-completas-dos-indicadores-de-pi"
        rotulo="Tabelas de indicadores · INPI" /></p>
    </details>
  </>;
}
