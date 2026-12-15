import { BarraBusca } from "./barra-busca";
import styles from "./inicio.module.css";

export function BuscaGeral({ termo = "" }: { termo?: string }) {
  return <form className={styles.busca} action="/buscar" method="get" role="search">
    <BarraBusca campo={{ name: "q", required: true, minLength: 2, maxLength: 160, defaultValue: termo,
      placeholder: "NIT, instituições, propriedade intelectual, criadores e outros" }} />
  </form>;
}
