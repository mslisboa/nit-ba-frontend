import { NextRequest, NextResponse } from "next/server";
import { nomesPublicosInpi } from "@/lib/autoria-inpi";
import { pedidosCriadoresAmostra } from "@/lib/criadores-amostra";
import { fichaAmostra } from "@/lib/consulta-amostra";
import { consultarCriadores, contarCriadoresPorInstituicao, normalizarNomeCriador, type PedidoCriador } from "@/lib/criadores";
import { usaBancoJdLocal } from "@/lib/modo-jd";

export async function GET(request: NextRequest) {
  try {
    const params = request.nextUrl.searchParams;
    const resumoInstitucional = params.get("resumo") === "instituicoes";
    const perfil = resumoInstitucional ? null : params.get("perfil");
    const local = usaBancoJdLocal();
    let pedidos: PedidoCriador[];
    if (local) {
      const base = process.env.JD_API_URL ?? "http://127.0.0.1:43121";
      if (base !== "http://127.0.0.1:43121") {
        return NextResponse.json({ detail: "Destino JD não configurado." }, { status: 503 });
      }
      const resposta = await fetch(`${base}/api/v1/criadores/pedidos${perfil ? "?fichas=true" : ""}`, {
        cache: "no-store", redirect: "error", signal: AbortSignal.timeout(12000),
      });
      if (!resposta.ok) throw new Error("Pedidos indisponíveis no JD.");
      ({ pedidos } = await resposta.json());
    } else {
      pedidos = pedidosCriadoresAmostra();
    }

    const nomesDoPedido = (pedido: PedidoCriador) => pedido.autores_documentados ?? nomesPublicosInpi(pedido.processo_id);
    const autorias = pedidos.flatMap(pedido => nomesDoPedido(pedido).map(nome => ({
      chave: `inpi:${normalizarNomeCriador(nome)}`, nome, pedido,
    })));
    if (resumoInstitucional) {
      return NextResponse.json(contarCriadoresPorInstituicao(autorias), {
        headers: { "Cache-Control": "no-store" },
      });
    }
    const resultado = consultarCriadores(autorias, params);
    if (perfil) for (const criador of resultado.items) {
      criador.pedidos = criador.pedidos.map(pedido => {
        const ficha = local ? pedido.ficha : fichaAmostra(pedido.modalidade, pedido.processo_id);
        return ficha ? { ...pedido, ficha: { ...ficha, autores_documentados: nomesDoPedido(pedido) } } : pedido;
      });
    }
    return NextResponse.json(resultado, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch {
    return NextResponse.json({ detail: "Catálogo de criadores temporariamente indisponível." }, { status: 503 });
  }
}
