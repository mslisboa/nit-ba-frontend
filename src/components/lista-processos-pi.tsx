import { dataLegivel, situacaoPatente } from "@/lib/apresentacao";
import type { EtapaPatente, ItemPI } from "@/lib/pi-types";
import { NumeroPedidoPI } from "./numero-pedido-pi";
import styles from "./processos-pi.module.css";

export type ItemCatalogoPI = ItemPI & {
  titulo: string | null;
  compartilhado: boolean;
  instituicoes_confirmadas: { sigla: string; nome: string; ancora_bahia: boolean }[];
  codigos_classificacao: string[];
  campos_modalidade: Record<string, string | null>;
  data_deposito_original?: string | null;
  autores_documentados?: string[];
  etapa_inpi?: EtapaPatente;
  ipc?: string[];
  campos_tecnologicos?: string[];
  trecho_resumo_busca?: { antes: string; destaque: string; depois: string };
};

const classificacao: Partial<Record<ItemPI["modalidade"], string>> = {
  PRG: "Tipo de programa", MRC: "Classe Nice", DI: "Locarno", IG: "Classificação WIPO",
};

function resumoDeValores(valores: string[] | undefined, limite = 3) {
  if (!valores?.length) return "Não informado na fonte";
  const texto = valores.slice(0, limite).join(", ");
  return valores.length > limite ? `${texto} · +${valores.length - limite}` : texto;
}

function resumoDeAutores(autores: string[] | undefined) {
  if (!autores?.length) return "Não informado na fonte";
  const adicionais = autores.length - 2;
  return <>
    {autores.slice(0, 2).join(", ")}
    {adicionais > 0 && <>{" "}<span className={styles.autoresAdicionais}
      title={`Mais ${adicionais} ${adicionais === 1 ? "autor" : "autores"}`}>+{adicionais}</span></>}
  </>;
}

export function TrechoBuscaPatente({ trecho }: { trecho: NonNullable<ItemCatalogoPI["trecho_resumo_busca"]> }) {
  return <p className={styles.trechoBusca}>
    <strong>No resumo oficial</strong>{" "}
    {trecho.antes}<mark>{trecho.destaque}</mark>{trecho.depois}
  </p>;
}

export function ListaProcessosPI({ itens, abrir, rotulo }: {
  itens: ItemCatalogoPI[]; abrir: (id: string) => void; rotulo: string;
}) {
  return <ul className={styles.grade} aria-label={rotulo}>
    {itens.map(p => <li className={styles.card} key={p.processo_id}>
      {p.etapa_inpi && <span className={styles.status} data-estado={p.etapa_inpi.estado}>
        Status: {situacaoPatente[p.etapa_inpi.estado].rotulo}
      </span>}
      <h3 className={styles.tituloCard} id={`titulo-${p.processo_id}`}>{p.titulo || "Título indisponível na fonte"}</h3>
      {p.trecho_resumo_busca && <TrechoBuscaPatente trecho={p.trecho_resumo_busca} />}
      <dl className={styles.dadosCard}>
        <div><dt>Número do pedido no INPI</dt><dd><NumeroPedidoPI numero={p.numero_original} /></dd></div>
        <div><dt>Data de depósito</dt><dd>{dataLegivel(p.data_deposito_original) ?? "Não informada na fonte"}</dd></div>
        {(p.modalidade === "PTN" || p.modalidade === "PRG" || !!p.autores_documentados?.length) && <div className={styles.linhaCompleta}>
          <dt>{p.modalidade === "PTN" ? "Criadores" : "Autores"}</dt><dd>{resumoDeAutores(p.autores_documentados)}</dd>
        </div>}
        {classificacao[p.modalidade] && <div className={styles.linhaCompleta}>
          <dt>{classificacao[p.modalidade]}</dt><dd>{resumoDeValores(p.codigos_classificacao)}</dd>
        </div>}
        {p.instituicoes_confirmadas.length > 0 && <div className={styles.linhaCompleta}>
          <dt>{p.instituicoes_confirmadas.length === 1 ? "Instituição" : "Instituições"}</dt>
          <dd>{p.instituicoes_confirmadas.map(i => i.sigla).join(", ")}</dd>
        </div>}
        {p.modalidade === "IG" && p.campos_modalidade.TIPO_IG && <div><dt>Tipo de IG</dt><dd>{p.campos_modalidade.TIPO_IG}</dd></div>}
        {p.modalidade === "TCI" && p.campos_modalidade.CODSERVICO && <div><dt>Serviço protocolado</dt><dd>{p.campos_modalidade.CODSERVICO}</dd></div>}
      </dl>
      <button type="button" className={styles.abrirCard} id={`abrir-${p.processo_id}`} onClick={() => abrir(p.processo_id)}
        aria-describedby={`titulo-${p.processo_id}`} aria-label={`Ver detalhe de ${p.numero_original}`} aria-haspopup="dialog">
        Ver detalhes
      </button>
    </li>)}
  </ul>;
}
