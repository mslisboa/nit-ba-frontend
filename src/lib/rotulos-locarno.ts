const locarno10 = "https://www.wipo.int/edocs/pubdocs/en/wipo_pub_501_10.pdf#page=37";
const locarno11 = "https://inpi.justica.gov.pt/Portals/6/PDF%20INPI/Classifica%C3%A7%C3%B5es%20internacionais%20e%20listas%20de%20classes/Lista%20Classes%20e%20Lista%20Classes%20e%20Subclasses%20com%20notas%20explicativas_PT.pdf?ver=2018-01-24-104226-747";
const locarno15 = "https://locpub.wipo.int/enfr/pdf-download.pdf?dateInForce=20250101&lang=en&tab=class_headings";

const edicoes: Record<string, { fonte: string; classes: Record<string, string> }> = {
  "10.2014": { fonte: locarno10, classes: { "21-01": "Jogos e brinquedos" } },
  "11.2017": { fonte: locarno11, classes: {
    "13-02": "Transformadores, retificadores, pilhas e baterias",
    "14-01": "Aparelhos para gravar ou reproduzir sons ou imagens",
    "14-03": "Aparelhos de telecomunicação e controle remoto sem fio, amplificadores de rádio",
    "15-05": "Máquinas para lavar, limpar ou secar",
    "21-01": "Jogos e brinquedos",
    "24-01": "Aparelhos e instalações para médicos, hospitais ou laboratórios",
    "24-02": "Instrumentos médicos, instrumentos e utensílios de laboratório",
  } },
  "15": { fonte: locarno15, classes: {
    "06-07": "Espelhos e molduras",
    "14-01": "Aparelhos para gravar ou reproduzir sons ou imagens",
    "21-01": "Jogos e brinquedos",
  } },
};

export function locarnoPorEdicao(edicao: string | undefined, codigo: string) {
  const tabela = edicao && Object.hasOwn(edicoes, edicao) ? edicoes[edicao] : undefined;
  if (tabela && Object.hasOwn(tabela.classes, codigo)) return { descricao: tabela.classes[codigo], fonte: tabela.fonte };
}
