import * as XLSX from 'xlsx';

function normalizeHeader(h){
  return String(h==null?'':h).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9%]/g,' ').replace(/\s+/g,' ').trim();
}

function findCol(headers, names){
  // Pass 1: correspondência exata (normalizada) — evita que "Modo da Tarefa" case com "tarefa" antes de "Nome da Tarefa".
  for(let i=0;i<headers.length;i++){
    const h = normalizeHeader(headers[i]);
    if(!h) continue;
    if(names.some(n=> h===n)) return i;
  }
  // Pass 2: cabeçalho começa com o termo.
  for(let i=0;i<headers.length;i++){
    const h = normalizeHeader(headers[i]);
    if(!h) continue;
    if(names.some(n=> h.startsWith(n))) return i;
  }
  // Pass 3: cabeçalho contém o termo.
  for(let i=0;i<headers.length;i++){
    const h = normalizeHeader(headers[i]);
    if(!h) continue;
    if(names.some(n=> h.includes(n))) return i;
  }
  return -1;
}

const COL_MAP = {
  nome: ['nome','tarefa','atividade','task name','task','name','nome da tarefa','nome tarefa','descrição','descricao'],
  modo: ['modo','mode','tipo'],
  predecessoras: ['predecessoras','predecessor','predecessors','pred'],
  inicio: ['inicio','start','data inicio','data de inicio','data inicial'],
  termino: ['termino','fim','finish','data termino','data de termino','data final','termino real'],
  duracao: ['duracao','duration','duracao dias','dias','dura','duracao estimada'],
  recursos: ['recursos','nomes dos recursos','resource names','resources','responsavel','atribuido','recurso'],
  pctConcluida: ['concluida','concluido','concl','percentual concluido','percentual concluida','percent complete','% concl','% concluida','% concluido','realizado','% completo','% realizado','percentual realizado'],
  pctTrabPlanejado: ['trab planejado','trabalho planejado','planned work','trab plan','% trabalho planejado','% trab planejado'],
  pctTrabConcluido: ['trab concluido','trabalho concluido','actual work','trab conc','% trabalho concluido','% trab concluido'],
  trabPlanejadoHoras: ['trabalho planejado horas','trab planejado horas','planned work hours','horas planejadas','trabalho planejado h','trab planejado h','trabalho planejado'],
  trabConcluidoHoras: ['trabalho concluido horas','trab concluido horas','actual work hours','horas concluidas','trabalho concluido h','trab concluido h','trabalho concluido'],
  spi: ['spi','spi indice'],
  pctTempoPlanejado: ['tempo planejado','planned','% tempo planejado','% tempo','percentual tempo planejado'],
  inicioLB: ['inicio lb','inicio linha de base','baseline start','inicio da linha de base','linha de base inicio','lb inicio'],
  terminoLB: ['termino lb','termino linha de base','baseline finish','termino da linha de base','linha de base termino','lb termino'],
  trabLB: ['trab lb','trabalho linha de base','baseline work','trabalho lb','linha de base trabalho','trabalho da linha de base'],
  horasDesvio: ['horas desvio','desvio horas','deviation hours','hours deviation','desvio','horas de desvio'],
  farol: ['farol','semaforo','semaphore','status farol','indicador'],
};

function parseDur(v){
  if(typeof v==='number' && v>0) return Math.round(v);
  const m = String(v==null?'':v).match(/([\d]+(?:[.,]\d+)?)/);
  return m ? Math.round(parseFloat(m[1].replace(',','.'))) : 1;
}

function pctFix(v){
  if(v==null || v==='') return null;
  if(typeof v==='number') return v<=1 ? Math.round(v*100) : Math.round(v);
  const s = String(v).replace('%','').replace(',','.').trim();
  const n = parseFloat(s);
  if(isNaN(n)) return null;
  return n<=1 ? Math.round(n*100) : Math.round(n);
}

function num(v){
  if(v==null || v==='') return null;
  if(typeof v==='number') return v;
  const n = parseFloat(String(v).replace(',','.'));
  return isNaN(n) ? null : n;
}

function toISO(d){
  const y=d.getFullYear(), mo=String(d.getMonth()+1).padStart(2,'0'), da=String(d.getDate()).padStart(2,'0');
  return `${y}-${mo}-${da}`;
}

function parseExcelDateStr(str){
  if(!str && str!==0) return null;
  if(str instanceof Date && !isNaN(str)) return toISO(str);
  let s = String(str).trim();
  if(!s) return null;
  s = s.replace(/^(seg|ter|qua|qui|sex|s[aá]b|dom|mon|tue|wed|thu|fri|sat|sun)\s+/i,'');
  let m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if(m) return `${m[1]}-${String(m[2]).padStart(2,'0')}-${String(m[3]).padStart(2,'0')}`;
  m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2,4})/);
  if(m){ const y=m[3].length===2?'20'+m[3]:m[3]; return `${y}-${String(m[2]).padStart(2,'0')}-${String(m[1]).padStart(2,'0')}`; }
  m = s.match(/^(\d{1,2})-(\d{1,2})-(\d{2,4})/);
  if(m){ const y=m[3].length===2?'20'+m[3]:m[3]; return `${y}-${String(m[2]).padStart(2,'0')}-${String(m[1]).padStart(2,'0')}`; }
  const d = new Date(s);
  if(!isNaN(d)) return toISO(d);
  return null;
}

function dateFromCell(v){
  if(v==null || v==='') return null;
  if(v instanceof Date && !isNaN(v)) return toISO(v);
  return parseExcelDateStr(v);
}

export async function parseExcelCronograma(file){
  const buf = await file.arrayBuffer();
  const wb = XLSX.read(buf, { type: 'array', cellDates: true });
  const ws = wb.Sheets[wb.SheetNames[0]];
  if(!ws) throw new Error('Planilha não encontrada no arquivo.');
  const rows = XLSX.utils.sheet_to_json(ws, { header: 1, raw: true, defval: '' });
  if(!rows.length) throw new Error('Planilha vazia.');

  // Find header row: the row with the most non-empty cells in the first ~10 rows
  let headerIdx = 0;
  let bestScore = 0;
  for(let i=0; i<Math.min(rows.length, 10); i++){
    const score = rows[i].filter(c => String(c==null?'':c).trim()!=='').length;
    if(score > bestScore){ bestScore = score; headerIdx = i; }
  }
  const headers = rows[headerIdx].map(h => String(h==null?'':h).trim());
  const colIdx = {};
  Object.keys(COL_MAP).forEach(key => {
    colIdx[key] = findCol(headers, COL_MAP[key]);
  });

  const dataRows = rows.slice(headerIdx+1).filter(r => r.some(c => String(c==null?'':c).trim()!==''));
  if(!dataRows.length) throw new Error('Nenhuma atividade encontrada no arquivo.');

  const getVal = (r, key) => colIdx[key] >= 0 ? r[colIdx[key]] : '';

  // GUID como chave única de cada atividade — evita colisões e bugs de identificação
  // entre importações e edições manuais posteriores.
  function guid(){
    if(typeof crypto !== 'undefined' && crypto.randomUUID) return crypto.randomUUID();
    return 'g'+Date.now().toString(36)+'_'+Math.random().toString(36).slice(2,10);
  }

  const novas = dataRows.map((r, i) => {
    const nome = String(getVal(r,'nome')||('Atividade '+(i+1))).trim();
    const iniRaw = getVal(r,'inicio');
    const dur = parseDur(getVal(r,'duracao'));
    const recRaw = getVal(r,'recursos');
    const pctConcluida = pctFix(getVal(r,'pctConcluida'));
    return {
      id: guid(),
      nome,
      pred: '',
      modo: String(getVal(r,'modo')||'').trim(),
      farol: num(getVal(r,'farol')),
      predecessoras: String(getVal(r,'predecessoras')||'').trim(),
      inicioManual: dateFromCell(iniRaw) || toISO(new Date()),
      duracao: (dur && dur > 0) ? dur : 1,
      responsavel: Array.isArray(recRaw) ? recRaw.join(', ') : String(recRaw||'').trim(),
      progresso: Math.min(100, Math.max(0, pctConcluida||0)),
      pctTrabPlanejado: num(getVal(r,'pctTrabPlanejado')),
      pctTrabConcluido: num(getVal(r,'pctTrabConcluido')),
      trabPlanejadoHoras: num(getVal(r,'trabPlanejadoHoras')),
      trabConcluidoHoras: num(getVal(r,'trabConcluidoHoras')),
      spi: num(getVal(r,'spi')),
      pctTempoPlanejado: num(getVal(r,'pctTempoPlanejado')),
      inicioLB: dateFromCell(getVal(r,'inicioLB')),
      terminoLB: dateFromCell(getVal(r,'terminoLB')),
      trabLB: String(getVal(r,'trabLB')||'').trim(),
      horasDesvio: num(getVal(r,'horasDesvio')),
    };
  });

  // Resolve predecessoras: número da tarefa (1-based) → GUID da atividade correspondente.
  const idByRowNum = {};
  novas.forEach((act, i) => { idByRowNum[i+1] = act.id; });
  novas.forEach((act, i) => {
    const predStr = String(getVal(dataRows[i],'predecessoras')||'').trim();
    if(predStr){
      const match = predStr.match(/(\d+)/);
      if(match){
        const predId = idByRowNum[parseInt(match[1])];
        if(predId && predId !== act.id) act.pred = predId;
      }
    }
  });

  return novas;
}