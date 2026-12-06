import { dataLegivel, rotuloEtapaPatente } from "@/lib/apresentacao";
import type { EtapaPatente, ItemPI } from "@/lib/pi-types";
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
};

const classificacao: Partial<Record<ItemPI["modalidade"], string>> = {
  PRG: "Tipo de programa", MRC: "Classe Nice", DI: "Locarno", IG: "Classificação WIPO",
};

function resumoDeValores(valores: string[] | undefined, limite = 3) {
  if (!valores?.length) return "Não informado na fonte";
  const texto = valores.slice(0, limite).join(", ");
  return valores.length > limite ? `${texto} · +${valores.length - limite}` : texto;
}

export function ListaProcessosPI({ itens, abrir, rotulo }: {
  itens: ItemCatalogoPI[]; abrir: (id: string) => void; rotulo: string;
}) {
  return <ul className={styles.grade} aria-label={rotulo}>
    {itens.map(p => <li className={styles.card} key={p.processo_id}>
      {p.etapa_inpi && <span className={styles.status} data-estado={p.etapa_inpi.estado}>
        {rotuloEtapaPatente[p.etapa_inpi.estado]}
      </span>}
      <h3 className={styles.tituloCard} id={`titulo-${p.processo_id}`}>{p.titulo || "Título indisponível na fonte"}</h3>
      <dl className={styles.dadosCard}>
        <div><dt>Número do pedido</dt><dd>{p.numero_original}</dd></div>
        <div><dt>Data de depósito</dt><dd>{dataLegivel(p.data_deposito_original) ?? "Não informada na fonte"}</dd></div>
        {(p.modalidade === "PTN" || p.modalidade === "PRG") && <div className={styles.linhaCompleta}>
          <dt>{p.modalidade === "PTN" ? "Inventores" : "Autores"}</dt><dd>{resumoDeValores(p.autores_documentados, 2)}</dd>
        </div>}
        {p.modalidade === "PTN" && <>
          <div><dt>Classificação Internacional de Patentes (IPC)</dt><dd>{resumoDeValores(p.ipc)}</dd></div>
          <div><dt>Campo tecnológico</dt><dd>{resumoDeValores(p.campos_tecnologicos, 2)}</dd></div>
        </>}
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
