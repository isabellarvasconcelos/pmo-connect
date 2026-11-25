// @vitest-environment jsdom
import { describe, it, expect } from 'vitest';
import {
  FASES, filtrarProjetos, ordenarProjetos, agruparKanban, escalaGantt,
  faseVizinha, podeMoverPara, kanbanHtml, filtrosAtivos, FILTROS_DO_PAINEL,
  contarPorAba, abasStatusHtml, lembrarRecente, recentesDe, rotuloRecentes, buscarProjetos, trocaProjetoHtml,
} from './projetos-lista.js';

const projeto = (dados) => ({
  id: dados.nome, codigo: 'PRJ-X', emp: 'Empresa A', responsavel: 'Ana Lima',
  status: 'Em andamento', farol: 'verde', faseAtual: 'Execução',
  dataInicio: '01/06/2026', dataFim: '30/11/2026', ...dados,
});

const PORTFOLIO = [
  projeto({ nome: 'Automação da Linha', codigo: 'PRJ-IND-01', farol: 'vermelho', faseAtual: 'Execução', responsavel: 'Marina Costa' }),
  projeto({ nome: 'Migração ERP', codigo: 'PRJ-TI-02', farol: 'amarelo', faseAtual: 'Planejamento', emp: 'Empresa B' }),
  projeto({ nome: 'Portal B2B', codigo: 'PRJ-TI-04', status: 'Backlog', faseAtual: 'Iniciação', dataInicio: '', dataFim: '' }),
  projeto({ nome: 'Onboarding', codigo: 'PRJ-RH-10', status: 'Concluído', faseAtual: 'Encerramento', dataInicio: '01/03/2026', dataFim: '15/10/2026' }),
  projeto({ nome: 'Sem fase definida', codigo: 'PRJ-Z-99', faseAtual: '' }),
];

describe('filtrarProjetos', () => {
  it('busca no nome, no código e no responsável, sem diferenciar acentos e maiúsculas', () => {
    expect(filtrarProjetos(PORTFOLIO, { busca: 'automacao' }).map((p) => p.nome)).toEqual(['Automação da Linha']);
    expect(filtrarProjetos(PORTFOLIO, { busca: 'ti-0' }).map((p) => p.codigo)).toEqual(['PRJ-TI-02', 'PRJ-TI-04']);
    expect(filtrarProjetos(PORTFOLIO, { busca: 'MARINA' })).toHaveLength(1);
  });

  it('combina status, empresa e farol', () => {
    const r = filtrarProjetos(PORTFOLIO, { status: 'Em andamento', empresa: 'Empresa A', farol: 'vermelho' });
    expect(r.map((p) => p.nome)).toEqual(['Automação da Linha']);
  });

  it('pode ignorar o farol, para contar quantos projetos cada botão de farol mostraria', () => {
    const r = filtrarProjetos(PORTFOLIO, { status: 'Em andamento', farol: 'vermelho' }, { ignorarFarol: true });
    expect(r).toHaveLength(3);
  });

  it('trata projeto sem status como backlog', () => {
    const semStatus = projeto({ nome: 'Novo', status: undefined });
    expect(filtrarProjetos([semStatus], { status: 'Backlog' })).toHaveLength(1);
  });

  it('filtra por período de fim, aceitando a data do campo de calendário', () => {
    const r = filtrarProjetos(PORTFOLIO, { fimAte: '2026-10-31' });
    expect(r.map((p) => p.nome)).toEqual(['Onboarding']);
  });
});

describe('ordenarProjetos', () => {
  it('ordena pelo farol do mais grave ao mais tranquilo e inverte quando pedido', () => {
    const lista = filtrarProjetos(PORTFOLIO, { status: 'Em andamento' });
    expect(ordenarProjetos(lista, { k: 'farol', asc: true })[0].farol).toBe('vermelho');
    expect(ordenarProjetos(lista, { k: 'farol', asc: false }).at(-1).farol).toBe('vermelho');
  });

  it('põe projetos sem data de fim por último ao ordenar pelo prazo', () => {
    const r = ordenarProjetos(PORTFOLIO, { k: 'fim', asc: true });
    expect(r.at(-1).nome).toBe('Portal B2B');
  });
});

describe('agruparKanban', () => {
  it('cria uma coluna por fase, na ordem do ciclo, e uma coluna extra só quando há projeto sem fase', () => {
    const colunas = agruparKanban(PORTFOLIO, 'fase');
    expect(colunas.map((c) => c.titulo)).toEqual([...FASES, 'Sem fase']);
    expect(colunas.find((c) => c.titulo === 'Execução').itens.map((p) => p.nome)).toEqual(['Automação da Linha']);
  });

  it('deixa as colunas de fase vazias à vista para receber cartões', () => {
    const colunas = agruparKanban([PORTFOLIO[0]], 'fase');
    expect(colunas.map((c) => c.itens.length)).toEqual([0, 0, 1, 0]);
  });

  it('agrupa por status e só mostra a coluna Cancelado quando há cancelados', () => {
    expect(agruparKanban(PORTFOLIO, 'status').map((c) => c.titulo)).toEqual(['Backlog', 'Em andamento', 'Concluído']);
    const cancelado = projeto({ nome: 'Parado', status: 'Cancelado' });
    expect(agruparKanban([cancelado], 'status').map((c) => c.titulo)).toContain('Cancelado');
  });

  it('ordena os cartões de cada coluna pelo farol, do mais grave para o mais tranquilo', () => {
    const verde = projeto({ nome: 'Verde', farol: 'verde' });
    const vermelho = projeto({ nome: 'Vermelho', farol: 'vermelho' });
    const exec = agruparKanban([verde, vermelho], 'fase').find((c) => c.titulo === 'Execução');
    expect(exec.itens.map((p) => p.nome)).toEqual(['Vermelho', 'Verde']);
  });
});

describe('mover de fase', () => {
  it('acha a fase anterior e a seguinte, e não passa das pontas', () => {
    expect(faseVizinha('Planejamento', -1)).toBe('Iniciação');
    expect(faseVizinha('Planejamento', 1)).toBe('Execução');
    expect(faseVizinha('Iniciação', -1)).toBeNull();
    expect(faseVizinha('Encerramento', 1)).toBeNull();
  });

  it('leva um projeto sem fase para a primeira fase ao avançar', () => {
    expect(faseVizinha('', 1)).toBe('Iniciação');
    expect(faseVizinha('', -1)).toBeNull();
  });

  it('só aceita mover para uma fase válida e diferente da atual', () => {
    const p = projeto({ faseAtual: 'Execução' });
    expect(podeMoverPara(p, 'Encerramento')).toBe(true);
    expect(podeMoverPara(p, 'Iniciação')).toBe(true);
    expect(podeMoverPara(p, 'Execução')).toBe(false);
    expect(podeMoverPara(p, 'Sem fase')).toBe(false);
    expect(podeMoverPara(p, 'Fase inventada')).toBe(false);
  });
});

describe('escalaGantt', () => {
  const hoje = new Date(2026, 10, 11);

  it('cobre do primeiro mês de início até um mês depois do último fim', () => {
    const e = escalaGantt(PORTFOLIO, hoje);
    expect(e.meses[0]).toEqual(new Date(2026, 2, 1));
    expect(e.meses.at(-1)).toEqual(new Date(2026, 11, 1));
  });

  it('deixa de fora quem não tem datas e conta quantos ficaram de fora', () => {
    const e = escalaGantt(PORTFOLIO, hoje);
    expect(e.linhas.map((l) => l.p.nome)).not.toContain('Portal B2B');
    expect(e.semDatas).toBe(1);
  });

  it('põe as barras em ordem de início e dentro dos limites do gráfico', () => {
    const e = escalaGantt(PORTFOLIO, hoje);
    expect(e.linhas[0].p.nome).toBe('Onboarding');
    for (const l of e.linhas) {
      expect(l.esquerda).toBeGreaterThanOrEqual(0);
      expect(l.esquerda + l.largura).toBeLessThanOrEqual(100);
    }
  });

  it('marca hoje só quando hoje cai dentro do período', () => {
    expect(escalaGantt(PORTFOLIO, hoje).hoje).toBeGreaterThan(0);
    expect(escalaGantt(PORTFOLIO, new Date(2030, 0, 1)).hoje).toBeNull();
  });

  it('não monta escala quando nenhum projeto tem datas', () => {
    expect(escalaGantt([PORTFOLIO[2]], hoje)).toBeNull();
  });
});

describe('kanbanHtml', () => {
  const rotulos = { verde: 'No Prazo', amarelo: 'Atenção', vermelho: 'Atrasado', cinza: 'A Definir' };
  const montar = (lista, agrupar = 'fase', podeMover = true) => {
    document.body.innerHTML = kanbanHtml(agruparKanban(lista, agrupar), { agrupar, rotulos, podeMover });
    return document.body;
  };

  it('desenha uma coluna por grupo, com a contagem', () => {
    const tela = montar(PORTFOLIO);
    const colunas = [...tela.querySelectorAll('.proj-coluna')].map((c) => {
      const n = c.querySelector('.proj-coluna-n').textContent;
      return `${c.querySelector('.proj-coluna-t').textContent.replace(n, '').trim()}: ${n}`;
    });
    expect(colunas).toEqual(['Iniciação: 1', 'Planejamento: 1', 'Execução: 1', 'Encerramento: 1', 'Sem fase: 1']);
  });

  it('no agrupamento por fase, os cartões se arrastam e as colunas de fase recebem cartões', () => {
    const tela = montar(PORTFOLIO);
    const cartao = tela.querySelector('.proj-card[data-id="Automação da Linha"]');
    expect(cartao.getAttribute('draggable')).toBe('true');
    expect(tela.querySelectorAll('.proj-coluna[data-fase]')).toHaveLength(4);
    expect(tela.querySelector('.proj-coluna[data-fase="Sem fase"]')).toBeNull();
  });

  it('dá botões de mover pelo teclado, desligados na primeira e na última fase', () => {
    const tela = montar(PORTFOLIO);
    const inicio = tela.querySelector('.proj-card[data-id="Portal B2B"]');
    expect(inicio.querySelector('[data-action="projeto-mover-fase"][data-fase=""]')).toBeNull();
    expect(inicio.querySelector('[data-action="projeto-mover-fase"][data-fase="Planejamento"]').getAttribute('aria-label'))
      .toBe('Mover Portal B2B para Planejamento');
    const fim = tela.querySelector('.proj-card[data-id="Onboarding"]');
    expect(fim.querySelectorAll('[data-action="projeto-mover-fase"]')).toHaveLength(1);
  });

  it('quem não pode gravar o projeto vê o Kanban por fase sem arrastar nem mover', () => {
    const tela = montar(PORTFOLIO, 'fase', false);
    expect(tela.querySelector('[draggable="true"]')).toBeNull();
    expect(tela.querySelector('[data-action="projeto-mover-fase"]')).toBeNull();
  });

  it('no agrupamento por status, nada se arrasta nem tem botão de mover', () => {
    const tela = montar(PORTFOLIO, 'status');
    expect(tela.querySelector('[draggable="true"]')).toBeNull();
    expect(tela.querySelector('[data-action="projeto-mover-fase"]')).toBeNull();
  });

  it('mostra o nome do projeto como texto, mesmo quando ele contém HTML', () => {
    const tela = montar([projeto({ nome: '<img src=x onerror=alert(1)>' })]);
    expect(tela.querySelector('img')).toBeNull();
    expect(tela.querySelector('.proj-card-nome').textContent).toBe('<img src=x onerror=alert(1)>');
  });

  it('mostra um aviso nas colunas vazias', () => {
    const tela = montar([PORTFOLIO[0]]);
    expect(tela.querySelectorAll('.proj-coluna-vazia')).toHaveLength(3);
  });
});

describe('filtrosAtivos', () => {
  it('lista os filtros em uso, na ordem da barra, sem busca, farol e status (que já aparecem nos próprios controles)', () => {
    const f = { busca: 'erp', farol: 'vermelho', status: 'Em andamento', empresa: 'Empresa A', responsavel: 'Marina Costa', fase: 'Execução' };
    expect(filtrosAtivos(f).map((a) => `${a.rotulo}: ${a.valor}`)).toEqual([
      'Empresa: Empresa A', 'Responsável: Marina Costa', 'Fase: Execução',
    ]);
  });

  it('junta início e término em intervalos, aceitando só uma das pontas', () => {
    const r = filtrosAtivos({ inicioDe: '2026-01-01', inicioAte: '2026-06-30', fimAte: '2026-12-31' });
    expect(r.map((a) => `${a.rotulo}: ${a.valor}`)).toEqual(['Início: 01/01/2026 a 30/06/2026', 'Término: até 31/12/2026']);
    expect(filtrosAtivos({ fimDe: '2027-02-01' })[0].valor).toBe('a partir de 01/02/2027');
  });

  it('diz quais campos cada filtro limpa, para o ✕ tirar o intervalo inteiro', () => {
    const [inicio] = filtrosAtivos({ inicioDe: '2026-01-01', inicioAte: '2026-06-30' });
    expect(inicio.chaves).toEqual(['inicioDe', 'inicioAte']);
  });

  it('não lista nada quando não há filtro', () => {
    expect(filtrosAtivos({ busca: '', status: '', farol: '' })).toEqual([]);
  });

  it('marca os filtros do painel, que o botão "Filtros" conta (um intervalo conta uma vez)', () => {
    const f = { status: 'Em andamento', responsavel: 'Ana Lima', inicioDe: '2026-01-01', inicioAte: '2026-06-30' };
    expect(filtrosAtivos(f).filter((a) => FILTROS_DO_PAINEL.includes(a.id)).map((a) => a.id)).toEqual(['responsavel', 'inicio']);
  });
});

describe('abas de status', () => {
  it('Encerrados junta concluídos e cancelados; Todos não filtra', () => {
    const lista = [...PORTFOLIO, projeto({ nome: 'Cancelado', status: 'Cancelado' })];
    expect(filtrarProjetos(lista, { status: 'Encerrados' }).map((p) => p.nome)).toEqual(['Onboarding', 'Cancelado']);
    expect(filtrarProjetos(lista, { status: '' })).toHaveLength(6);
  });

  it('conta cada aba com os outros filtros em uso, mas sem o de status', () => {
    expect(contarPorAba(PORTFOLIO, { status: 'Backlog', empresa: 'Empresa A' })).toEqual({ 'Em andamento': 2, Backlog: 1, Encerrados: 1, '': 4 });
  });

  it('as abas marcam a escolhida e mostram a contagem', () => {
    document.body.innerHTML = abasStatusHtml({ 'Em andamento': 3, Backlog: 1, Encerrados: 1, '': 5 }, 'Backlog');
    const abas = [...document.querySelectorAll('[data-action="projetos-aba"]')];
    expect(abas.map((a) => [a.dataset.status, a.textContent.replace(/\s+/g, ' ').trim(), a.getAttribute('aria-selected')])).toEqual([
      ['Em andamento', 'Em andamento 3', 'false'], ['Backlog', 'Backlog 1', 'true'], ['Encerrados', 'Encerrados 1', 'false'], ['', 'Todos 5', 'false'],
    ]);
  });
});

describe('projetos recentes', () => {
  it('o último aberto vai para o começo, sem repetir, até cinco', () => {
    expect(lembrarRecente(['a', 'b', 'c'], 'b')).toEqual(['b', 'a', 'c']);
    expect(lembrarRecente(['a', 'b', 'c', 'd', 'e'], 'f')).toEqual(['f', 'a', 'b', 'c', 'd']);
  });

  it('mostra só os que a pessoa vê, completando com os em andamento quando faltam', () => {
    const recentes = recentesDe(['Portal B2B', 'apagado', 'Migração ERP'], PORTFOLIO, 4);
    expect(recentes.map((p) => p.nome)).toEqual(['Portal B2B', 'Migração ERP', 'Automação da Linha', 'Sem fase definida']);
  });

  it('o rótulo diz se a lista tem só recentes, só em andamento ou os dois', () => {
    const lista = recentesDe(['Portal B2B'], PORTFOLIO, 3);
    expect(rotuloRecentes(['Portal B2B'], lista)).toBe('Recentes e em andamento');
    expect(rotuloRecentes(['Portal B2B', 'Migração ERP'], recentesDe(['Portal B2B', 'Migração ERP'], PORTFOLIO, 2))).toBe('Abertos recentemente');
    expect(rotuloRecentes([], recentesDe([], PORTFOLIO, 2))).toBe('Em andamento');
  });
});

describe('troca rápida de projeto', () => {
  it('busca por nome ou código, sem ligar para acento, e deixa o projeto aberto de fora', () => {
    expect(buscarProjetos(PORTFOLIO, 'migracao', 'Automação da Linha').map((p) => p.nome)).toEqual(['Migração ERP']);
    expect(buscarProjetos(PORTFOLIO, 'prj-ti', 'Migração ERP').map((p) => p.nome)).toEqual(['Portal B2B']);
  });

  it('fechada, é só o nome do projeto num botão', () => {
    document.body.innerHTML = trocaProjetoHtml(PORTFOLIO[0], { projetos: PORTFOLIO, recentes: [], aberta: false });
    const bt = document.querySelector('[data-action="troca-projeto"]');
    expect(bt.getAttribute('aria-expanded')).toBe('false');
    expect(bt.querySelector('h1').textContent).toBe('Automação da Linha');
    expect(document.querySelector('.troca-menu')).toBeNull();
  });

  it('aberta sem busca, mostra os recentes; com busca, os encontrados; e leva a todos os projetos', () => {
    document.body.innerHTML = trocaProjetoHtml(PORTFOLIO[0], { projetos: PORTFOLIO, recentes: [PORTFOLIO[0], PORTFOLIO[1]], aberta: true });
    expect(document.querySelector('#trocaBusca')).not.toBeNull();
    expect(document.querySelector('.troca-menu h2').textContent).toBe('Projetos');
    document.body.innerHTML = trocaProjetoHtml(PORTFOLIO[0], { projetos: PORTFOLIO, recentes: [PORTFOLIO[0], PORTFOLIO[1]], aberta: true, titulo: 'Abertos recentemente' });
    expect(document.querySelector('.troca-menu h2').textContent).toBe('Abertos recentemente');
    expect([...document.querySelectorAll('.troca-item')].map((b) => b.dataset.id)).toEqual(['Migração ERP']);
    expect(document.querySelector('[data-action="goto"][data-view="projetos-lista"]')).not.toBeNull();
    document.body.innerHTML = trocaProjetoHtml(PORTFOLIO[0], { projetos: PORTFOLIO, recentes: [], aberta: true, busca: 'zzz' });
    expect(document.querySelector('.troca-vazio').textContent).toContain('Nenhum projeto');
  });

  it('nomes não viram HTML', () => {
    const p = projeto({ nome: '<img src=x onerror=alert(1)>', id: 'x' });
    document.body.innerHTML = trocaProjetoHtml(p, { projetos: [p, PORTFOLIO[1]], recentes: [], aberta: true });
    expect(document.querySelector('img')).toBeNull();
  });
});
