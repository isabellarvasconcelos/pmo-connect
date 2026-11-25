// Peças comuns dos documentos em PDF do app (TAP e status report), desenhados em vetor com jsPDF:
// faixa do topo com o logo, títulos de seção, parágrafo, tabela com quebra de página e rodapé numerado.
import { jsPDF } from 'jspdf';

// O PDF não lê as variáveis de CSS: estas são as cores dos tokens do tema claro (src/index.css).
export const COR = {
  marca: [0, 120, 178],      // --azul-600, --color-primary
  moldura: [0, 36, 54],      // --marinho-950, faixa do topo
  texto: [0, 36, 54],        // --color-text
  suave: [74, 94, 103],      // --cinza-600, --color-text-muted
  borda: [214, 219, 221],    // --cinza-200, --color-border
  fundo: [243, 246, 247],    // --cinza-50, --color-surface-muted
  branco: [255, 255, 255],
  ruim: [180, 47, 37],       // --vermelho-700, --color-status-bad
  atencao: [154, 91, 0],     // --ambar-700, --color-status-warn
  bom: [30, 123, 76],        // --verde-700, --color-status-ok
};
export const A4 = { largura: 210, altura: 297, margem: 18, topo: 14, rodape: 16 };

// Documento A4 com a faixa do topo na primeira página. logo: PNG (data URL) do logo branco e a proporção largura/altura.
export function novoDocumento({ rotulo, logo = null }) {
  const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const { largura, altura, margem } = A4;
  const doc = { pdf, y: 0, util: largura - margem * 2, fimUtil: altura - A4.rodape - 6 };

  const cor = (c, tipo = 'text') => pdf[`set${tipo === 'text' ? 'TextColor' : tipo === 'fill' ? 'FillColor' : 'DrawColor'}`](...c);
  doc.cor = cor;
  doc.fonte = (tamanho, peso = 'normal', c = COR.texto) => { pdf.setFont('helvetica', peso); pdf.setFontSize(tamanho); cor(c); };
  doc.novaPagina = () => { pdf.addPage(); doc.y = A4.topo + 6; };
  doc.garantir = (mm) => { if (doc.y + mm > doc.fimUtil) doc.novaPagina(); };

  doc.tituloSecao = (texto, { manterJunto = 16 } = {}) => {
    doc.garantir(Math.max(16, manterJunto));
    doc.fonte(11, 'bold', COR.marca); pdf.text(texto, margem, doc.y);
    cor(COR.borda, 'draw'); pdf.setLineWidth(0.3); pdf.line(margem, doc.y + 2, largura - margem, doc.y + 2);
    doc.y += 8;
  };
  doc.paragrafo = (texto, { vazio = 'Não informado.' } = {}) => {
    const semTexto = !texto || !String(texto).trim();
    doc.fonte(10, semTexto ? 'italic' : 'normal', semTexto ? COR.suave : COR.texto);
    for (const linha of pdf.splitTextToSize(semTexto ? vazio : String(texto), doc.util)) {
      doc.garantir(5); pdf.text(linha, margem, doc.y); doc.y += 5;
    }
    doc.y += 5;
  };
  // Tabela simples: cabeçalho cinza (repetido na página nova), linhas com borda e colunas alinhadas.
  // O texto que não cabe na coluna quebra linha, e a linha da tabela cresce junto.
  doc.tabela = (colunas, linhas, { rodape } = {}) => {
    const ENTRELINHA = 4.4;
    const desenharLinha = (valores, { cabecalho = false, destaque = false } = {}) => {
      doc.fonte(cabecalho ? 8 : 9.5, cabecalho || destaque ? 'bold' : 'normal');
      const textos = colunas.map((c, i) => pdf.splitTextToSize(String(valores[i] ?? ''), c.largura - 4));
      const altura = 8 + (Math.max(1, ...textos.map((t) => t.length)) - 1) * ENTRELINHA;
      if (!cabecalho && doc.y + altura > doc.fimUtil) { doc.novaPagina(); desenharLinha(colunas.map((c) => c.titulo), { cabecalho: true }); }
      doc.garantir(altura);
      if (cabecalho) { cor(COR.fundo, 'fill'); pdf.rect(margem, doc.y - 5, doc.util, altura, 'F'); }
      let x = margem;
      colunas.forEach((c, i) => {
        doc.fonte(cabecalho ? 8 : 9.5, cabecalho || destaque ? 'bold' : 'normal', cabecalho ? COR.suave : (c.cor && c.cor(valores[i])) || COR.texto);
        textos[i].forEach((linha, n) => {
          if (c.direita) pdf.text(linha, x + c.largura - 2, doc.y + n * ENTRELINHA, { align: 'right' });
          else pdf.text(linha, x + 2, doc.y + n * ENTRELINHA);
        });
        x += c.largura;
      });
      cor(COR.borda, 'draw'); pdf.setLineWidth(0.2); pdf.line(margem, doc.y + altura - 5, largura - margem, doc.y + altura - 5);
      doc.y += altura;
    };
    desenharLinha(colunas.map((c) => c.titulo), { cabecalho: true });
    linhas.forEach((l) => desenharLinha(l));
    if (rodape) desenharLinha(rodape, { destaque: true });
    doc.y += 4;
  };
  // Rodapé em todas as páginas: à esquerda o texto dado, à direita "Página x de y".
  doc.fechar = (textoRodape) => {
    const total = pdf.getNumberOfPages();
    for (let i = 1; i <= total; i += 1) {
      pdf.setPage(i);
      cor(COR.borda, 'draw'); pdf.setLineWidth(0.2); pdf.line(margem, altura - A4.rodape, largura - margem, altura - A4.rodape);
      doc.fonte(8, 'normal', COR.suave);
      pdf.text(textoRodape, margem, altura - A4.rodape + 5);
      pdf.text(`Página ${i} de ${total}`, largura - margem, altura - A4.rodape + 5, { align: 'right' });
    }
    return pdf;
  };

  // Faixa do topo, só na primeira página.
  cor(COR.moldura, 'fill'); pdf.rect(0, 0, largura, 26, 'F');
  if (logo) pdf.addImage(logo.dados, 'PNG', margem, 8, 10 * logo.proporcao, 10);
  else { doc.fonte(13, 'bold', COR.branco); pdf.text('PMO Connect', margem, 15.5); }
  doc.fonte(9, 'bold', COR.branco);
  pdf.text(rotulo, largura - margem, 15.5, { align: 'right' });
  doc.y = 40;
  return doc;
}
