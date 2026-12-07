import autoria from "./criadores-publicos-inpi.json";

const autoriaPublica: Record<string, string[]> = autoria.processos;

export const nomesPublicosInpi = (processoId: string) => autoriaPublica[processoId] ?? [];
