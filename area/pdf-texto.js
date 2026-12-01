// Extrai o texto de um PDF em linhas, na ordem de leitura, usando o pdf.js.
// Funciona no navegador e no Node (recebe a biblioteca pdf.js já carregada).
//
// lerTextoPdf devolve duas leituras do mesmo PDF:
//   - linhas: cada altura da página vira uma linha (as colunas lado a lado ficam na mesma linha)
//   - colunas: a metade esquerda da página inteira primeiro e depois a direita (faturas em duas colunas, como a
//     do Itaú, onde a lista de compras continua na coluna da direita)
// senha: a senha do PDF protegido. Só é usada para abrir o arquivo nesta leitura e não fica guardada em lugar
// nenhum. Sem senha (ou com a senha errada), o pdf.js lança PasswordException (code 1: pede senha; 2: senha errada).

const TOLERANCIA_Y = 2.5; // diferença máxima de altura para considerar a mesma linha

function montarLinhas(itens) {
  // agrupa por altura (y), de cima para baixo
  const ordem = [...itens].sort((a, b) => b.y - a.y || a.x - b.x);
  const grupos = [];
  for (const item of ordem) {
    const g = grupos.find((gr) => Math.abs(gr.y - item.y) <= TOLERANCIA_Y);
    if (g) g.itens.push(item);
    else grupos.push({ y: item.y, itens: [item] });
  }
  grupos.sort((a, b) => b.y - a.y);

  const linhas = [];
  for (const g of grupos) {
    g.itens.sort((a, b) => a.x - b.x);
    let linha = "";
    let fim = null;
    for (const it of g.itens) {
      if (fim !== null) {
        const vao = it.x - fim;
        // vão grande separa colunas (dois espaços); vão pequeno é espaço comum
        linha += vao > it.h * 1.2 ? "  " : vao > it.h * 0.15 ? " " : "";
      }
      linha += it.s;
      fim = it.x + it.w;
    }
    linhas.push(linha.replace(/\s+$/, ""));
  }
  return linhas;
}

export async function lerTextoPdf(pdfjs, dados, { senha = null } = {}) {
  // O pdf.js pode transferir o buffer para o worker: cada leitura usa uma cópia
  const opcoes = { data: dados.slice(0), isEvalSupported: false };
  if (senha) opcoes.password = senha;
  const doc = await pdfjs.getDocument(opcoes).promise;
  const linhas = [];
  const colunas = [];
  try {
    for (let n = 1; n <= doc.numPages; n++) {
      const pagina = await doc.getPage(n);
      const largura = pagina.view ? pagina.view[2] - pagina.view[0] : 595;
      const meio = (pagina.view ? pagina.view[0] : 0) + largura / 2;
      const conteudo = await pagina.getTextContent();
      const itens = conteudo.items
        .filter((i) => i.str && i.str.trim())
        .map((i) => ({ x: i.transform[4], y: i.transform[5], w: i.width, h: Math.abs(i.transform[3]) || 8, s: i.str }));
      linhas.push(...montarLinhas(itens), `--- fim da página ${n} ---`);
      // Um texto que começa na metade esquerda e passa do meio (um título largo) fica na esquerda
      colunas.push(...montarLinhas(itens.filter((i) => i.x < meio)), ...montarLinhas(itens.filter((i) => i.x >= meio)), `--- fim da página ${n} ---`);
    }
  } finally {
    await doc.destroy();
  }
  return { linhas, colunas };
}

export async function extrairLinhas(pdfjs, dados, opcoes = {}) {
  return (await lerTextoPdf(pdfjs, dados, opcoes)).linhas;
}
