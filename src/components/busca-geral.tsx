import { useId } from "react";
import styles from "./inicio.module.css";

export function BuscaGeral({ termo = "" }: { termo?: string }) {
  const id = useId();
  return <form className={styles.busca} action="/buscar" method="get" role="search">
    <label className={styles.rotuloBusca} htmlFor={id}>Buscar</label>
    <input id={id} type="search" name="q" required minLength={2} maxLength={160} defaultValue={termo}
      placeholder="NIT, instituições, propriedade intelectual, criadores e outros" />
    <button className="jd-button" type="submit" aria-label="Executar busca" title="Executar busca">
      <svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><circle cx="10" cy="10" r="6" /><path d="m15 15 5 5" /></svg>
    </button>
  </form>;
}
