import type { Metadata } from "next";
import { PendenteMvp } from "@/features/mvp/pendente";

export const metadata: Metadata = { title: "Criadores · JD Local" };

export default function Page() {
  return <PendenteMvp titulo="Criadores">O catálogo de criadores ainda está pendente de integração. O SIMCC é a fonte prevista, sujeita a alinhamento e validação. Nomes na BADEPI exigem validação para vincular um processo ao cadastro de um criador.</PendenteMvp>;
}
