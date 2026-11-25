// @vitest-environment jsdom
import { describe, it, expect } from 'vitest';
import {
  empresasDe, limitesDe, farolCusto, farolPrazo, rascunhoDe, validarRascunho, paraGravar, mudou,
  adicionarEmpresa, pessoasPara, configuracaoHtml,
} from './configuracao.js';

const CONFIG = {
  id: 'c1', nomeOrganizacao: 'PMO Connect', empresas: 'Empresa A, Empresa B,,Empresa A', moeda: 'BRL',
  emailPMO: 'Isabella@x.com', email_gerencia: 'roberto@x.com', email_diretoria: '', email_diretor_geral: 'nao-existe@x.com',
  limiteVerdePrazo: -5, limiteAmareloPrazo: -15, limiteVerdeCusto: 2, limiteAmareloCusto: 10,
};
const USUARIOS = [
  { email: 'isabella@x.com', full_name: 'Isabella Vasconcelos', role: 'admin' },
  { email: 'roberto@x.com', full_name: 'Roberto Almeida' },
  { email: 'ana@x.com', full_name: '' },
  { email: 'carlos@x.com', full_name: 'Carlos Nunes' },
];

describe('valores da configuração', () => {
  it('empresas sem repetição nem vazias, aceitando texto com vírgulas ou lista', () => {
    expect(empresasDe(CONFIG)).toEqual(['Empresa A', 'Empresa B']);
    expect(empresasDe({ empresas: ['X', ' Y '] })).toEqual(['X', 'Y']);
    expect(empresasDe({})).toEqual([]);
  });

  it('limites com o prazo em pontos de atraso, e os padrões quando faltam', () => {
    expect(limitesDe(CONFIG)).toEqual({ verdeCusto: 2, amareloCusto: 10, verdePrazo: 5, amareloPrazo: 15 });
    expect(limitesDe({})).toEqual({ verdeCusto: 2, amareloCusto: 10, verdePrazo: 5, amareloPrazo: 15 });
    expect(limitesDe({ limiteVerdeCusto: 4, limiteAmareloPrazo: -20 })).toMatchObject({ verdeCusto: 4, amareloPrazo: 20 });
  });

  it('o farol de custo e o de prazo seguem os limites', () => {
    const l = { verdeCusto: 5, amareloCusto: 12, verdePrazo: 3, amareloPrazo: 8 };
    expect([farolCusto(5, l), farolCusto(5.1, l), farolCusto(12, l), farolCusto(13, l), farolCusto(null, l)]).toEqual(['verde', 'amarelo', 'amarelo', 'vermelho', 'cinza']);
    expect([farolPrazo(-3, l), farolPrazo(-4, l), farolPrazo(-8, l), farolPrazo(-9, l), farolPrazo(2, l)]).toEqual(['verde', 'amarelo', 'amarelo', 'vermelho', 'verde']);
  });
});

describe('rascunho e gravação', () => {
  it('o rascunho reúne empresas, aprovadores por fase e limites', () => {
    expect(rascunhoDe(CONFIG)).toEqual({
      empresas: ['Empresa A', 'Empresa B'],
      aprovadores: { 2: 'isabella@x.com', 3: 'roberto@x.com', 4: '', 5: 'nao-existe@x.com' },
      limites: { verdeCusto: '2', amareloCusto: '10', verdePrazo: '5', amareloPrazo: '15' },
    });
  });

  it('grava só os campos da tela, com o prazo negativo como o farol usa', () => {
    const r = rascunhoDe(CONFIG);
    r.limites.verdeCusto = '3,5';
    expect(paraGravar(r)).toEqual({
      empresas: 'Empresa A,Empresa B', emailPMO: 'isabella@x.com', email_gerencia: 'roberto@x.com', email_diretoria: '', email_diretor_geral: 'nao-existe@x.com',
      limiteVerdeCusto: 3.5, limiteAmareloCusto: 10, limiteVerdePrazo: -5, limiteAmareloPrazo: -15,
    });
  });

  it('sabe quando o rascunho mudou', () => {
    const r = rascunhoDe(CONFIG);
    expect(mudou(r, CONFIG)).toBe(false);
    r.aprovadores[4] = 'ana@x.com';
    expect(mudou(r, CONFIG)).toBe(true);
  });

  it('recusa limites vazios, negativos ou com o verde passando o amarelo, e lista de empresas vazia', () => {
    const com = (dados) => validarRascunho({ ...rascunhoDe(CONFIG), ...dados });
    expect(com({})).toBeNull();
    expect(com({ limites: { verdeCusto: '', amareloCusto: '10', verdePrazo: '5', amareloPrazo: '15' } })).toMatch(/custo/i);
    expect(com({ limites: { verdeCusto: '2', amareloCusto: '10', verdePrazo: '-1', amareloPrazo: '15' } })).toMatch(/prazo/i);
    expect(com({ limites: { verdeCusto: '12', amareloCusto: '10', verdePrazo: '5', amareloPrazo: '15' } })).toMatch(/verde.*menor/i);
    expect(com({ empresas: [] })).toMatch(/empresa/i);
  });

  it('adiciona empresa sem repetir, ignorando caixa e espaços', () => {
    expect(adicionarEmpresa(['Empresa A'], '  Empresa C ')).toEqual({ lista: ['Empresa A', 'Empresa C'] });
    expect(adicionarEmpresa(['Empresa A'], 'empresa a').erro).toMatch(/já/);
    expect(adicionarEmpresa(['Empresa A'], ' ').erro).toMatch(/nome/i);
  });
});

describe('pessoas para aprovar', () => {
  it('busca por nome ou e-mail, sem ligar para acento, em ordem alfabética', () => {
    expect(pessoasPara(USUARIOS, '').map((u) => u.email)).toEqual(['ana@x.com', 'carlos@x.com', 'isabella@x.com', 'roberto@x.com']);
    expect(pessoasPara(USUARIOS, 'CAR').map((u) => u.email)).toEqual(['carlos@x.com']);
    expect(pessoasPara(USUARIOS, 'ana@').map((u) => u.email)).toEqual(['ana@x.com']);
  });
});

describe('configuracaoHtml', () => {
  const montar = (opcoes = {}) => {
    const div = document.createElement('div');
    div.innerHTML = configuracaoHtml({ rascunho: rascunhoDe(CONFIG), usuarios: USUARIOS, ...opcoes });
    return div;
  };

  it('empresas em etiquetas, com tirar e adicionar', () => {
    const div = montar();
    expect([...div.querySelectorAll('.cf-chip')].map((c) => c.firstChild.textContent)).toEqual(['Empresa A', 'Empresa B']);
    expect(div.querySelector('[data-action="config-tirar-empresa"][data-empresa="Empresa B"]')).not.toBeNull();
    expect(div.querySelector('#cfNovaEmpresa')).not.toBeNull();
  });

  it('cada fase mostra quem aprova; sem ninguém, avisa; e-mail fora dos usuários também avisa', () => {
    const div = montar();
    const fases = [...div.querySelectorAll('.cf-aprov li')];
    expect(fases.map((li) => li.querySelector('.cf-fase-n').textContent)).toEqual(['Ciência do PMO', 'Gerência da área', 'Diretoria da área', 'Diretor geral']);
    expect(fases[0].textContent).toContain('Isabella Vasconcelos');
    expect(fases[2].querySelector('.cf-vazio').textContent).toMatch(/Ninguém escolhido/);
    expect(fases[3].textContent).toContain('nao-existe@x.com');
    expect(fases[3].querySelector('.cf-tag').textContent).toBe('Fora dos usuários');
    // Sem nome, o e-mail aparece uma vez só.
    expect(fases[3].textContent.split('nao-existe@x.com')).toHaveLength(2);
  });

  it('quem não entrou ainda aparece como convite pendente', () => {
    const r = rascunhoDe(CONFIG); r.aprovadores[4] = 'ana@x.com';
    const div = montar({ rascunho: r });
    expect(div.querySelectorAll('.cf-aprov li')[2].querySelector('.cf-tag').textContent).toBe('Convite pendente');
  });

  it('o seletor aberto tem a busca e as pessoas encontradas', () => {
    const div = montar({ aberto: 5, busca: 'car' });
    expect(div.querySelector('[data-action="config-aprovador"][data-fase="5"]').getAttribute('aria-expanded')).toBe('true');
    expect(div.querySelector('#cfBuscaPessoa').value).toBe('car');
    expect([...div.querySelectorAll('.cf-opcao')].map((b) => b.dataset.email)).toEqual(['carlos@x.com']);
    // A fase já tem alguém: dá para deixá-la sem aprovador.
    expect(div.querySelector('.cf-limpar').dataset.email).toBe('');
  });

  it('limites editáveis com a régua das faixas', () => {
    const div = montar();
    expect(div.querySelector('[data-limite="verdeCusto"]').value).toBe('2');
    expect(div.querySelector('[data-limite="amareloPrazo"]').value).toBe('15');
    expect([...div.querySelectorAll('.cf-regua')[0].children].map((s) => s.textContent)).toEqual(['até 2%', 'de 2% a 10%', 'acima de 10%']);
    expect([...div.querySelectorAll('.cf-regua')[1].children].map((s) => s.textContent)).toEqual(['até 5 pontos', 'de 5 a 15 pontos', 'mais de 15 pontos']);
  });

  it('o rodapé de salvar só aparece com alteração', () => {
    expect(montar().querySelector('.cf-rodape').hidden).toBe(true);
    expect(montar({ alterado: true }).querySelector('.cf-rodape').hidden).toBe(false);
  });

  it('nomes e e-mails não viram HTML', () => {
    const r = rascunhoDe(CONFIG); r.empresas = ['<img src=x onerror=alert(1)>'];
    const div = montar({ rascunho: r, usuarios: [{ email: 'isabella@x.com', full_name: '<b>x</b>' }] });
    expect(div.querySelector('img')).toBeNull();
    expect(div.querySelector('.cf-pessoa b b')).toBeNull();
  });
});
