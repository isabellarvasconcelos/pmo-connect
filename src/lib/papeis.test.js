// @vitest-environment jsdom
import { describe, it, expect } from 'vitest';
import { PAPEIS, rotuloPapel, ehVisitante, avisoVisitanteHtml, bloqueadoHtml, mensagemParaVisitante } from './papeis.js';

describe('papéis', () => {
  it('cada papel tem um rótulo em frase normal', () => {
    expect(PAPEIS.map(([v]) => v)).toEqual(['user', 'admin', 'visitante']);
    expect([rotuloPapel('admin'), rotuloPapel('user'), rotuloPapel('visitante'), rotuloPapel(undefined)])
      .toEqual(['Administrador', 'Usuário comum', 'Visitante', 'Usuário comum']);
  });

  it('reconhece o visitante pelo papel', () => {
    expect(ehVisitante({ role: 'visitante' })).toBe(true);
    expect(ehVisitante({ role: 'user' })).toBe(false);
    expect(ehVisitante(null)).toBe(false);
  });

  it('o aviso do visitante diz que nada é gravado', () => {
    document.body.innerHTML = avisoVisitanteHtml();
    expect(document.body.querySelector('.aviso-visitante').getAttribute('role')).toBe('status');
    expect(document.body.textContent).toContain('nada é gravado');
  });

  it('qualquer aviso com a recusa do modo visitante mostra só ela', () => {
    expect(mensagemParaVisitante('Não foi possível registrar: Modo visitante: você pode navegar, mas nada é gravado.. O texto continua na caixa; tente de novo.'))
      .toBe('Modo visitante: você pode navegar, mas nada é gravado.');
    expect(mensagemParaVisitante('Apontamento registrado.')).toBe('Apontamento registrado.');
  });

  it('a tela de bloqueio cumprimenta pelo nome, explica e oferece sair', () => {
    document.body.innerHTML = bloqueadoHtml('<b>Ana</b>');
    expect(document.body.querySelector('h1').textContent).toBe('Acesso bloqueado');
    expect(document.body.textContent).toContain('<b>Ana</b>');
    expect(document.body.querySelector('[data-action="logout"]')).not.toBeNull();
  });
});
