// INPI, dicionário BADEPI Patentes, seção PTN_CLASSIFICACOES (CAMPO_TEC).
const camposTecnologicos: Record<string, string> = {
  1: "Engenharia elétrica e energia", 2: "Tecnologia audiovisual", 3: "Telecomunicações",
  4: "Comunicação digital", 5: "Processos básicos de comunicação", 6: "Informática",
  7: "TI para gestão", 8: "Semicondutores", 9: "Ótica", 10: "Medidas",
  11: "Análise de materiais biológicos", 12: "Controle", 13: "Tecnologia médica",
  14: "Química orgânica fina", 15: "Biotecnologia", 16: "Produtos farmacêuticos",
  17: "Química macromolecular e polímeros", 18: "Química de alimentos", 19: "Química de materiais básicos",
  20: "Materiais e metalurgia", 21: "Tecnologia de superfícies e revestimentos",
  22: "Microestruturas e nanotecnologia", 23: "Engenharia química", 24: "Tecnologias ambientais",
  25: "Manejo", 26: "Máquinas-ferramenta", 27: "Motores, bombas e turbinas", 28: "Máquinas têxteis e de papel",
  29: "Outras máquinas especiais", 30: "Processos e equipamentos térmicos", 31: "Elementos mecânicos",
  32: "Transporte", 33: "Móveis e jogos", 34: "Outros bens de consumo", 35: "Engenharia civil",
};

// Descrições resumidas da IPC, publicação da OMPI, grupos C12M 1/22 e G01N 1/22.
const descricoesIpc: Record<string, string> = {
  "C12M1/22": "Placas de Petri",
  "G01N1/22": "Coleta de amostras no estado gasoso",
};

export function nomeCampoTecnologico(valor: string) {
  const codigo = valor.trim();
  return Object.hasOwn(camposTecnologicos, codigo) ? camposTecnologicos[codigo] : codigo;
}

export function descricaoClassificacao(dimensao: string, codigo: string, original?: string | null) {
  const descricao = original?.trim();
  if (descricao) return descricao;
  if (dimensao === "CAMPO_TEC" && Object.hasOwn(camposTecnologicos, codigo.trim())) return nomeCampoTecnologico(codigo);
  if (dimensao === "IPC") return descricoesIpc[codigo.replace(/\s+/g, "").toUpperCase()];
}

export function nomeDespachoPatente(codigo: string | null) {
  switch (codigo?.trim()) {
    case "6.1": return "Exigência técnica publicada";
    case "7.1": return "Ciência de parecer publicada";
    case "9.1": return "Deferimento publicado";
    case "16.1": return "Concessão publicada";
  }
}
