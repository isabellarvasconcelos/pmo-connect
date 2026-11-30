import mongoose from 'mongoose';
import { MODELOS_PADRAO } from '../../src/lib/modelos-documentos.js';

// Dados de demonstração: 10 projetos fictícios, um em cada momento do ciclo de vida, com registros em
// todas as abas, para quem visita o app publicado ver o sistema funcionando. As datas são calculadas a
// partir do dia em que a demonstração é carregada, e só vai para um banco sem nenhum projeto (main.js).

const { ObjectId } = mongoose.Types;
export const EMAIL_DEMO = 'pmo@empresa.com';
export const NOME_DEMO = 'Equipe do PMO';
export const COLECOES_DEMO = [
  'DocumentoTemplate', 'Projeto', 'CronogramaAtividade', 'CustoOI', 'CondicaoPagamento', 'Risco', 'DiarioBordo',
  'MedicaoProjeto', 'Documento', 'SolicitacaoAumentoCusto', 'SolicitacaoProjeto',
];

const DIA = 86400000;
const meiaNoite = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const mais = (d, n) => new Date(d.getTime() + n * DIA);
const dois = (n) => String(n).padStart(2, '0');
const iso = (d) => `${d.getFullYear()}-${dois(d.getMonth() + 1)}-${dois(d.getDate())}`;
const br = (d) => `${dois(d.getDate())}/${dois(d.getMonth() + 1)}/${d.getFullYear()}`;
const emailDe = (nome) => `${nome.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().split(/\s+/).join('.')}@empresa.com`;
const de5em5 = (n) => Math.round(n / 5) * 5;

// Cada projeto: momento do ciclo (fase, status, início e duração em dias contados de hoje), ritmo do
// cronograma (1 = no prazo; menor, atrasado), quanto o custo previsto passa o TAP e o conteúdo das abas.
const PROJETOS = [
  {
    codigo: 'PRJ-TI-2026-11', nome: 'Portal do Fornecedor', unidade: 'TI', empresa: 'Empresa B', responsavel: 'Camila Ferreira',
    status: 'Em andamento', fase: 'Iniciação', inicio: -12, dias: 210, ritmo: 1, estouro: 1, criticidade: [1.8, 'Média'],
    solicitante: ['Rafael Martins', 'Suprimentos'], areas: ['Suprimentos', 'TI', 'Jurídico'],
    objetivo: 'Dar aos fornecedores um portal para enviar propostas, notas fiscais e documentos sem e-mail.',
    justificativa: 'Hoje 70% das cotações chegam por e-mail e se perdem entre compradores; o retrabalho custa 2 dias por compra.',
    escopo: 'Cadastro de fornecedores, envio de propostas, upload de notas fiscais e painel de pedidos.',
    foraEscopo: 'Integração com o sistema fiscal de outras unidades.',
    criterios: '80% das cotações recebidas pelo portal três meses depois do go-live.',
    atividades: [['Kick-off e levantamento de requisitos', 20, 'Camila Ferreira'], ['Desenho da solução e protótipos', 35, 'Rafael Martins'], ['Desenvolvimento do portal', 90, 'Juliana Prado'], ['Testes com fornecedores piloto', 35, 'Camila Ferreira'], ['Go-live e treinamento', 30, 'Rafael Martins']],
    custos: [['OI', 'OI-2026-311', 'Desenvolvimento do portal', 260000], ['PC', 'PC-90412', 'Licenças da plataforma', 85000]],
    riscos: [['Risco', 'Baixa adesão dos fornecedores', 'Cotações continuam por e-mail', 4, 3, 'Mitigar', 'Comunicação e piloto com os 20 maiores fornecedores', 15000],
      ['Risco', 'Atraso na definição das regras fiscais', 'Desenvolvimento parado esperando o fiscal', 3, 3, 'Mitigar', 'Reunião semanal com o fiscal até o fim do desenho', 0],
      ['Oportunidade', 'Reaproveitar o cadastro do ERP', 'Menos digitação no cadastro inicial', 3, 4, 'Compartilhar', 'Importar fornecedores ativos do ERP', 0]],
    diario: [[-11, 'Decisão', 'Camila Ferreira', 'Kick-off realizado com Suprimentos, TI e Jurídico. Piloto com os 20 maiores fornecedores.'],
      [-6, 'Técnica', 'Juliana Prado', 'Escolhida a plataforma low-code já usada no portal de clientes, para aproveitar o login único.'],
      [-2, 'Comercial', 'Rafael Martins', 'Cinco fornecedores confirmaram participação no piloto.']],
  },
  {
    codigo: 'PRJ-IND-2026-12', nome: 'Nova Linha de Embalagem Flexível', unidade: 'NEGOCIO', empresa: 'Empresa A', responsavel: 'Eduardo Tavares',
    status: 'Em andamento', fase: 'Planejamento', inicio: -45, dias: 240, ritmo: 0.95, estouro: 1.02, criticidade: [2.4, 'Alta'],
    solicitante: ['Helena Ramos', 'Produção'], areas: ['Produção', 'Engenharia', 'Qualidade', 'Suprimentos'],
    objetivo: 'Instalar uma linha de embalagem flexível para atender a nova família de produtos em sachê.',
    justificativa: 'A demanda de sachês cresceu 35% no ano e hoje é atendida por terceiros com margem menor.',
    escopo: 'Compra e instalação da envasadora, adequação elétrica, validação e treinamento dos operadores.',
    foraEscopo: 'Ampliação do armazém de produto acabado.',
    criterios: 'Linha produzindo 120 sachês por minuto com refugo abaixo de 1,5%.',
    atividades: [['Especificação técnica da linha', 30, 'Eduardo Tavares'], ['Cotação e compra da envasadora', 45, 'Helena Ramos'], ['Adequação elétrica e civil', 60, 'Bruno Lacerda'], ['Instalação e comissionamento', 60, 'Eduardo Tavares'], ['Validação e treinamento', 45, 'Helena Ramos']],
    custos: [['OI', 'OI-2026-318', 'Envasadora e periféricos', 1250000], ['OI', 'OI-2026-319', 'Adequação elétrica e civil', 320000], ['PC', 'PC-90455', 'Treinamento do fabricante', 48000]],
    riscos: [['Risco', 'Prazo de importação da envasadora', 'Instalação começa depois do previsto', 4, 4, 'Mitigar', 'Pedido com entrega parcial e frete aéreo das peças críticas', 60000],
      ['Risco', 'Variação cambial no pagamento do equipamento', 'Custo da envasadora acima do TAP', 4, 3, 'Transferir', 'Contratar hedge para as parcelas em euro', 25000],
      ['Issue', 'Projeto elétrico desatualizado', 'Retrabalho no dimensionamento', 3, 5, 'Eliminar', 'Levantamento em campo antes do projeto executivo', 18000]],
    diario: [[-40, 'Decisão', 'Eduardo Tavares', 'Aprovada a especificação para 120 sachês por minuto, com troca rápida de formato.'],
      [-20, 'Comercial', 'Helena Ramos', 'Três propostas recebidas; a do fabricante europeu é a única com prazo dentro do cronograma.'],
      [-5, 'Segurança', 'Bruno Lacerda', 'Levantamento elétrico encontrou quadro sem aterramento; isolado até a adequação.']],
    plano: true, aumentos: 'linha',
  },
  {
    codigo: 'PRJ-TI-2026-13', nome: 'Migração do Data Center para Nuvem', unidade: 'TI', empresa: 'Empresa C', responsavel: 'Ricardo Nogueira',
    status: 'Em andamento', fase: 'Planejamento', inicio: -35, dias: 200, ritmo: 1, estouro: 1, criticidade: [2.1, 'Média'],
    solicitante: ['Larissa Campos', 'TI'], areas: ['TI', 'Financeiro', 'Segurança da informação'],
    objetivo: 'Migrar os 60 servidores do data center próprio para a nuvem antes do fim do contrato de hospedagem.',
    justificativa: 'O contrato do data center vence em oito meses e a renovação custa 40% a mais.',
    escopo: 'Inventário, desenho da arquitetura, migração em ondas e desativação do data center.',
    foraEscopo: 'Reescrita das aplicações legadas.',
    criterios: 'Todos os servidores migrados e o data center desativado sem parada acima de 2 horas.',
    atividades: [['Inventário de servidores e aplicações', 25, 'Larissa Campos'], ['Arquitetura e segurança na nuvem', 35, 'Ricardo Nogueira'], ['Migração da onda 1 (sistemas internos)', 45, 'Larissa Campos'], ['Migração da onda 2 (sistemas críticos)', 60, 'Ricardo Nogueira'], ['Desativação do data center', 35, 'Larissa Campos']],
    custos: [['OI', 'OI-2026-322', 'Consultoria de migração', 380000], ['PC', 'PC-90471', 'Créditos de nuvem do primeiro ano', 210000]],
    riscos: [['Risco', 'Aplicação legada sem suporte na nuvem', 'Servidor precisa continuar no data center', 4, 2, 'Mitigar', 'Testar as três aplicações legadas na onda 1', 0],
      ['Risco', 'Custo mensal da nuvem acima do previsto', 'Economia esperada não acontece', 3, 3, 'Mitigar', 'Painel de custos e revisão de tamanho a cada onda', 0],
      ['Oportunidade', 'Desconto por uso reservado', 'Redução de 30% no custo de nuvem', 3, 4, 'Compartilhar', 'Reservar capacidade depois da onda 2', 0]],
    diario: [[-30, 'Técnica', 'Larissa Campos', 'Inventário encontrou 64 servidores, 4 a mais que o levantamento inicial.'],
      [-15, 'Decisão', 'Ricardo Nogueira', 'Sistemas críticos ficam para a onda 2, depois da validação de desempenho.'],
      [-3, 'Cronograma', 'Larissa Campos', 'Janela da onda 1 agendada para o primeiro fim de semana do próximo mês.']],
    plano: true, aumentos: 'nuvem',
  },
  {
    codigo: 'PRJ-IND-2026-01', nome: 'Automação da Linha de Envase 04', unidade: 'NEGOCIO', empresa: 'Empresa A', responsavel: 'Marina Costa',
    status: 'Em andamento', fase: 'Execução', inicio: -130, dias: 190, ritmo: 0.62, estouro: 1.15, criticidade: [2.65, 'Alta'],
    solicitante: ['Roberto Almeida', 'Produção'], areas: ['Produção', 'Manutenção', 'Qualidade', 'TI', 'Suprimentos'],
    objetivo: 'Automatizar o controle de vazão e selagem da linha 04 para elevar a eficiência global (OEE) em 18%.',
    justificativa: 'A linha 04 tem o menor OEE da fábrica, com paradas de ajuste manual a cada troca de formato.',
    escopo: 'Substituição de painéis elétricos, instalação de 12 sensores ópticos, integração SCADA e comissionamento.',
    foraEscopo: 'Reforma civil do piso da área de envase.',
    criterios: 'OEE de 85% ou mais durante 72 horas de operação assistida, sem paradas não programadas.',
    atividades: [['Engenharia executiva e diagramas', 25, 'Marina Costa'], ['Aquisição de CLPs e instrumentação', 35, 'Fernanda Lima'], ['Montagem eletromecânica em campo', 50, 'Carlos Mendes'], ['Integração SCADA', 40, 'Marina Costa'], ['Comissionamento e go-live', 40, 'Carlos Mendes']],
    custos: [['OI', 'OI-2026-104', 'Painéis CLP e sensores', 480000], ['PC', 'PC-88412', 'Serviço de integração e montagem', 320000]],
    riscos: [['Issue', 'Retenção de componentes eletrônicos na alfândega', 'Atraso de 3 semanas na montagem', 5, 4, 'Mitigar', 'Fretamento expresso e turno extra de montagem', 45000],
      ['Risco', 'Variação cambial nos contratos de instrumentação', 'Custo acima do TAP', 4, 4, 'Justificar', 'Pedir aumento de custo ao PMO', 75000],
      ['Risco', 'Parada de linha maior que a janela programada', 'Perda de produção no comissionamento', 4, 3, 'Mitigar', 'Comissionamento em dois fins de semana', 20000]],
    diario: [[-60, 'Comercial', 'Fernanda Lima', 'Fornecedor de painéis confirmou entrega parcial; o saldo fica retido na alfândega.'],
      [-25, 'Decisão', 'Marina Costa', 'Aprovado o fretamento expresso dos módulos de I/O para recuperar o prazo.'],
      [-4, 'Segurança', 'Carlos Mendes', 'Área da enchedora bloqueada durante a montagem dos sensores; acesso só com permissão de trabalho.']],
    aumentos: 'envase',
  },
  {
    codigo: 'PRJ-TI-2026-02', nome: 'Implantação do ERP Financeiro', unidade: 'TI', empresa: 'Empresa B', responsavel: 'Juliana Prado',
    status: 'Em andamento', fase: 'Execução', inicio: -110, dias: 220, ritmo: 1, estouro: 1.01, criticidade: [2.8, 'Alta'],
    solicitante: ['Gustavo Rocha', 'Financeiro'], areas: ['Financeiro', 'Controladoria', 'TI', 'Fiscal'],
    objetivo: 'Substituir o sistema financeiro atual pelo módulo financeiro do ERP corporativo.',
    justificativa: 'O sistema atual não terá suporte a partir do próximo ano e exige conciliação manual diária.',
    escopo: 'Contas a pagar, contas a receber, tesouraria e conciliação bancária automática.',
    foraEscopo: 'Módulo de orçamento, que fica para a segunda fase.',
    criterios: 'Fechamento do mês em 3 dias úteis, contra 7 hoje.',
    atividades: [['Desenho dos processos financeiros', 35, 'Gustavo Rocha'], ['Configuração do ERP', 55, 'Juliana Prado'], ['Migração de saldos e cadastros', 40, 'Juliana Prado'], ['Testes integrados e homologação', 50, 'Gustavo Rocha'], ['Virada e operação assistida', 40, 'Juliana Prado']],
    custos: [['OI', 'OI-2026-207', 'Consultoria de implantação', 690000], ['PC', 'PC-89120', 'Licenças do módulo financeiro', 240000]],
    riscos: [['Risco', 'Indisponibilidade dos usuários-chave', 'Homologação atrasa', 3, 3, 'Mitigar', 'Agenda fixa de homologação com a controladoria', 0],
      ['Issue', 'Regras fiscais estaduais adicionais', 'Mais horas de consultoria', 4, 3, 'Justificar', 'Mudança de escopo aprovada no comitê', 38000],
      ['Risco', 'Divergência nos saldos migrados', 'Fechamento contábil errado', 5, 2, 'Mitigar', 'Três cargas de teste com conciliação', 0]],
    diario: [[-90, 'Decisão', 'Gustavo Rocha', 'Conciliação bancária automática entra no escopo da primeira fase.'],
      [-30, 'Técnica', 'Juliana Prado', 'Configuração de contas a pagar concluída e validada pela tesouraria.'],
      [-7, 'Cronograma', 'Gustavo Rocha', 'Primeira carga de teste dos saldos concluída sem divergências.']],
    aumentos: 'erp',
  },
  {
    codigo: 'PRJ-ENE-2026-05', nome: 'Usina Solar Fotovoltaica 2 MW', unidade: 'NEGOCIO', empresa: 'Empresa A', responsavel: 'Bruno Lacerda',
    status: 'Em andamento', fase: 'Execução', inicio: -90, dias: 200, ritmo: 0.88, estouro: 1.07, criticidade: [2.2, 'Média'],
    solicitante: ['Sofia Nunes', 'Utilidades'], areas: ['Utilidades', 'Engenharia', 'Meio ambiente', 'Financeiro'],
    objetivo: 'Gerar 2 MW de energia solar na própria fábrica para reduzir em 25% a conta de energia.',
    justificativa: 'A energia é o segundo maior custo da fábrica e a tarifa subiu 18% no último ano.',
    escopo: 'Projeto, estruturas, módulos fotovoltaicos, inversores, subestação e conexão à rede.',
    foraEscopo: 'Baterias de armazenamento.',
    criterios: 'Geração média de 260 MWh por mês nos três primeiros meses.',
    atividades: [['Projeto executivo e licenças', 35, 'Sofia Nunes'], ['Estruturas e fundações', 45, 'Bruno Lacerda'], ['Montagem dos módulos e inversores', 55, 'Bruno Lacerda'], ['Subestação e conexão à rede', 40, 'Sofia Nunes'], ['Comissionamento', 25, 'Bruno Lacerda']],
    custos: [['OI', 'OI-2026-145', 'Módulos e inversores', 2100000], ['OI', 'OI-2026-146', 'Estruturas e montagem', 860000], ['PC', 'PC-89344', 'Subestação', 540000]],
    riscos: [['Issue', 'Chuvas acima da média na montagem', 'Montagem dos módulos atrasada', 3, 5, 'Mitigar', 'Turno aos sábados enquanto o tempo permitir', 30000],
      ['Risco', 'Demora da distribuidora na vistoria', 'Usina pronta sem poder gerar', 4, 3, 'Mitigar', 'Pedido de vistoria antecipado', 0],
      ['Oportunidade', 'Crédito de carbono', 'Receita extra com a energia gerada', 2, 3, 'Compartilhar', 'Estudar certificação depois do comissionamento', 0]],
    diario: [[-70, 'Decisão', 'Sofia Nunes', 'Escolhidos inversores centrais, com manutenção mais simples.'],
      [-21, 'Cronograma', 'Bruno Lacerda', 'Duas semanas de chuva atrasaram a montagem das estruturas da área sul.'],
      [-9, 'Custo', 'Sofia Nunes', 'Reajuste do frete dos módulos; pedido de aumento de custo enviado ao PMO.']],
    aumentos: 'solar',
  },
  {
    codigo: 'PRJ-QUA-2026-06', nome: 'Rastreabilidade Lote a Lote (MES)', unidade: 'TI', empresa: 'Empresa C', responsavel: 'Felipe Azevedo',
    status: 'Em andamento', fase: 'Execução', inicio: -70, dias: 180, ritmo: 0.97, estouro: 1, criticidade: [2.3, 'Alta'],
    solicitante: ['Beatriz Moura', 'Qualidade'], areas: ['Qualidade', 'Produção', 'TI', 'Logística'],
    objetivo: 'Rastrear cada lote da matéria-prima ao cliente em menos de 10 minutos.',
    justificativa: 'Uma auditoria levou 3 dias para rastrear um lote; o cliente exige a rastreabilidade em minutos.',
    escopo: 'Leitura de etiquetas nas etapas da produção, registro no MES e consulta de rastreabilidade.',
    foraEscopo: 'Rastreabilidade nos fornecedores.',
    criterios: 'Rastreabilidade completa de qualquer lote em menos de 10 minutos.',
    atividades: [['Mapeamento dos pontos de leitura', 25, 'Beatriz Moura'], ['Configuração do MES', 45, 'Felipe Azevedo'], ['Instalação dos leitores', 40, 'Felipe Azevedo'], ['Piloto na linha 2', 35, 'Beatriz Moura'], ['Expansão para as demais linhas', 35, 'Felipe Azevedo']],
    custos: [['OI', 'OI-2026-160', 'Licença e configuração do MES', 410000], ['PC', 'PC-89501', 'Leitores e etiquetas', 130000]],
    riscos: [['Risco', 'Etiqueta ilegível na área úmida', 'Lote sem registro', 4, 3, 'Mitigar', 'Etiqueta com proteção e leitor de longo alcance', 12000],
      ['Risco', 'Operadores sem treinamento no registro', 'Registros incompletos', 3, 3, 'Mitigar', 'Treinamento por turno antes do piloto', 0],
      ['Issue', 'Rede sem cobertura na expedição', 'Leitores sem comunicação', 3, 4, 'Eliminar', 'Ampliação da rede sem fio', 22000]],
    diario: [[-50, 'Técnica', 'Felipe Azevedo', 'Definidos 9 pontos de leitura, do recebimento à expedição.'],
      [-18, 'Decisão', 'Beatriz Moura', 'Piloto na linha 2, que tem o maior volume de lotes.'],
      [-6, 'Técnica', 'Felipe Azevedo', 'Ampliação da rede sem fio da expedição concluída.']],
    aumentos: 'mes',
  },
  {
    codigo: 'PRJ-MAN-2026-03', nome: 'Retrofit da Climatização da Fábrica', unidade: 'NEGOCIO', empresa: 'Empresa A', responsavel: 'Paulo Henrique',
    status: 'Em andamento', fase: 'Encerramento', inicio: -200, dias: 215, ritmo: 0.98, estouro: 0.97, criticidade: [1.7, 'Média'],
    solicitante: ['Mariana Duarte', 'Manutenção'], areas: ['Manutenção', 'Produção', 'Segurança do trabalho'],
    objetivo: 'Trocar os chillers antigos por equipamentos de alta eficiência e reduzir em 30% o consumo da climatização.',
    justificativa: 'Os chillers têm 22 anos, usam gás em descontinuação e pararam 6 vezes no último verão.',
    escopo: 'Troca de dois chillers, bombas, automação da central de água gelada e balanceamento.',
    foraEscopo: 'Climatização dos escritórios.',
    criterios: 'Redução de 30% no consumo da central de água gelada no primeiro mês.',
    atividades: [['Projeto e compra dos chillers', 45, 'Mariana Duarte'], ['Remoção dos equipamentos antigos', 30, 'Paulo Henrique'], ['Instalação dos novos chillers', 60, 'Paulo Henrique'], ['Automação e balanceamento', 50, 'Mariana Duarte'], ['Encerramento e documentação', 30, 'Paulo Henrique']],
    custos: [['OI', 'OI-2026-088', 'Chillers e bombas', 1450000], ['PC', 'PC-87810', 'Automação da central', 210000]],
    riscos: [['Risco', 'Calor durante a troca dos chillers', 'Produção sem climatização', 4, 2, 'Concluído', 'Troca feita no inverno, com chiller alugado de reserva', 35000],
      ['Issue', 'Vazamento na tubulação antiga', 'Atraso no balanceamento', 3, 3, 'Concluído', 'Troca do trecho comprometido', 14000],
      ['Oportunidade', 'Incentivo da distribuidora por eficiência', 'Reembolso parcial do investimento', 3, 3, 'Aberto', 'Enviar medições de consumo à distribuidora', 0]],
    diario: [[-120, 'Decisão', 'Mariana Duarte', 'Troca dos chillers marcada para o inverno, com um chiller alugado de reserva.'],
      [-25, 'Técnica', 'Paulo Henrique', 'Balanceamento concluído; consumo da central caiu 33% na primeira semana.'],
      [-3, 'Outros', 'Mariana Duarte', 'Termo de encerramento e lições aprendidas enviados para aceite.']],
    encerramento: true, aumentos: 'retrofit',
  },
  {
    codigo: 'PRJ-SEG-2026-04', nome: 'Adequação de Máquinas à NR-12', unidade: 'NEGOCIO', empresa: 'Empresa B', responsavel: 'Ana Souza',
    status: 'Concluído', fase: 'Encerramento', inicio: -250, dias: 220, ritmo: 1, estouro: 1.04, criticidade: [2.9, 'Alta'],
    solicitante: ['Thiago Barros', 'Segurança do trabalho'], areas: ['Segurança do trabalho', 'Manutenção', 'Produção', 'Jurídico'],
    objetivo: 'Adequar as 48 máquinas da fábrica às exigências da NR-12.',
    justificativa: 'A fiscalização apontou 31 não conformidades, com prazo de adequação e risco de interdição.',
    escopo: 'Proteções físicas, sistemas de segurança, sinalização e treinamento dos operadores.',
    foraEscopo: 'Compra de máquinas novas.',
    criterios: 'Todas as 48 máquinas com laudo de conformidade assinado.',
    atividades: [['Inventário e análise de risco das máquinas', 35, 'Thiago Barros'], ['Projeto das proteções', 40, 'Ana Souza'], ['Instalação das proteções e sistemas', 80, 'Ana Souza'], ['Treinamento dos operadores', 35, 'Thiago Barros'], ['Laudos e encerramento', 30, 'Ana Souza']],
    custos: [['OI', 'OI-2026-052', 'Proteções e sistemas de segurança', 740000], ['PC', 'PC-87102', 'Laudos técnicos', 95000]],
    riscos: [['Issue', 'Máquina sem documentação do fabricante', 'Projeto de proteção mais demorado', 3, 4, 'Concluído', 'Levantamento em campo e projeto próprio', 18000],
      ['Risco', 'Interdição antes da adequação', 'Parada de produção', 5, 2, 'Concluído', 'Priorizar as máquinas com maior risco', 0],
      ['Risco', 'Resistência dos operadores às proteções', 'Proteções desativadas', 3, 3, 'Concluído', 'Treinamento prático e auditoria mensal', 0]],
    diario: [[-200, 'Segurança', 'Thiago Barros', 'Análise de risco concluída: 12 máquinas com prioridade máxima.'],
      [-90, 'Custo', 'Ana Souza', 'Aumento de custo aprovado para os sistemas de segurança das prensas.'],
      [-32, 'Decisão', 'Thiago Barros', 'Laudos de todas as 48 máquinas assinados; projeto encerrado.']],
    encerramento: true, aumentos: 'nr12',
  },
  {
    codigo: 'PRJ-LOG-2026-14', nome: 'Expansão do Centro de Distribuição Sul', unidade: 'NEGOCIO', empresa: 'Empresa C', responsavel: 'Gabriel Lima',
    status: 'Backlog', fase: 'Iniciação', inicio: 20, dias: 300, ritmo: 1, estouro: 1, criticidade: [1.9, 'Média'],
    solicitante: ['Gabriel Lima', 'Logística'], areas: ['Logística', 'Engenharia', 'Financeiro'],
    objetivo: 'Ampliar em 40% a capacidade de armazenagem do centro de distribuição Sul.',
    justificativa: 'O centro opera com 95% de ocupação e já recusa pedidos na alta temporada.',
    escopo: 'Novo galpão de 6.000 m², porta-paletes e docas de expedição.',
    foraEscopo: 'Automação da separação de pedidos.',
    criterios: 'Ocupação abaixo de 80% na próxima alta temporada.',
    atividades: [['Projeto e licenças', 60, 'Gabriel Lima'], ['Terraplenagem e fundações', 70, 'Gabriel Lima'], ['Estrutura e cobertura do galpão', 90, 'Gabriel Lima'], ['Porta-paletes e docas', 50, 'Gabriel Lima'], ['Mudança e operação assistida', 30, 'Gabriel Lima']],
    custos: [['OI', 'OI-2026-401', 'Obra do galpão', 4800000]],
    riscos: [['Risco', 'Licença ambiental demorada', 'Obra começa depois do previsto', 4, 3, 'Mitigar', 'Protocolar a licença antes da aprovação final', 0],
      ['Risco', 'Alta do preço do aço', 'Estrutura acima do orçamento', 3, 3, 'Mitigar', 'Cotar estrutura antes do início da obra', 0]],
    diario: [[-4, 'Decisão', 'Gabriel Lima', 'Projeto aprovado para entrar no portfólio no próximo trimestre.']],
  },
];

const PEDIDOS_DE_PROJETO = [
  { nome: 'Assinatura Eletrônica de Contratos', empresa: 'Empresa B', tipoProjeto: 'TI', solicitante: ['Viviane Castro', 'Jurídico'], dias: -3, status: 'pendente',
    objetivo: 'Assinar contratos de fornecedores e clientes de forma eletrônica.', escopo: 'Plataforma de assinatura integrada ao fluxo de contratos.', justificativa: 'Cada contrato leva 9 dias circulando para assinatura física.', criterios: 'Contratos assinados em até 2 dias.', areas: ['Jurídico', 'Suprimentos', 'Comercial'], recursos: [['Licença anual da plataforma', 1, 42000], ['Integração', 1, 35000]] },
  { nome: 'Reuso de Água da Estação de Tratamento', empresa: 'Empresa A', tipoProjeto: 'NEGOCIO', solicitante: ['Sofia Nunes', 'Utilidades'], dias: -8, status: 'pendente',
    objetivo: 'Reaproveitar 50% da água tratada na lavagem de pisos e torres de resfriamento.', escopo: 'Tratamento terciário, reservatório e rede de distribuição.', justificativa: 'O custo da água subiu 22% e há meta corporativa de redução.', criterios: 'Consumo de água nova 30% menor.', areas: ['Utilidades', 'Meio ambiente'], recursos: [['Tratamento terciário', 1, 380000], ['Reservatório e rede', 1, 220000]] },
  { nome: 'Programa de Manutenção Preditiva', empresa: 'Empresa C', tipoProjeto: 'NEGOCIO', solicitante: ['Mariana Duarte', 'Manutenção'], dias: -15, status: 'aprovado', criticidade: [2.2, 'Média'],
    objetivo: 'Monitorar vibração e temperatura dos 30 equipamentos críticos para prever falhas.', escopo: 'Sensores sem fio, plataforma de análise e rotina de inspeção.', justificativa: 'Paradas não programadas custaram 1.200 horas de produção no ano.', criterios: 'Paradas não programadas 40% menores.', areas: ['Manutenção', 'Produção', 'TI'], recursos: [['Sensores sem fio', 30, 3200], ['Plataforma de análise', 1, 90000]] },
];

// Quanto cada atividade devia estar feita num dia (0 a 100), em linha reta entre início e fim.
function previstoNoDia(a, dia) {
  if (dia <= a.inicio) return 0;
  if (dia >= a.fim) return 100;
  return ((dia - a.inicio) / (a.fim - a.inicio)) * 100;
}
const pesado = (atividades, f) => atividades.reduce((s, a) => s + f(a) * a.duracao, 0) / atividades.reduce((s, a) => s + a.duracao, 0);

export function gerarDadosDemo(agora = new Date()) {
  const hoje = meiaNoite(agora);
  const carimbo = (n = 0) => mais(hoje, n);
  const base = (n = 0) => ({ created_date: carimbo(n), updated_date: carimbo(n), created_by: EMAIL_DEMO });
  const dados = Object.fromEntries(COLECOES_DEMO.map((c) => [c, []]));

  dados.DocumentoTemplate = MODELOS_PADRAO.map(({ id, ...m }) => ({ _id: new ObjectId(), ...m, ativo: true, ...base(-365) }));
  const modelo = (codigo) => dados.DocumentoTemplate.find((m) => m.codigo === codigo);

  for (const spec of PROJETOS) {
    const _id = new ObjectId();
    const pid = String(_id);
    const inicio = carimbo(spec.inicio);
    const fim = mais(inicio, spec.dias);
    const aprovado = mais(inicio, -12);
    const tap = spec.custos.reduce((s, c) => s + c[3], 0);
    const concluido = spec.status === 'Concluído';

    // Cronograma em sequência; o ritmo reduz o concluído em relação ao previsto de hoje.
    const total = spec.atividades.reduce((s, a) => s + a[1], 0);
    let cursor = inicio;
    const atividades = spec.atividades.map(([nome, peso, resp], i) => {
      const duracao = Math.max(5, Math.round((peso / total) * spec.dias));
      const a = { nome: `${i + 1}.0 ${nome}`, inicio: cursor, fim: mais(cursor, duracao - 1), duracao, resp };
      cursor = mais(cursor, duracao);
      return a;
    });
    const concluidoNoDia = (a, dia) => (concluido ? 100 : Math.min(100, de5em5(previstoNoDia(a, dia) * spec.ritmo)));
    atividades.forEach((a, i) => dados.CronogramaAtividade.push({
      _id: new ObjectId(), projeto_id: pid, nome: a.nome, pred: '', predecessoras: i ? String(i) : '', inicioManual: iso(a.inicio), duracao: a.duracao,
      responsavel: a.resp, progresso: concluidoNoDia(a, hoje), ordem: i + 1, inicioLB: iso(a.inicio), terminoLB: iso(a.fim), ...base(spec.inicio),
    }));

    // Uma medição por semana, do início até ontem (a de hoje o app calcula na hora).
    for (let dia = mais(inicio, 7); dia < hoje; dia = mais(dia, 7)) {
      dados.MedicaoProjeto.push({
        _id: new ObjectId(), projeto_id: pid, data: iso(dia), previsto: Math.round(pesado(atividades, (a) => previstoNoDia(a, dia))),
        realizado: Math.round(pesado(atividades, (a) => concluidoNoDia(a, dia))), ...base(),
      });
    }

    // Custos: o previsto passa o TAP pelo estouro; o realizado acompanha o andamento.
    const andamento = concluido ? 1 : pesado(atividades, (a) => concluidoNoDia(a, hoje)) / 100;
    spec.custos.forEach(([tipoCusto, numero, descricao, valor], i) => {
      const atual = Math.round(valor * spec.estouro / 100) * 100;
      dados.CustoOI.push({
        _id: new ObjectId(), projeto_id: pid, tipoCusto, numero, descricao, controladoPMO: i === 0 ? 'Sim' : 'Não',
        status: concluido ? 'Fechada' : 'Aberta', tap: valor, atual, realizado: Math.round(atual * Math.min(1, andamento * 1.05) / 100) * 100, ...base(spec.inicio),
      });
    });
    [['Entrada na assinatura', 30, 0], ['Entrega dos equipamentos', 40, 0.5], ['Aceite final', 30, 1]].forEach(([marco, pct, quando], i) => {
      const dataPrevista = mais(inicio, Math.round(spec.dias * quando));
      dados.CondicaoPagamento.push({
        _id: new ObjectId(), projeto_id: pid, fornecedor: `${spec.custos[0][2]} (${marco.toLowerCase()})`, pct, dataPrevista: iso(dataPrevista),
        pago: concluido || dataPrevista < hoje, ...base(spec.inicio + i),
      });
    });

    spec.riscos.forEach(([tipo, descricao, consequencia, nivel, probabilidade, medida, plano, custo]) => {
      const status = ['Concluído', 'Aberto'].includes(medida) ? medida : concluido ? 'Concluído' : 'Aberto';
      dados.Risco.push({
        _id: new ObjectId(), projeto_id: pid, tipo, descricao, consequencia, nivel, probabilidade,
        medida: ['Concluído', 'Aberto'].includes(medida) ? 'Mitigar' : medida, plano, custo, status, obs: '', ...base(spec.inicio),
      });
    });

    spec.diario.forEach(([dia, classificacao, autor, texto]) => dados.DiarioBordo.push({
      _id: new ObjectId(), projeto_id: pid, autor, autor_email: emailDe(autor), texto, classificacao, data: br(carimbo(dia)), ...base(dia),
    }));

    if (spec.encerramento) {
      const valores4 = {
        'Entregas realizadas': spec.escopo, 'Objetivos atingidos': spec.criterios, 'Pendências e responsáveis': concluido ? 'Nenhuma pendência.' : `Medição final de consumo com ${spec.solicitante[0]}.`,
        'Custo final (R$)': String(Math.round(tap * spec.estouro)), 'Data de encerramento': iso(concluido ? fim : carimbo(-2)), 'Aceite (nome de quem aprovou o encerramento)': spec.solicitante[0],
      };
      const valores5 = {
        'O que funcionou bem': 'Planejamento das janelas de parada junto com a produção.', 'O que não funcionou': 'Levantamento inicial das condições de campo incompleto.',
        'Riscos que se concretizaram': spec.riscos.filter((r) => r[0] === 'Issue').map((r) => r[1]).join('; ') || 'Nenhum.',
        'Recomendações para os próximos projetos': 'Fazer o levantamento em campo antes do projeto executivo.',
      };
      [['DOC-004', valores4], ['DOC-005', valores5]].forEach(([codigo, valores]) => dados.Documento.push({
        _id: new ObjectId(), projeto_id: pid, template_id: String(modelo(codigo)._id), templateNome: modelo(codigo).nome, templateCodigo: codigo, valores,
        criadoPor: spec.responsavel, criadoPor_email: emailDe(spec.responsavel), dataCriacao: br(carimbo(-5)), atualizadoPor: spec.responsavel, dataAtualizacao: br(carimbo(-2)), ...base(-5),
      }));
    }
    if (spec.plano) {
      dados.Documento.push({
        _id: new ObjectId(), projeto_id: pid, template_id: String(modelo('DOC-002')._id), templateNome: modelo('DOC-002').nome, templateCodigo: 'DOC-002',
        valores: { Objetivo: spec.objetivo, Escopo: spec.escopo, 'Cronograma Macro': atividades.map((a) => `${a.nome}: ${br(a.inicio)} a ${br(a.fim)}`).join('\n'), 'Orçamento (R$)': String(tap), 'Plano de Comunicação': 'Status report quinzenal ao comitê e reunião semanal da equipe.' },
        criadoPor: spec.responsavel, criadoPor_email: emailDe(spec.responsavel), dataCriacao: br(mais(inicio, 10)), atualizadoPor: spec.responsavel, dataAtualizacao: br(mais(inicio, 12)), ...base(spec.inicio + 10),
      });
    }

    dados.Projeto.push({
      _id, codigo: spec.codigo, nome: spec.nome, unidade: spec.unidade, empresa: spec.empresa, responsavel: spec.responsavel, status: spec.status, faseAtual: spec.fase,
      dataInicio: br(inicio), dataFim: br(fim), kickoff: br(mais(inicio, 4)), golive: br(mais(fim, -Math.round(spec.dias * 0.12))),
      objetivo: spec.objetivo, justificativa: spec.justificativa, escopo: spec.escopo, foraEscopo: spec.foraEscopo, criterios: spec.criterios,
      areaSolicitante: spec.solicitante[1], solicitanteNome: spec.solicitante[0], solicitanteEmail: emailDe(spec.solicitante[0]), areasImpactadas: spec.areas,
      recursos: spec.custos.map(([, , nome, valor]) => ({ nome, qtd: 1, valorUnit: valor })), criticidade: spec.criticidade[0], criticidadeLabel: spec.criticidade[1],
      aprovadorSolicitacao: NOME_DEMO, dataAprovacaoSolicitacao: br(aprovado), pmoAprovador: NOME_DEMO, dataAberturaPMO: br(mais(aprovado, 3)),
      equipe: [], docAcessos: [], equipe_id: '', farol: 'cinza', ...base(spec.inicio - 12),
    });

    if (spec.aumentos) dados.SolicitacaoAumentoCusto.push(...pedidosDeAumento(spec, pid, tap, carimbo));
  }

  PEDIDOS_DE_PROJETO.forEach((s) => {
    const custo = s.recursos.reduce((t, [, q, v]) => t + q * v, 0);
    dados.SolicitacaoProjeto.push({
      _id: new ObjectId(), nome: s.nome, empresa: s.empresa, tipoProjeto: s.tipoProjeto, solicitanteNome: s.solicitante[0], solicitanteEmail: emailDe(s.solicitante[0]),
      areaSolicitante: s.solicitante[1], objetivo: s.objetivo, escopo: s.escopo, foraEscopo: '', justificativa: s.justificativa, criterios: s.criterios, areasImpactadas: s.areas,
      recursos: s.recursos.map(([nome, qtd, valorUnit]) => ({ nome, qtd, valorUnit, valor: qtd * valorUnit })), custoEstimadoTotal: custo, dataAbertura: br(carimbo(s.dias)), status: s.status,
      ...(s.status === 'aprovado' ? { aprovador: NOME_DEMO, dataAprovacao: br(carimbo(s.dias + 4)), criticidade: s.criticidade[0], criticidadeLabel: s.criticidade[1] } : {}),
      ...base(s.dias),
    });
  });
  return dados;
}

// Pedidos de aumento de custo com o histórico de cada fase (como a tela grava, em projeto-aumento.js).
function pedidosDeAumento(spec, pid, tap, carimbo) {
  const pessoa = { 2: 'Equipe do PMO', 3: 'Helena Ramos', 4: 'Otávio Prado', 5: 'Carla Menezes' };
  const evento = (rodada, fase, acao, dia, comentario = '') => ({
    rodada, fase, acao, por: fase === 1 ? spec.responsavel : pessoa[fase], por_email: fase === 1 ? emailDe(spec.responsavel) : fase === 2 ? EMAIL_DEMO : emailDe(pessoa[fase]),
    data: carimbo(dia).toISOString(), comentario,
  });
  const pedido = (numero, valor, dia, status, fase_atual, historico, justificativa) => ({
    _id: new ObjectId(), projeto_id: pid, numero, area_solicitante: spec.solicitante[1], solicitante: spec.responsavel, solicitante_email: emailDe(spec.responsavel),
    data_solicitacao: br(carimbo(dia)), contemplado_no_tap: 'Não', houve_mudanca_escopo: 'Não', natureza_recurso: 'Ambos', contempla_totalidade: 'Contempla integralmente',
    justificativa, valor_original_aprovado: tap, valor_adicional_solicitado: valor, novo_valor_total: tap + valor, status, fase_atual, historico,
    created_date: carimbo(dia), updated_date: new Date(historico.at(-1).data), created_by: emailDe(spec.responsavel),
  });
  const aprovadoTodo = (dia) => [evento(1, 1, 'Enviou o pedido', dia), evento(1, 2, 'Ciente', dia + 1, 'Estouro confirmado na aba Custos.'),
    evento(1, 3, 'Aprovou', dia + 3, 'De acordo.'), evento(1, 4, 'Aprovou', dia + 5, 'Aprovado pela diretoria.'), evento(1, 5, 'Aprovou', dia + 7, 'Aprovado.')];
  if (spec.aumentos === 'envase') {
    return [
      pedido(1, 45000, -40, 'Aprovada', 5, aprovadoTodo(-40), 'Fretamento expresso dos módulos de I/O retidos na alfândega.'),
      pedido(2, 120000, -14, 'Aguardando Gerência', 3, [
        evento(1, 1, 'Enviou o pedido', -14), evento(1, 2, 'Ciente', -13, 'Estouro confirmado na aba Custos.'),
        evento(1, 3, 'Devolveu para ajuste', -11, 'Detalhar quanto é frete e quanto é mão de obra.'),
        evento(2, 1, 'Reenviou o pedido', -8, 'Separado: R$ 70.000 de mão de obra e R$ 50.000 de frete.'), evento(2, 2, 'Ciente', -7, 'Ok na rodada 2.'),
      ], 'Turno extra de montagem e frete expresso para recuperar o prazo do comissionamento.'),
    ];
  }
  const devolvido = (dia) => [evento(1, 1, 'Enviou o pedido', dia), evento(1, 2, 'Ciente', dia + 1),
    evento(1, 3, 'Devolveu para ajuste', dia + 3, 'Incluir as cotações dos fornecedores.')];
  const naDiretoria = (dia) => [evento(1, 1, 'Enviou o pedido', dia), evento(1, 2, 'Ciente', dia + 1), evento(1, 3, 'Aprovou', dia + 2, 'De acordo, com a ressalva do câmbio.')];
  const reprovado = (dia) => [...naDiretoria(dia), evento(1, 4, 'Reprovou', dia + 4, 'Usar a reserva de contingência do projeto, sem aumentar o TAP.')];
  const POR_PROJETO = {
    nr12: [[32000, -95, 'Aprovada', 5, aprovadoTodo(-95), 'Sistemas de segurança adicionais para as prensas hidráulicas.']],
    solar: [[60000, -9, 'Aguardando PMO', 2, [evento(1, 1, 'Enviou o pedido', -9)], 'Reajuste do frete dos módulos fotovoltaicos.']],
    erp: [[38000, -60, 'Aprovada', 5, aprovadoTodo(-60), 'Horas de consultoria para as regras fiscais estaduais adicionais.']],
    mes: [[22000, -6, 'Aguardando Diretoria', 4, naDiretoria(-6), 'Ampliação da rede sem fio na expedição, fora do escopo original.']],
    nuvem: [[75000, -20, 'Reprovada', 4, reprovado(-20), 'Variação cambial no contrato de consultoria de migração.']],
    linha: [[90000, -10, 'Devolvida para ajuste', 1, devolvido(-10), 'Frete aéreo das peças críticas da envasadora.']],
    retrofit: [[14000, -70, 'Aprovada', 5, aprovadoTodo(-70), 'Troca do trecho de tubulação comprometido encontrado no balanceamento.']],
  };
  return POR_PROJETO[spec.aumentos].map((args, i) => pedido(i + 1, ...args));
}

// Grava a demonstração num banco sem projetos. Modelos de documento entram só os que faltam (pelo código),
// e cada documento aponta para o modelo que ficou no banco.
export async function carregarDemo(db, dados) {
  if (await db.collection('Projeto').countDocuments({}, { limit: 1 })) return { carregado: false, colecoes: {} };
  const colecoes = {};
  const existentes = await db.collection('DocumentoTemplate').find({}, { projection: { codigo: 1 } }).toArray();
  const faltam = (dados.DocumentoTemplate || []).filter((m) => !existentes.some((e) => e.codigo === m.codigo));
  if (faltam.length) { await db.collection('DocumentoTemplate').insertMany(faltam); colecoes.DocumentoTemplate = faltam.length; }
  const idDoModelo = Object.fromEntries([...existentes, ...faltam].map((m) => [m.codigo, String(m._id)]));
  for (const nome of COLECOES_DEMO.filter((c) => c !== 'DocumentoTemplate')) {
    let docs = dados[nome] || [];
    if (nome === 'Documento') docs = docs.map((d) => ({ ...d, template_id: idDoModelo[d.templateCodigo] || d.template_id }));
    if (!docs.length) continue;
    await db.collection(nome).insertMany(docs);
    colecoes[nome] = docs.length;
  }
  return { carregado: true, colecoes };
}
