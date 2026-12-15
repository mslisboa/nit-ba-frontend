import catalogo from "@/lib/dados/ipc-ompi.json";
import { usaBancoJdLocal } from "@/lib/modo-jd";

const titulos: Readonly<Record<string, string>> = catalogo.titulos;

export async function GET(request: Request) {
  const codigos = new URL(request.url).searchParams.getAll("codigo").slice(0, 100);
  if (usaBancoJdLocal()) {
    const base = process.env.JD_API_URL ?? "http://127.0.0.1:43121";
    if (base !== "http://127.0.0.1:43121") return Response.json({ detail: "Destino JD não configurado." }, { status: 503 });
    const params = new URLSearchParams(codigos.map(codigo => ["codigo", codigo]));
    try {
      const response = await fetch(`${base}/api/v1/ipc?${params}`, {
        cache: "no-store", redirect: "error", signal: AbortSignal.timeout(10000),
      });
      return Response.json(await response.json(), { status: response.status });
    } catch {
      return Response.json({ detail: "Catálogo IPC do JD Local indisponível." }, { status: 503 });
    }
  }
  const descricoes = Object.fromEntries(codigos.flatMap(codigo => {
    const partes = /^([A-H]\d{2}[A-Z])\s*(\d{1,4})\/(\d{2,6})$/i.exec(codigo.trim());
    if (!partes) return [];
    const [, subclasse, grupo, subgrupo] = partes;
    const simbolo = subclasse.toUpperCase() + grupo.padStart(4, "0") + subgrupo.padEnd(6, "0");
    return Object.hasOwn(titulos, simbolo) ? [[codigo, titulos[simbolo]]] : [];
  }));
  return Response.json({ edicao: catalogo.edicao, fonte: catalogo.fonte, descricoes, descricoes_pt_br: {} });
}
