// Termo de Abertura do Projeto (TAP) em PDF, desenhado em vetor com jsPDF (texto selecionável).
// Não depende da tela: recebe o projeto e devolve o documento, para poder ser testado (tap-pdf.test.js).
import { novoDocumento, COR, A4 } from './pdf-base.js';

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
  const doc = novoDocumento({ rotulo: 'Termo de Abertura do Projeto', logo });
  const { pdf, util, fonte, cor, tituloSecao, paragrafo, tabela } = doc;
  const { margem } = A4;

  fonte(18, 'bold');
  const titulo = pdf.splitTextToSize(p.nome || 'Projeto sem nome', util);
  pdf.text(titulo, margem, doc.y); doc.y += titulo.length * 7.5;
  fonte(10, 'normal', COR.suave);
  pdf.text(p.pmoAprovador && p.dataAberturaPMO ? `Aberto pelo PMO em ${p.dataAberturaPMO}` : 'Aguardando abertura pelo PMO', margem, doc.y); doc.y += 8;

  // Identificação em duas colunas, sobre fundo cinza.
  const ident = identificacaoTAP(p);
  const altIdent = Math.ceil(ident.length / 2) * 11 + 6;
  cor(COR.fundo, 'fill'); pdf.roundedRect(margem, doc.y, util, altIdent, 2, 2, 'F');
  ident.forEach(([rotulo, valor], i) => {
    const x = margem + 6 + (i % 2) * (util / 2);
    const yy = doc.y + 8 + Math.floor(i / 2) * 11;
    fonte(7.5, 'normal', COR.suave); pdf.text(rotulo, x, yy);
    fonte(9.5, 'bold'); pdf.text(pdf.splitTextToSize(valor, util / 2 - 10)[0], x, yy + 4.5);
  });
  doc.y += altIdent + 10;

  [['Objetivo', p.objetivo], ['Justificativa', p.justificativa], ['Escopo', p.escopo], ['Fora do escopo', p.foraEscopo],
    ['Critérios de aceitação', p.criterios], ['Áreas impactadas', (p.areasImpactadas || []).filter(Boolean).join(', ')]]
    .forEach(([t, v]) => { tituloSecao(t); paragrafo(v); });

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
  doc.garantir(42);
  tituloSecao('Assinaturas');
  doc.y += 18;
  const quem = [['Solicitante', p.solicitanteNome], ['Responsável pelo projeto', p.responsavel], ['PMO', p.pmoAprovador]];
  const larg = (util - 16) / 3;
  quem.forEach(([papel, nome], i) => {
    const x = margem + i * (larg + 8);
    cor(COR.suave, 'draw'); pdf.setLineWidth(0.3); pdf.line(x, doc.y, x + larg, doc.y);
    fonte(9, 'bold'); pdf.text(pdf.splitTextToSize(nome || ' ', larg)[0], x, doc.y + 5);
    fonte(8, 'normal', COR.suave); pdf.text(papel, x, doc.y + 9.5);
  });

  return doc.fechar(`${p.codigo || 'Sem código'}, gerado em ${hoje}`);
}
