import dados from "./amostra-jd.json";
import type { InstituicaoPedido, ModalidadeCriador, PedidoCriador } from "./criadores";

type RegistroAmostra = {
  processo: { processo_id: string; titulo: string | null; numero_original: string; ano_entrada: number | null };
  referencias: string[];
};

export function pedidosCriadoresAmostra(): PedidoCriador[] {
  const codigos: ModalidadeCriador[] = ["PTN", "PRG", "DI"];
  return codigos.flatMap(modalidade => {
    const referencias = new Map(dados.modalidades[modalidade].referencias.map(ref => [ref.id, ref]));
    const processos: RegistroAmostra[] = dados.processos[modalidade];
    return processos.map(({ processo, referencias: ids }) => ({
      processo_id: processo.processo_id,
      modalidade,
      titulo: processo.titulo,
      ano: processo.ano_entrada,
      numero: processo.numero_original.trim(),
      instituicoes: ids.flatMap((id): InstituicaoPedido[] => {
        const referencia = referencias.get(id);
        return referencia ? [{ id, sigla: referencia.sigla, nome: referencia.nome }] : [];
      }),
    }));
  });
}
