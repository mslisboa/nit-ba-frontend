import { Catalogo } from "@/components/observatorio";
export default async function Page({ searchParams }: {
  searchParams: Promise<{ q?: string | string[]; tipo?: string | string[]; estrutura_documentada?: string | string[] }>;
}) {
  const { q, tipo, estrutura_documentada } = await searchParams;
  const consulta = typeof q === "string" ? q.trim().slice(0, 160) : "";
  const referencia = tipo === "UNIDADE" ? "UNIDADE" : "INSTITUIÇÃO";
  const somenteNits = estrutura_documentada === "true";
  return <Catalogo key={JSON.stringify([consulta, referencia, somenteNits])}
    buscaInicial={consulta} tipoInicial={referencia} somenteNits={somenteNits} />;
}
