// Aba Documentos da tela do projeto: checklist dos documentos do PMO pela fase do projeto e grade de arquivos.
// Sem depender da tela nem da API, para poder ser testada sozinha (projeto-documentos.test.js).
// As ações (data-action) são tratadas em pmo-app.js.
import { escapeHtml, FASES } from './projetos-lista.js';

// Documentos por fase: Iniciação, o TAP gerado do cadastro; Planejamento, o cronograma; as demais fases, os modelos
// com o campo "fase" (Encerramento: termo de encerramento e lições aprendidas).
// Fora do checklist: o TAP manual, o Plano de Projeto e o aumento de custo (tem aba própria).
// Documentos já preenchidos deles aparecem em "Outros documentos".
const FORA_DO_CHECKLIST = ['DOC-001', 'DOC-002', 'DOC-003'];

// Modelos padrão que ainda não estão gravados (comparando pelo código), para gravar os que faltam.
export function modelosQueFaltam(padrao, gravados) {
  const existentes = new Set(gravados.map((t) => t.codigo));
  return padrao.filter((t) => !existentes.has(t.codigo));
}

const I = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const ICONE = {
  ok: I('<path d="M5 12l5 5L20 7"/>'),
  x: I('<path d="M6 6l12 12M18 6L6 18"/>'),
  nuvem: I('<path d="M12 13v8M8 17l4-4 4 4"/><path d="M20 16.6A5 5 0 0 0 18 7h-1.3A8 8 0 1 0 4 15.3"/>'),
};

const ordemFase = (fase) => { const i = FASES.indexOf(fase); return i < 0 ? FASES.length : i; };
const recentePrimeiro = (a, b) => String(b.created_date || '').localeCompare(String(a.created_date || ''));

export function tamanhoArquivo(bytes) {
  if (!bytes) return '';
  const fmt = (v) => v.toLocaleString('pt-BR', { maximumFractionDigits: 1 });
  if (bytes >= 1e6) return `${fmt(bytes / 1e6)} MB`;
  if (bytes >= 1e3) return `${Math.round(bytes / 1e3)} KB`;
  return `${bytes} B`;
}

// Cronograma: pronto com linha de base em alguma atividade ou com planilha importada. As fases que o app
// sugere ao abrir a aba já viram atividades, então só ter atividades não basta para fechar o planejamento.
function itemCronograma({ atividades = 0, comLinhaDeBase = 0, planilha = null } = {}, estadoPorFase) {
  return {
    tipo: 'cronograma', nome: 'Cronograma', fase: 'Planejamento', atividades, comLinhaDeBase, planilha,
    estado: comLinhaDeBase > 0 || planilha ? 'pronto' : estadoPorFase('Planejamento'),
  };
}

export function checklistDocumentos(p, { templates = [], documentos = [], cronograma } = {}) {
  const faseProjeto = Math.max(0, FASES.indexOf(p.faseAtual));
  const estadoPorFase = (fase) => (fase && ordemFase(fase) > faseProjeto ? 'futuro' : 'pendente');

  const tap = {
    tipo: 'tap', nome: 'Termo de abertura (TAP)', fase: 'Iniciação',
    estado: p.pmoAprovador ? 'pronto' : estadoPorFase('Iniciação'),
  };
  const modelos = templates
    .filter((t) => t.ativo !== false && !FORA_DO_CHECKLIST.includes(t.codigo))
    .map((t) => {
      const fase = t.fase || '';
      const [documento, ...anteriores] = documentos.filter((d) => d.template_id === t.id).sort(recentePrimeiro);
      return { tipo: 'modelo', template: t, nome: t.nome, fase, documento, anteriores, estado: documento ? 'pronto' : estadoPorFase(fase) };
    })
    .sort((a, b) => ordemFase(a.fase) - ordemFase(b.fase) || String(a.template.codigo).localeCompare(String(b.template.codigo)));

  // Na mesma fase: TAP, depois os modelos e, por último, o cronograma (sort estável).
  const itens = [tap, ...modelos, itemCronograma(cronograma, estadoPorFase)].sort((a, b) => ordemFase(a.fase) - ordemFase(b.fase));
  const noChecklist = new Set(modelos.map((m) => m.template.id));
  const devidos = itens.filter((i) => i.estado !== 'futuro');
  return {
    itens,
    prontos: devidos.filter((i) => i.estado === 'pronto').length,
    devidos: devidos.length,
    outros: documentos.filter((d) => !noChecklist.has(d.template_id)).sort(recentePrimeiro),
  };
}

const autoria = (d) => {
  const criado = `Preenchido${d.criadoPor ? ` por ${d.criadoPor}` : ''}${d.dataCriacao ? ` em ${d.dataCriacao}` : ''}`;
  return d.dataAtualizacao ? `${criado}. Atualizado${d.atualizadoPor ? ` por ${d.atualizadoPor}` : ''} em ${d.dataAtualizacao}.` : `${criado}.`;
};

function camposHtml(d) {
  const pares = Object.entries(d.valores || {});
  if (!pares.length) return '<p class="dc-vazio">Documento sem campos preenchidos.</p>';
  return `<dl class="dc-campos">${pares.map(([k, v]) => `<dt>${escapeHtml(k)}</dt><dd>${v ? escapeHtml(v) : '<span class="dc-vazio">Não informado.</span>'}</dd>`).join('')}</dl>`;
}

function verOuFechar(d, abertoId) {
  return d.id === abertoId
    ? `<button type="button" class="btn btn-ghost btn-sm" data-action="fechar-doc" aria-expanded="true">Fechar</button>`
    : `<button type="button" class="btn btn-ghost btn-sm" data-action="ver-doc" data-doc="${escapeHtml(d.id)}" aria-expanded="false">Ver</button>`;
}

const apagar = (p, d, rotulo) => `<button type="button" class="dc-x" data-action="del-doc" data-id="${escapeHtml(p.id)}" data-doc="${escapeHtml(d.id)}" aria-label="${escapeHtml(rotulo)}">${ICONE.x}</button>`;

function abertoHtml(p, d, anteriores, { admin, abertoId }) {
  const versoes = anteriores.length
    ? `<div class="dc-versoes"><b>${anteriores.length === 1 ? '1 versão anterior' : `${anteriores.length} versões anteriores`}</b>${anteriores.map((a) => `<div class="dc-versao"><span>${escapeHtml(autoria(a))}</span><div class="dc-acoes">${verOuFechar(a, abertoId)}${admin ? apagar(p, a, `Apagar a versão de ${a.dataCriacao || ''}`) : ''}</div></div>${a.id === abertoId ? camposHtml(a) : ''}`).join('')}</div>`
    : '';
  return `<div class="dc-aberto">${d.id === abertoId ? camposHtml(d) : ''}${versoes}</div>`;
}

function itemHtml(p, item, ctx) {
  const { admin, abertoId } = ctx;
  const id = escapeHtml(p.id);
  const marca = `<span class="dc-marca" aria-hidden="true">${item.estado === 'pronto' ? ICONE.ok : ''}</span>`;
  const fase = `<small>${escapeHtml(item.fase || 'Sem fase')}</small>`;
  let detalhe = '', acoes = '', aberto = '';

  if (item.tipo === 'tap') {
    detalhe = item.estado === 'pronto'
      ? `Gerado do cadastro do projeto. Aberto pelo PMO${p.dataAberturaPMO ? ` em ${escapeHtml(p.dataAberturaPMO)}` : ''}.`
      : 'Será gerado quando o PMO abrir o projeto.';
    if (item.estado === 'pronto') {
      acoes = `<button type="button" class="dc-link" data-action="switch-tab" data-tab="informacao">Ver na aba Informação</button>`
        + (typeof p.criticidade === 'number' ? `<button type="button" class="btn btn-ghost btn-sm" data-action="exportar-tap" data-id="${id}">Exportar PDF</button>` : '');
    }
  } else if (item.tipo === 'cronograma') {
    const qtd = item.atividades === 1 ? '1 atividade' : `${item.atividades} atividades`;
    const planilha = item.planilha ? ` Importado de ${escapeHtml(item.planilha)}.` : '';
    if (item.estado === 'pronto') detalhe = `${item.atividades ? `${qtd}, ${item.comLinhaDeBase ? 'com' : 'sem'} linha de base.` : ''}${planilha}`.trim();
    else if (item.estado === 'futuro') detalhe = `Para a fase de ${escapeHtml(item.fase)}.`;
    else detalhe = item.atividades ? `${qtd}, ainda sem linha de base.` : 'Ainda não montado.';
    if (item.estado !== 'futuro') {
      acoes = `<button type="button" class="${item.estado === 'pronto' ? 'dc-link' : 'btn btn-primary btn-sm'}" data-action="switch-tab" data-tab="cronograma">Abrir cronograma</button>`
        + (item.estado === 'pronto' ? `<button type="button" class="btn btn-ghost btn-sm" data-action="exportar-cronograma" data-id="${id}">Exportar Excel</button>` : '');
    }
  } else if (item.estado === 'pronto') {
    const d = item.documento;
    detalhe = escapeHtml(autoria(d));
    acoes = verOuFechar(d, abertoId)
      + (admin ? `<button type="button" class="dc-link" data-action="editar-doc" data-tpl="${escapeHtml(item.template.id)}" data-doc="${escapeHtml(d.id)}">Editar</button>${apagar(p, d, `Apagar ${item.nome}`)}` : '');
    const anteriorAberto = item.anteriores.some((a) => a.id === abertoId);
    if (d.id === abertoId || anteriorAberto) aberto = abertoHtml(p, d, item.anteriores, ctx);
  } else if (item.estado === 'pendente') {
    detalhe = escapeHtml(item.template.descricao || 'Ainda não preenchido.');
    if (admin) acoes = `<button type="button" class="btn btn-primary btn-sm" data-action="criar-doc" data-tpl="${escapeHtml(item.template.id)}">Preencher</button>`;
  } else {
    detalhe = `Para a fase de ${escapeHtml(item.fase)}.`;
  }

  return `<div class="dc-modelo ${item.estado}">${marca}<div class="dc-info">${fase}<b>${escapeHtml(item.nome)}</b><span>${detalhe}</span></div>${acoes ? `<div class="dc-acoes">${acoes}</div>` : ''}</div>${aberto}`;
}

function formularioHtml(p, template, documento) {
  const valores = (documento && documento.valores) || {};
  const campo = (c, i) => {
    const v = escapeHtml(valores[c.label] ?? '');
    const attrs = `id="docCampo-${i}" data-docfield="${i}"`;
    const input = c.tipo === 'textarea' ? `<textarea ${attrs}>${v}</textarea>`
      : c.tipo === 'numero' ? `<input type="number" step="0.01" ${attrs} value="${v}">`
        : c.tipo === 'data' ? `<input type="date" ${attrs} value="${v}">`
          : `<input type="text" ${attrs} value="${v}">`;
    return `<div class="field"><label for="docCampo-${i}">${escapeHtml(c.label)}</label>${input}</div>`;
  };
  return `<div class="dc-form-cab"><h3>${documento ? 'Editar' : 'Preencher'}: ${escapeHtml(template.nome)}</h3><button type="button" class="btn btn-ghost btn-sm" data-action="cancelar-doc">Cancelar</button></div>
    <form id="formDoc">${(template.campos || []).map(campo).join('')}
      <button type="button" class="btn btn-primary" data-action="salvar-doc" data-id="${escapeHtml(p.id)}" data-tpl="${escapeHtml(template.id)}"${documento ? ` data-doc="${escapeHtml(documento.id)}"` : ''}>${documento ? 'Salvar alterações' : 'Salvar documento'}</button>
    </form>`;
}

function arquivosHtml(p, anexos, { admin, urlDownload }) {
  const id = escapeHtml(p.id);
  const solta = admin ? `<label class="dc-solta" data-solta-doc="${id}">${ICONE.nuvem}<b>Arraste arquivos para cá</b><span>ou clique para escolher.</span><input type="file" data-action-file="anexar-doc" data-id="${id}" class="hidden" multiple></label>` : '';
  const cards = anexos.map((a) => {
    const ext = (String(a.nome).includes('.') ? String(a.nome).split('.').pop() : 'arquivo').toUpperCase().slice(0, 5);
    const meta = [tamanhoArquivo(a.tamanho), a.data ? `anexado em ${a.data}` : ''].filter(Boolean).join(', ');
    const baixar = a.arquivo_id ? `<a class="dc-link" href="${escapeHtml(urlDownload(a.id))}" download>Baixar</a>` : '<span class="dc-vazio">Sem conteúdo para baixar</span>';
    return `<div class="dc-arq"><span class="dc-ext">${escapeHtml(ext)}</span><b title="${escapeHtml(a.nome)}">${escapeHtml(a.nome)}</b><span>${escapeHtml(meta)}</span><div class="dc-acoes">${baixar}${admin ? `<button type="button" class="dc-x" data-action="del-doc-anexo" data-id="${id}" data-aid="${escapeHtml(a.id)}" aria-label="Apagar ${escapeHtml(a.nome)}">${ICONE.x}</button>` : ''}</div></div>`;
  }).join('');
  const vazio = !admin && !anexos.length ? '<p class="dc-vazio">Nenhum arquivo anexado.</p>' : '';
  return `<h3 class="dc-titulo">Arquivos <span>(${anexos.length})</span></h3>${vazio}${solta || cards ? `<div class="dc-grade">${solta}${cards}</div>` : ''}`;
}

export function documentosHtml(p, { admin = false, templates = [], documentos = [], anexos = [], cronograma, abertoId = null, editando = null, urlDownload = () => '#' } = {}) {
  if (editando) {
    const template = templates.find((t) => t.id === editando.templateId);
    if (template) return formularioHtml(p, template, documentos.find((d) => d.id === editando.documentoId));
  }
  const { itens, prontos, devidos, outros } = checklistDocumentos(p, { templates, documentos, cronograma });
  const pct = devidos ? Math.round((prontos / devidos) * 100) : 100;
  const ctx = { admin, abertoId };
  const outrosHtml = outros.length
    ? `<h3 class="dc-titulo">Outros documentos <span>(${outros.length})</span></h3><div class="dc-lista">${outros.map((d) => `<div class="dc-modelo outro"><div class="dc-info"><b>${escapeHtml(d.templateNome || 'Documento')}</b><span>${escapeHtml(autoria(d))}</span></div><div class="dc-acoes">${verOuFechar(d, abertoId)}${admin ? apagar(p, d, `Apagar ${d.templateNome || 'documento'}`) : ''}</div></div>${d.id === abertoId ? `<div class="dc-aberto">${camposHtml(d)}</div>` : ''}`).join('')}</div>`
    : '';
  return `<div class="dc-topo"><div><h3>Documentos do PMO</h3><p>Os modelos que todo projeto preenche, na ordem das fases. O que falta fica à vista.</p></div>
      <div class="dc-prog"><b>${prontos} de ${devidos}</b><span>prontos</span><div class="dc-barra" role="progressbar" aria-label="Documentos prontos" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100"><i style="width:${pct}%"></i></div></div></div>
    <div class="dc-lista">${itens.map((i) => itemHtml(p, i, ctx)).join('')}</div>
    ${outrosHtml}
    ${arquivosHtml(p, anexos, { admin, urlDownload })}`;
}
