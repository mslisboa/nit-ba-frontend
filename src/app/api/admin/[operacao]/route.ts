import { NextRequest, NextResponse } from "next/server";
import { usaBancoJdLocal } from "@/lib/modo-jd";

async function proxy(request: NextRequest, ctx: { params: Promise<{ operacao: string }> }) {
  const { operacao } = await ctx.params;
  const consultar = request.method === "GET" && ["sessao", "atualizacoes-inpi", "fontes-cobertura", "simulacao-rpi"].includes(operacao);
  const executar = request.method === "POST" && ["login", "sair", "atualizacoes-inpi", "revisao-relatorio-inpi"].includes(operacao);
  if (!usaBancoJdLocal() || (!consultar && !executar)) {
    return NextResponse.json({ detail: "Operação indisponível." }, { status: 404 });
  }
  const permitido = ["http://127.0.0.1:43122", "http://localhost:43122"];
  const origem = request.headers.get("origin");
  if (executar && (!origem || !permitido.includes(origem) || request.headers.get("x-jd-requested-with") !== "gestao")) {
    return NextResponse.json({ detail: "Origem não permitida." }, { status: 403 });
  }
  if (operacao === "login" && process.env.JD_CONSOLE_LOCAL === "1" &&
      !["127.0.0.1:43122", "localhost:43122"].includes(request.headers.get("host") ?? "")) {
    return NextResponse.json({ detail: "Acesso disponível pelo endereço local do JD." }, { status: 403 });
  }
  const base = process.env.JD_API_URL ?? "http://127.0.0.1:43121";
  if (base !== "http://127.0.0.1:43121") {
    return NextResponse.json({ detail: "Destino JD inválido." }, { status: 503 });
  }
  const cookie = request.cookies.get("jd_gestao");
  if (operacao === "sessao" && !cookie) {
    return NextResponse.json({ detail: "Entre com sua conta JD." }, { status: 401, headers: { "Cache-Control": "no-store" } });
  }
  try {
    const body = executar ? await request.text() : undefined;
    const limite = operacao === "revisao-relatorio-inpi" ? 12288 : 4096;
    if (body && Buffer.byteLength(body) > limite) {
      return NextResponse.json({ detail: "Solicitação acima do limite." }, { status: 413 });
    }
    const parametros = operacao === "simulacao-rpi" ? request.nextUrl.search : "";
    const upstream = await fetch(base + "/api/v1/admin/" + operacao + parametros, {
      method: request.method, body, cache: "no-store", redirect: "error", signal: AbortSignal.timeout(12000),
      headers: { "Content-Type": "application/json", "X-JD-Requested-With": "gestao",
        ...(cookie ? { Cookie: "jd_gestao=" + cookie.value } : {}), ...(origem ? { Origin: origem } : {}) },
    });
    const response = NextResponse.json(await upstream.json(), { status: upstream.status,
      headers: { "Cache-Control": "no-store" } });
    for (const value of upstream.headers.getSetCookie()) response.headers.append("Set-Cookie", value);
    return response;
  } catch {
    return NextResponse.json({ detail: "Gestão temporariamente indisponível." }, { status: 503 });
  }
}

export const GET = proxy;
export const POST = proxy;
