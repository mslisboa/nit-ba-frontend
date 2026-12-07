import Image from "next/image";
import type { ModPI } from "@/lib/pi-types";
import styles from "./icone-modalidade.module.css";

const arquivos: Partial<Record<ModPI, string>> = {
  PTN: "patentes.png",
  PRG: "programas-de-computador.png",
  MRC: "marcas.png",
  DI: "desenhos-industriais.png",
};

export function IconeModalidade({ modalidade, inline = false, alternativa }: {
  modalidade: ModPI | "OUTRAS"; inline?: boolean; alternativa?: string;
}) {
  const classe = inline ? `${styles.icone} ${styles.inline}` : styles.icone;
  if (modalidade === "OUTRAS") return <svg className={classe} viewBox="0 0 24 24" width="18" height="18" fill="none"
    stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="m12 3 9 5-9 5-9-5 9-5Zm-9 9 9 5 9-5M3 16l9 5 9-5" />
  </svg>;
  const arquivo = arquivos[modalidade];
  if (!arquivo) return alternativa ?? null;
  return <Image className={classe} src={`/logos/pi/${arquivo}`}
    width={18} height={18} alt="" unoptimized />;
}
