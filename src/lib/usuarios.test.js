// @vitest-environment jsdom
import { describe, it, expect } from 'vitest';
import { montarPessoas, pedidosDeAcesso, contarPorFiltro, filtrarPessoas, podeMudarPapel, usuariosHtml, FILTROS } from './usuarios.js';

const EU = { email: 'marina@empresa.com' };
const USERS = [
  { id: 'u1', email: 'marina@empresa.com', full_name: 'Marina Costa', role: 'admin', entrou: true },
  { id: 'u2', email: 'ricardo@empresa.com', full_name: 'Ricardo Nogueira', role: 'admin', entrou: true },
  { id: 'u3', email: 'juliana@empresa.com', full_name: 'Juliana Prado', role: 'user', entrou: true },
  { id: 'u4', email: 'bruno@empresa.com', full_name: 'Bruno Lacerda', role: 'user', entrou: true, verProjetosEquipe: false },
  { id: 'u5', email: 'thiago@empresa.com', full_name: 'Thiago Barros', role: 'user', entrou: false },
  { id: 'u6', email: 'larissa@empresa.com', full_name: 'Larissa Campos', role: 'visitante', entrou: true },
  { id: 'u7', email: 'felipe@empresa.com', full_name: 'Felipe Azevedo', role: 'visitante', entrou: true },
  { id: 'u8', email: 'paulo@empresa.com', full_name: 'Paulo Henrique', role: 'user', entrou: true },
];
const SOLS = [
  { id: 's1', email: 'felipe@empresa.com', nome: 'Felipe Azevedo', data: '30/11/2026', aprovado: false, bloqueado: false },
  { id: 's2', email: 'paulo@empresa.com', bloqueado: true, bloqueadoPor: 'Marina Costa', dataBloqueio: '12/11/2026' },
  { id: 's3', email: 'viviane@empresa.com', nome: 'Viviane Castro', recusado: true, recusadoPor: 'Ricardo Nogueira', dataRecusa: '20/11/2026' },
  { id: 's4', email: 'juliana@empresa.com', aprovado: true },
];
const EQUIPES = [{ id: 'e1', nome: 'TI Corporativa' }, { id: 'e2', nome: 'Engenharia' }];
const MEMBROS = { e1: ['juliana@empresa.com'], e2: ['juliana@empresa.com', 'thiago@empresa.com'] };
const pessoas = montarPessoas({ users: USERS, solicitacoes: SOLS, equipes: EQUIPES, membros: MEMBROS, eu: EU });
const de = (email) => pessoas.find((p) => p.email === email);

describe('situação de cada pessoa', () => {
  it('junta usuários e pedidos de acesso, sem repetir ninguém', () => {
    expect(pessoas).toHaveLength(9);
    expect(de('viviane@empresa.com')).toMatchObject({ nome: 'Viviane Castro', situacao: 'recusado' });
  });

  it('dá a situação e o detalhe que a tabela mostra', () => {
    expect(de('marina@empresa.com')).toMatchObject({ situacao: 'admin', rotulo: 'Administrador', detalhe: 'Você', eu: true });
    expect(de('ricardo@empresa.com')).toMatchObject({ situacao: 'admin', detalhe: 'Vê todos os projetos' });
    expect(de('juliana@empresa.com')).toMatchObject({ situacao: 'user', rotulo: 'Usuário', detalhe: 'Vê os projetos da equipe' });
    expect(de('bruno@empresa.com').detalhe).toBe('Vê só os próprios projetos');
    expect(de('thiago@empresa.com')).toMatchObject({ situacao: 'convidado', rotulo: 'Convidado', detalhe: 'Ainda não entrou' });
    expect(de('larissa@empresa.com')).toMatchObject({ situacao: 'visitante', detalhe: 'Não pediu acesso' });
    expect(de('felipe@empresa.com')).toMatchObject({ situacao: 'visitante', detalhe: 'Pediu acesso em 30/11/2026' });
    expect(de('paulo@empresa.com')).toMatchObject({ situacao: 'bloqueado', rotulo: 'Bloqueado', detalhe: 'Bloqueado em 12/11/2026 por Marina Costa' });
    expect(de('viviane@empresa.com')).toMatchObject({ rotulo: 'Pedido recusado', detalhe: 'Recusado em 20/11/2026 por Ricardo Nogueira' });
  });

  it('lista as equipes de cada pessoa', () => {
    expect(de('juliana@empresa.com').equipes.map((e) => e.nome)).toEqual(['TI Corporativa', 'Engenharia']);
    expect(de('larissa@empresa.com').equipes).toEqual([]);
  });

  it('pedidos de acesso são os que ninguém aprovou, recusou ou bloqueou', () => {
    expect(pedidosDeAcesso(pessoas).map((p) => p.email)).toEqual(['felipe@empresa.com']);
  });
});

describe('filtros e busca', () => {
  it('conta cada filtro', () => {
    expect(FILTROS.map(([id]) => id)).toEqual(['todos', 'admin', 'user', 'convidado', 'visitante', 'sem-acesso']);
    expect(contarPorFiltro(pessoas)).toEqual({ todos: 9, admin: 2, user: 2, convidado: 1, visitante: 2, 'sem-acesso': 2 });
  });

  it('filtra por situação e busca por nome, e-mail ou equipe, sem acento', () => {
    expect(filtrarPessoas(pessoas, { filtro: 'sem-acesso' }).map((p) => p.email)).toEqual(['paulo@empresa.com', 'viviane@empresa.com']);
    expect(filtrarPessoas(pessoas, { busca: 'NOGUEIRA' }).map((p) => p.email)).toEqual(['ricardo@empresa.com']);
    expect(filtrarPessoas(pessoas, { busca: 'engenharia' }).map((p) => p.email)).toEqual(['juliana@empresa.com', 'thiago@empresa.com']);
    expect(filtrarPessoas(pessoas, { busca: 'tiago' }).map((p) => p.email)).toEqual([]);
    expect(filtrarPessoas(pessoas, { busca: 'Felipe Azevedo' })).toHaveLength(1);
  });

  it('ordena: administradores, usuários, convidados, visitantes e, por último, quem está sem acesso', () => {
    expect(pessoas.map((p) => p.situacao)).toEqual(['admin', 'admin', 'user', 'user', 'convidado', 'visitante', 'visitante', 'bloqueado', 'recusado']);
    expect(pessoas[0].email).toBe('marina@empresa.com');
  });
});

describe('quem pode mudar de papel', () => {
  it('ninguém muda o próprio papel, e o último administrador fica', () => {
    expect(podeMudarPapel(de('marina@empresa.com'), pessoas)).toBe(false);
    expect(podeMudarPapel(de('ricardo@empresa.com'), pessoas)).toBe(true);
    const soUm = pessoas.filter((p) => p.email !== 'marina@empresa.com');
    expect(podeMudarPapel(soUm.find((p) => p.email === 'ricardo@empresa.com'), soUm)).toBe(false);
    expect(podeMudarPapel(de('juliana@empresa.com'), pessoas)).toBe(true);
  });
});

describe('tela', () => {
  const montar = (props = {}) => {
    const div = document.createElement('div');
    div.innerHTML = usuariosHtml({ pessoas, equipes: EQUIPES, filtro: 'todos', busca: '', ...props });
    return div;
  };

  it('trata nomes e e-mails como texto', () => {
    const p = montarPessoas({ users: [{ id: 'x', email: 'a@b.com', full_name: '<img src=x onerror=alert(1)>', role: 'user', entrou: true }], solicitacoes: [], equipes: [], membros: {}, eu: EU });
    const div = montar({ pessoas: p });
    expect(div.querySelector('img')).toBeNull();
    expect(div.textContent).toContain('<img src=x onerror=alert(1)>');
  });

  it('os pedidos de acesso ficam no topo, com papel, equipe, Dar acesso e Recusar', () => {
    const div = montar();
    const pedido = div.querySelector('[data-pedido="felipe@empresa.com"]');
    expect(pedido.querySelector('[data-campo="papel"]')).not.toBeNull();
    expect(pedido.querySelector('[data-campo="equipe"]')).not.toBeNull();
    expect(pedido.querySelector('[data-action="us-dar-acesso"]')).not.toBeNull();
    expect(pedido.querySelector('[data-action="us-recusar"]')).not.toBeNull();
  });

  it('sem pedidos, o quadro de pedidos não aparece', () => {
    const div = montar({ pessoas: pessoas.filter((p) => p.email !== 'felipe@empresa.com') });
    expect(div.querySelector('[data-pedido]')).toBeNull();
  });

  it('os filtros mostram a contagem e marcam o escolhido', () => {
    const div = montar({ filtro: 'admin' });
    const on = div.querySelector('[data-action="us-filtro"][aria-pressed="true"]');
    expect(on.dataset.filtro).toBe('admin');
    expect(div.querySelectorAll('tbody tr.us-linha')).toHaveLength(2);
  });

  it('a pessoa aberta mostra papel, equipe, projetos que vê, abas e bloquear', () => {
    const div = montar({ aberta: 'juliana@empresa.com' });
    const det = div.querySelector('.us-det');
    expect(det.querySelector('[data-campo="papel"]').value).toBe('user');
    expect(det.querySelector('[data-campo="equipe"]').value).toBe('varias');
    expect(det.querySelector('[data-campo="verProjetosEquipe"]').value).toBe('sim');
    expect([...det.querySelectorAll('[data-campo="aba"]:checked')].map((c) => c.value)).toEqual(['informacao', 'cronograma', 'riscos', 'diario', 'statusreport', 'aumentocusto']);
    expect(det.querySelector('[data-action="us-bloquear"]')).not.toBeNull();
    expect(div.querySelector('[aria-expanded="true"]').textContent).toBe('Fechar');
  });

  it('o papel de quem não pode mudar fica travado', () => {
    const div = montar({ aberta: 'ricardo@empresa.com', pessoas: pessoas.filter((p) => p.email !== 'marina@empresa.com') });
    expect(div.querySelector('.us-det [data-campo="papel"]').disabled).toBe(true);
  });

  it('a própria linha não tem ação; bloqueado reativa; visitante e recusado recebem acesso', () => {
    const div = montar();
    const acao = (email) => div.querySelector(`tr[data-email="${email}"] td:last-child`);
    expect(acao('marina@empresa.com').querySelector('button')).toBeNull();
    expect(acao('paulo@empresa.com').querySelector('[data-action="us-reativar"]')).not.toBeNull();
    expect(acao('viviane@empresa.com').querySelector('[data-action="us-abrir"]').textContent).toBe('Dar acesso');
    expect(acao('larissa@empresa.com').querySelector('[data-action="us-abrir"]').textContent).toBe('Dar acesso');
    expect(acao('juliana@empresa.com').querySelector('[data-action="us-abrir"]').textContent).toBe('Configurar');
  });

  it('quem ainda não tem acesso, aberto, salva com Dar acesso e sem Bloquear', () => {
    const det = montar({ aberta: 'larissa@empresa.com' }).querySelector('.us-det');
    expect(det.querySelector('[data-action="us-salvar"]').textContent).toContain('Dar acesso');
    expect(det.querySelector('[data-action="us-bloquear"]')).toBeNull();
  });

  it('Adicionar pessoa abre o formulário com nome, e-mail, papel e equipe', () => {
    expect(montar().querySelector('.us-add')).toBeNull();
    const form = montar({ adicionando: true }).querySelector('.us-add');
    for (const c of ['nome', 'email', 'papel', 'equipe']) expect(form.querySelector(`[data-novo="${c}"]`), c).not.toBeNull();
  });

  it('busca sem resultado avisa', () => {
    expect(montar({ busca: 'ninguém' }).textContent).toContain('Ninguém encontrado');
  });
});
