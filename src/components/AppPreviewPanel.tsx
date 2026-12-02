import React, { useState, useEffect } from 'react';
import {
  AppPreviewSpec,
  ChartData,
  GradioAppSpec,
  GradioComponentSpec,
  StreamlitAppSpec,
  TableData,
  UiElement,
} from '../utils/pythonRunner';
import {
  Sparkles,
  Play,
  RotateCcw,
  RefreshCw,
  AlertCircle,
  LayoutPanelLeft,
} from 'lucide-react';

interface AppPreviewPanelProps {
  uiApp: AppPreviewSpec;
  onStreamlitUpdate?: (
    nextWidgetValues: Record<string, any>,
    clickedButtonId?: string
  ) => void;
  onGradioInvoke?: (
    eventId: string,
    values: Record<string, any> | any[]
  ) => Promise<{ success: boolean; error?: string }>;
  isUpdating?: boolean;
}

function renderDataTable(columns: string[], rows: (string | number | boolean | null)[][]) {
  if (columns.length === 0) {
    return (
      <p className="text-xs text-slate-400 italic">[Tabel kosong]</p>
    );
  }
  return (
    <div className="border border-slate-200 rounded-xl overflow-x-auto bg-white">
      <table className="w-full text-left text-xs font-mono">
        <thead className="bg-slate-100 border-b border-slate-200 text-slate-700 font-bold">
          <tr>
            {columns.map((col, idx) => (
              <th key={idx} className="py-2 px-3 whitespace-nowrap">
                {col}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 text-slate-800">
          {rows.map((row, rIdx) => (
            <tr key={rIdx} className="hover:bg-slate-50">
              {columns.map((_, cIdx) => {
                const cell = row[cIdx];
                return (
                  <td key={cIdx} className="py-1.5 px-3 whitespace-nowrap">
                    {cell === null || cell === undefined
                      ? 'NaN'
                      : typeof cell === 'boolean'
                      ? cell
                        ? 'True'
                        : 'False'
                      : String(cell)}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function renderChart(chartType: 'bar' | 'line' = 'bar', chartData?: ChartData) {
  if (!chartData || !chartData.series.length || !chartData.labels.length) {
    return <p className="text-xs text-slate-400 italic">[Grafik kosong]</p>;
  }

  const firstSeries = chartData.series[0];
  const allValues = chartData.series.flatMap((s) => s.values);
  const maxVal = Math.max(1, ...allValues.map((v) => Math.abs(v)));
  const colors = ['#0061A4', '#059669', '#D97706', '#7C3AED'];

  if (chartType === 'line') {
    const width = 420;
    const height = 150;
    const padX = 24;
    const padY = 18;
    const count = chartData.labels.length;
    const stepX = count > 1 ? (width - padX * 2) / (count - 1) : 0;

    return (
      <div className="p-3 rounded-xl bg-white border border-slate-200 space-y-2">
        <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-36 overflow-visible">
          <line x1={padX} y1={height - padY} x2={width - padX} y2={height - padY} stroke="#E2E8F0" />
          {chartData.series.map((s, sIdx) => {
            const pts = s.values
              .map((val, idx) => {
                const x = count > 1 ? padX + idx * stepX : width / 2;
                const y = height - padY - (Math.max(0, val) / maxVal) * (height - padY * 2);
                return `${x},${y}`;
              })
              .join(' ');
            const color = colors[sIdx % colors.length];
            return (
              <g key={sIdx}>
                <polyline
                  fill="none"
                  stroke={color}
                  strokeWidth="2.5"
                  points={pts}
                />
                {s.values.map((val, idx) => {
                  const x = count > 1 ? padX + idx * stepX : width / 2;
                  const y = height - padY - (Math.max(0, val) / maxVal) * (height - padY * 2);
                  return (
                    <circle key={idx} cx={x} cy={y} r="3.5" fill={color}>
                      <title>{`${chartData.labels[idx]}: ${val}`}</title>
                    </circle>
                  );
                })}
              </g>
            );
          })}
        </svg>
        <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] text-slate-500 font-mono">
          <div className="flex flex-wrap gap-2">
            {chartData.labels.slice(0, 8).map((lbl, i) => (
              <span key={i}>{lbl}</span>
            ))}
          </div>
          <div className="flex flex-wrap gap-2">
            {chartData.series.map((s, i) => (
              <span key={i} className="inline-flex items-center gap-1 font-semibold">
                <span
                  className="w-2 h-2 rounded-full inline-block"
                  style={{ backgroundColor: colors[i % colors.length] }}
                />
                {s.name}
              </span>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-3 rounded-xl bg-white border border-slate-200 space-y-2.5">
      <div className="flex items-end gap-2 h-36 pt-3 border-b border-slate-200 overflow-x-auto">
        {chartData.labels.map((label, idx) => {
          const val = firstSeries.values[idx] ?? 0;
          const pct = Math.max(4, Math.round((Math.max(0, val) / maxVal) * 100));
          return (
            <div key={idx} className="flex-1 min-w-[34px] flex flex-col items-center justify-end h-full gap-1">
              <span className="text-[10px] font-mono text-slate-600">{val}</span>
              <div
                className="w-full max-w-[36px] rounded-t-md bg-[#0061A4] transition-all"
                style={{ height: `${pct}%` }}
                title={`${label}: ${val}`}
              />
            </div>
          );
        })}
      </div>
      <div className="flex gap-2 overflow-x-auto text-[10px] font-mono text-slate-600">
        {chartData.labels.map((label, idx) => (
          <div key={idx} className="flex-1 min-w-[34px] text-center truncate">
            {label}
          </div>
        ))}
      </div>
    </div>
  );
}

const StreamlitPreview: React.FC<{
  app: StreamlitAppSpec;
  onUpdate?: (nextValues: Record<string, any>, clickedButtonId?: string) => void;
  isUpdating?: boolean;
}> = ({ app, onUpdate, isUpdating }) => {
  const sidebarElements = app.elements.filter((el) => el.inSidebar);
  const mainElements = app.elements.filter((el) => !el.inSidebar);

  const updateWidget = (id: string, val: any) => {
    if (!onUpdate) return;
    onUpdate({
      ...app.widgetValues,
      [id]: val,
    });
  };

  const renderElement = (el: UiElement) => {
    switch (el.kind) {
      case 'title':
        return (
          <h2 key={el.id} className="text-xl font-extrabold text-slate-900 tracking-tight">
            {el.text}
          </h2>
        );
      case 'header':
        return (
          <h3 key={el.id} className="text-lg font-bold text-slate-800 pt-1">
            {el.text}
          </h3>
        );
      case 'subheader':
        return (
          <h4 key={el.id} className="text-sm font-bold text-slate-700">
            {el.text}
          </h4>
        );
      case 'text':
      case 'markdown':
        return (
          <p key={el.id} className="text-xs sm:text-sm text-slate-700 whitespace-pre-wrap leading-relaxed">
            {el.text}
          </p>
        );
      case 'code':
        return (
          <pre
            key={el.id}
            className="p-3 rounded-xl bg-slate-900 text-emerald-300 font-mono text-xs overflow-x-auto"
          >
            {el.text}
          </pre>
        );
      case 'divider':
        return <hr key={el.id} className="border-slate-200 my-1" />;
      case 'alert': {
        const variantStyles: Record<string, string> = {
          success: 'bg-emerald-50 border-emerald-300 text-emerald-900',
          info: 'bg-sky-50 border-sky-300 text-sky-900',
          warning: 'bg-amber-50 border-amber-300 text-amber-900',
          error: 'bg-red-50 border-red-300 text-red-900',
        };
        return (
          <div
            key={el.id}
            className={`p-3 rounded-xl border text-xs sm:text-sm font-medium ${
              variantStyles[el.variant || 'info']
            }`}
          >
            {el.text}
          </div>
        );
      }
      case 'metric':
        return (
          <div
            key={el.id}
            className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 inline-block min-w-[140px]"
          >
            <p className="text-[11px] font-semibold text-slate-500">{el.label}</p>
            <p className="text-xl font-extrabold text-slate-900 mt-0.5">
              {String(el.value ?? '')}
            </p>
            {el.delta && (
              <p className="text-[11px] font-bold text-emerald-700 mt-0.5">{el.delta}</p>
            )}
          </div>
        );
      case 'table':
        return (
          <div key={el.id}>
            {renderDataTable(el.columns || [], el.rows || [])}
          </div>
        );
      case 'json':
        return (
          <pre
            key={el.id}
            className="p-3 rounded-xl bg-slate-100 border border-slate-200 text-slate-800 font-mono text-xs overflow-x-auto"
          >
            {JSON.stringify(el.value, null, 2)}
          </pre>
        );
      case 'chart':
        return (
          <div key={el.id}>
            {renderChart(el.chartType || 'bar', el.chartData)}
          </div>
        );
      case 'text_input':
        return (
          <div key={el.id} className="space-y-1">
            <label className="block text-xs font-semibold text-slate-700">{el.label}</label>
            <input
              type="text"
              value={String(app.widgetValues[el.id] ?? el.value ?? '')}
              placeholder={el.text || ''}
              onChange={(e) => updateWidget(el.id, e.target.value)}
              className="w-full h-9 px-3 rounded-lg bg-white border border-slate-300 focus:border-[#0061A4] text-xs sm:text-sm text-slate-900 outline-none"
            />
          </div>
        );
      case 'text_area':
        return (
          <div key={el.id} className="space-y-1">
            <label className="block text-xs font-semibold text-slate-700">{el.label}</label>
            <textarea
              rows={3}
              value={String(app.widgetValues[el.id] ?? el.value ?? '')}
              placeholder={el.text || ''}
              onChange={(e) => updateWidget(el.id, e.target.value)}
              className="w-full p-2.5 rounded-lg bg-white border border-slate-300 focus:border-[#0061A4] text-xs sm:text-sm text-slate-900 outline-none"
            />
          </div>
        );
      case 'number_input':
        return (
          <div key={el.id} className="space-y-1">
            <label className="block text-xs font-semibold text-slate-700">{el.label}</label>
            <input
              type="number"
              min={el.min}
              max={el.max}
              step={el.step ?? 1}
              value={Number(app.widgetValues[el.id] ?? el.value ?? 0)}
              onChange={(e) => updateWidget(el.id, Number(e.target.value))}
              className="w-full h-9 px-3 rounded-lg bg-white border border-slate-300 focus:border-[#0061A4] text-xs sm:text-sm text-slate-900 font-mono outline-none"
            />
          </div>
        );
      case 'slider': {
        const curVal = Number(app.widgetValues[el.id] ?? el.value ?? el.min ?? 0);
        return (
          <div key={el.id} className="space-y-1">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
              <span>{el.label}</span>
              <span className="font-mono text-[#0061A4] font-bold">{curVal}</span>
            </div>
            <input
              type="range"
              min={el.min ?? 0}
              max={el.max ?? 100}
              step={el.step ?? 1}
              value={curVal}
              onChange={(e) => updateWidget(el.id, Number(e.target.value))}
              className="w-full accent-[#0061A4] cursor-pointer"
            />
          </div>
        );
      }
      case 'selectbox':
        return (
          <div key={el.id} className="space-y-1">
            <label className="block text-xs font-semibold text-slate-700">{el.label}</label>
            <select
              value={String(app.widgetValues[el.id] ?? el.value ?? '')}
              onChange={(e) => updateWidget(el.id, e.target.value)}
              className="w-full h-9 px-3 rounded-lg bg-white border border-slate-300 focus:border-[#0061A4] text-xs sm:text-sm text-slate-900 outline-none"
            >
              {(el.options || []).map((opt, idx) => (
                <option key={idx} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>
        );
      case 'multiselect': {
        const selectedArr: string[] = Array.isArray(app.widgetValues[el.id] ?? el.value)
          ? (app.widgetValues[el.id] ?? el.value)
          : [];
        return (
          <div key={el.id} className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-700">{el.label}</label>
            <div className="flex flex-wrap gap-1.5">
              {(el.options || []).map((opt, idx) => {
                const checked = selectedArr.includes(opt);
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      const next = checked
                        ? selectedArr.filter((x) => x !== opt)
                        : [...selectedArr, opt];
                      updateWidget(el.id, next);
                    }}
                    className={`px-2.5 py-1 rounded-full text-xs font-semibold border cursor-pointer ${
                      checked
                        ? 'bg-[#0061A4] text-white border-[#0061A4]'
                        : 'bg-white text-slate-700 border-slate-300'
                    }`}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>
          </div>
        );
      }
      case 'radio': {
        const curRadio = String(app.widgetValues[el.id] ?? el.value ?? '');
        return (
          <div key={el.id} className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-700">{el.label}</label>
            <div className="flex flex-wrap gap-3">
              {(el.options || []).map((opt, idx) => (
                <label key={idx} className="inline-flex items-center gap-1.5 text-xs text-slate-800 cursor-pointer">
                  <input
                    type="radio"
                    name={el.id}
                    checked={curRadio === opt}
                    onChange={() => updateWidget(el.id, opt)}
                    className="accent-[#0061A4]"
                  />
                  <span>{opt}</span>
                </label>
              ))}
            </div>
          </div>
        );
      }
      case 'checkbox': {
        const checked = Boolean(app.widgetValues[el.id] ?? el.value);
        return (
          <label key={el.id} className="flex items-center gap-2 text-xs sm:text-sm font-medium text-slate-800 cursor-pointer">
            <input
              type="checkbox"
              checked={checked}
              onChange={(e) => updateWidget(el.id, e.target.checked)}
              className="w-4 h-4 rounded accent-[#0061A4]"
            />
            <span>{el.label}</span>
          </label>
        );
      }
      case 'button':
        return (
          <button
            key={el.id}
            type="button"
            disabled={!onUpdate || isUpdating}
            onClick={() => onUpdate?.(app.widgetValues, el.id)}
            className="px-4 py-2 rounded-lg bg-[#FF4B4B] hover:bg-[#E03E3E] text-white text-xs sm:text-sm font-bold shadow-xs transition-all active:scale-95 cursor-pointer disabled:opacity-50"
          >
            {el.label}
          </button>
        );
      default:
        return null;
    }
  };

  return (
    <div className="rounded-2xl overflow-hidden border border-slate-300 bg-[#F8FAFD] text-slate-900 shadow-sm">
      <div className="px-4 py-2.5 bg-white border-b border-slate-200 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="px-2 py-0.5 rounded-full bg-red-100 text-red-700 text-[10px] font-extrabold uppercase tracking-wider">
            Streamlit Interactive Preview
          </span>
          {isUpdating && (
            <span className="text-[11px] text-slate-500 flex items-center gap-1">
              <RefreshCw className="w-3 h-3 animate-spin" />
              Memperbarui...
            </span>
          )}
        </div>
        <span className="text-[10px] font-mono text-slate-400">
          {app.elements.length} komponen
        </span>
      </div>

      <div className={`grid ${sidebarElements.length > 0 ? 'grid-cols-1 md:grid-cols-3' : 'grid-cols-1'}`}>
        {sidebarElements.length > 0 && (
          <div className="p-4 bg-slate-100 border-b md:border-b-0 md:border-r border-slate-200 space-y-3">
            <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-500 uppercase">
              <LayoutPanelLeft className="w-3.5 h-3.5" />
              <span>Sidebar</span>
            </div>
            {sidebarElements.map(renderElement)}
          </div>
        )}

        <div className={`p-4 sm:p-5 space-y-3 ${sidebarElements.length > 0 ? 'md:col-span-2' : ''}`}>
          {mainElements.map(renderElement)}
        </div>
      </div>
    </div>
  );
};

function renderOutputValue(comp: GradioComponentSpec, val: any) {
  if (val && typeof val === 'object' && val.__type === 'table') {
    const tbl = val as TableData;
    return renderDataTable(tbl.columns || [], tbl.rows || []);
  }
  if (comp.kind === 'dataframe' && val && typeof val === 'object') {
    return renderDataTable(val.columns || [], val.rows || []);
  }
  if (comp.kind === 'json' || (val && typeof val === 'object')) {
    return (
      <pre className="p-2.5 rounded-lg bg-slate-100 border border-slate-200 text-xs font-mono text-slate-800 overflow-x-auto">
        {JSON.stringify(val, null, 2)}
      </pre>
    );
  }
  if (comp.kind === 'markdown') {
    return (
      <p className="text-xs sm:text-sm text-slate-800 whitespace-pre-wrap">
        {val === null || val === undefined ? '' : String(val)}
      </p>
    );
  }
  return (
    <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 text-xs sm:text-sm font-mono text-slate-900 min-h-[38px] whitespace-pre-wrap">
      {val === null || val === undefined ? '' : String(val)}
    </div>
  );
}

const GradioPreview: React.FC<{
  app: GradioAppSpec;
  onInvoke?: (
    eventId: string,
    values: Record<string, any> | any[]
  ) => Promise<{ success: boolean; error?: string }>;
}> = ({ app, onInvoke }) => {
  const [valuesMap, setValuesMap] = useState<Record<string, any>>(() => {
    const init: Record<string, any> = {};
    app.inputs.forEach((c) => {
      init[c.id] = c.value ?? (c.kind === 'number' || c.kind === 'slider' ? 0 : c.kind === 'checkbox' ? false : '');
    });
    (app.blocksElements || []).forEach((c) => {
      init[c.id] = c.value ?? (c.kind === 'number' || c.kind === 'slider' ? 0 : c.kind === 'checkbox' ? false : '');
    });
    return init;
  });

  const [isInvoking, setIsInvoking] = useState(false);
  const [invokeError, setInvokeError] = useState<string | null>(null);

  useEffect(() => {
    const init: Record<string, any> = {};
    app.inputs.forEach((c) => {
      init[c.id] = c.value ?? (c.kind === 'number' || c.kind === 'slider' ? 0 : c.kind === 'checkbox' ? false : '');
    });
    (app.blocksElements || []).forEach((c) => {
      init[c.id] = c.value ?? (c.kind === 'number' || c.kind === 'slider' ? 0 : c.kind === 'checkbox' ? false : '');
    });
    setValuesMap(init);
    setInvokeError(null);
  }, [app.title, app.mode, app.inputs.length, app.blocksElements?.length]);

  const setCompVal = (id: string, val: any) => {
    setValuesMap((prev) => ({ ...prev, [id]: val }));
  };

  const handleInterfaceSubmit = async () => {
    if (!onInvoke) return;
    setIsInvoking(true);
    setInvokeError(null);
    try {
      const args = app.inputs.map((c) => valuesMap[c.id]);
      const res = await onInvoke('interface_submit', args);
      if (!res.success && res.error) setInvokeError(res.error);
    } finally {
      setIsInvoking(false);
    }
  };

  const handleInterfaceClear = () => {
    const cleared: Record<string, any> = {};
    app.inputs.forEach((c) => {
      cleared[c.id] = c.value ?? (c.kind === 'number' || c.kind === 'slider' ? 0 : c.kind === 'checkbox' ? false : '');
    });
    setValuesMap(cleared);
    setInvokeError(null);
  };

  const handleBlocksButton = async (eventId?: string) => {
    if (!onInvoke || !eventId) return;
    setIsInvoking(true);
    setInvokeError(null);
    try {
      const res = await onInvoke(eventId, valuesMap);
      if (!res.success && res.error) setInvokeError(res.error);
    } finally {
      setIsInvoking(false);
    }
  };

  const renderInputComp = (comp: GradioComponentSpec) => {
    const cur = valuesMap[comp.id];
    switch (comp.kind) {
      case 'textbox':
        return (
          <div key={comp.id} className="space-y-1">
            <label className="block text-xs font-semibold text-slate-700">{comp.label}</label>
            <input
              type="text"
              value={String(cur ?? '')}
              placeholder={comp.placeholder || ''}
              onChange={(e) => setCompVal(comp.id, e.target.value)}
              className="w-full h-9 px-3 rounded-lg bg-white border border-slate-300 focus:border-orange-500 text-xs sm:text-sm text-slate-900 outline-none"
            />
          </div>
        );
      case 'number':
        return (
          <div key={comp.id} className="space-y-1">
            <label className="block text-xs font-semibold text-slate-700">{comp.label}</label>
            <input
              type="number"
              min={comp.min}
              max={comp.max}
              step={comp.step ?? 1}
              value={Number(cur ?? 0)}
              onChange={(e) => setCompVal(comp.id, Number(e.target.value))}
              className="w-full h-9 px-3 rounded-lg bg-white border border-slate-300 focus:border-orange-500 text-xs sm:text-sm font-mono text-slate-900 outline-none"
            />
          </div>
        );
      case 'slider':
        return (
          <div key={comp.id} className="space-y-1">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
              <span>{comp.label}</span>
              <span className="font-mono text-orange-600 font-bold">{Number(cur ?? 0)}</span>
            </div>
            <input
              type="range"
              min={comp.min ?? 0}
              max={comp.max ?? 100}
              step={comp.step ?? 1}
              value={Number(cur ?? 0)}
              onChange={(e) => setCompVal(comp.id, Number(e.target.value))}
              className="w-full accent-orange-500 cursor-pointer"
            />
          </div>
        );
      case 'dropdown':
        return (
          <div key={comp.id} className="space-y-1">
            <label className="block text-xs font-semibold text-slate-700">{comp.label}</label>
            <select
              value={String(cur ?? '')}
              onChange={(e) => setCompVal(comp.id, e.target.value)}
              className="w-full h-9 px-3 rounded-lg bg-white border border-slate-300 focus:border-orange-500 text-xs sm:text-sm text-slate-900 outline-none"
            >
              {(comp.options || []).map((opt, i) => (
                <option key={i} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>
        );
      case 'radio':
        return (
          <div key={comp.id} className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-700">{comp.label}</label>
            <div className="flex flex-wrap gap-3">
              {(comp.options || []).map((opt, i) => (
                <label key={i} className="inline-flex items-center gap-1.5 text-xs text-slate-800 cursor-pointer">
                  <input
                    type="radio"
                    name={comp.id}
                    checked={String(cur ?? '') === opt}
                    onChange={() => setCompVal(comp.id, opt)}
                    className="accent-orange-500"
                  />
                  <span>{opt}</span>
                </label>
              ))}
            </div>
          </div>
        );
      case 'checkbox':
        return (
          <label key={comp.id} className="flex items-center gap-2 text-xs sm:text-sm font-medium text-slate-800 cursor-pointer">
            <input
              type="checkbox"
              checked={Boolean(cur)}
              onChange={(e) => setCompVal(comp.id, e.target.checked)}
              className="w-4 h-4 rounded accent-orange-500"
            />
            <span>{comp.label}</span>
          </label>
        );
      case 'markdown':
        return (
          <p key={comp.id} className="text-xs sm:text-sm text-slate-700 whitespace-pre-wrap">
            {String(comp.value ?? '')}
          </p>
        );
      case 'dataframe':
      case 'json':
        return (
          <div key={comp.id} className="space-y-1">
            <label className="block text-xs font-semibold text-slate-700">{comp.label}</label>
            {renderOutputValue(comp, app.outputValues?.[comp.id] ?? comp.value)}
          </div>
        );
      case 'button':
        return (
          <button
            key={comp.id}
            type="button"
            disabled={!onInvoke || isInvoking}
            onClick={() => handleBlocksButton(comp.clickEventId)}
            className="px-4 py-2 rounded-lg bg-orange-500 hover:bg-orange-600 text-white text-xs sm:text-sm font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            <span>{comp.label}</span>
          </button>
        );
      default:
        return null;
    }
  };

  return (
    <div className="rounded-2xl overflow-hidden border border-orange-200 bg-[#FFFBF7] text-slate-900 shadow-sm">
      <div className="px-4 py-2.5 bg-white border-b border-orange-200 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="px-2.5 py-0.5 rounded-full bg-orange-100 text-orange-800 text-[10px] font-extrabold uppercase tracking-wider inline-flex items-center gap-1">
            <Sparkles className="w-3 h-3" />
            Gradio Interactive Preview
          </span>
          {isInvoking && (
            <span className="text-[11px] text-orange-700 flex items-center gap-1">
              <RefreshCw className="w-3 h-3 animate-spin" />
              Memproses...
            </span>
          )}
        </div>
        <span className="text-[10px] font-mono text-slate-400">
          {app.mode === 'interface' ? 'gr.Interface' : 'gr.Blocks'}
        </span>
      </div>

      <div className="p-4 sm:p-5 space-y-4">
        {(app.title || app.description) && (
          <div>
            {app.title && (
              <h3 className="text-base sm:text-lg font-extrabold text-slate-900">
                {app.title}
              </h3>
            )}
            {app.description && (
              <p className="text-xs text-slate-600 mt-0.5">{app.description}</p>
            )}
          </div>
        )}

        {invokeError && (
          <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-800 text-xs flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-600" />
            <pre className="font-mono whitespace-pre-wrap">{invokeError}</pre>
          </div>
        )}

        {app.mode === 'interface' ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Inputs */}
            <div className="p-3.5 rounded-xl bg-white border border-slate-200 space-y-3">
              <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                Input
              </p>
              {app.inputs.map(renderInputComp)}
              <div className="flex items-center gap-2 pt-2">
                <button
                  type="button"
                  onClick={handleInterfaceClear}
                  className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold flex items-center gap-1 cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  Clear
                </button>
                <button
                  type="button"
                  disabled={!onInvoke || isInvoking}
                  onClick={handleInterfaceSubmit}
                  className="flex-1 px-4 py-1.5 rounded-lg bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>{isInvoking ? 'Menjalankan...' : 'Submit (Jalankan)'}</span>
                </button>
              </div>
            </div>

            {/* Outputs */}
            <div className="p-3.5 rounded-xl bg-white border border-slate-200 space-y-3">
              <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                Output
              </p>
              {app.outputs.map((outComp) => {
                const outVal = app.outputValues?.[outComp.id];
                return (
                  <div key={outComp.id} className="space-y-1">
                    <label className="block text-xs font-semibold text-slate-700">
                      {outComp.label}
                    </label>
                    {renderOutputValue(outComp, outVal)}
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            {(app.blocksElements || []).map((el) => {
              const outVal = app.outputValues?.[el.id];
              if (outVal !== undefined && el.kind !== 'button' && el.kind !== 'markdown') {
                return (
                  <div key={el.id} className="space-y-1">
                    <label className="block text-xs font-semibold text-slate-700">
                      {el.label}
                    </label>
                    {renderOutputValue(el, outVal)}
                  </div>
                );
              }
              return renderInputComp(el);
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export const AppPreviewPanel: React.FC<AppPreviewPanelProps> = ({
  uiApp,
  onStreamlitUpdate,
  onGradioInvoke,
  isUpdating,
}) => {
  if (uiApp.type === 'streamlit') {
    return (
      <StreamlitPreview
        app={uiApp}
        onUpdate={onStreamlitUpdate}
        isUpdating={isUpdating}
      />
    );
  }
  return <GradioPreview app={uiApp} onInvoke={onGradioInvoke} />;
};
