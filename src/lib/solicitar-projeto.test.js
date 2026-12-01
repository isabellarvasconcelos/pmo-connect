// @vitest-environment jsdom
import { describe, it, expect } from 'vitest';
import {
  ETAPAS, novoRascunho, faltaNaEtapa, primeiraEtapaIncompleta, itensSemNome, totalRecursos, paraGravar,
  situacaoDoPedido, pedidosDe, lerRascunho, gravarRascunho, apagarRascunho, solicitarHtml,
} from './solicitar-projeto.js';

const USER = { email: 'Rafael.Martins@empresa.com', full_name: 'Rafael Martins' };
const HOJE = new Date(2026, 10, 30);
const completo = () => ({
  ...novoRascunho(USER, HOJE), nome: 'Integração', empresa: 'Empresa B', tipoProjeto: 'TI', areaSolicitante: 'Suprimentos',
  justificativa: 'Retrabalho', objetivo: 'Integrar', escopo: 'Pedidos', criterios: 'Zero digitação',
  recursos: [{ nome: 'Licença', qtd: 2, valorUnit: 1000 }, { nome: '', qtd: 1, valorUnit: 0 }], areasImpactadas: ['TI'],
});

function armazenamento() {
  const m = new Map();
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) };
}

describe('etapas do pedido', () => {
  it('são cinco, na ordem do formulário', () => {
    expect(ETAPAS.map((e) => e.titulo)).toEqual(['Identificação', 'Problema e objetivo', 'Escopo', 'Custo estimado', 'Áreas impactadas']);
  });

  it('um rascunho novo começa na primeira etapa, com um item de custo vazio', () => {
    const r = novoRascunho(USER, HOJE);
    expect(r.etapa).toBe(0);
    expect(r.comecadoEm).toBe('30/11/2026');
    expect(r.recursos).toEqual([{ nome: '', qtd: 1, valorUnit: 0 }]);
  });

  it('aponta o que falta em cada etapa pelo nome do campo na tela', () => {
    const r = novoRascunho(USER, HOJE);
    expect(faltaNaEtapa(r, 0)).toEqual(['Nome do projeto', 'Empresa', 'Tipo de projeto', 'Área solicitante']);
    expect(faltaNaEtapa({ ...r, nome: '   ' }, 0)).toContain('Nome do projeto');
    expect(faltaNaEtapa(completo(), 2)).toEqual([]);
    expect(faltaNaEtapa({ ...completo(), criterios: '' }, 2)).toEqual(['Critérios de aceitação']);
  });

  it('na etapa de custo, um item com valor e sem nome impede avançar', () => {
    const r = { ...completo(), recursos: [{ nome: '', qtd: 1, valorUnit: 500 }] };
    expect(itensSemNome(r)).toBe(1);
    expect(faltaNaEtapa(r, 3)).toEqual(['Nome do item de custo']);
    expect(faltaNaEtapa(completo(), 3)).toEqual([]);
  });

  it('a primeira etapa incompleta é onde o envio leva a pessoa', () => {
    expect(primeiraEtapaIncompleta(completo())).toBe(-1);
    expect(primeiraEtapaIncompleta({ ...completo(), objetivo: '' })).toBe(1);
  });
});

describe('gravação do pedido', () => {
  it('soma os itens de custo', () => {
    expect(totalRecursos(completo())).toBe(2000);
  });

  it('grava no nome e no e-mail de quem está logado, sem itens vazios', () => {
    const rec = paraGravar({ ...completo(), solicitanteEmail: 'outra@empresa.com' }, USER, HOJE);
    expect(rec).toMatchObject({ solicitanteNome: 'Rafael Martins', solicitanteEmail: 'rafael.martins@empresa.com', status: 'pendente', dataAbertura: '30/11/2026', custoEstimadoTotal: 2000 });
    expect(rec.recursos).toEqual([{ nome: 'Licença', qtd: 2, valorUnit: 1000, valor: 2000 }]);
    expect(rec).not.toHaveProperty('etapa');
    expect(rec).not.toHaveProperty('comecadoEm');
  });
});

describe('meus pedidos', () => {
  const pedidos = [
    { id: '1', nome: 'A', status: 'pendente', dataAbertura: '27/11/2026', solicitanteEmail: 'rafael.martins@empresa.com' },
    { id: '2', nome: 'B', status: 'aprovado', dataAbertura: '10/11/2026', dataAprovacao: '19/11/2026', aprovador: 'Equipe do PMO', solicitanteEmail: 'RAFAEL.martins@empresa.com' },
    { id: '3', nome: 'C', status: 'aberto', dataAbertura: '01/11/2026', codigoAtribuido: 'PRJ-1', projeto_id: 'p1', solicitanteEmail: 'rafael.martins@empresa.com' },
    { id: '4', nome: 'D', status: 'reprovado', dataAbertura: '01/10/2026', dataReprovacao: '10/10/2026', reprovadoPor: 'Equipe do PMO', solicitanteEmail: 'rafael.martins@empresa.com' },
    { id: '5', nome: 'E', status: 'pendente', dataAbertura: '29/11/2026', solicitanteEmail: 'outra@empresa.com' },
  ];

  it('mostra só os pedidos da pessoa, do mais recente para o mais antigo', () => {
    expect(pedidosDe(pedidos, USER).map((p) => p.id)).toEqual(['1', '2', '3', '4']);
  });

  it('quem vê todos (visitante) recebe a lista inteira', () => {
    expect(pedidosDe(pedidos, USER, { todos: true }).map((p) => p.id)).toEqual(['5', '1', '2', '3', '4']);
  });

  it('descreve a situação de cada pedido', () => {
    const [a, b, c, d] = pedidos.map(situacaoDoPedido);
    expect(a).toMatchObject({ chave: 'aguardando', texto: 'Aguardando aprovação', detalhe: 'Enviado em 27/11/2026' });
    expect(b).toMatchObject({ chave: 'aprovado', texto: 'Aprovado, aguardando abertura', detalhe: 'Aprovado em 19/11/2026 por Equipe do PMO' });
    expect(c).toMatchObject({ chave: 'projeto', texto: 'Virou projeto', detalhe: 'Enviado em 01/11/2026' });
    expect(d).toMatchObject({ chave: 'reprovado', texto: 'Reprovado', detalhe: 'Reprovado em 10/10/2026 por Equipe do PMO' });
    expect(situacaoDoPedido({ status: 'reprovado', dataAbertura: '01/10/2026' }).detalhe).toBe('Enviado em 01/10/2026');
    expect(situacaoDoPedido({ status: 'aberto', dataAbertura: '01/11/2026', dataAberturaProjeto: '18/11/2026' }).detalhe).toBe('Aberto em 18/11/2026');
    expect(situacaoDoPedido({ status: 'reprovado', motivoReprovacao: 'Sem orçamento.' }).motivo).toBe('Sem orçamento.');
  });

  it('o motivo da reprovação aparece para quem pediu', () => {
    const div = document.createElement('div');
    div.innerHTML = solicitarHtml({ aba: 'meus', rascunho: null, user: USER, opcoes: { empresas: [], areas: [] },
      pedidos: [{ id: '4', nome: 'D', status: 'reprovado', dataReprovacao: '10/10/2026', reprovadoPor: 'Equipe do PMO', motivoReprovacao: '<b>Sem</b> orçamento.' }] });
    expect(div.querySelector('.sp-motivo').textContent).toBe('<b>Sem</b> orçamento.');
  });
});

describe('rascunho no navegador', () => {
  it('fica guardado por pessoa e some depois do envio', () => {
    const s = armazenamento();
    expect(lerRascunho(s, USER)).toBeNull();
    gravarRascunho(s, USER, { ...completo(), etapa: 2 });
    expect(lerRascunho(s, USER)).toMatchObject({ nome: 'Integração', etapa: 2 });
    expect(lerRascunho(s, { email: 'outra@empresa.com' })).toBeNull();
    apagarRascunho(s, USER);
    expect(lerRascunho(s, USER)).toBeNull();
  });

  it('sem armazenamento disponível, segue sem rascunho', () => {
    const quebrado = { getItem: () => { throw new Error('bloqueado'); }, setItem: () => { throw new Error('bloqueado'); }, removeItem: () => {} };
    expect(lerRascunho(quebrado, USER)).toBeNull();
    expect(() => gravarRascunho(quebrado, USER, completo())).not.toThrow();
    expect(lerRascunho(armazenamento(), USER)).toBeNull();
  });
});

describe('tela', () => {
  const opcoes = { empresas: ['Empresa A', 'Empresa B'], areas: ['TI', 'Suprimentos'] };
  const montar = (props) => {
    const div = document.createElement('div');
    div.innerHTML = solicitarHtml({ aba: 'novo', rascunho: completo(), pedidos: [], user: USER, opcoes, ...props });
    return div;
  };

  it('trata o texto digitado como texto, nunca como HTML', () => {
    const div = montar({ rascunho: { ...completo(), nome: '<img src=x onerror=alert(1)>' } });
    expect(div.querySelector('img')).toBeNull();
    expect(div.querySelector('[data-sp-campo="nome"]').value).toBe('<img src=x onerror=alert(1)>');
    const lista = montar({ aba: 'meus', rascunho: null, pedidos: [{ id: '1', nome: '<b>x</b>', status: 'pendente', dataAbertura: '01/11/2026' }] });
    expect(lista.querySelector('td b').textContent).toBe('<b>x</b>');
  });

  it('mostra só os campos da etapa atual e marca as etapas já feitas', () => {
    const div = montar({ rascunho: { ...completo(), etapa: 2 } });
    expect(div.querySelector('[data-sp-campo="escopo"]')).not.toBeNull();
    expect(div.querySelector('[data-sp-campo="nome"]')).toBeNull();
    expect([...div.querySelectorAll('.sp-etapas li')].map((li) => li.className)).toEqual(['feita', 'feita', 'atual', '', '']);
    expect(div.querySelector('.sp-etapas li.atual').getAttribute('aria-current')).toBe('step');
  });

  it('o solicitante vem da conta e não é editável', () => {
    const div = montar({ rascunho: { ...completo(), etapa: 0 } });
    expect(div.querySelector('[data-sp-campo="solicitanteEmail"]')).toBeNull();
    expect(div.querySelector('.sp-quem').textContent).toContain('rafael.martins@empresa.com');
  });

  it('os valores do custo aparecem em reais, com o total', () => {
    const div = montar({ rascunho: { ...completo(), etapa: 3 } });
    expect(div.querySelector('[data-sp-recurso="0"][data-sp-item="valorUnit"]').value).toBe('R$ 1.000,00');
    expect(div.querySelector('.sp-total').textContent).toContain('R$ 2.000,00');
  });

  it('na última etapa o botão envia; o visitante não envia', () => {
    expect(montar({ rascunho: { ...completo(), etapa: 4 } }).querySelector('[data-action="sp-enviar"]').disabled).toBe(false);
    expect(montar({ rascunho: { ...completo(), etapa: 4 }, visitante: true }).querySelector('[data-action="sp-enviar"]').disabled).toBe(true);
    expect(montar({ rascunho: { ...completo(), etapa: 1 } }).querySelector('[data-action="sp-proxima"]')).not.toBeNull();
  });

  it('os campos que faltam ficam marcados com a mensagem', () => {
    const div = montar({ rascunho: { ...completo(), etapa: 2, criterios: '' }, erros: ['Critérios de aceitação'] });
    expect(div.querySelector('[data-sp-campo="criterios"]').getAttribute('aria-invalid')).toBe('true');
    expect(div.querySelector('[role="alert"]').textContent).toContain('Critérios de aceitação');
  });

  it('a aba Meus pedidos mostra o rascunho e leva o pedido aberto ao projeto', () => {
    const div = montar({ aba: 'meus', rascunho: { ...completo(), comecadoEm: '29/11/2026' },
      pedidos: [{ id: '3', nome: 'C', status: 'aberto', dataAbertura: '01/11/2026', codigoAtribuido: 'PRJ-1', projeto_id: 'p1' }] });
    const linhas = div.querySelectorAll('tbody tr');
    expect(linhas).toHaveLength(2);
    expect(linhas[0].textContent).toContain('Rascunho');
    expect(div.querySelector('[data-action="goto-project"]').dataset.id).toBe('p1');
    expect(div.querySelector('[role="tab"][aria-selected="true"]').textContent).toContain('Meus pedidos');
  });

  it('sem pedidos, a aba diz que não há nenhum', () => {
    const div = montar({ aba: 'meus', rascunho: null });
    expect(div.textContent).toContain('Nenhum pedido');
  });
});
