import { describe, expect, it, vi } from "vitest";
import { GET } from "@/app/api/ipc/route";
import { descricaoClassificacao } from "@/lib/rotulos-patentes";

describe("catálogo local de IPC", () => {
  it("normaliza os símbolos do pedido e encontra códigos fora do mapa em português", async () => {
    const params = new URLSearchParams([
      ["codigo", " a23f 3/16 "],
      ["codigo", "H04L9/32"],
      ["codigo", "SEM IPC"],
    ]);
    const dados = await (await GET(new Request(`http://localhost/api/ipc?${params}`))).json();
    expect(dados.edicao).toBe("2026.01");
    expect(dados.descricoes).toEqual({
      " a23f 3/16 ": expect.stringContaining("Tea extraction"),
      "H04L9/32": expect.any(String),
    });
  });

  it("consulta o PostgreSQL via API JD no modo local e repassa o título em português", async () => {
    vi.stubEnv("JD_DADOS", "local");
    vi.stubEnv("JD_API_URL", "http://127.0.0.1:43121");
    const dados = { edicao: "2026.01", descricoes_pt_br: { "A23F 3/18": "Extração dos constituintes do chá solúveis em água" } };
    const fetchJd = vi.fn(async () => Response.json(dados));
    vi.stubGlobal("fetch", fetchJd);
    try {
      const resposta = await GET(new Request("http://localhost/api/ipc?codigo=A23F+3%2F18"));
      expect(await resposta.json()).toEqual(dados);
      expect(fetchJd).toHaveBeenCalledWith("http://127.0.0.1:43121/api/v1/ipc?codigo=A23F+3%2F18", expect.any(Object));
    } finally {
      vi.unstubAllEnvs();
      vi.unstubAllGlobals();
    }
  });

  it("devolve o resumo em português no código mostrado na ficha", () => {
    expect(descricaoClassificacao("IPC", "A23F 3/16")).toBe(
      "Extração de chá, tratamento de extratos e produção de chá instantâneo",
    );
  });
});
