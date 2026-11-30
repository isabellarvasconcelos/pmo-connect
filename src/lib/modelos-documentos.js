// Modelos de documento padrão do PMO. O app grava os que faltam no banco quando a administração abre
// o app, e a demonstração (server/src/demo.js) usa os mesmos.
export const MODELOS_PADRAO = [
  {id:'tpl01', nome:'Termo de Abertura do Projeto (TAP)', codigo:'DOC-001',
   descricao:'Formaliza a solicitação de criação de projeto antes da aprovação do PMO.',
   campos:[
     {label:'Nome do Projeto', tipo:'texto'},
     {label:'Objetivo', tipo:'textarea'},
     {label:'Justificativa', tipo:'textarea'},
     {label:'Escopo', tipo:'textarea'},
     {label:'Custo Estimado (R$)', tipo:'numero'},
   ]},
  {id:'tpl02', nome:'Plano de Projeto', codigo:'DOC-002',
   descricao:'Consolida Iniciação e Planejamento — objetivo, escopo, riscos, cronograma macro, orçamento e plano de comunicação.',
   campos:[
     {label:'Objetivo', tipo:'textarea'},
     {label:'Escopo', tipo:'textarea'},
     {label:'Cronograma Macro', tipo:'textarea'},
     {label:'Orçamento (R$)', tipo:'numero'},
     {label:'Plano de Comunicação', tipo:'textarea'},
   ]},
  {id:'tpl03', nome:'Solicitação de Aumento de Custo', codigo:'DOC-003',
   descricao:'Formulário de solicitação de aumento de custo (backing form / OI).',
   campos:[
     {label:'Motivo do Aumento', tipo:'textarea'},
     {label:'Valor Solicitado (R$)', tipo:'numero'},
     {label:'Justificativa', tipo:'textarea'},
     {label:'Impacto no Cronograma', tipo:'texto'},
   ]},
  {id:'tpl04', nome:'Termo de encerramento', codigo:'DOC-004', fase:'Encerramento',
   descricao:'Formaliza o fim do projeto: entregas, objetivos atingidos, pendências e aceite.',
   campos:[
     {label:'Entregas realizadas', tipo:'textarea'},
     {label:'Objetivos atingidos', tipo:'textarea'},
     {label:'Pendências e responsáveis', tipo:'textarea'},
     {label:'Custo final (R$)', tipo:'numero'},
     {label:'Data de encerramento', tipo:'data'},
     {label:'Aceite (nome de quem aprovou o encerramento)', tipo:'texto'},
   ]},
  {id:'tpl05', nome:'Lições aprendidas', codigo:'DOC-005', fase:'Encerramento',
   descricao:'Registra o que funcionou, o que não funcionou e o que levar para os próximos projetos.',
   campos:[
     {label:'O que funcionou bem', tipo:'textarea'},
     {label:'O que não funcionou', tipo:'textarea'},
     {label:'Riscos que se concretizaram', tipo:'textarea'},
     {label:'Recomendações para os próximos projetos', tipo:'textarea'},
   ]},
];
