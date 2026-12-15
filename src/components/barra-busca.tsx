import { useId, type ComponentPropsWithRef, type ReactNode } from "react";
import styles from "./barra-busca.module.css";

export function BarraBusca({ campo, ajuda, className }: {
  campo: Omit<ComponentPropsWithRef<"input">, "id" | "type">;
  ajuda?: ReactNode;
  className?: string;
}) {
  const id = useId();

  return <div className={className ? `${styles.barra} ${className}` : styles.barra}>
    <div className={styles.rotulo}>
      <label htmlFor={id}>Buscar</label>
      {ajuda}
    </div>
    <input {...campo} id={id} type="search" />
    <button type="submit" className={styles.botao} aria-label="Executar busca" title="Executar busca">
      <svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" strokeWidth="1.8"
        strokeLinecap="round" aria-hidden="true"><circle cx="10" cy="10" r="6" /><path d="m15 15 5 5" /></svg>
    </button>
  </div>;
}
