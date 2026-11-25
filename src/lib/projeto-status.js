// Aba Status report da tela do projeto: cartões, curva S, atividades atrasadas, riscos abertos e próximas atividades,
// a partir do Cronograma, dos Riscos e das medições gravadas (MedicaoProjeto). Os custos só entram
// quando a pessoa marca "Mostrar custos", porque a aba é usada para apresentar o status à empresa.
// Sem depender da tela nem da API, para poder ser testada sozinha (projeto-status.test.js).
import { escapeHtml } from './projetos-lista.js';
import { resumoCronograma, datasDoPrevisto } from './projeto-cronograma.js';
import { filtrarRiscos, grauDe, classificarGrau } from './projeto-riscos.js';
import { reais } from './projeto-custos.js';

export const PROXIMOS_DIAS = 15;
const ISO = /^\d{4}-\d{2}-\d{2}$/;
const dia = (iso) => new Date(`${iso}T00:00:00`);
const isoDe = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const somarDias = (iso, n) => { const d = dia(iso); d.setDate(d.getDate() + n); return isoDe(d); };
const diasEntre = (de, ate) => Math.round((dia(ate) - dia(de)) / 86400000);
export const br = (iso) => (iso && ISO.test(iso) ? iso.split('-').reverse().join('/') : '');
const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;

// ---------- medições e curva S
export function medicaoDoDia(atividades, hoje) {
  const r = resumoCronograma(atividades, hoje);
  return { data: hoje, previsto: r.previsto, realizado: r.realizado };
}

const inicioDe = (a) => datasDoPrevisto(a).inicio;
const terminoDe = (a) => datasDoPrevisto(a).termino;

// Previsto do início ao fim do cronograma, com um ponto no último dia de cada mês.
export function curvaPrevista(atividades) {
  const inicios = atividades.map(inicioDe).filter((d) => ISO.test(d || '')).sort();
  const terminos = atividades.map(terminoDe).filter((d) => ISO.test(d || '')).sort();
  if (!inicios.length || !terminos.length) return [];
  const [ini, fim] = [inicios[0], terminos.at(-1)];
  const datas = [ini];
  const d = dia(ini);
  for (;;) {
    const fimDoMes = isoDe(new Date(d.getFullYear(), d.getMonth() + 1, 0));
    if (fimDoMes >= fim) break;
    if (fimDoMes > ini) datas.push(fimDoMes);
    d.setDate(1); d.setMonth(d.getMonth() + 1);
  }
  if (fim > ini) datas.push(fim);
  return datas.map((data) => ({ data, valor: resumoCronograma(atividades, data).previsto }));
}

// Medições gravadas (uma por dia, a mais recente vence), sem as futuras, e o valor atual no lugar do ponto de hoje.
export function serieRealizada(medicoes, hoje) {
  const porDia = new Map();
  const quando = (m) => new Date(m.updated_date || m.created_date || 0).getTime() || 0;
  for (const m of medicoes) {
    if (!ISO.test(m.data || '') || m.data >= hoje.data || typeof m.realizado !== 'number') continue;
    const atual = porDia.get(m.data);
    if (!atual || quando(m) >= quando(atual)) porDia.set(m.data, m);
  }
  return [...porDia.values()].sort((a, b) => a.data.localeCompare(b.data))
    .map((m) => ({ data: m.data, valor: Math.round(m.realizado) }))
    .concat({ data: hoje.data, valor: hoje.realizado });
}

// ---------- atividades e riscos
export function atividadesAtrasadas(atividades, hoje) {
  return atividades.filter((a) => a.fimCalc && a.fimCalc < hoje && (a.progresso || 0) < 100)
    .map((a) => ({ ...a, dias: diasEntre(a.fimCalc, hoje) }))
    .sort((a, b) => b.dias - a.dias);
}

export function proximasAtividades(atividades, hoje, dias = PROXIMOS_DIAS) {
  const limite = somarDias(hoje, dias);
  return atividades.filter((a) => a.fimCalc && a.fimCalc >= hoje && a.fimCalc <= limite && (a.progresso || 0) < 100)
    .sort((a, b) => a.fimCalc.localeCompare(b.fimCalc));
}

// Riscos e issues abertos (oportunidade não é ponto de atenção), com o mesmo ID da aba Riscos.
export function riscosDoRelatorio(riscos) {
  return filtrarRiscos(riscos, { soAbertos: true })
    .filter((r) => (r.tipo || 'Risco') !== 'Oportunidade')
    .map((r) => ({ ...r, grau: grauDe(r), significativo: grauDe(r) >= 15 }));
}


// ---------- o relatório: os mesmos números para a tela e para o PDF (status-pdf.js)
export const FAROL = {
  verde: ['No prazo', 'Cronograma dentro do previsto'],
  amarelo: ['Atenção', 'Cronograma um pouco abaixo do previsto'],
  vermelho: ['Atrasado', 'Cronograma abaixo do previsto'],
  cinza: ['A definir', 'Cronograma sem datas para comparar'],
};

export function dadosDoStatus({ atividades = [], riscos = [], medicoes = [], data }) {
  const resumo = resumoCronograma(atividades, data);
  const hoje = medicaoDoDia(atividades, data);
  const atrasadas = atividadesAtrasadas(atividades, data);
  const abertos = riscosDoRelatorio(riscos);
  const previsto = curvaPrevista(atividades);
  const gravadas = medicoes.filter((m) => ISO.test(m.data || '')).map((m) => m.data).sort();
  return {
    data, hoje, atrasadas, abertos,
    farol: resumo.farol,
    proximas: proximasAtividades(atividades, data),
    significativos: abertos.filter((r) => r.significativo).length,
    curva: previsto.length ? { previsto, realizado: serieRealizada(medicoes, { data, realizado: hoje.realizado }) } : null,
    registroDesde: gravadas.length && gravadas[0] < data ? gravadas[0] : null,
  };
}

export const notaDaCurva = (d) => (d.registroDesde
  ? `O realizado é registrado a cada mudança no Cronograma, desde ${br(d.registroDesde)}.`
  : 'O realizado passa a ser registrado a partir de hoje, a cada mudança no Cronograma, e a linha cresce com ele.');

// Previsto na data, interpolado entre os pontos da curva.
export function previstoNaData(serie, data) {
  if (data <= serie[0].data) return serie[0].valor;
  for (let i = 1; i < serie.length; i += 1) {
    if (data <= serie[i].data) {
      const [a, b] = [serie[i - 1], serie[i]];
      return Math.round(a.valor + ((b.valor - a.valor) * diasEntre(a.data, data)) / Math.max(1, diasEntre(a.data, b.data)));
    }
  }
  return serie.at(-1).valor;
}

// ---------- tela
const CLASSE_CARTAO = { vermelho: 'ruim', amarelo: 'atencao' };
const I = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const ICONE = {
  pdf: I('<path d="M12 3v12M7 10l5 5 5-5"/><path d="M5 21h14"/>'),
  apresentar: I('<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M12 16v4M8 20h8"/>'),
};
const MESES = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];

function curvaSvg(previsto, realizado, data) {
  const W = 640, H = 240, pl = 44, pr = 104, pt = 14, pb = 30;
  const ini = previsto[0].data;
  const fim = [previsto.at(-1).data, data, realizado.at(-1)?.data].filter(Boolean).sort().at(-1);
  const total = Math.max(1, diasEntre(ini, fim));
  const X = (iso) => pl + (Math.min(Math.max(diasEntre(ini, iso), 0), total) / total) * (W - pl - pr);
  const Y = (v) => pt + ((100 - v) / 100) * (H - pt - pb);
  const pts = (serie) => serie.map((p) => `${X(p.data).toFixed(1)},${Y(p.valor).toFixed(1)}`).join(' ');
  const grade = [0, 50, 100].map((v) => `<line x1="${pl}" x2="${W - pr}" y1="${Y(v)}" y2="${Y(v)}" class="grade"/><text x="${pl - 8}" y="${Y(v) + 4}" class="eixo" text-anchor="end">${v}%</text>`).join('');
  let meses = '';
  for (let d = dia(ini); isoDe(d) <= fim; d = new Date(d.getFullYear(), d.getMonth() + 1, 1)) {
    const iso = isoDe(new Date(d.getFullYear(), d.getMonth(), 1));
    if (iso >= ini) meses += `<text x="${X(iso)}" y="${H - 8}" class="eixo" text-anchor="middle">${MESES[d.getMonth()]}</text>`;
  }
  const hojeX = X(data);
  const prevHoje = previstoNaData(previsto, data);
  const ultimo = realizado.at(-1);
  const linhaReal = realizado.length > 1 ? `<polyline points="${pts(realizado)}" class="real"/>` : '';
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Curva S: ${prevHoje}% previsto e ${ultimo.valor}% realizado em ${br(data)}">${grade}${meses}
    <line x1="${hojeX}" x2="${hojeX}" y1="${pt}" y2="${H - pb}" class="hoje"/>
    <polyline points="${pts(previsto)}" class="prev"/>${linhaReal}
    <circle cx="${X(ultimo.data)}" cy="${Y(ultimo.valor)}" r="5" class="real"/>
    <text x="${W - pr + 8}" y="${Y(prevHoje) + 4}" class="rot prev">${prevHoje}% previsto</text>
    <text x="${W - pr + 8}" y="${Y(ultimo.valor) + 4 + (Math.abs(prevHoje - ultimo.valor) < 8 ? 14 : 0)}" class="rot real">${ultimo.valor}% realizado</text></svg>`;
}
function curvaHtml(p, d) {
  if (!d.curva) return '<p class="rk-vazio">Ainda não há datas no Cronograma para desenhar a curva S.</p>';
  const marcos = [p.kickoff && `kick-off em ${escapeHtml(p.kickoff)}`, p.golive && `go-live em ${escapeHtml(p.golive)}`, p.faseAtual && `fase de ${escapeHtml(p.faseAtual)}`].filter(Boolean);
  return `${curvaSvg(d.curva.previsto, d.curva.realizado, d.data)}
    <div class="st-leg"><span><i class="prev"></i>Previsto pela linha de base</span><span><i class="real"></i>Realizado (% concluído do cronograma)</span></div>
    <p class="rk-nota st-curva-nota">${notaDaCurva(d)}${marcos.length ? ` Marcos: ${marcos.join(', ')}.` : ''}</p>`;
}

function cartao(rotulo, valor, detalhe, classe = '') {
  return `<div class="st-card ${classe}"><small>${rotulo}</small><b>${valor}</b><span>${detalhe}</span></div>`;
}

const atrasadaHtml = (a) => `<li><span class="st-atraso">${plural(a.dias, 'dia', 'dias')}</span><div><b>${escapeHtml(a.nome)}</b>
  <small>Fim previsto em ${br(a.fimCalc)}, ${a.progresso || 0}% concluída${a.responsavel ? `, com ${escapeHtml(a.responsavel)}` : ''}</small></div></li>`;

function riscoHtml(r) {
  const c = classificarGrau(r.grau);
  return `<li><span class="rk-grau ${c.cor}" title="${c.rotulo}"><b>${r.grau}</b></span><div><b>${escapeHtml(r.descricao || 'Sem descrição')}</b>
    <small>${r.codigo}, ${r.tipo === 'Issue' ? 'issue' : 'risco'}; ${r.plano ? `resposta: ${escapeHtml(r.plano)}` : 'sem resposta definida'}</small></div></li>`;
}

// O realizado é sempre o de hoje, então o relatório só aceita hoje ou uma data futura.
export const dataDoRelatorioValida = (data, hoje) => ISO.test(data || '') && data >= hoje;

export function statusReportHtml(p, { atividades = [], riscos = [], medicoes = [], metricas = {}, data, dataMinima = data, mostrarCustos = false, apresentando = false } = {}) {
  const d = dadosDoStatus({ atividades, riscos, medicoes, data });
  const { hoje, atrasadas, abertos, proximas, significativos } = d;
  const [farolRot, farolDet] = FAROL[d.farol] || FAROL.cinza;

  const controles = apresentando
    ? '<button type="button" class="btn btn-secondary" data-action="sair-apresentacao">Sair da apresentação</button>'
    : `
    <label class="st-data">Data do relatório<input type="date" id="statusData" value="${data}" min="${dataMinima}"></label>
    <label class="rk-so"><input type="checkbox" data-status-custos${mostrarCustos ? ' checked' : ''}> Mostrar custos</label>
    <button type="button" class="btn btn-secondary" data-action="apresentar-status">${ICONE.apresentar}Apresentar</button>
    <button type="button" class="btn btn-primary" data-action="exportar-pdf" data-id="${escapeHtml(p.id)}">${ICONE.pdf}Baixar PDF</button>`;
  const titulo = apresentando ? `${escapeHtml(p.nome || 'Projeto')} <span>status report de ${br(data)}</span>` : `Status report <span>de ${br(data)}</span>`;
  const cab = `<div class="rk-cab st-cab"><h3>${titulo}</h3><div class="rk-cab-dir">${controles}</div></div>`;

  const cartoes = [
    cartao('Farol de prazo', farolRot, farolDet, CLASSE_CARTAO[d.farol]),
    cartao('Prazo', `${hoje.realizado}%`, `concluído, contra ${hoje.previsto}% previsto`, hoje.realizado < hoje.previsto ? 'ruim' : ''),
    mostrarCustos
      ? cartao('Custo previsto', reais(metricas.atualTotal || 0), metricas.estouroPct > 0 ? `${Math.round(metricas.estouroPct)}% acima do TAP de ${reais(metricas.tapTotal || 0)}` : `TAP de ${reais(metricas.tapTotal || 0)}`, metricas.estouroPct > 10 ? 'ruim' : metricas.estouroPct > 2 ? 'atencao' : '')
      : cartao('Atividades atrasadas', atrasadas.length, atrasadas.length ? `a mais antiga há ${plural(atrasadas[0].dias, 'dia', 'dias')}` : 'nenhuma atividade atrasada', atrasadas.length ? 'ruim' : ''),
    cartao('Riscos abertos', abertos.length, significativos ? plural(significativos, 'significativo', 'significativos') : 'nenhum significativo', significativos ? 'ruim' : ''),
  ].join('');

  const listaAtrasadas = atrasadas.length
    ? `<ul class="st-aten">${atrasadas.map(atrasadaHtml).join('')}</ul>`
    : '<p class="rk-vazio">Nenhuma atividade atrasada.</p>';
  const listaRiscos = abertos.length
    ? `<ul class="st-aten">${abertos.map(riscoHtml).join('')}</ul>`
    : '<p class="rk-vazio">Nenhum risco ou issue aberto.</p>';
  const listaProximas = proximas.length
    ? `<ul class="st-aten">${proximas.map((a) => `<li><span class="st-data-item">${br(a.fimCalc).slice(0, 5)}</span><div><b>${escapeHtml(a.nome)}</b><small>${a.progresso || 0}% concluída${a.responsavel ? `, com ${escapeHtml(a.responsavel)}` : ''}</small></div></li>`).join('')}</ul>`
    : `<p class="rk-vazio">Nenhuma atividade termina nos próximos ${PROXIMOS_DIAS} dias.</p>`;
  const custos = mostrarCustos
    ? `<section class="st-bloco st-custos"><h3>Custos <span>uso interno</span></h3><div class="st-custo-linhas">
        <div><small>TAP</small><b>${reais(metricas.tapTotal || 0)}</b></div>
        <div><small>Previsto</small><b>${reais(metricas.atualTotal || 0)}</b><span>${metricas.estouroPct > 0 ? `${Math.round(metricas.estouroPct)}% acima do TAP` : 'dentro do TAP'}</span></div>
        <div><small>Realizado</small><b>${reais(metricas.realTotal || 0)}</b><span>${typeof metricas.consumoPct === 'number' ? `${Math.round(metricas.consumoPct)}% do TAP` : ''}</span></div></div></section>`
    : '';

  return `<div class="st-relatorio${apresentando ? ' apresentando' : ''}" id="statusReport-${escapeHtml(p.id)}"${apresentando ? ' role="dialog" aria-modal="true" aria-label="Apresentação do status report"' : ''}>${cab}
    <div class="st-cards">${cartoes}</div>
    <div class="st-grade">
      <section class="st-bloco st-curva"><h3>Curva S</h3>${curvaHtml(p, d)}</section>
      <section class="st-bloco st-atrasadas"><h3>Atividades atrasadas <span>${atrasadas.length}</span></h3>${listaAtrasadas}</section>
    </div>
    <div class="st-grade">
      <section class="st-bloco st-riscos"><h3>Riscos abertos <span>${abertos.length}</span></h3>${listaRiscos}</section>
      <section class="st-bloco st-proximas"><h3>Próximas atividades <span>nos próximos ${PROXIMOS_DIAS} dias</span></h3>${listaProximas}</section>
    </div>${custos}</div>`;
}
