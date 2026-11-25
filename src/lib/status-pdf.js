// Status report em PDF, desenhado em vetor com jsPDF (texto selecionável), com os mesmos números da aba
// (dadosDoStatus em projeto-status.js). Os custos só entram com "Mostrar custos" marcado.
// Não depende da tela, para poder ser testado (status-pdf.test.js).
import { novoDocumento, COR, A4 } from './pdf-base.js';
import { dadosDoStatus, notaDaCurva, previstoNaData, FAROL, PROXIMOS_DIAS, br } from './projeto-status.js';
import { reais } from './projeto-custos.js';

const MESES = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
const COR_FAROL = { vermelho: COR.ruim, amarelo: COR.atencao, verde: COR.bom, cinza: COR.texto };
const dia = (iso) => new Date(`${iso}T00:00:00`);
const diasEntre = (de, ate) => Math.round((dia(ate) - dia(de)) / 86400000);
const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;

function desenharCurva(doc, curva, data) {
  const { pdf } = doc;
  const { margem } = A4;
  const [x0, larg, alt] = [margem + 10, doc.util - 40, 58];
  const y0 = doc.y;
  const { previsto, realizado } = curva;
  const ini = previsto[0].data;
  const fim = [previsto.at(-1).data, data, realizado.at(-1).data].sort().at(-1);
  const total = Math.max(1, diasEntre(ini, fim));
  const X = (iso) => x0 + (Math.min(Math.max(diasEntre(ini, iso), 0), total) / total) * larg;
  const Y = (v) => y0 + ((100 - v) / 100) * alt;

  doc.fonte(7.5, 'normal', COR.suave);
  doc.cor(COR.borda, 'draw'); pdf.setLineWidth(0.2);
  for (const v of [0, 50, 100]) { pdf.line(x0, Y(v), x0 + larg, Y(v)); pdf.text(`${v}%`, x0 - 2, Y(v) + 1, { align: 'right' }); }
  for (let d = dia(ini); d <= dia(fim); d = new Date(d.getFullYear(), d.getMonth() + 1, 1)) {
    const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`;
    if (iso >= ini) pdf.text(MESES[d.getMonth()], X(iso), y0 + alt + 5, { align: 'center' });
  }
  // Hoje, pontilhado.
  doc.cor(COR.suave, 'draw'); pdf.setLineDashPattern([0.6, 1], 0); pdf.line(X(data), y0, X(data), y0 + alt);
  // Previsto tracejado em marinho; realizado contínuo em azul.
  doc.cor(COR.moldura, 'draw'); pdf.setLineWidth(0.6); pdf.setLineDashPattern([2, 1.4], 0);
  previsto.slice(1).forEach((p, i) => pdf.line(X(previsto[i].data), Y(previsto[i].valor), X(p.data), Y(p.valor)));
  pdf.setLineDashPattern([], 0);
  doc.cor(COR.marca, 'draw'); doc.cor(COR.marca, 'fill'); pdf.setLineWidth(0.8);
  realizado.slice(1).forEach((p, i) => pdf.line(X(realizado[i].data), Y(realizado[i].valor), X(p.data), Y(p.valor)));
  const ultimo = realizado.at(-1);
  pdf.circle(X(ultimo.data), Y(ultimo.valor), 1.2, 'F');

  const prev = previstoNaData(previsto, data);
  const xr = x0 + larg + 4;
  doc.fonte(8, 'bold', COR.moldura); pdf.text(`${prev}% previsto`, xr, Y(prev) + 1);
  doc.fonte(8, 'bold', COR.marca); pdf.text(`${ultimo.valor}% realizado`, xr, Y(ultimo.valor) + 1 + (Math.abs(prev - ultimo.valor) < 8 ? 4 : 0));
  doc.y = y0 + alt + 11;
}

export function montarStatusReport(p, { atividades = [], riscos = [], medicoes = [], metricas = {}, data, mostrarCustos = false,
  geradoEm = new Date().toLocaleDateString('pt-BR'), logo = null } = {}) {
  const d = dadosDoStatus({ atividades, riscos, medicoes, data });
  const doc = novoDocumento({ rotulo: 'Status report', logo });
  const { pdf, util, fonte, cor, tituloSecao, paragrafo, tabela } = doc;
  const { margem } = A4;

  fonte(18, 'bold');
  const titulo = pdf.splitTextToSize(p.nome || 'Projeto sem nome', util);
  pdf.text(titulo, margem, doc.y); doc.y += titulo.length * 7.5;
  fonte(10, 'normal', COR.suave);
  const quem = [p.codigo, p.empresa || p.emp].filter(Boolean).join(', ');
  pdf.text(`${quem}${p.responsavel ? `${quem ? ', ' : ''}sob responsabilidade de ${p.responsavel}` : ''}. Situação em ${br(data)}.`, margem, doc.y);
  doc.y += 8;

  // Quatro números lado a lado, sobre fundo cinza, como os cartões da aba.
  const [farolRot] = FAROL[d.farol] || FAROL.cinza;
  const numeros = [
    ['Farol de prazo', farolRot, '', COR_FAROL[d.farol] || COR.texto],
    ['Prazo', `${d.hoje.realizado}%`, `de ${d.hoje.previsto}% previsto`, d.hoje.realizado < d.hoje.previsto ? COR.ruim : COR.texto],
    mostrarCustos
      ? ['Custo previsto', reais(metricas.atualTotal || 0), metricas.estouroPct > 0 ? `${Math.round(metricas.estouroPct)}% acima do TAP` : 'dentro do TAP', ({ vermelho: COR.ruim, amarelo: COR.atencao })[metricas.farolCusto] || COR.texto]
      : ['Atividades atrasadas', String(d.atrasadas.length), d.atrasadas.length ? `a mais antiga há ${plural(d.atrasadas[0].dias, 'dia', 'dias')}` : 'nenhuma', d.atrasadas.length ? COR.ruim : COR.texto],
    ['Riscos abertos', String(d.abertos.length), d.significativos ? plural(d.significativos, 'significativo', 'significativos') : 'nenhum significativo', d.significativos ? COR.ruim : COR.texto],
  ];
  const larg = (util - 9) / 4;
  numeros.forEach(([rotulo, valor, detalhe, corValor], i) => {
    const x = margem + i * (larg + 3);
    cor(COR.fundo, 'fill'); pdf.roundedRect(x, doc.y, larg, 22, 2, 2, 'F');
    fonte(7.5, 'normal', COR.suave); pdf.text(rotulo, x + 4, doc.y + 6);
    fonte(13, 'bold', corValor); pdf.text(pdf.splitTextToSize(valor, larg - 8)[0], x + 4, doc.y + 13);
    fonte(7, 'normal', COR.suave); pdf.text(pdf.splitTextToSize(detalhe, larg - 8)[0] || '', x + 4, doc.y + 18);
  });
  doc.y += 32;

  tituloSecao('Curva S', { manterJunto: 90 });
  if (d.curva) {
    desenharCurva(doc, d.curva, data);
    fonte(8, 'normal', COR.suave);
    pdf.text(pdf.splitTextToSize(`Tracejado: previsto pela linha de base. Contínuo: realizado. ${notaDaCurva(d)}`, util), margem, doc.y);
    doc.y += 12;
  } else paragrafo('', { vazio: 'Ainda não há datas no Cronograma para desenhar a curva S.' });

  tituloSecao('Atividades atrasadas', { manterJunto: 30 });
  if (d.atrasadas.length) {
    tabela([{ titulo: 'Atividade', largura: util - 120 }, { titulo: 'Fim previsto', largura: 26 }, { titulo: 'Atraso', largura: 22, cor: () => COR.ruim },
      { titulo: 'Concluído', largura: 22, direita: true }, { titulo: 'Responsável', largura: 50 }],
    d.atrasadas.map((a) => [a.nome, br(a.fimCalc), plural(a.dias, 'dia', 'dias'), `${a.progresso || 0}%`, a.responsavel || '']));
  } else paragrafo('', { vazio: 'Nenhuma atividade atrasada.' });

  tituloSecao('Riscos abertos', { manterJunto: 30 });
  if (d.abertos.length) {
    tabela([{ titulo: 'ID', largura: 12 }, { titulo: 'Risco', largura: util - 108 }, { titulo: 'Tipo', largura: 16 }, { titulo: 'Grau', largura: 14, direita: true }, { titulo: 'Resposta', largura: 66 }],
      d.abertos.map((r) => [r.codigo, r.descricao || 'Sem descrição', r.tipo || 'Risco', String(r.grau), r.plano || 'Sem resposta definida']));
  } else paragrafo('', { vazio: 'Nenhum risco ou issue aberto.' });

  tituloSecao(`Próximas atividades, nos próximos ${PROXIMOS_DIAS} dias`);
  if (d.proximas.length) {
    tabela([{ titulo: 'Atividade', largura: util - 98 }, { titulo: 'Fim previsto', largura: 26 }, { titulo: 'Concluído', largura: 22, direita: true }, { titulo: 'Responsável', largura: 50 }],
      d.proximas.map((a) => [a.nome, br(a.fimCalc), `${a.progresso || 0}%`, a.responsavel || '']));
  } else paragrafo('', { vazio: `Nenhuma atividade termina nos próximos ${PROXIMOS_DIAS} dias.` });

  if (mostrarCustos) {
    tituloSecao('Custos, para uso interno');
    tabela([{ titulo: 'Item', largura: util - 104 }, { titulo: 'Valor', largura: 44, direita: true }, { titulo: 'Em relação ao TAP', largura: 60, direita: true }], [
      ['TAP', reais(metricas.tapTotal || 0), ''],
      ['Previsto', reais(metricas.atualTotal || 0), metricas.estouroPct > 0 ? `${Math.round(metricas.estouroPct)}% acima do TAP` : 'dentro do TAP'],
      ['Realizado', reais(metricas.realTotal || 0), typeof metricas.consumoPct === 'number' ? `${Math.round(metricas.consumoPct)}% do TAP` : ''],
    ]);
  }

  return doc.fechar(`${p.codigo || 'Sem código'}, gerado em ${geradoEm}`);
}
