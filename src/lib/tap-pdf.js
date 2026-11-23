// Termo de Abertura do Projeto (TAP) em PDF, desenhado em vetor com jsPDF (texto selecionável).
// Não depende da tela: recebe o projeto e devolve o documento, para poder ser testado (tap-pdf.test.js).
import { jsPDF } from 'jspdf';

// O PDF não lê as variáveis de CSS: estas são as cores dos tokens do tema claro (src/index.css).
const COR = {
  marca: [0, 120, 178],      // --azul-600, --color-primary
  moldura: [0, 36, 54],      // --marinho-950, faixa do topo
  texto: [0, 36, 54],        // --color-text
  suave: [74, 94, 103],      // --cinza-600, --color-text-muted
  borda: [214, 219, 221],    // --cinza-200, --color-border
  fundo: [243, 246, 247],    // --cinza-50, --color-surface-muted
  branco: [255, 255, 255],
};
const A4 = { largura: 210, altura: 297, margem: 18, topo: 14, rodape: 16 };
const A_DEFINIR = 'A definir';

const reais = (v) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }).replace(/ /g, ' ');
const numero = (v) => { const n = parseFloat(v); return Number.isFinite(n) ? n : 0; };

export function identificacaoTAP(p) {
  const periodo = p.dataInicio || p.dataFim ? `${p.dataInicio || A_DEFINIR} a ${p.dataFim || A_DEFINIR}` : A_DEFINIR;
  const solicitante = p.solicitanteNome ? `${p.solicitanteNome}${p.areaSolicitante ? `, da área de ${p.areaSolicitante}` : ''}` : A_DEFINIR;
  const criticidade = typeof p.criticidade === 'number'
    ? `${p.criticidadeLabel || A_DEFINIR} (${p.criticidade.toFixed(2).replace('.', ',')} de 3)` : A_DEFINIR;
  return [
    ['Código', p.codigo || A_DEFINIR], ['Empresa', p.empresa || p.emp || A_DEFINIR],
    ['Responsável', p.responsavel || A_DEFINIR], ['Solicitante', solicitante],
    ['Período', periodo], ['Kickoff', p.kickoff || A_DEFINIR],
    ['Go-live', p.golive || A_DEFINIR], ['Criticidade', criticidade],
  ];
}

export function custosTAP(p) {
  let soma = 0;
  const itens = (p.recursos || []).map((r) => {
    const qtd = numero(r.qtd || 1), unitario = numero(r.valorUnit ?? r.valor);
    soma += qtd * unitario;
    return [r.nome || 'Item sem nome', String(qtd), reais(unitario), reais(qtd * unitario)];
  });
  return { itens, total: reais(soma) };
}

export function aprovacoesTAP(p) {
  return [
    ['Pedido do projeto', p.solicitanteNome || 'Pendente', ''],
    ['Aprovação do pedido', p.aprovadorSolicitacao || 'Pendente', p.aprovadorSolicitacao ? p.dataAprovacaoSolicitacao || '' : ''],
    ['Abertura pelo PMO', p.pmoAprovador || 'Pendente', p.pmoAprovador ? p.dataAberturaPMO || '' : ''],
  ];
}

// Desenha o documento. logo: imagem PNG (data URL) do logo branco, com a proporção largura/altura.
export function montarTAP(p, { hoje = new Date().toLocaleDateString('pt-BR'), logo = null } = {}) {
  const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const { largura, altura, margem } = A4;
  const util = largura - margem * 2;
  const fimUtil = altura - A4.rodape - 6;
  let y = 0;

  const cor = (c, tipo = 'text') => pdf[`set${tipo === 'text' ? 'TextColor' : tipo === 'fill' ? 'FillColor' : 'DrawColor'}`](...c);
  const fonte = (tamanho, peso = 'normal', c = COR.texto) => { pdf.setFont('helvetica', peso); pdf.setFontSize(tamanho); cor(c); };
  const novaPagina = () => { pdf.addPage(); y = A4.topo + 6; };
  const garantir = (mm) => { if (y + mm > fimUtil) novaPagina(); };

  // Faixa do topo, só na primeira página.
  cor(COR.moldura, 'fill'); pdf.rect(0, 0, largura, 26, 'F');
  if (logo) pdf.addImage(logo.dados, 'PNG', margem, 8, 10 * logo.proporcao, 10);
  else { fonte(13, 'bold', COR.branco); pdf.text('PMO Connect', margem, 15.5); }
  fonte(9, 'bold', COR.branco);
  pdf.text('Termo de Abertura do Projeto', largura - margem, 15.5, { align: 'right' });

  y = 40;
  fonte(18, 'bold');
  const titulo = pdf.splitTextToSize(p.nome || 'Projeto sem nome', util);
  pdf.text(titulo, margem, y); y += titulo.length * 7.5;
  fonte(10, 'normal', COR.suave);
  pdf.text(p.pmoAprovador && p.dataAberturaPMO ? `Aberto pelo PMO em ${p.dataAberturaPMO}` : 'Aguardando abertura pelo PMO', margem, y); y += 8;

  // Identificação em duas colunas, sobre fundo cinza.
  const ident = identificacaoTAP(p);
  const linhasIdent = Math.ceil(ident.length / 2);
  const altIdent = linhasIdent * 11 + 6;
  cor(COR.fundo, 'fill'); pdf.roundedRect(margem, y, util, altIdent, 2, 2, 'F');
  ident.forEach(([rotulo, valor], i) => {
    const x = margem + 6 + (i % 2) * (util / 2);
    const yy = y + 8 + Math.floor(i / 2) * 11;
    fonte(7.5, 'normal', COR.suave); pdf.text(rotulo, x, yy);
    fonte(9.5, 'bold'); pdf.text(pdf.splitTextToSize(valor, util / 2 - 10)[0], x, yy + 4.5);
  });
  y += altIdent + 10;

  const tituloSecao = (texto) => {
    garantir(16);
    fonte(11, 'bold', COR.marca); pdf.text(texto, margem, y);
    cor(COR.borda, 'draw'); pdf.setLineWidth(0.3); pdf.line(margem, y + 2, largura - margem, y + 2);
    y += 8;
  };
  const paragrafo = (texto) => {
    const vazio = !texto || !String(texto).trim();
    fonte(10, vazio ? 'italic' : 'normal', vazio ? COR.suave : COR.texto);
    for (const linha of pdf.splitTextToSize(vazio ? 'Não informado.' : String(texto), util)) {
      garantir(5); pdf.text(linha, margem, y); y += 5;
    }
    y += 5;
  };

  [['Objetivo', p.objetivo], ['Justificativa', p.justificativa], ['Escopo', p.escopo], ['Fora do escopo', p.foraEscopo],
    ['Critérios de aceitação', p.criterios], ['Áreas impactadas', (p.areasImpactadas || []).filter(Boolean).join(', ')]]
    .forEach(([t, v]) => { tituloSecao(t); paragrafo(v); });

  // Tabela simples: cabeçalho cinza, linhas com borda e colunas alinhadas.
  const tabela = (colunas, linhas, { rodape } = {}) => {
    const desenharLinha = (valores, { cabecalho = false, destaque = false } = {}) => {
      garantir(8);
      if (cabecalho) { cor(COR.fundo, 'fill'); pdf.rect(margem, y - 5, util, 8, 'F'); }
      let x = margem;
      colunas.forEach((c, i) => {
        fonte(cabecalho ? 8 : 9.5, cabecalho || destaque ? 'bold' : 'normal', cabecalho ? COR.suave : COR.texto);
        const texto = pdf.splitTextToSize(valores[i] || '', c.largura - 4)[0] || '';
        if (c.direita) pdf.text(texto, x + c.largura - 2, y, { align: 'right' });
        else pdf.text(texto, x + 2, y);
        x += c.largura;
      });
      cor(COR.borda, 'draw'); pdf.setLineWidth(0.2); pdf.line(margem, y + 3, largura - margem, y + 3);
      y += 8;
    };
    desenharLinha(colunas.map((c) => c.titulo), { cabecalho: true });
    linhas.forEach((l) => desenharLinha(l));
    if (rodape) desenharLinha(rodape, { destaque: true });
    y += 4;
  };

  const { itens, total } = custosTAP(p);
  tituloSecao('Custo estimado');
  if (itens.length) {
    tabela([{ titulo: 'Item', largura: util - 104 }, { titulo: 'Qtd.', largura: 16, direita: true },
      { titulo: 'Valor unitário', largura: 44, direita: true }, { titulo: 'Total', largura: 44, direita: true }],
    itens, { rodape: ['Total do projeto', '', '', total] });
  } else paragrafo('');

  tituloSecao('Aprovações');
  tabela([{ titulo: 'Etapa', largura: 60 }, { titulo: 'Responsável', largura: util - 92 }, { titulo: 'Data', largura: 32 }], aprovacoesTAP(p));

  // Assinaturas: três linhas lado a lado, mantidas juntas na mesma página.
  garantir(42);
  tituloSecao('Assinaturas');
  y += 18;
  const quem = [['Solicitante', p.solicitanteNome], ['Responsável pelo projeto', p.responsavel], ['PMO', p.pmoAprovador]];
  const larg = (util - 16) / 3;
  quem.forEach(([papel, nome], i) => {
    const x = margem + i * (larg + 8);
    cor(COR.suave, 'draw'); pdf.setLineWidth(0.3); pdf.line(x, y, x + larg, y);
    fonte(9, 'bold'); pdf.text(pdf.splitTextToSize(nome || ' ', larg)[0], x, y + 5);
    fonte(8, 'normal', COR.suave); pdf.text(papel, x, y + 9.5);
  });

  // Rodapé em todas as páginas.
  const total_paginas = pdf.getNumberOfPages();
  for (let i = 1; i <= total_paginas; i += 1) {
    pdf.setPage(i);
    cor(COR.borda, 'draw'); pdf.setLineWidth(0.2); pdf.line(margem, altura - A4.rodape, largura - margem, altura - A4.rodape);
    fonte(8, 'normal', COR.suave);
    pdf.text(`${p.codigo || 'Sem código'}, gerado em ${hoje}`, margem, altura - A4.rodape + 5);
    pdf.text(`Página ${i} de ${total_paginas}`, largura - margem, altura - A4.rodape + 5, { align: 'right' });
  }
  return pdf;
}
