// @vitest-environment jsdom
import { describe, it, expect } from 'vitest';
import { criticidade, origemProjeto, informacaoHtml } from './projeto-informacao.js';

const projeto = (dados = {}) => ({
  id: 'p1', codigo: 'PRJ-IND-2026-01', nome: 'Automação da Linha', responsavel: 'Marina Costa', empresa: 'Empresa A',
  status: 'Em andamento', dataInicio: '01/08/2026', dataFim: '15/12/2026', kickoff: '05/08/2026', golive: '25/11/2026',
  objetivo: 'Automatizar a linha 04.', justificativa: 'Atraso dos CLPs.', escopo: 'Painéis e sensores.', foraEscopo: 'Reforma civil.',
  criterios: 'OEE >= 85%.', areasImpactadas: ['Produção', 'TI'], criticidade: 2.65, criticidadeLabel: 'Alta',
  solicitanteNome: 'Roberto Almeida', areaSolicitante: 'Produção', solicitanteEmail: 'roberto@empresa.com',
  aprovadorSolicitacao: 'Isabella', dataAprovacaoSolicitacao: '25/07/2026', pmoAprovador: 'Isabella', dataAberturaPMO: '28/07/2026',
  equipe: ['ana@empresa.com'], docAcessos: [], equipe_id: '', ...dados,
});
const EQUIPES = [{ id: 'e1', nome: 'Squad TI' }, { id: 'e2', nome: 'Squad Fábrica' }];
const OIS = [{ tipoCusto: 'OI', numero: 'OI-2026-104' }, { tipoCusto: 'PC', numero: '' }];

const montar = (p, ctx = {}) => {
  document.body.innerHTML = informacaoHtml(p, { admin: true, equipes: EQUIPES, ois: OIS, ...ctx });
  return document.body;
};
const texto = (el) => el.textContent.replace(/\s+/g, ' ').trim();
const dados = (tela) => Object.fromEntries([...tela.querySelectorAll('.inf-dados dt')].map((dt) => [dt.textContent, texto(dt.nextElementSibling)]));

describe('criticidade', () => {
  it('usa vírgula, a nota de 3 e a cor do farol pela classificação', () => {
    expect(criticidade(projeto())).toEqual({ rotulo: 'Alta', nota: '2,65 de 3', cor: 'vermelho' });
    expect(criticidade(projeto({ criticidade: 1.5, criticidadeLabel: 'Média' })).cor).toBe('amarelo');
    expect(criticidade(projeto({ criticidade: 1, criticidadeLabel: 'Baixa' })).cor).toBe('verde');
  });

  it('não existe quando o PMO ainda não calculou', () => {
    expect(criticidade(projeto({ criticidade: undefined }))).toBeNull();
  });
});

describe('origemProjeto', () => {
  it('conta quem pediu, quem aprovou e quando o PMO abriu', () => {
    expect(origemProjeto(projeto()).map((e) => e.texto)).toEqual([
      'Pedido por Roberto Almeida, da área de Produção',
      'Aprovado por Isabella em 25/07/2026',
      'Aberto pelo PMO por Isabella em 28/07/2026, com criticidade alta',
    ]);
  });

  it('deixa de fora os passos sem registro', () => {
    const p = projeto({ solicitanteNome: '', aprovadorSolicitacao: '', criticidade: undefined });
    expect(origemProjeto(p).map((e) => e.texto)).toEqual(['Aberto pelo PMO por Isabella em 28/07/2026']);
  });
});

describe('informacaoHtml', () => {
  it('mostra o que o projeto é: objetivo, motivo, escopo, critérios e áreas', () => {
    const t = texto(montar(projeto()).querySelector('.inf-sobre'));
    for (const trecho of ['Automatizar a linha 04.', 'Atraso dos CLPs.', 'Painéis e sensores.', 'Reforma civil.', 'OEE >= 85%.', 'Produção', 'TI']) {
      expect(t).toContain(trecho);
    }
  });

  it('pula os campos vazios e avisa quando o TAP não tem nada', () => {
    const tela = montar(projeto({ foraEscopo: '' }));
    expect(texto(tela.querySelector('.inf-sobre'))).not.toContain('Fora do escopo');
    const vazio = montar(projeto({ objetivo: '', justificativa: '', escopo: '', foraEscopo: '', criterios: '', areasImpactadas: [] }));
    expect(texto(vazio.querySelector('.inf-sobre'))).toContain('O TAP deste projeto ainda não foi preenchido.');
  });

  it('lista os dados curtos, com período, marcos e criticidade', () => {
    const d = dados(montar(projeto()));
    expect(d).toMatchObject({ Empresa: 'Empresa A', Período: '01/08/2026 a 15/12/2026', Kickoff: '05/08/2026', 'Go-live': '25/11/2026', Criticidade: 'Alta2,65 de 3' });
  });

  it('mostra as OI e pedidos pelo número, com aviso quando falta o número', () => {
    const tags = [...montar(projeto()).querySelectorAll('.inf-tag')].map(texto);
    expect(tags).toEqual(['OI-2026-104', 'PC sem número']);
  });

  it('para o admin: status e equipe para escolher, código editável e bloco de acesso', () => {
    const tela = montar(projeto({ equipe_id: 'e2' }));
    expect(tela.querySelector('select[data-action="alterar-status"]').value).toBe('Em andamento');
    expect(tela.querySelector('[data-action="editar-codigo"]')).not.toBeNull();
    expect(tela.querySelector('select[data-equipe-projeto="p1"]').value).toBe('e2');
    expect([...tela.querySelectorAll('[data-action="del-equipe"]')].map((b) => b.dataset.email)).toEqual(['ana@empresa.com']);
    expect(texto(tela.querySelector('.inf-acesso'))).toContain('Só a administração.');
  });

  it('com o código em edição, mostra o campo e o botão de salvar', () => {
    const tela = montar(projeto(), { editandoCodigo: true });
    expect(tela.querySelector('#editCodigo-p1').value).toBe('PRJ-IND-2026-01');
    expect(tela.querySelector('[data-action="salvar-dados-projeto"]')).not.toBeNull();
  });

  it('para quem não é admin: só leitura, sem bloco de acesso nem link para custos', () => {
    const tela = montar(projeto(), { admin: false });
    expect(tela.querySelector('select')).toBeNull();
    expect(tela.querySelector('[data-action="editar-codigo"]')).toBeNull();
    expect(tela.querySelector('.inf-acesso')).toBeNull();
    expect(tela.querySelector('[data-tab="custos"]')).toBeNull();
    expect(dados(tela).Status).toBe('Em andamento');
  });

  it('não deixa texto do cadastro virar HTML', () => {
    const tela = montar(projeto({ objetivo: '<img src=x onerror=alert(1)>', equipe: ['<b>x</b>@a.com'] }));
    expect(tela.querySelector('img')).toBeNull();
    expect(tela.querySelector('.inf-acesso b')).toBeNull();
  });
});
