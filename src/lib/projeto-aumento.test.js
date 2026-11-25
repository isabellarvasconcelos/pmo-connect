// @vitest-environment jsdom
import { describe, it, expect } from 'vitest';
import {
  historicoDe, rodadaAtual, podeDecidir, podeEditar, decisao, envio, tapDoProjeto, pendentesDe, aumentoHtml, pendenciasHtml,
} from './projeto-aumento.js';

const AGORA = new Date('2026-11-25T13:30:00Z');
const CONFIG = { emailPMO: 'pmo@x.com', email_gerencia: 'Gerencia@x.com', email_diretoria: 'dir@x.com', email_diretor_geral: '' };
const MARINA = { email: 'marina@x.com', name: 'Marina Costa', role: 'user' };
const GERENCIA = { email: 'gerencia@x.com', name: 'Roberto Almeida', role: 'user' };
const ev = (dados) => ({ rodada: 1, fase: 1, acao: 'Enviou o pedido', por: 'Marina Costa', por_email: 'marina@x.com', data: '2026-11-10T12:00:00.000Z', comentario: '', ...dados });
const pedido = (dados) => ({
  id: 's2', projeto_id: 'p1', numero: 2, solicitante: 'Marina Costa', solicitante_email: 'Marina@x.com', data_solicitacao: '10/11/2026',
  area_solicitante: 'Engenharia', justificativa: 'Frete e turno extra', valor_original_aprovado: 845000, valor_adicional_solicitado: 120000,
  novo_valor_total: 965000, fase_atual: 3, status: 'Aguardando Gerência',
  historico: [ev({}), ev({ fase: 2, acao: 'Ciente', por: 'PMO', por_email: 'pmo@x.com', comentario: 'ok' })],
  ...dados,
});
const FORM = {
  area_solicitante: 'Engenharia', contemplado_no_tap: 'Sim', item_ja_comprado: 'Não', onde_previsto_custo_original: 'OI 4500',
  houve_mudanca_escopo: 'Não', descricao_mudanca: 'esquecida', natureza_recurso: 'Ambos', contempla_totalidade: 'Contempla integralmente',
  estimativa_adicional: 'esquecida', justificativa: '  Frete expresso  ', valor_original: 'R$ 845.000,00', valor_adicional: '120.000,00',
};

describe('histórico', () => {
  it('usa os eventos gravados e sabe a rodada atual', () => {
    const p = pedido({ historico: [ev({}), ev({ fase: 3, acao: 'Devolveu para ajuste' }), ev({ rodada: 2, acao: 'Reenviou o pedido' })] });
    expect(historicoDe(p)).toHaveLength(3);
    expect(rodadaAtual(p)).toBe(2);
  });

  it('monta o histórico dos pedidos antigos a partir dos campos de cada fase', () => {
    const antigo = pedido({ historico: undefined, fase2_por: 'Isabella', fase2_data: '19/11/2026, 08:55:00', fase2_acao: 'Ciente', fase2_comentario: 'visto', fase3_por: 'Roberto', fase3_acao: 'Devolver para ajuste', fase3_comentario: 'detalhar' });
    expect(historicoDe(antigo).map((e) => [e.rodada, e.fase, e.acao, e.por])).toEqual([
      [1, 1, 'Enviou o pedido', 'Marina Costa'], [1, 2, 'Ciente', 'Isabella'], [1, 3, 'Devolveu para ajuste', 'Roberto'],
    ]);
    expect(historicoDe(pedido({ historico: undefined, status: 'Rascunho', fase_atual: 1 }))).toEqual([]);
  });

  it('pedido antigo com decisão nova mostra as decisões antigas e depois as novas, sem repetir', () => {
    const migrado = pedido({
      fase2_por: 'Isabella', fase2_acao: 'Ciente', fase2_data: '19/11/2026, 08:55:00',
      historico: [ev({ fase: 3, acao: 'Aprovou', por: 'Roberto', comentario: 'ok' })],
    });
    expect(historicoDe(migrado).map((e) => [e.fase, e.acao, e.por])).toEqual([
      [1, 'Enviou o pedido', 'Marina Costa'], [2, 'Ciente', 'Isabella'], [3, 'Aprovou', 'Roberto'],
    ]);
    const reenviado = pedido({
      fase2_por: 'Isabella', fase2_acao: 'Ciente', fase3_por: 'Roberto', fase3_acao: 'Devolver para ajuste',
      historico: [ev({ rodada: 2, acao: 'Reenviou o pedido' })],
    });
    expect(historicoDe(reenviado).map((e) => [e.rodada, e.acao])).toEqual([
      [1, 'Enviou o pedido'], [1, 'Ciente'], [1, 'Devolveu para ajuste'], [2, 'Reenviou o pedido'],
    ]);
  });
});

describe('quem age', () => {
  it('decide só quem está configurado para a fase atual, e nunca num pedido encerrado', () => {
    expect(podeDecidir(pedido(), GERENCIA, CONFIG)).toBe(true);
    expect(podeDecidir(pedido(), MARINA, CONFIG)).toBe(false);
    expect(podeDecidir(pedido({ fase_atual: 5, status: 'Aguardando Diretor Geral' }), GERENCIA, CONFIG)).toBe(false);
    expect(podeDecidir(pedido({ status: 'Reprovada' }), GERENCIA, CONFIG)).toBe(false);
  });

  it('edita só quem pediu, com o pedido em rascunho ou devolvido', () => {
    expect(podeEditar(null, MARINA)).toBe(true);
    expect(podeEditar(pedido({ fase_atual: 1, status: 'Devolvida para ajuste' }), MARINA)).toBe(true);
    expect(podeEditar(pedido({ fase_atual: 1, status: 'Rascunho' }), GERENCIA)).toBe(false);
    expect(podeEditar(pedido(), MARINA)).toBe(false);
  });
});

describe('decisão', () => {
  it('aprovar acrescenta o evento e passa à fase seguinte', () => {
    const { dados } = decisao(pedido(), { acao: 'Aprovou', comentario: ' de acordo ', user: GERENCIA, agora: AGORA });
    expect(dados).toMatchObject({ status: 'Aguardando Diretoria', fase_atual: 4 });
    // Só o histórico: os campos de cada fase ficam como estavam, para os pedidos antigos.
    expect(Object.keys(dados).sort()).toEqual(['fase_atual', 'historico', 'status']);
    expect(dados.historico).toHaveLength(3);
    expect(dados.historico.at(-1)).toEqual({ rodada: 1, fase: 3, acao: 'Aprovou', por: 'Roberto Almeida', por_email: 'gerencia@x.com', data: AGORA.toISOString(), comentario: 'de acordo' });
  });

  it('reprovar encerra sem mudar a fase; devolver volta para a fase 1', () => {
    expect(decisao(pedido(), { acao: 'Reprovou', comentario: 'não', user: GERENCIA, agora: AGORA }).dados).not.toHaveProperty('fase_atual');
    expect(decisao(pedido(), { acao: 'Devolveu para ajuste', comentario: 'detalhar', user: GERENCIA, agora: AGORA }).dados)
      .toMatchObject({ status: 'Devolvida para ajuste', fase_atual: 1 });
  });

  it('exige comentário e uma decisão que existe na fase', () => {
    expect(decisao(pedido(), { acao: 'Aprovou', comentario: '  ', user: GERENCIA, agora: AGORA }).erro).toMatch(/comentário/i);
    expect(decisao(pedido(), { acao: 'Ciente', comentario: 'x', user: GERENCIA, agora: AGORA }).erro).toMatch(/decisão/i);
  });
});

describe('envio', () => {
  it('pedido novo enviado: valores em reais, campos que não se aplicam limpos e envio no histórico', () => {
    const { dados } = envio(null, FORM, { modo: 'enviar', user: MARINA, projetoId: 'p1', numero: 3, agora: AGORA });
    expect(dados).toMatchObject({
      projeto_id: 'p1', numero: 3, solicitante: 'Marina Costa', solicitante_email: 'marina@x.com', data_solicitacao: '25/11/2026',
      justificativa: 'Frete expresso', valor_original_aprovado: 845000, valor_adicional_solicitado: 120000, novo_valor_total: 965000,
      descricao_mudanca: '', estimativa_adicional: '', onde_previsto_custo_original: 'OI 4500', status: 'Aguardando PMO', fase_atual: 2,
    });
    expect(dados.historico).toEqual([{ rodada: 1, fase: 1, acao: 'Enviou o pedido', por: 'Marina Costa', por_email: 'marina@x.com', data: AGORA.toISOString(), comentario: '' }]);
  });

  it('rascunho não registra envio e não exige os campos obrigatórios', () => {
    const { dados } = envio(null, { ...FORM, justificativa: '', valor_adicional: '' }, { modo: 'rascunho', user: MARINA, projetoId: 'p1', numero: 1, agora: AGORA });
    expect(dados).toMatchObject({ status: 'Rascunho', fase_atual: 1 });
    expect(dados).not.toHaveProperty('historico');
  });

  it('reenviar um devolvido abre uma rodada nova e mantém o histórico', () => {
    const devolvido = pedido({ fase_atual: 1, status: 'Devolvida para ajuste', historico: [ev({}), ev({ fase: 3, acao: 'Devolveu para ajuste' })] });
    const { dados } = envio(devolvido, FORM, { modo: 'enviar', user: MARINA, agora: AGORA });
    expect(dados.historico.map((e) => [e.rodada, e.acao])).toEqual([[1, 'Enviou o pedido'], [1, 'Devolveu para ajuste'], [2, 'Reenviou o pedido']]);
    expect(dados).not.toHaveProperty('numero');
  });

  it('para enviar, exige área, justificativa e valor a mais', () => {
    const tentar = (dados) => envio(null, { ...FORM, ...dados }, { modo: 'enviar', user: MARINA, projetoId: 'p1', numero: 1, agora: AGORA }).erro;
    expect(tentar({ area_solicitante: '' })).toMatch(/área/i);
    expect(tentar({ justificativa: ' ' })).toMatch(/justificativa/i);
    expect(tentar({ valor_adicional: '0' })).toMatch(/valor a mais/i);
  });
});

describe('TAP e pendências', () => {
  const PEDIDOS = [
    pedido({ id: 'a', numero: 1, status: 'Aprovada', fase_atual: 5, valor_adicional_solicitado: 45000 }),
    pedido({ id: 'b', numero: 2 }),
    pedido({ id: 'c', numero: 3, status: 'Reprovada', valor_adicional_solicitado: 99000 }),
  ];

  it('o TAP soma os custos e os aumentos aprovados', () => {
    expect(tapDoProjeto(800000, PEDIDOS)).toEqual({ custos: 800000, aumentos: 45000, total: 845000 });
  });

  it('pendências: os pedidos na fase de quem está vendo, do mais antigo para o mais novo', () => {
    const outro = pedido({ id: 'd', projeto_id: 'p2', numero: 7, historico: [ev({ data: '2026-11-01T00:00:00.000Z' }), ev({ fase: 2, acao: 'Ciente', data: '2026-11-02T00:00:00.000Z' })] });
    const lista = pendentesDe(GERENCIA, CONFIG, [...PEDIDOS, outro]);
    expect(lista.map((p) => [p.projeto_id, p.numero])).toEqual([['p2', 7], ['p1', 2]]);
    expect(pendentesDe(MARINA, CONFIG, PEDIDOS)).toEqual([]);
  });

  it('pendências ignoram pedidos de projetos que não existem mais', () => {
    const orfao = pedido({ id: 'z', projeto_id: 'apagado' });
    expect(pendentesDe(GERENCIA, CONFIG, [...PEDIDOS, orfao], { projetos: [{ id: 'p1' }] }).map((p) => p.id)).toEqual(['b']);
  });

  it('o quadro do Dashboard diz o projeto, o pedido e com quem está, e abre o pedido', () => {
    const div = document.createElement('div');
    div.innerHTML = pendenciasHtml([pedido()], [{ id: 'p1', nome: 'Envase 04' }]);
    expect(div.querySelector('li span').textContent).toContain('Envase 04, pedido #002, aguardando gerência da área, desde 10/11/2026');
    const abrir = div.querySelector('[data-action="abrir-aumento"]');
    expect([abrir.dataset.id, abrir.dataset.sid]).toEqual(['p1', 's2']);
    expect(pendenciasHtml([], [])).toBe('');
  });
});

describe('aumentoHtml', () => {
  const montar = (opcoes) => {
    const div = document.createElement('div');
    div.innerHTML = aumentoHtml({ id: 'p1' }, { pedidos: [pedido({ id: 's1', numero: 1, status: 'Aprovada', fase_atual: 5, valor_adicional_solicitado: 45000 }), pedido()], user: GERENCIA, config: CONFIG, tapCustos: 800000, previsto: 920000, ...opcoes });
    return div;
  };

  it('lista à esquerda com o TAP e o estouro; abre no pedido em andamento', () => {
    const div = montar();
    expect(div.querySelector('.ac-tap').textContent).toContain('R$ 845.000,00');
    expect(div.querySelector('.ac-tap').textContent).toContain('R$ 75.000,00 acima');
    expect([...div.querySelectorAll('.ac-item')].map((b) => b.dataset.sid)).toEqual(['s2', 's1']);
    expect(div.querySelector('.ac-item.ativo').dataset.sid).toBe('s2');
    expect(div.querySelector('.ac-det-cab h3').textContent).toContain('Pedido #002');
  });

  it('quem decide a fase vê a caixa de decisão com as ações da fase', () => {
    const div = montar();
    expect([...div.querySelectorAll('[data-action="aumento-decidir"]')].map((b) => b.dataset.acao)).toEqual(['Aprovou', 'Devolveu para ajuste', 'Reprovou']);
    const outro = montar({ user: MARINA });
    expect(outro.querySelector('[data-action="aumento-decidir"]')).toBeNull();
    expect(outro.querySelector('.ac-espera').textContent).toContain('gerência da área');
  });

  it('a linha das fases marca as feitas e a atual, e o histórico vem por rodada', () => {
    const div = montar();
    expect([...div.querySelectorAll('.ac-linha li')].map((li) => li.className)).toEqual(['feita', 'feita', 'atual', '', '']);
    expect(div.querySelectorAll('.ac-rodada')).toHaveLength(1);
    expect(div.querySelector('.ac-hist').textContent).toContain('Ciente');
  });

  it('novo pedido: formulário com o TAP atual como valor original', () => {
    const div = montar({ novo: true });
    expect(div.querySelector('[data-ac="valor_original"]').value).toBe('845.000,00');
    expect(div.querySelector('[data-action="aumento-enviar"]').textContent).toBe('Enviar');
    expect(div.querySelector('[data-action="aumento-salvar-rascunho"]')).not.toBeNull();
  });

  it('sem pedidos, convida a abrir o primeiro', () => {
    const div = montar({ pedidos: [] });
    expect([...div.querySelector('.ac-tap').children].map((e) => e.textContent)).toEqual(['TAP do projeto', 'R$ 800.000,00', 'Previsto R$ 120.000,00 acima']);
    expect(div.querySelector('.rk-vazio').textContent).toMatch(/Novo pedido/);
  });

  it('textos do pedido não viram HTML', () => {
    const div = montar({ pedidos: [pedido({ justificativa: '<img src=x onerror=alert(1)>', solicitante: '<b>x</b>' })] });
    expect(div.querySelector('img')).toBeNull();
    expect(div.textContent).toContain('<img src=x onerror=alert(1)>');
  });
});
