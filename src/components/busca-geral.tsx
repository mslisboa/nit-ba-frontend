import styles from "./inicio.module.css";

export function BuscaGeral({ termo = "" }: { termo?: string }) {
  return <form className={styles.busca} action="/buscar" method="get" role="search">
    <label className={styles.campoBusca}>
      <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><circle cx="10" cy="10" r="6" /><path d="m15 15 5 5" /></svg>
      <input aria-label="Termo de busca" type="search" name="q" required minLength={2} maxLength={160} defaultValue={termo}
        placeholder="Buscar por NIT, instituições, propriedade intelectual, criadores e outros" />
    </label>
    <button className="jd-button" type="submit">Buscar</button>
  </form>;
}
