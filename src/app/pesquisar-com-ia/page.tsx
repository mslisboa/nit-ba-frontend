import type { Metadata } from "next";
import { PesquisaMaria } from "@/components/pesquisa-maria";

export const metadata: Metadata = { title: "Pesquisar com IA · JD Local" };

export default function Page() {
  return <PesquisaMaria />;
}
