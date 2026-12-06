import type { Metadata } from "next";
import { BuscaGeral } from "@/components/busca-geral";
import { ResultadosBusca } from "@/components/resultados-busca";
import { FaixaGeral } from "@/components/visao-geral";

export const metadata: Metadata = { title: "Busca geral · JD Local" };

export default async function Page({ searchParams }: { searchParams: Promise<{ q?: string | string[] }> }) {
  const { q } = await searchParams;
  const termo = typeof q === "string" ? q.trim().slice(0, 160) : "";

  return <>
    <FaixaGeral titulo="Busca geral" />
    <BuscaGeral key={termo} termo={termo} />
    {termo.length >= 2 ? <ResultadosBusca termo={termo} /> : <p>Digite pelo menos dois caracteres para buscar.</p>}
  </>;
}
