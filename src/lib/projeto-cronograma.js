// Aba Cronograma da tela do projeto: cálculos de prazo (previsto, desempenho e farol), resumo,
// linha de base, tabela com a linha que abre para editar e a visão Gantt.
// Sem depender da tela nem da API, para poder ser testada sozinha (projeto-cronograma.test.js).
// As atividades chegam já calculadas (inicioCalc e fimCalc, em aaaa-mm-dd); as ações (data-action)
// e a gravação de cada campo (data-field) são tratadas em pmo-app.js.
import { escapeHtml } from './projetos-lista.js';

export const FAROL_SPI_LABEL = { verde: 'No Prazo', amarelo: 'Risco de Atraso', vermelho: 'Atrasado', cinza: 'A Definir' };
const SITUACAO = { verde: 'No prazo', amarelo: 'Atenção', vermelho: 'Atrasada', cinza: 'A definir' };

const hojeISO = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const dia = (iso) => new Date(`${iso}T00:00:00`);
const br = (iso) => (iso ? iso.split('-').reverse().join('/') : '');
const curta = (iso) => (iso ? `${iso.slice(8, 10)}/${iso.slice(5, 7)}` : '');
const virgula = (n, casas = 2) => n.toFixed(casas).replace('.', ',');

// Datas contra as quais o previsto é medido: as da linha de base, quando a atividade tem as duas;
// senão, as atuais. Misturar uma data da linha de base com uma atual dá um intervalo sem sentido.
export function datasDoPrevisto(a) {
  if (a.inicioLB && a.terminoLB) return { inicio: a.inicioLB, termino: a.terminoLB };
  return { inicio: a.inicioCalc || a.inicioManual, termino: a.fimCalc };
}

// Quanto da atividade devia estar feito hoje (0 a 100), em linha reta entre início e término
// (datasDoPrevisto); sem datas, não há previsto (null).
export function calcTrabPlanejado(a, hoje = hojeISO()) {
  const { inicio, termino } = datasDoPrevisto(a);
  if (!inicio || !termino) return null;
  const h = dia(hoje), i = dia(inicio), f = dia(termino);
  if (h <= i) return 0;
  if (h >= f) return 100;
  return Math.round(((h - i) / (f - i)) * 100);
}
export const calcTrabConcluido = (a) => a.progresso || 0;
export function calcSPI(a, hoje) {
  const planejado = calcTrabPlanejado(a, hoje);
  if (planejado === null || planejado === 0) return null;
  return Math.round((calcTrabConcluido(a) / planejado) * 100) / 100;
}
const farolDoDesempenho = (spi) => (spi === null ? 'cinza' : spi > 0.96 ? 'verde' : spi > 0.92 ? 'amarelo' : 'vermelho');
export const calcFarolSPI = (a, hoje) => farolDoDesempenho(calcSPI(a, hoje));

export function resumoCronograma(atividades, hoje = hojeISO()) {
  const peso = atividades.reduce((s, a) => s + (a.duracao || 1), 0);
  if (!atividades.length || !peso) return { realizado: 0, previsto: 0, desempenho: null, farol: 'cinza', terminoPrevisto: null };
  const real = atividades.reduce((s, a) => s + calcTrabConcluido(a) * (a.duracao || 1), 0) / peso;
  const prev = atividades.reduce((s, a) => s + (calcTrabPlanejado(a, hoje) || 0) * (a.duracao || 1), 0) / peso;
  const desempenho = prev > 0 ? Math.round((real / prev) * 100) / 100 : null;
  const terminos = atividades.map((a) => a.fimCalc).filter(Boolean).sort();
  return { realizado: Math.round(real), previsto: Math.round(prev), desempenho, farol: farolDoDesempenho(desempenho), terminoPrevisto: terminos.pop() || null };
}

export function estadoLinhaDeBase(atividades) {
  const com = atividades.filter((a) => a.inicioLB && a.terminoLB).length;
  const parciais = atividades.filter((a) => !a.inicioLB !== !a.terminoLB).length;
  const estado = atividades.length && com === atividades.length ? 'completa' : com || parciais ? 'incompleta' : 'vazia';
  return { estado, com, parciais, total: atividades.length };
}

const I = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const ICONE = {
  alvo: I('<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/>'),
  ok: I('<path d="M20 16.6A5 5 0 0 0 18 7h-1.3A8 8 0 1 0 4 15.3"/><path d="M9 15l2 2 4-4"/>'),
  mais: I('<path d="M12 5v14M5 12h14"/>'),
  baixar: I('<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>'),
  subir: I('<path d="M12 20V9M7 14l5-5 5 5M5 4h14"/>'),
  seta: I('<path d="M9 6l6 6-6 6"/>'),
  tabela: I('<path d="M3 5h18v14H3zM3 10h18M9 10v9"/>'),
  gantt: I('<path d="M4 6h9M8 12h10M6 18h8"/>'),
};
const pill = (cor, texto) => `<span class="farol-pill ${cor}"><span class="dot ${cor}"></span>${texto}</span>`;

function resumoHtml(p, atividades, hoje) {
  const r = resumoCronograma(atividades, hoje);
  const fimProjeto = p.dataFim ? `Fim do projeto em ${escapeHtml(p.dataFim)}` : 'Fim do projeto a definir';
  return `<div class="cg-resumo">
    <div class="cg-num"><small>Realizado</small><b>${r.realizado}%</b><span>de ${r.previsto}% previsto para hoje</span>
      <div class="cg-trilho" aria-hidden="true"><i style="width:${r.realizado}%"></i><em style="left:${r.previsto}%"></em></div></div>
    <div class="cg-num"><small>Desempenho de prazo</small><b>${r.desempenho === null ? '—' : virgula(r.desempenho)}</b><span>${r.desempenho === null ? 'Nada previsto até hoje' : pill(r.farol, FAROL_SPI_LABEL[r.farol])}</span></div>
    <div class="cg-num"><small>Término previsto</small><b>${r.terminoPrevisto ? br(r.terminoPrevisto) : '—'}</b><span>${fimProjeto}</span></div>
  </div>`;
}

function linhaDeBaseHtml(p, atividades) {
  if (!atividades.length) return '';
  const lb = estadoLinhaDeBase(atividades);
  const id = escapeHtml(p.id);
  if (lb.estado === 'completa') {
    return `<div class="cg-lb ok"><span class="cg-lb-ico">${ICONE.alvo}</span><span><b>Linha de base definida em todas as atividades.</b> O previsto e o desempenho são medidos contra ela.</span>
      <button type="button" class="cg-link" data-action="definir-linha-base" data-id="${id}">Redefinir com as datas atuais</button></div>`;
  }
  const titulo = lb.estado === 'vazia' ? 'Linha de base não definida.' : 'Linha de base incompleta.';
  const detalhe = lb.estado === 'vazia'
    ? 'Sem ela, o previsto segue as datas atuais e o desvio do plano original não aparece.'
    : lb.com
      ? `Só ${lb.com} de ${lb.total} atividades têm início e término de linha de base.`
      : `Nenhuma atividade tem início e término de linha de base; ${lb.parciais === 1 ? '1 tem' : `${lb.parciais} têm`} só uma das datas.`;
  return `<div class="cg-lb"><span class="cg-lb-ico">${ICONE.alvo}</span><span><b>${titulo}</b> ${detalhe}</span>
    <button type="button" class="btn btn-primary btn-sm" data-action="definir-linha-base" data-id="${id}">Definir linha de base com as datas atuais</button></div>`;
}

function acoesHtml(p, visao) {
  const id = escapeHtml(p.id);
  const visoes = [['tabela', 'Tabela', ICONE.tabela], ['gantt', 'Gantt', ICONE.gantt]]
    .map(([v, rot, ic]) => `<button type="button" data-action="cronograma-visao" data-visao="${v}" aria-pressed="${visao === v}">${ic}${rot}</button>`).join('');
  return `<div class="cg-acoes"><div class="cg-visoes" role="group" aria-label="Visão">${visoes}</div>
    <div class="cg-acoes-dir"><span class="cg-salvo">${ICONE.ok}Alterações salvas automaticamente</span>
      <label class="btn btn-ghost btn-sm">${ICONE.subir}Importar Excel<input type="file" accept=".xlsx,.xls" data-action-file="anexar-cronograma" data-id="${id}" class="hidden"></label>
      <button type="button" class="btn btn-ghost btn-sm" data-action="exportar-cronograma" data-id="${id}">${ICONE.baixar}Exportar Excel</button>
      <button type="button" class="btn btn-ghost btn-sm" data-action="add-atividade" data-id="${id}">${ICONE.mais}Atividade</button></div></div>`;
}

const campo = (a, pid, f, extra = '') => `data-cid="${escapeHtml(pid)}" data-aid="${escapeHtml(a.id)}" data-field="${f}"${extra}`;

function detalheHtml(a, atividades, pid) {
  const indicePred = atividades.findIndex((x) => x.id === a.pred);
  const opcoes = ['<option value="">Nenhuma</option>']
    .concat(atividades.map((x, i) => (x.id === a.id ? '' : `<option value="${i + 1}" ${i === indicePred ? 'selected' : ''}>${i + 1}. ${escapeHtml(x.nome)}</option>`)))
    .join('');
  const f = (rotulo, html, cls = '') => `<div class="field ${cls}"><label>${rotulo}${html}</label></div>`;
  return `<tr class="cg-det"><td></td><td colspan="4"><div class="cg-form">
    ${f('Atividade', `<input type="text" value="${escapeHtml(a.nome)}" ${campo(a, pid, 'nome')}>`, 'largo')}
    ${f('Responsável', `<input type="text" value="${escapeHtml(a.responsavel || '')}" ${campo(a, pid, 'responsavel')}>`)}
    ${f('Depende de', `<select ${campo(a, pid, 'predecessoras')}>${opcoes}</select>`)}
    ${f('Início', `<input type="date" value="${escapeHtml(a.inicioCalc || '')}" ${campo(a, pid, 'inicioManual')}>`)}
    ${f('Término', `<input type="date" value="${escapeHtml(a.fimCalc || '')}" ${campo(a, pid, 'terminoManual')}>`)}
    ${f('Duração (dias)', `<input type="number" min="1" value="${a.duracao || 1}" ${campo(a, pid, 'duracao')}>`)}
    ${f('Início da linha de base', `<input type="date" value="${escapeHtml(a.inicioLB || '')}" ${campo(a, pid, 'inicioLB')}>`)}
    ${f('Término da linha de base', `<input type="date" value="${escapeHtml(a.terminoLB || '')}" ${campo(a, pid, 'terminoLB')}>`)}
    <p class="cg-dica">${a.pred ? 'Começa no dia seguinte ao término da atividade de que depende. Mudar o início tira a dependência.' : 'Sem dependência: o início é o que estiver no campo.'}</p>
    <div class="cg-form-acoes"><button type="button" class="cg-link perigo" data-action="del-atividade" data-id="${escapeHtml(pid)}" data-aid="${escapeHtml(a.id)}">Apagar atividade</button>
      <button type="button" class="btn btn-ghost btn-sm" data-action="abrir-atividade" data-aid="${escapeHtml(a.id)}">Fechar</button></div>
  </div></td></tr>`;
}

function tabelaHtml(p, atividades, { abertoId, hoje }) {
  const linhas = atividades.map((a, i) => {
    const esperado = calcTrabPlanejado(a, hoje);
    const spi = calcSPI(a, hoje);
    const concluida = (a.progresso || 0) >= 100;
    const cor = concluida ? 'verde' : farolDoDesempenho(spi);
    const indicePred = atividades.findIndex((x) => x.id === a.pred);
    const quem = [a.responsavel, indicePred >= 0 ? `depois da ${indicePred + 1}` : ''].filter(Boolean).join(', ');
    const aberta = a.id === abertoId;
    return `<tr class="cg-linha${aberta ? ' aberta' : ''}"><td class="cg-n">${i + 1}</td>
      <td><button type="button" class="cg-nome" data-action="abrir-atividade" data-aid="${escapeHtml(a.id)}" aria-expanded="${aberta}">${ICONE.seta}<span><b>${escapeHtml(a.nome)}</b><small>${escapeHtml(quem || 'Sem responsável')}</small></span></button></td>
      <td class="nowrap">${curta(a.inicioCalc)} a ${curta(a.fimCalc)}<small>${a.duracao || 1} ${a.duracao === 1 ? 'dia' : 'dias'}</small></td>
      <td><div class="cg-prog"><div class="cg-trilho" aria-hidden="true"><i style="width:${a.progresso || 0}%"></i>${esperado === null ? '' : `<em style="left:${esperado}%"></em>`}</div>
        <label class="cg-pct"><input type="number" min="0" max="100" value="${a.progresso || 0}" aria-label="Concluído em ${escapeHtml(a.nome)}" ${campo(a, p.id, 'progresso')}>%</label></div>
        <small>${esperado === null ? 'Sem datas para medir' : `${esperado}% esperado hoje`}</small></td>
      <td>${pill(cor, concluida ? 'Concluída' : SITUACAO[cor])}<small>${spi === null ? 'Desempenho —' : `Desempenho ${virgula(spi)}`}</small></td></tr>${aberta ? detalheHtml(a, atividades, p.id) : ''}`;
  }).join('');
  return `<table class="cg-tab"><thead><tr><th>#</th><th>Atividade</th><th>Período</th><th class="cg-col-prog">Concluído</th><th>Situação</th></tr></thead><tbody>${linhas}</tbody></table>
    <p class="cg-dica">Clique numa atividade para editar datas, dependência e linha de base. Cada alteração é gravada ao sair do campo.</p>`;
}

const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];

function ganttHtml(atividades, { hoje }) {
  const datas = atividades.flatMap((a) => [a.inicioCalc, a.fimCalc, a.inicioLB, a.terminoLB]).filter(Boolean).concat(hoje).sort();
  const ini = dia(datas[0]); ini.setDate(1);
  const fim = dia(datas[datas.length - 1]); fim.setMonth(fim.getMonth() + 1, 1);
  const total = (fim - ini) / 86400000;
  const pos = (iso) => (((dia(iso) - ini) / 86400000) / total) * 100;
  const larg = (i, f) => Math.max(((dia(f) - dia(i)) / 86400000 + 1) / total * 100, 0.6);
  const meses = [];
  for (const d = new Date(ini); d < fim; d.setMonth(d.getMonth() + 1)) {
    const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`;
    meses.push(`<span style="left:${pos(iso).toFixed(2)}%">${MESES[d.getMonth()]}${d.getMonth() === 0 || !meses.length ? ` ${d.getFullYear()}` : ''}</span>`);
  }
  const grade = meses.map((m) => `<i class="cg-g-mes" style="left:${m.match(/left:([\d.]+)%/)[1]}%"></i>`).join('') + `<i class="cg-g-hoje" style="left:${pos(hoje).toFixed(2)}%"></i>`;
  const linhas = atividades.map((a, i) => {
    const cor = (a.progresso || 0) >= 100 ? 'verde' : farolDoDesempenho(calcSPI(a, hoje));
    const lb = a.inicioLB && a.terminoLB ? `<i class="cg-g-lb" style="left:${pos(a.inicioLB).toFixed(2)}%;width:${larg(a.inicioLB, a.terminoLB).toFixed(2)}%" title="Linha de base: ${br(a.inicioLB)} a ${br(a.terminoLB)}"></i>` : '';
    const barra = a.inicioCalc && a.fimCalc
      ? `<div class="cg-g-barra ${cor}" style="left:${pos(a.inicioCalc).toFixed(2)}%;width:${larg(a.inicioCalc, a.fimCalc).toFixed(2)}%" title="${escapeHtml(a.nome)}: ${br(a.inicioCalc)} a ${br(a.fimCalc)}, ${a.progresso || 0}% concluído"><i style="width:${a.progresso || 0}%"></i></div>` : '';
    return `<div class="cg-g-linha"><button type="button" class="cg-g-nome" data-action="abrir-atividade" data-aid="${escapeHtml(a.id)}"><span>${i + 1}</span><b>${escapeHtml(a.nome)}</b><em>${a.progresso || 0}%</em></button>
      <div class="cg-g-tempo">${grade}${lb}${barra}</div></div>`;
  }).join('');
  return `<div class="cg-gantt"><div class="cg-g-cab"><div class="cg-g-nome-cab">Atividade</div><div class="cg-g-escala">${meses.join('')}<span class="cg-g-hoje-rot" style="left:${pos(hoje).toFixed(2)}%">Hoje</span></div></div>${linhas}
    <div class="cg-g-legenda"><span><i class="cg-lg-barra"></i>Concluído</span><span><i class="cg-lg-lb"></i>Linha de base</span><span><i class="cg-lg-hoje"></i>Hoje</span><span>Clique numa atividade para editar na tabela.</span></div></div>`;
}

export function cronogramaHtml(p, { atividades = [], abertoId = null, visao = 'tabela', hoje = hojeISO(), planilha = '' } = {}) {
  const corpo = !atividades.length
    ? `<div class="cg-vazio"><b>Nenhuma atividade ainda.</b><span>Crie a primeira com "+ Atividade" ou importe a planilha do cronograma em Excel.</span></div>`
    : visao === 'gantt' ? ganttHtml(atividades, { hoje }) : tabelaHtml(p, atividades, { abertoId, hoje });
  return `${resumoHtml(p, atividades, hoje)}${linhaDeBaseHtml(p, atividades)}${acoesHtml(p, visao)}${planilha}${corpo}`;
}
