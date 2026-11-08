import React, { useMemo, useState } from 'react';
import * as XLSX from 'xlsx-js-style';
import { Link } from 'react-router-dom';
import { QA_SCENARIOS, QA_HEADERS, QA_AUTOMACAO } from '@/lib/qa-test-scenarios';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Download, FileSpreadsheet, ArrowLeft, ListChecks, Zap } from 'lucide-react';

const CATEGORIAS = [
  'Funcional', 'Caso de Borda', 'Negativo', 'Usabilidade',
  'Segurança', 'Performance/Carga', 'Integração', 'Regressão', 'Compatibilidade'
];

const priColor = (p) =>
  p === 'Alta' ? 'bg-red-100 text-red-700 border-red-200'
  : p === 'Média' ? 'bg-amber-100 text-amber-700 border-amber-200'
  : 'bg-emerald-100 text-emerald-700 border-emerald-200';

const catColor = (c) =>
  'bg-slate-100 text-slate-700 border-slate-200';

function buildWorkbook() {
  const thin = { style: 'thin', color: { rgb: 'D0D0D0' } };
  const borderAll = { top: thin, bottom: thin, left: thin, right: thin };
  const headerStyle = {
    font: { bold: true, color: { rgb: 'FFFFFF' }, sz: 11 },
    fill: { patternType: 'solid', fgColor: { rgb: '832023' } },
    alignment: { horizontal: 'center', vertical: 'center', wrapText: true },
    border: borderAll
  };
  const cellStyle = { font: { sz: 10 }, alignment: { wrapText: true, vertical: 'top' }, border: borderAll };
  const priStyle = (p) => {
    const c = p === 'Alta' ? 'F8D7DA' : p === 'Média' ? 'FFF3CD' : 'D4EDDA';
    const fc = p === 'Alta' ? '9C0006' : p === 'Média' ? '9C6500' : '006100';
    return {
      font: { sz: 10, bold: true, color: { rgb: fc } },
      alignment: { horizontal: 'center', vertical: 'center' },
      fill: { patternType: 'solid', fgColor: { rgb: c } },
      border: borderAll
    };
  };

  const wb = XLSX.utils.book_new();
  const aoa = [QA_HEADERS, ...QA_SCENARIOS.map(s => [s.id, s.categoria, s.cenario, s.pre, s.passos, s.esperado, s.exemplo, s.prioridade])];
  const ws = XLSX.utils.aoa_to_sheet(aoa);
  const range = XLSX.utils.decode_range(ws['!ref']);
  for (let c = range.s.c; c <= range.e.c; c++) {
    const a = XLSX.utils.encode_cell({ r: 0, c });
    if (ws[a]) ws[a].s = headerStyle;
  }
  for (let r = 1; r <= range.e.r; r++) {
    for (let c = range.s.c; c <= range.e.c; c++) {
      const a = XLSX.utils.encode_cell({ r, c });
      if (ws[a]) ws[a].s = c === 7 ? priStyle(QA_SCENARIOS[r - 1].prioridade) : cellStyle;
    }
  }
  ws['!cols'] = [{ wch: 9 }, { wch: 20 }, { wch: 44 }, { wch: 34 }, { wch: 50 }, { wch: 46 }, { wch: 46 }, { wch: 11 }];
  ws['!freeze'] = { xSplit: 0, ySplit: 1, topLeftCell: 'A2', activePane: 'bottomLeft', state: 'frozen' };
  ws['!rows'] = [{ hpt: 26 }];
  XLSX.utils.book_append_sheet(wb, ws, 'Cenarios_de_Teste');

  // Aba Resumo
  const catCounts = {}; const priCounts = {};
  QA_SCENARIOS.forEach(s => { catCounts[s.categoria] = (catCounts[s.categoria] || 0) + 1; priCounts[s.prioridade] = (priCounts[s.prioridade] || 0) + 1; });
  const resumo = [['Categoria', 'Quantidade']];
  CATEGORIAS.forEach(k => resumo.push([k, catCounts[k] || 0]));
  resumo.push([]); resumo.push(['Prioridade', 'Quantidade']);
  ['Alta', 'Média', 'Baixa'].forEach(k => resumo.push([k, priCounts[k] || 0]));
  resumo.push([]); resumo.push(['Total Geral', QA_SCENARIOS.length]);
  const ws2 = XLSX.utils.aoa_to_sheet(resumo);
  const r2r = XLSX.utils.decode_range(ws2['!ref']);
  let priHeaderRow = -1;
  for (let r = 0; r <= r2r.e.r; r++) { const cell = ws2[XLSX.utils.encode_cell({ r, c: 0 })]; if (cell && cell.v === 'Prioridade') priHeaderRow = r; }
  const totalRow = resumo.length - 1;
  for (let c = 0; c <= r2r.e.c; c++) {
    const a = XLSX.utils.encode_cell({ r: 0, c }); if (ws2[a]) ws2[a].s = headerStyle;
    if (priHeaderRow >= 0) { const b = XLSX.utils.encode_cell({ r: priHeaderRow, c }); if (ws2[b]) ws2[b].s = headerStyle; }
    const t = XLSX.utils.encode_cell({ r: totalRow, c }); if (ws2[t]) ws2[t].s = { font: { bold: true }, border: borderAll };
  }
  ws2['!cols'] = [{ wch: 24 }, { wch: 14 }];
  XLSX.utils.book_append_sheet(wb, ws2, 'Resumo');

  XLSX.writeFile(wb, 'Plano_Teste_PMO_Connect.xlsx');
}

export default function QATestePlano() {
  const [filtro, setFiltro] = useState('Todas');
  const [downloading, setDownloading] = useState(false);

  const catCounts = useMemo(() => {
    const m = {}; QA_SCENARIOS.forEach(s => { m[s.categoria] = (m[s.categoria] || 0) + 1; }); return m;
  }, []);
  const priCounts = useMemo(() => {
    const m = {}; QA_SCENARIOS.forEach(s => { m[s.prioridade] = (m[s.prioridade] || 0) + 1; }); return m;
  }, []);

  const visiveis = filtro === 'Todas' ? QA_SCENARIOS : QA_SCENARIOS.filter(s => s.categoria === filtro);

  const handleDownload = () => {
    setDownloading(true);
    try { buildWorkbook(); } finally { setDownloading(false); }
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 mb-8">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <FileSpreadsheet className="w-7 h-7 text-[#832023]" />
              <h1 className="text-2xl font-bold text-slate-900">Plano de Testes — PMO Escritório de Projetos</h1>
            </div>
            <p className="text-sm text-slate-500 max-w-2xl">
              Gestão de Projetos · Perfis: Administrador e Usuário Comum · {QA_SCENARIOS.length} cenários cobrindo 9 categorias de teste.
            </p>
          </div>
          <div className="flex flex-col gap-2 sm:items-end">
            <Button onClick={handleDownload} disabled={downloading} className="bg-[#832023] hover:bg-[#6b181b]">
              <Download className="w-4 h-4 mr-2" />
              {downloading ? 'Gerando...' : 'Baixar Excel (.xlsx)'}
            </Button>
            <Button asChild variant="outline" size="sm">
              <Link to="/"><ArrowLeft className="w-3.5 h-3.5 mr-1.5" />Voltar ao sistema</Link>
            </Button>
          </div>
        </div>

        {/* Resumo */}
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3 mb-8">
          <Card className="p-4 col-span-2 md:col-span-2 lg:col-span-2">
            <div className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Total de Cenários</div>
            <div className="text-3xl font-bold text-[#832023] mt-1">{QA_SCENARIOS.length}</div>
          </Card>
          {['Alta', 'Média', 'Baixa'].map(p => (
            <Card key={p} className="p-4">
              <div className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Prioridade {p}</div>
              <div className="text-2xl font-bold mt-1">{priCounts[p] || 0}</div>
            </Card>
          ))}
          <Card className="p-4">
            <div className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Categorias</div>
            <div className="text-2xl font-bold mt-1">{CATEGORIAS.length}</div>
          </Card>
        </div>

        {/* Filtros */}
        <div className="flex flex-wrap gap-2 mb-5">
          <button
            onClick={() => setFiltro('Todas')}
            className={`px-3 py-1.5 rounded-full text-xs font-medium border transition ${filtro === 'Todas' ? 'bg-[#832023] text-white border-[#832023]' : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300'}`}
          >
            Todas ({QA_SCENARIOS.length})
          </button>
          {CATEGORIAS.map(c => (
            <button
              key={c}
              onClick={() => setFiltro(c)}
              className={`px-3 py-1.5 rounded-full text-xs font-medium border transition ${filtro === c ? 'bg-[#832023] text-white border-[#832023]' : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300'}`}
            >
              {c} ({catCounts[c] || 0})
            </button>
          ))}
        </div>

        {/* Tabela */}
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-100 text-slate-600">
                <tr>
                  <th className="px-3 py-2.5 text-left font-semibold whitespace-nowrap">ID</th>
                  <th className="px-3 py-2.5 text-left font-semibold whitespace-nowrap">Categoria</th>
                  <th className="px-3 py-2.5 text-left font-semibold min-w-[220px]">Cenário de Teste</th>
                  <th className="px-3 py-2.5 text-left font-semibold min-w-[180px]">Pré-condição</th>
                  <th className="px-3 py-2.5 text-left font-semibold min-w-[260px]">Passos</th>
                  <th className="px-3 py-2.5 text-left font-semibold min-w-[220px]">Resultado Esperado</th>
                  <th className="px-3 py-2.5 text-left font-semibold min-w-[220px]">Exemplo Prático</th>
                  <th className="px-3 py-2.5 text-center font-semibold whitespace-nowrap">Prioridade</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {visiveis.map(s => (
                  <tr key={s.id} className="hover:bg-slate-50 align-top">
                    <td className="px-3 py-2.5 font-mono text-xs font-semibold text-slate-700 whitespace-nowrap">{s.id}</td>
                    <td className="px-3 py-2.5"><Badge variant="outline" className={`font-normal ${catColor(s.categoria)}`}>{s.categoria}</Badge></td>
                    <td className="px-3 py-2.5 text-slate-800 font-medium">{s.cenario}</td>
                    <td className="px-3 py-2.5 text-slate-600">{s.pre}</td>
                    <td className="px-3 py-2.5 text-slate-600 whitespace-pre-line">{s.passos}</td>
                    <td className="px-3 py-2.5 text-slate-700">{s.esperado}</td>
                    <td className="px-3 py-2.5 text-slate-500 text-xs">{s.exemplo}</td>
                    <td className="px-3 py-2.5 text-center"><Badge variant="outline" className={`font-semibold ${priColor(s.prioridade)}`}>{s.prioridade}</Badge></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        {/* Automação recomendada */}
        <Card className="mt-8 p-6">
          <div className="flex items-center gap-2 mb-1">
            <Zap className="w-5 h-5 text-amber-500" />
            <h2 className="text-lg font-bold text-slate-900">Cenários recomendados para automação prioritária</h2>
          </div>
          <p className="text-sm text-slate-500 mb-4">Justificativa: fluxos críticos de segurança, de negócio e de regressão de alto impacto.</p>
          <div className="space-y-2.5">
            {QA_AUTOMACAO.map(a => (
              <div key={a.id} className="flex gap-3 items-start bg-amber-50/60 border border-amber-100 rounded-lg p-3">
                <ListChecks className="w-4 h-4 text-amber-600 mt-0.5 flex-shrink-0" />
                <div>
                  <span className="font-mono text-xs font-bold text-[#832023]">{a.id}</span>
                  <span className="text-sm text-slate-700 ml-2">{a.motivo}</span>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}