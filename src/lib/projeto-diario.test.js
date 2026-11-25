// @vitest-environment jsdom
import { describe, it, expect } from 'vitest';
import {
  CLASSIFICACOES, paraISO, paraBR, nomeDoDia, ordenarApontamentos, filtrarApontamentos,
  agruparPorDia, podeEditar, novoApontamento, diarioHtml,
} from './projeto-diario.js';

const HOJE = new Date(2026, 10, 24); // terça, 24/11/2026
const MARINA = { email: 'marina@x.com', name: 'Marina Costa', role: 'user' };
const ADMIN = { email: 'admin@x.com', name: 'Isabella', role: 'admin' };
const nota = (dados) => ({ projeto_id: 'p1', autor: 'Marina Costa', created_by: 'marina@x.com', created_date: '2026-11-24T10:00:00Z', ...dados });
// Na ordem em que a API devolve: a de criação.
const NOTAS = [
  nota({ id: 'a', data: '05/11/2026', texto: 'Escolhido o fornecedor B', classificacao: 'Decisão', autor: 'Ricardo', created_by: 'ricardo@x.com', created_date: '2026-11-05T09:00:00Z' }),
  nota({ id: 'b', data: '06/11/2026', texto: 'Reunião com o fornecedor de painéis', created_date: '2026-11-06T09:00:00Z' }),
  nota({ id: 'c', data: '24/11/2026', texto: 'Área bloqueada', classificacao: 'Segurança', created_date: '2026-11-24T08:00:00Z' }),
  nota({ id: 'd', data: '21/11/2026', texto: 'Painel 2 atrasou', classificacao: 'Cronograma', created_date: '2026-11-24T09:00:00Z' }),
  nota({ id: 'e', data: '24/11/2026', texto: 'Teste de estanqueidade antecipado', classificacao: 'Decisão', created_date: '2026-11-24T11:00:00Z' }),
];
const ids = (lista) => lista.map((n) => n.id);

describe('datas', () => {
  it('troca entre dd/mm/aaaa e o formato do campo de data', () => {
    expect(paraISO('05/11/2026')).toBe('2026-11-05');
    expect(paraBR('2026-11-05')).toBe('05/11/2026');
    expect(paraISO('')).toBe('');
    expect(paraBR('lixo')).toBe('');
  });

  it('dá nome ao dia: hoje, ontem, dia da semana e o ano quando não é o atual', () => {
    expect(nomeDoDia('24/11/2026', HOJE)).toBe('Hoje, 24 de novembro');
    expect(nomeDoDia('23/11/2026', HOJE)).toBe('Ontem, 23 de novembro');
    expect(nomeDoDia('21/11/2026', HOJE)).toBe('Sábado, 21 de novembro');
    expect(nomeDoDia('05/11/2025', HOJE)).toBe('Quarta, 5 de novembro de 2025');
  });
});

describe('ordem, filtro e agrupamento', () => {
  it('mais recentes primeiro pela data da ocorrência; no mesmo dia, o último registrado em cima', () => {
    expect(ids(ordenarApontamentos(NOTAS))).toEqual(['e', 'c', 'd', 'b', 'a']);
  });

  it('registro antigo sem data usa o dia em que foi registrado', () => {
    const semData = nota({ id: 'x', data: undefined, created_date: '2026-11-22T12:00:00Z' });
    expect(ids(ordenarApontamentos([...NOTAS, semData]))).toEqual(['e', 'c', 'x', 'd', 'b', 'a']);
  });

  it('filtra pela classificação e busca no texto e em quem registrou, sem ligar para acento e caixa', () => {
    expect(ids(filtrarApontamentos(NOTAS, { classificacao: 'Decisão' }))).toEqual(['e', 'a']);
    expect(ids(filtrarApontamentos(NOTAS, { busca: 'reuniao' }))).toEqual(['b']);
    expect(ids(filtrarApontamentos(NOTAS, { busca: 'RICARDO' }))).toEqual(['a']);
    expect(ids(filtrarApontamentos(NOTAS, { classificacao: 'Decisão', busca: 'fornecedor' }))).toEqual(['a']);
  });

  it('agrupa por dia, na ordem da lista', () => {
    const dias = agruparPorDia(ordenarApontamentos(NOTAS), HOJE);
    expect(dias.map((d) => d.titulo)).toEqual(['Hoje, 24 de novembro', 'Sábado, 21 de novembro', 'Sexta, 6 de novembro', 'Quinta, 5 de novembro']);
    expect(ids(dias[0].itens)).toEqual(['e', 'c']);
  });
});

describe('quem edita e o registro novo', () => {
  it('quem registrou e a administração editam; o resto da equipe, não', () => {
    expect(podeEditar(NOTAS[1], MARINA)).toBe(true);
    expect(podeEditar(NOTAS[0], MARINA)).toBe(false);
    expect(podeEditar(NOTAS[0], ADMIN)).toBe(true);
    expect(podeEditar(nota({ created_by: undefined }), MARINA)).toBe(false);
  });

  it('o registro novo leva quem registrou, a data escolhida e a classificação', () => {
    const r = novoApontamento({ projetoId: 'p1', texto: '  Reunião feita  ', dataISO: '2026-11-20', classificacao: 'Comercial', user: MARINA });
    expect(r).toEqual({ dados: { projeto_id: 'p1', texto: 'Reunião feita', data: '20/11/2026', classificacao: 'Comercial', autor: 'Marina Costa', autor_email: 'marina@x.com' } });
  });

  it('recusa texto vazio, data inválida e classificação que não existe', () => {
    const base = { projetoId: 'p1', texto: 'x', dataISO: '2026-11-20', classificacao: '', user: MARINA };
    expect(novoApontamento({ ...base, texto: '   ' }).erro).toMatch(/ocorrência/i);
    expect(novoApontamento({ ...base, dataISO: '' }).erro).toMatch(/data/i);
    expect(novoApontamento({ ...base, classificacao: 'Fofoca' }).erro).toMatch(/classificação/i);
    expect(novoApontamento(base).dados.classificacao).toBe('');
  });

  it('as classificações são as combinadas para o modelo oficial', () => {
    expect(CLASSIFICACOES).toEqual(['Decisão', 'Técnica', 'Segurança', 'Cronograma', 'Custo', 'Comercial', 'Outros']);
  });
});

describe('diarioHtml', () => {
  const montar = (opcoes) => {
    const div = document.createElement('div');
    div.innerHTML = diarioHtml({ id: 'p1' }, { apontamentos: NOTAS, user: MARINA, hoje: HOJE, ...opcoes });
    return div;
  };

  it('abre com a caixa de registro na data de hoje e sem classificação escolhida', () => {
    const div = montar();
    expect(div.querySelector('[data-diario-novo="texto"]').value).toBe('');
    expect(div.querySelector('[data-diario-novo="data"]').value).toBe('2026-11-24');
    expect(div.querySelector('[data-diario-novo="classificacao"]').value).toBe('');
    expect(div.querySelector('[data-action="add-diario"]')).not.toBeNull();
  });

  it('mantém o rascunho da caixa de registro', () => {
    const div = montar({ rascunho: { texto: 'Começando', dataISO: '2026-11-20', classificacao: 'Técnica' } });
    expect(div.querySelector('[data-diario-novo="texto"]').value).toBe('Começando');
    expect(div.querySelector('[data-diario-novo="data"]').value).toBe('2026-11-20');
    expect(div.querySelector('[data-diario-novo="classificacao"]').value).toBe('Técnica');
  });

  it('mostra os dias, a contagem e um filtro por classificação usada', () => {
    const div = montar();
    expect([...div.querySelectorAll('.dj-dia h4')].map((h) => h.textContent)).toEqual(['Hoje, 24 de novembro', 'Sábado, 21 de novembro', 'Sexta, 6 de novembro', 'Quinta, 5 de novembro']);
    const filtros = [...div.querySelectorAll('[data-action="diario-classe"]')];
    expect(filtros.map((b) => b.dataset.classe)).toEqual(['', 'Decisão', 'Segurança', 'Cronograma']);
    expect(filtros[0].getAttribute('aria-pressed')).toBe('true');
    expect(filtros[1].textContent).toContain('2');
  });

  it('com filtro, mostra só a classificação escolhida e diz quantos de quantos', () => {
    const div = montar({ classificacao: 'Decisão' });
    expect(div.querySelectorAll('.dj-item')).toHaveLength(2);
    expect(div.querySelector('[data-classe="Decisão"]').getAttribute('aria-pressed')).toBe('true');
    expect(div.querySelector('.rk-cab h3').textContent).toContain('2 de 5');
  });

  it('registro sem classificação aparece como tal, com aviso para classificar', () => {
    const div = montar();
    expect(div.textContent).toContain('Sem classificação');
    expect(div.querySelector('.rk-nota').textContent).toMatch(/1 registro.*sem classificação/);
  });

  it('Editar e Apagar só nos registros de quem está vendo', () => {
    const div = montar();
    const editaveis = [...div.querySelectorAll('[data-action="editar-diario"]')].map((b) => b.dataset.did);
    expect(editaveis.sort()).toEqual(['b', 'c', 'd', 'e']);
    expect(div.querySelectorAll('[data-action="del-diario"]')).toHaveLength(4);
    const admin = montar({ user: ADMIN });
    expect(admin.querySelectorAll('[data-action="editar-diario"]')).toHaveLength(5);
  });

  it('o registro em edição vira formulário com texto, data e classificação', () => {
    const div = montar({ editandoId: 'd' });
    const form = div.querySelector('.dj-item.editando');
    expect(form.querySelector('[data-diario-ed="texto"]').value).toBe('Painel 2 atrasou');
    expect(form.querySelector('[data-diario-ed="data"]').value).toBe('2026-11-21');
    expect(form.querySelector('[data-diario-ed="classificacao"]').value).toBe('Cronograma');
    expect(form.querySelector('[data-action="salvar-diario"]').dataset.did).toBe('d');
    expect(form.querySelector('[data-action="cancelar-diario"]')).not.toBeNull();
  });

  it('o texto aparece como texto, com os parágrafos e quebras de linha', () => {
    const perigoso = nota({ id: 'z', data: '24/11/2026', texto: 'Linha 1\nLinha 2\n\n<img src=x onerror=alert(1)>', autor: '<b>Eu</b>' });
    const div = document.createElement('div');
    div.innerHTML = diarioHtml({ id: 'p1' }, { apontamentos: [perigoso], user: MARINA, hoje: HOJE });
    expect(div.querySelector('img')).toBeNull();
    expect(div.querySelector('.dj-quem b')).toBeNull();
    const pars = div.querySelectorAll('.dj-corpo p');
    expect(pars).toHaveLength(2);
    expect(pars[0].querySelector('br')).not.toBeNull();
    expect(pars[1].textContent).toBe('<img src=x onerror=alert(1)>');
  });

  it('busca sem resultado e diário vazio têm mensagem própria', () => {
    expect(montar({ busca: 'nada disso' }).querySelector('.rk-vazio').textContent).toMatch(/Nenhum apontamento/);
    const vazio = document.createElement('div');
    vazio.innerHTML = diarioHtml({ id: 'p1' }, { apontamentos: [], user: MARINA, hoje: HOJE });
    expect(vazio.querySelector('.rk-vazio').textContent).toMatch(/primeiro/);
    expect(vazio.querySelector('[data-action="diario-classe"]')).toBeNull();
  });
});
