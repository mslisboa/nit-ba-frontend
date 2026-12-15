import { redirect } from "next/navigation";
import { ConteudoCobertura } from "@/components/conteudo-cobertura";
import { usaBancoJdLocal } from "@/lib/modo-jd";

export default function Page() {
  if (usaBancoJdLocal()) redirect("/admin/cobertura");
  return <ConteudoCobertura />;
}
