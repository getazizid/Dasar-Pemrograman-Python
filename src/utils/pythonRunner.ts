/**
 * Genuine CPython 3.12 WebAssembly execution engine powered by Pyodide v0.27.5
 * inside an isolated Web Worker with:
 * - Full Python 3.12 standard library & syntax support
 * - Automatic Pyodide package loading for pandas, numpy, matplotlib, scipy, sympy, etc.
 * - Interactive in-browser Streamlit & Gradio runtime + UI preview spec generation
 * - Authentic Programiz-style interactive stdin/input() handling
 * - Infinite-loop protection via configurable timeout & instant worker termination
 */

export type PythonEngineStatus = 'idle' | 'loading' | 'ready' | 'error';

export interface TableData {
  __type?: 'table';
  columns: string[];
  rows: (string | number | boolean | null)[][];
}

export interface ChartData {
  labels: string[];
  series: { name: string; values: number[] }[];
}

export interface UiElement {
  id: string;
  kind:
    | 'title'
    | 'header'
    | 'subheader'
    | 'text'
    | 'markdown'
    | 'code'
    | 'alert'
    | 'metric'
    | 'divider'
    | 'table'
    | 'json'
    | 'chart'
    | 'text_input'
    | 'text_area'
    | 'number_input'
    | 'slider'
    | 'selectbox'
    | 'multiselect'
    | 'radio'
    | 'checkbox'
    | 'button';
  label?: string;
  value?: any;
  text?: string;
  variant?: 'success' | 'info' | 'warning' | 'error';
  delta?: string;
  min?: number;
  max?: number;
  step?: number;
  options?: string[];
  columns?: string[];
  rows?: (string | number | boolean | null)[][];
  chartType?: 'bar' | 'line';
  chartData?: ChartData;
  language?: string;
  inSidebar?: boolean;
}

export interface StreamlitAppSpec {
  type: 'streamlit';
  elements: UiElement[];
  widgetValues: Record<string, any>;
}

export interface GradioComponentSpec {
  id: string;
  kind:
    | 'textbox'
    | 'number'
    | 'slider'
    | 'dropdown'
    | 'checkbox'
    | 'radio'
    | 'markdown'
    | 'dataframe'
    | 'json'
    | 'button';
  label: string;
  value?: any;
  placeholder?: string;
  min?: number;
  max?: number;
  step?: number;
  options?: string[];
  clickEventId?: string;
}

export interface GradioAppSpec {
  type: 'gradio';
  mode: 'interface' | 'blocks';
  title: string;
  description: string;
  inputs: GradioComponentSpec[];
  outputs: GradioComponentSpec[];
  blocksElements?: GradioComponentSpec[];
  outputValues?: Record<string, any>;
}

export type AppPreviewSpec = StreamlitAppSpec | GradioAppSpec;

export interface ExecutionResult {
  success: boolean;
  output: string[];
  rawOutput: string;
  error?: string;
  executionTimeMs: number;
  needsInput?: boolean;
  inputPrompt?: string;
  uiApp?: AppPreviewSpec | null;
}

export interface RunPythonOptions {
  stdinLines?: string[];
  interactive?: boolean;
  timeoutMs?: number;
  widgetValues?: Record<string, any>;
  clickedButtonId?: string | null;
  resetSessionState?: boolean;
}

export interface GradioInvokeResult {
  success: boolean;
  outputs?: Record<string, any>;
  error?: string;
  executionTimeMs: number;
}

const PYODIDE_BASE_URL = 'https://cdn.jsdelivr.net/pyodide/v0.27.5/full/';

const PACKAGE_IMPORT_MAP: Record<string, string> = {
  pandas: 'pandas',
  numpy: 'numpy',
  matplotlib: 'matplotlib',
  scipy: 'scipy',
  sympy: 'sympy',
  sklearn: 'scikit-learn',
  PIL: 'pillow',
};

export function detectRequiredPackages(code: string): string[] {
  const needed = new Set<string>();
  const lines = code.split('\n');
  for (const raw of lines) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const importMatch = line.match(/^import\s+(.+)$/);
    if (importMatch) {
      const parts = importMatch[1].split(',');
      for (const part of parts) {
        const mod = part.trim().split(/\s+as\s+/)[0].split('.')[0].trim();
        if (PACKAGE_IMPORT_MAP[mod]) needed.add(PACKAGE_IMPORT_MAP[mod]);
      }
      continue;
    }
    const fromMatch = line.match(/^from\s+([a-zA-Z_]\w*)(?:\.[\w.]+)?\s+import\s+/);
    if (fromMatch) {
      const mod = fromMatch[1];
      if (PACKAGE_IMPORT_MAP[mod]) needed.add(PACKAGE_IMPORT_MAP[mod]);
    }
  }
  return Array.from(needed);
}

const PYTHON_BOOTSTRAP_SCRIPT = `
import sys
import io
import json
import math
import types
import builtins
import traceback

class _PySmanabaNeedInput(Exception):
    pass

def _is_pandas_df(obj):
    t = type(obj)
    return t.__name__ == "DataFrame" and "pandas" in getattr(t, "__module__", "")

def _is_pandas_series(obj):
    t = type(obj)
    return t.__name__ == "Series" and "pandas" in getattr(t, "__module__", "")

def _safe_scalar(v):
    if v is None:
        return None
    if isinstance(v, bool):
        return v
    if isinstance(v, int):
        return v
    if isinstance(v, float):
        if math.isnan(v) or math.isinf(v):
            return None
        return v
    if isinstance(v, str):
        return v
    # numpy / pandas scalar conversion
    if hasattr(v, "item") and callable(getattr(v, "item")):
        try:
            return _safe_scalar(v.item())
        except Exception:
            pass
    return str(v)

def _df_to_table(data):
    if _is_pandas_df(data):
        cols = [str(c) for c in data.columns.tolist()]
        rows = [[_safe_scalar(cell) for cell in row] for row in data.values.tolist()]
        return {"columns": cols, "rows": rows}
    if _is_pandas_series(data):
        name = str(data.name) if data.name is not None else "value"
        cols = ["index", name]
        rows = [[_safe_scalar(idx), _safe_scalar(val)] for idx, val in zip(data.index.tolist(), data.values.tolist())]
        return {"columns": cols, "rows": rows}
    if isinstance(data, dict):
        keys = [str(k) for k in data.keys()]
        if not keys:
            return {"columns": [], "rows": []}
        first_val = next(iter(data.values()))
        if isinstance(first_val, (list, tuple)):
            max_len = max((len(v) if isinstance(v, (list, tuple)) else 1 for v in data.values()), default=0)
            rows = []
            for i in range(max_len):
                row = []
                for k in data.keys():
                    col_vals = data[k]
                    if isinstance(col_vals, (list, tuple)):
                        row.append(_safe_scalar(col_vals[i]) if i < len(col_vals) else None)
                    else:
                        row.append(_safe_scalar(col_vals))
                rows.append(row)
            return {"columns": keys, "rows": rows}
        return {"columns": ["Key", "Value"], "rows": [[str(k), _safe_scalar(v)] for k, v in data.items()]}
    if isinstance(data, (list, tuple)):
        if len(data) == 0:
            return {"columns": [], "rows": []}
        if isinstance(data[0], dict):
            cols = []
            for item in data:
                if isinstance(item, dict):
                    for k in item.keys():
                        sk = str(k)
                        if sk not in cols:
                            cols.append(sk)
            rows = [[_safe_scalar(item.get(c)) if isinstance(item, dict) else None for c in cols] for item in data]
            return {"columns": cols, "rows": rows}
        if isinstance(data[0], (list, tuple)):
            max_cols = max((len(r) for r in data if isinstance(r, (list, tuple))), default=0)
            cols = [f"Col {i}" for i in range(max_cols)]
            rows = [[_safe_scalar(c) for c in (r if isinstance(r, (list, tuple)) else [r])] for r in data]
            return {"columns": cols, "rows": rows}
        return {"columns": ["Index", "Value"], "rows": [[i, _safe_scalar(v)] for i, v in enumerate(data)]}
    return {"columns": ["Value"], "rows": [[_safe_scalar(data)]]}

def _extract_chart_data(data):
    def _num(v):
        s = _safe_scalar(v)
        if isinstance(s, (int, float)) and not isinstance(s, bool):
            return float(s)
        try:
            return float(s)
        except Exception:
            return 0.0

    if _is_pandas_df(data):
        labels = [str(idx) for idx in data.index.tolist()]
        series = []
        for col in data.columns.tolist():
            vals = [_num(v) for v in data[col].tolist()]
            series.append({"name": str(col), "values": vals})
        return {"labels": labels, "series": series}
    if _is_pandas_series(data):
        labels = [str(idx) for idx in data.index.tolist()]
        name = str(data.name) if data.name is not None else "value"
        return {"labels": labels, "series": [{"name": name, "values": [_num(v) for v in data.tolist()]}]}
    if isinstance(data, dict):
        vals = list(data.values())
        if vals and isinstance(vals[0], (list, tuple)):
            max_len = max((len(v) for v in vals if isinstance(v, (list, tuple))), default=0)
            labels = [str(i) for i in range(max_len)]
            series = [
                {"name": str(k), "values": [_num(v[i]) if i < len(v) else 0.0 for i in range(max_len)]}
                for k, v in data.items()
                if isinstance(v, (list, tuple))
            ]
            return {"labels": labels, "series": series}
        labels = [str(k) for k in data.keys()]
        return {"labels": labels, "series": [{"name": "Nilai", "values": [_num(v) for v in data.values()]}]}
    if isinstance(data, (list, tuple)):
        labels = [str(i) for i in range(len(data))]
        return {"labels": labels, "series": [{"name": "Nilai", "values": [_num(v) for v in data]}]}
    return {"labels": [], "series": []}

def _to_json_safe(obj):
    if _is_pandas_df(obj) or _is_pandas_series(obj):
        tbl = _df_to_table(obj)
        return {"__type": "table", "columns": tbl["columns"], "rows": tbl["rows"]}
    if obj is None or isinstance(obj, (bool, int, str)):
        return obj
    if isinstance(obj, float):
        if math.isnan(obj) or math.isinf(obj):
            return None
        return obj
    if isinstance(obj, dict):
        return {str(k): _to_json_safe(v) for k, v in obj.items()}
    if isinstance(obj, (list, tuple, set)):
        return [_to_json_safe(v) for v in obj]
    if hasattr(obj, "tolist") and callable(getattr(obj, "tolist")):
        try:
            return _to_json_safe(obj.tolist())
        except Exception:
            pass
    if hasattr(obj, "item") and callable(getattr(obj, "item")):
        try:
            return _safe_scalar(obj.item())
        except Exception:
            pass
    return str(obj)

# ==========================================================
# STREAMLIT IN-BROWSER RUNTIME
# ==========================================================
class _SessionStateDict(dict):
    def __getattr__(self, name):
        if name in self:
            return self[name]
        raise AttributeError(f"st.session_state has no attribute '{name}'")
    def __setattr__(self, name, value):
        self[name] = value
    def __delattr__(self, name):
        if name in self:
            del self[name]
        else:
            raise AttributeError(name)

_ST_SESSION_STATE = _SessionStateDict()
_ST_RUNTIME = {
    "elements": [],
    "widget_values": {},
    "clicked_button_id": None,
    "widget_counter": 0,
    "in_sidebar": False,
    "active": False,
}

class _StSidebarProxy:
    def __enter__(self):
        self._prev = _ST_RUNTIME["in_sidebar"]
        _ST_RUNTIME["in_sidebar"] = True
        return self
    def __exit__(self, *args):
        _ST_RUNTIME["in_sidebar"] = self._prev
    def __getattr__(self, name):
        target = getattr(_st_module, name)
        if callable(target):
            def _wrapped(*args, **kwargs):
                prev = _ST_RUNTIME["in_sidebar"]
                _ST_RUNTIME["in_sidebar"] = True
                try:
                    return target(*args, **kwargs)
                finally:
                    _ST_RUNTIME["in_sidebar"] = prev
            return _wrapped
        return target

class _StContainerProxy:
    def __enter__(self):
        return self
    def __exit__(self, *args):
        return False
    def __getattr__(self, name):
        return getattr(_st_module, name)

def _st_next_id(prefix="el"):
    _ST_RUNTIME["widget_counter"] += 1
    return f"{prefix}_{_ST_RUNTIME['widget_counter']}"

def _st_emit(kind, **props):
    _ST_RUNTIME["active"] = True
    el = {"id": props.pop("id", _st_next_id(kind)), "kind": kind, "inSidebar": bool(_ST_RUNTIME["in_sidebar"])}
    el.update(props)
    _ST_RUNTIME["elements"].append(el)
    return el["id"]

def _st_widget_id(kind, label, key=None):
    _ST_RUNTIME["widget_counter"] += 1
    if key is not None:
        return f"key_{key}"
    return f"w_{_ST_RUNTIME['widget_counter']}_{kind}_{label}"

def _st_set_page_config(**kwargs):
    _ST_RUNTIME["active"] = True

def _st_title(body, **kwargs):
    _st_emit("title", text=str(body))

def _st_header(body, **kwargs):
    _st_emit("header", text=str(body))

def _st_subheader(body, **kwargs):
    _st_emit("subheader", text=str(body))

def _st_text(body, **kwargs):
    _st_emit("text", text=str(body))

def _st_caption(body, **kwargs):
    _st_emit("text", text=str(body))

def _st_markdown(body, **kwargs):
    _st_emit("markdown", text=str(body))

def _st_code(body, language="python", **kwargs):
    _st_emit("code", text=str(body), language=str(language or "python"))

def _st_divider():
    _st_emit("divider")

def _st_success(body, **kwargs):
    _st_emit("alert", text=str(body), variant="success")

def _st_info(body, **kwargs):
    _st_emit("alert", text=str(body), variant="info")

def _st_warning(body, **kwargs):
    _st_emit("alert", text=str(body), variant="warning")

def _st_error(body, **kwargs):
    _st_emit("alert", text=str(body), variant="error")

def _st_toast(body, **kwargs):
    _st_emit("alert", text=str(body), variant="info")

def _st_balloons():
    _st_emit("alert", text="🎈 Selamat! (st.balloons)", variant="success")

def _st_snow():
    _st_emit("alert", text="❄️ Efek salju aktif (st.snow)", variant="info")

def _st_metric(label, value, delta=None, **kwargs):
    _st_emit("metric", label=str(label), value=_safe_scalar(value), delta=None if delta is None else str(delta))

def _st_dataframe(data, **kwargs):
    tbl = _df_to_table(data)
    _st_emit("table", columns=tbl["columns"], rows=tbl["rows"])

def _st_table(data):
    tbl = _df_to_table(data)
    _st_emit("table", columns=tbl["columns"], rows=tbl["rows"])

def _st_json(body):
    _st_emit("json", value=_to_json_safe(body))

def _st_bar_chart(data, **kwargs):
    _st_emit("chart", chartType="bar", chartData=_extract_chart_data(data))

def _st_line_chart(data, **kwargs):
    _st_emit("chart", chartType="line", chartData=_extract_chart_data(data))

def _st_write(*args, **kwargs):
    _ST_RUNTIME["active"] = True
    if len(args) == 1:
        arg = args[0]
        if _is_pandas_df(arg) or _is_pandas_series(arg):
            _st_dataframe(arg)
            return
        if isinstance(arg, (dict, list)):
            _st_json(arg)
            return
        _st_markdown(str(arg))
        return
    text_parts = []
    for a in args:
        if _is_pandas_df(a) or _is_pandas_series(a):
            if text_parts:
                _st_markdown(" ".join(text_parts))
                text_parts = []
            _st_dataframe(a)
        else:
            text_parts.append(str(a))
    if text_parts:
        _st_markdown(" ".join(text_parts))

def _st_text_input(label, value="", key=None, placeholder=None, **kwargs):
    wid = _st_widget_id("text_input", label, key)
    val = str(_ST_RUNTIME["widget_values"].get(wid, value if value is not None else ""))
    _ST_RUNTIME["widget_values"][wid] = val
    _st_emit("text_input", id=wid, label=str(label), value=val, text="" if placeholder is None else str(placeholder))
    return val

def _st_text_area(label, value="", key=None, placeholder=None, **kwargs):
    wid = _st_widget_id("text_area", label, key)
    val = str(_ST_RUNTIME["widget_values"].get(wid, value if value is not None else ""))
    _ST_RUNTIME["widget_values"][wid] = val
    _st_emit("text_area", id=wid, label=str(label), value=val, text="" if placeholder is None else str(placeholder))
    return val

def _st_number_input(label, min_value=None, max_value=None, value=0, step=1, key=None, **kwargs):
    wid = _st_widget_id("number_input", label, key)
    default_val = min_value if (value is None and min_value is not None) else (0 if value is None else value)
    raw = _ST_RUNTIME["widget_values"].get(wid, default_val)
    is_float = any(isinstance(x, float) for x in (min_value, max_value, value, step) if x is not None)
    try:
        val = float(raw) if is_float else int(float(raw))
    except Exception:
        val = default_val
    _ST_RUNTIME["widget_values"][wid] = val
    _st_emit("number_input", id=wid, label=str(label), value=val, min=min_value, max=max_value, step=step)
    return val

def _st_slider(label, min_value=0, max_value=100, value=None, step=1, key=None, **kwargs):
    wid = _st_widget_id("slider", label, key)
    default_val = min_value if value is None else value
    raw = _ST_RUNTIME["widget_values"].get(wid, default_val)
    is_float = any(isinstance(x, float) for x in (min_value, max_value, value, step) if x is not None)
    try:
        val = float(raw) if is_float else int(float(raw))
    except Exception:
        val = default_val
    _ST_RUNTIME["widget_values"][wid] = val
    _st_emit("slider", id=wid, label=str(label), value=val, min=min_value, max=max_value, step=step)
    return val

def _st_selectbox(label, options=(), index=0, key=None, **kwargs):
    opts = [str(o) for o in list(options)]
    wid = _st_widget_id("selectbox", label, key)
    default_val = opts[index] if 0 <= index < len(opts) else (opts[0] if opts else "")
    val = str(_ST_RUNTIME["widget_values"].get(wid, default_val))
    if opts and val not in opts:
        val = default_val
    _ST_RUNTIME["widget_values"][wid] = val
    _st_emit("selectbox", id=wid, label=str(label), value=val, options=opts)
    return val

def _st_multiselect(label, options=(), default=None, key=None, **kwargs):
    opts = [str(o) for o in list(options)]
    wid = _st_widget_id("multiselect", label, key)
    default_list = [str(x) for x in list(default)] if default is not None else []
    raw = _ST_RUNTIME["widget_values"].get(wid, default_list)
    val = [str(x) for x in raw if str(x) in opts] if isinstance(raw, list) else default_list
    _ST_RUNTIME["widget_values"][wid] = val
    _st_emit("multiselect", id=wid, label=str(label), value=val, options=opts)
    return val

def _st_radio(label, options=(), index=0, key=None, **kwargs):
    opts = [str(o) for o in list(options)]
    wid = _st_widget_id("radio", label, key)
    default_val = opts[index] if 0 <= index < len(opts) else (opts[0] if opts else "")
    val = str(_ST_RUNTIME["widget_values"].get(wid, default_val))
    if opts and val not in opts:
        val = default_val
    _ST_RUNTIME["widget_values"][wid] = val
    _st_emit("radio", id=wid, label=str(label), value=val, options=opts)
    return val

def _st_checkbox(label, value=False, key=None, **kwargs):
    wid = _st_widget_id("checkbox", label, key)
    val = bool(_ST_RUNTIME["widget_values"].get(wid, bool(value)))
    _ST_RUNTIME["widget_values"][wid] = val
    _st_emit("checkbox", id=wid, label=str(label), value=val)
    return val

def _st_button(label, key=None, **kwargs):
    wid = _st_widget_id("button", label, key)
    _st_emit("button", id=wid, label=str(label))
    return _ST_RUNTIME["clicked_button_id"] == wid

def _st_columns(spec, **kwargs):
    count = spec if isinstance(spec, int) else len(list(spec))
    return [_StContainerProxy() for _ in range(max(1, count))]

def _st_container(**kwargs):
    return _StContainerProxy()

def _st_expander(label, **kwargs):
    _st_subheader(str(label))
    return _StContainerProxy()

def _st_form(key, **kwargs):
    return _StContainerProxy()

_st_module = types.ModuleType("streamlit")
_st_module.session_state = _ST_SESSION_STATE
_st_module.sidebar = _StSidebarProxy()
_st_module.set_page_config = _st_set_page_config
_st_module.title = _st_title
_st_module.header = _st_header
_st_module.subheader = _st_subheader
_st_module.text = _st_text
_st_module.caption = _st_caption
_st_module.markdown = _st_markdown
_st_module.code = _st_code
_st_module.divider = _st_divider
_st_module.write = _st_write
_st_module.success = _st_success
_st_module.info = _st_info
_st_module.warning = _st_warning
_st_module.error = _st_error
_st_module.toast = _st_toast
_st_module.balloons = _st_balloons
_st_module.snow = _st_snow
_st_module.metric = _st_metric
_st_module.dataframe = _st_dataframe
_st_module.table = _st_table
_st_module.json = _st_json
_st_module.bar_chart = _st_bar_chart
_st_module.line_chart = _st_line_chart
_st_module.text_input = _st_text_input
_st_module.text_area = _st_text_area
_st_module.number_input = _st_number_input
_st_module.slider = _st_slider
_st_module.selectbox = _st_selectbox
_st_module.multiselect = _st_multiselect
_st_module.radio = _st_radio
_st_module.checkbox = _st_checkbox
_st_module.toggle = _st_checkbox
_st_module.button = _st_button
_st_module.form_submit_button = _st_button
_st_module.columns = _st_columns
_st_module.container = _st_container
_st_module.expander = _st_expander
_st_module.form = _st_form
_st_module.spinner = lambda text="": _StContainerProxy()
_st_module.empty = lambda: _StContainerProxy()
sys.modules["streamlit"] = _st_module

# ==========================================================
# GRADIO IN-BROWSER RUNTIME
# ==========================================================
_ACTIVE_GRADIO = {
    "active": False,
    "spec": None,
    "interface_fn": None,
    "interface_inputs": [],
    "interface_outputs": [],
    "callbacks": {},
    "comp_counter": 0,
    "current_blocks": None,
}

def _gr_next_id(prefix="gr"):
    _ACTIVE_GRADIO["comp_counter"] += 1
    return f"{prefix}_{_ACTIVE_GRADIO['comp_counter']}"

class _GrComponent:
    def __init__(self, kind, label="", value=None, placeholder="", minimum=None, maximum=None, step=None, choices=None, **kwargs):
        self.id = _gr_next_id(kind)
        self.kind = kind
        self.label = str(label if label is not None else kind.title())
        self.value = value
        self.placeholder = str(placeholder or "")
        self.min = minimum
        self.max = maximum
        self.step = step
        self.options = [str(c) for c in choices] if choices is not None else None
        self.click_event_id = None
        if _ACTIVE_GRADIO["current_blocks"] is not None:
            _ACTIVE_GRADIO["current_blocks"].elements.append(self)

    def to_spec(self):
        spec = {
            "id": self.id,
            "kind": self.kind,
            "label": self.label,
            "value": _to_json_safe(self.value),
        }
        if self.placeholder:
            spec["placeholder"] = self.placeholder
        if self.min is not None:
            spec["min"] = self.min
        if self.max is not None:
            spec["max"] = self.max
        if self.step is not None:
            spec["step"] = self.step
        if self.options is not None:
            spec["options"] = self.options
        if self.click_event_id is not None:
            spec["clickEventId"] = self.click_event_id
        return spec

class _GrButton(_GrComponent):
    def __init__(self, value="Submit", label=None, **kwargs):
        btn_label = str(label if label is not None else value)
        super().__init__("button", label=btn_label, value=btn_label, **kwargs)

    def click(self, fn=None, inputs=None, outputs=None, **kwargs):
        ev_id = f"btn_click_{self.id}"
        self.click_event_id = ev_id
        in_list = list(inputs) if isinstance(inputs, (list, tuple)) else ([] if inputs is None else [inputs])
        out_list = list(outputs) if isinstance(outputs, (list, tuple)) else ([] if outputs is None else [outputs])
        _ACTIVE_GRADIO["callbacks"][ev_id] = {
            "fn": fn,
            "inputs": in_list,
            "outputs": out_list,
        }
        # Refresh active spec if already stored
        if _ACTIVE_GRADIO["spec"] and _ACTIVE_GRADIO["spec"].get("mode") == "blocks":
            for item in _ACTIVE_GRADIO["spec"].get("blocksElements", []):
                if item.get("id") == self.id:
                    item["clickEventId"] = ev_id
        return self

def _gr_normalize_comp(comp, default_label="Input"):
    if isinstance(comp, _GrComponent):
        return comp
    if isinstance(comp, str):
        s = comp.strip().lower()
        if s in ("text", "textbox", "str"):
            return _GrComponent("textbox", label=default_label, value="")
        if s in ("number", "int", "float"):
            return _GrComponent("number", label=default_label, value=0)
        if s == "slider":
            return _GrComponent("slider", label=default_label, value=0, minimum=0, maximum=100, step=1)
        if s == "dropdown":
            return _GrComponent("dropdown", label=default_label, value="", choices=[])
        if s == "checkbox":
            return _GrComponent("checkbox", label=default_label, value=False)
        if s == "radio":
            return _GrComponent("radio", label=default_label, value="", choices=[])
        if s in ("dataframe", "df"):
            return _GrComponent("dataframe", label=default_label, value=None)
        if s == "json":
            return _GrComponent("json", label=default_label, value={})
        if s == "markdown":
            return _GrComponent("markdown", label=default_label, value="")
    return _GrComponent("textbox", label=default_label, value="")

class _GrInterface:
    def __init__(self, fn, inputs, outputs, title="Aplikasi Gradio", description="", **kwargs):
        in_raw = list(inputs) if isinstance(inputs, (list, tuple)) else ([] if inputs is None else [inputs])
        out_raw = list(outputs) if isinstance(outputs, (list, tuple)) else ([] if outputs is None else [outputs])
        self.fn = fn
        self.inputs = [_gr_normalize_comp(c, f"Input {i + 1}") for i, c in enumerate(in_raw)]
        self.outputs = [_gr_normalize_comp(c, f"Output {i + 1}") for i, c in enumerate(out_raw)]
        self.title = str(title or "Aplikasi Gradio")
        self.description = str(description or "")

        _ACTIVE_GRADIO["active"] = True
        _ACTIVE_GRADIO["interface_fn"] = self.fn
        _ACTIVE_GRADIO["interface_inputs"] = self.inputs
        _ACTIVE_GRADIO["interface_outputs"] = self.outputs
        _ACTIVE_GRADIO["spec"] = {
            "type": "gradio",
            "mode": "interface",
            "title": self.title,
            "description": self.description,
            "inputs": [c.to_spec() for c in self.inputs],
            "outputs": [c.to_spec() for c in self.outputs],
            "outputValues": {},
        }

    def launch(self, **kwargs):
        return self

class _GrBlocks:
    def __init__(self, title="Gradio Blocks App", **kwargs):
        self.title = str(title or "Gradio Blocks App")
        self.elements = []

    def __enter__(self):
        self._prev = _ACTIVE_GRADIO["current_blocks"]
        _ACTIVE_GRADIO["current_blocks"] = self
        return self

    def __exit__(self, *args):
        _ACTIVE_GRADIO["current_blocks"] = self._prev
        _ACTIVE_GRADIO["active"] = True
        _ACTIVE_GRADIO["spec"] = {
            "type": "gradio",
            "mode": "blocks",
            "title": self.title,
            "description": "",
            "inputs": [],
            "outputs": [],
            "blocksElements": [c.to_spec() for c in self.elements],
            "outputValues": {},
        }
        return False

    def launch(self, **kwargs):
        _ACTIVE_GRADIO["active"] = True
        _ACTIVE_GRADIO["spec"] = {
            "type": "gradio",
            "mode": "blocks",
            "title": self.title,
            "description": "",
            "inputs": [],
            "outputs": [],
            "blocksElements": [c.to_spec() for c in self.elements],
            "outputValues": {},
        }
        return self

class _GrLayoutCtx:
    def __init__(self, *args, **kwargs):
        pass
    def __enter__(self):
        return self
    def __exit__(self, *args):
        return False

_gr_module = types.ModuleType("gradio")
_gr_module.Textbox = lambda label="Textbox", value="", placeholder="", **kw: _GrComponent("textbox", label=label, value=value, placeholder=placeholder, **kw)
_gr_module.Text = _gr_module.Textbox
_gr_module.Number = lambda label="Number", value=0, minimum=None, maximum=None, step=None, **kw: _GrComponent("number", label=label, value=value, minimum=minimum, maximum=maximum, step=step, **kw)
_gr_module.Slider = lambda minimum=0, maximum=100, value=0, step=1, label="Slider", **kw: _GrComponent("slider", label=label, value=value, minimum=minimum, maximum=maximum, step=step, **kw)
_gr_module.Dropdown = lambda choices=(), value=None, label="Dropdown", **kw: _GrComponent("dropdown", label=label, value=(choices[0] if value is None and len(choices) > 0 else value), choices=choices, **kw)
_gr_module.Checkbox = lambda label="Checkbox", value=False, **kw: _GrComponent("checkbox", label=label, value=bool(value), **kw)
_gr_module.Radio = lambda choices=(), value=None, label="Radio", **kw: _GrComponent("radio", label=label, value=(choices[0] if value is None and len(choices) > 0 else value), choices=choices, **kw)
_gr_module.Markdown = lambda value="", label="Markdown", **kw: _GrComponent("markdown", label=label, value=str(value), **kw)
_gr_module.Dataframe = lambda value=None, label="Dataframe", **kw: _GrComponent("dataframe", label=label, value=value, **kw)
_gr_module.DataFrame = _gr_module.Dataframe
_gr_module.JSON = lambda value=None, label="JSON", **kw: _GrComponent("json", label=label, value=value, **kw)
_gr_module.Button = _GrButton
_gr_module.Interface = _GrInterface
_gr_module.Blocks = _GrBlocks
_gr_module.Row = _GrLayoutCtx
_gr_module.Column = _GrLayoutCtx
_gr_module.Group = _GrLayoutCtx
_gr_module.Tab = _GrLayoutCtx
_gr_module.Tabs = _GrLayoutCtx
_gr_module.Accordion = _GrLayoutCtx
sys.modules["gradio"] = _gr_module

def _format_exception_clean(exc):
    if isinstance(exc, SyntaxError):
        return "".join(traceback.format_exception_only(type(exc), exc)).rstrip()
    tb_frames = traceback.extract_tb(exc.__traceback__)
    user_frames = []
    started = False
    for frame in tb_frames:
        if frame.filename == "main.py":
            started = True
        if started:
            user_frames.append(frame)
    if user_frames:
        formatted = ["Traceback (most recent call last):\\n"]
        formatted.extend(traceback.format_list(user_frames))
        formatted.extend(traceback.format_exception_only(type(exc), exc))
        return "".join(formatted).rstrip()
    return "".join(traceback.format_exception_only(type(exc), exc)).rstrip()

def _pysmanaba_exec(code, stdin_lines, interactive, widget_values_json="{}", clicked_button_id=None, reset_session_state=False):
    stdout_buf = io.StringIO()
    stderr_buf = io.StringIO()
    orig_stdout = sys.stdout
    orig_stderr = sys.stderr
    orig_input = builtins.input
    stdin_queue = list(stdin_lines) if stdin_lines else []
    stdin_idx = [0]

    if reset_session_state:
        _ST_SESSION_STATE.clear()

    _ST_RUNTIME["elements"] = []
    _ST_RUNTIME["widget_values"] = json.loads(widget_values_json) if widget_values_json else {}
    _ST_RUNTIME["clicked_button_id"] = clicked_button_id
    _ST_RUNTIME["widget_counter"] = 0
    _ST_RUNTIME["in_sidebar"] = False
    _ST_RUNTIME["active"] = False

    _ACTIVE_GRADIO["active"] = False
    _ACTIVE_GRADIO["spec"] = None
    _ACTIVE_GRADIO["interface_fn"] = None
    _ACTIVE_GRADIO["interface_inputs"] = []
    _ACTIVE_GRADIO["interface_outputs"] = []
    _ACTIVE_GRADIO["callbacks"] = {}
    _ACTIVE_GRADIO["comp_counter"] = 0
    _ACTIVE_GRADIO["current_blocks"] = None

    def _custom_input(prompt=None):
        prompt_str = "" if prompt is None else str(prompt)
        if prompt_str:
            stdout_buf.write(prompt_str)
        if stdin_idx[0] < len(stdin_queue):
            val = str(stdin_queue[stdin_idx[0]])
            stdin_idx[0] += 1
            stdout_buf.write(val + "\\n")
            return val
        if interactive:
            raise _PySmanabaNeedInput(prompt_str)
        raise EOFError("Program membutuhkan input() tetapi kolom Input Standar (stdin) kosong atau kurang.")

    sys.stdout = stdout_buf
    sys.stderr = stderr_buf
    builtins.input = _custom_input

    exec_globals = {"__name__": "__main__"}

    try:
        compiled = compile(code, "main.py", "exec")
        exec(compiled, exec_globals)
        raw_out = stdout_buf.getvalue()
        err_out = stderr_buf.getvalue()
        if err_out:
            raw_out = raw_out + ("\\n" if raw_out and not raw_out.endswith("\\n") else "") + err_out
        lines = raw_out.splitlines() if raw_out else []

        ui_app = None
        if _ST_RUNTIME["active"]:
            ui_app = {
                "type": "streamlit",
                "elements": _ST_RUNTIME["elements"],
                "widgetValues": _ST_RUNTIME["widget_values"],
            }
        elif _ACTIVE_GRADIO["active"] and _ACTIVE_GRADIO["spec"] is not None:
            ui_app = _ACTIVE_GRADIO["spec"]

        return json.dumps({
            "success": True,
            "needsInput": False,
            "inputPrompt": "",
            "rawOutput": raw_out,
            "output": lines,
            "error": None,
            "uiApp": ui_app,
        }, allow_nan=False)
    except _PySmanabaNeedInput as need_inp:
        prompt_str = str(need_inp)
        raw_out = stdout_buf.getvalue()
        if prompt_str and raw_out.endswith(prompt_str):
            raw_out = raw_out[: len(raw_out) - len(prompt_str)]
        lines = raw_out.splitlines() if raw_out else []
        return json.dumps({
            "success": True,
            "needsInput": True,
            "inputPrompt": prompt_str,
            "rawOutput": raw_out,
            "output": lines,
            "error": None,
            "uiApp": None,
        }, allow_nan=False)
    except BaseException as exc:
        raw_out = stdout_buf.getvalue()
        err_text = _format_exception_clean(exc)
        return json.dumps({
            "success": False,
            "needsInput": False,
            "inputPrompt": "",
            "rawOutput": raw_out,
            "output": raw_out.splitlines() if raw_out else [],
            "error": err_text,
            "uiApp": None,
        }, allow_nan=False)
    finally:
        sys.stdout = orig_stdout
        sys.stderr = orig_stderr
        builtins.input = orig_input

def _coerce_arg(comp, val):
    if comp is None:
        return val
    if comp.kind in ("number", "slider"):
        try:
            if val is None or val == "":
                return 0
            f = float(val)
            return int(f) if f.is_integer() and not isinstance(comp.step, float) and not isinstance(comp.value, float) else f
        except Exception:
            return val
    if comp.kind == "checkbox":
        return bool(val)
    return val

def _pysmanaba_invoke_gradio(event_id, values_json):
    stdout_buf = io.StringIO()
    orig_stdout = sys.stdout
    sys.stdout = stdout_buf
    try:
        values = json.loads(values_json) if values_json else {}
        if event_id == "interface_submit":
            fn = _ACTIVE_GRADIO["interface_fn"]
            in_comps = _ACTIVE_GRADIO["interface_inputs"]
            out_comps = _ACTIVE_GRADIO["interface_outputs"]
            if fn is None:
                return json.dumps({"success": False, "error": "Fungsi Gradio Interface tidak ditemukan."})
            args = [_coerce_arg(in_comps[i], values[i] if i < len(values) else in_comps[i].value) for i in range(len(in_comps))]
            res = fn(*args)
            if len(out_comps) == 1:
                res_list = [res]
            elif isinstance(res, tuple):
                res_list = list(res)
            else:
                res_list = [res]
            out_map = {}
            for idx, oc in enumerate(out_comps):
                out_map[oc.id] = _to_json_safe(res_list[idx] if idx < len(res_list) else None)
            return json.dumps({"success": True, "outputs": out_map}, allow_nan=False)

        cb = _ACTIVE_GRADIO["callbacks"].get(event_id)
        if not cb or cb["fn"] is None:
            return json.dumps({"success": False, "error": f"Callback Gradio '{event_id}' tidak ditemukan."})
        args = [_coerce_arg(ic, values.get(ic.id, ic.value)) for ic in cb["inputs"]]
        res = cb["fn"](*args)
        out_comps = cb["outputs"]
        if len(out_comps) == 1:
            res_list = [res]
        elif isinstance(res, tuple):
            res_list = list(res)
        elif isinstance(res, list) and len(out_comps) > 1:
            res_list = res
        else:
            res_list = [res]
        out_map = {}
        for idx, oc in enumerate(out_comps):
            out_map[oc.id] = _to_json_safe(res_list[idx] if idx < len(res_list) else None)
        return json.dumps({"success": True, "outputs": out_map}, allow_nan=False)
    except BaseException as exc:
        return json.dumps({"success": False, "error": _format_exception_clean(exc)}, allow_nan=False)
    finally:
        sys.stdout = orig_stdout
`;

const WORKER_SCRIPT = `
let pyodideInstance = null;
let initPromise = null;
const loadedPackages = new Set();
const PY_BOOTSTRAP = ${JSON.stringify(PYTHON_BOOTSTRAP_SCRIPT)};

async function ensurePyodide() {
  if (pyodideInstance) return pyodideInstance;
  if (initPromise) return initPromise;

  initPromise = (async () => {
    self.postMessage({ type: 'STATUS', status: 'loading' });
    try {
      importScripts(${JSON.stringify(PYODIDE_BASE_URL + 'pyodide.js')});
      const py = await loadPyodide({
        indexURL: ${JSON.stringify(PYODIDE_BASE_URL)},
      });
      await py.runPythonAsync(PY_BOOTSTRAP);
      pyodideInstance = py;
      self.postMessage({ type: 'STATUS', status: 'ready' });
      return py;
    } catch (err) {
      initPromise = null;
      const message = err && err.message ? err.message : String(err);
      self.postMessage({ type: 'STATUS', status: 'error', error: message });
      throw err;
    }
  })();

  return initPromise;
}

async function ensurePackages(py, packages) {
  if (!packages || packages.length === 0) return;
  const missing = packages.filter((p) => !loadedPackages.has(p));
  if (missing.length === 0) return;

  for (const pkg of missing) {
    self.postMessage({ type: 'LOADING_PACKAGE', packageName: pkg });
    await py.loadPackage(pkg);
    loadedPackages.add(pkg);
  }
  self.postMessage({ type: 'LOADING_PACKAGE', packageName: null });
}

self.onmessage = async (event) => {
  const msg = event.data;
  if (!msg) return;

  if (msg.type === 'PRELOAD') {
    try {
      await ensurePyodide();
      self.postMessage({ type: 'PRELOAD_DONE', id: msg.id, ok: true });
    } catch (err) {
      self.postMessage({
        type: 'PRELOAD_DONE',
        id: msg.id,
        ok: false,
        error: err && err.message ? err.message : String(err),
      });
    }
    return;
  }

  if (msg.type === 'RUN') {
    const {
      id,
      code,
      stdinLines,
      interactive,
      packages,
      widgetValues,
      clickedButtonId,
      resetSessionState,
    } = msg;

    let py;
    try {
      py = await ensurePyodide();
      await ensurePackages(py, packages);
    } catch (err) {
      self.postMessage({ type: 'LOADING_PACKAGE', packageName: null });
      self.postMessage({
        type: 'RESULT',
        id,
        result: {
          success: false,
          output: [],
          rawOutput: '',
          error: 'Gagal memuat runtime/library Python: ' + (err && err.message ? err.message : String(err)),
          executionTimeMs: 0,
        },
      });
      return;
    }

    const startTime = performance.now();
    self.postMessage({ type: 'RUN_STARTED', id });

    try {
      const execFn = py.globals.get('_pysmanaba_exec');
      const jsonStr = execFn(
        code,
        stdinLines || [],
        Boolean(interactive),
        JSON.stringify(widgetValues || {}),
        clickedButtonId || null,
        Boolean(resetSessionState)
      );
      execFn.destroy();

      const parsed = JSON.parse(jsonStr);
      const execTime = Math.max(1, Math.round(performance.now() - startTime));
      self.postMessage({
        type: 'RESULT',
        id,
        result: {
          success: Boolean(parsed.success),
          needsInput: Boolean(parsed.needsInput),
          inputPrompt: parsed.inputPrompt || '',
          rawOutput: parsed.rawOutput || '',
          output: Array.isArray(parsed.output) ? parsed.output : [],
          error: parsed.error || undefined,
          uiApp: parsed.uiApp || null,
          executionTimeMs: execTime,
        },
      });
    } catch (err) {
      const execTime = Math.max(1, Math.round(performance.now() - startTime));
      self.postMessage({
        type: 'RESULT',
        id,
        result: {
          success: false,
          output: [],
          rawOutput: '',
          error: err && err.message ? err.message : String(err),
          executionTimeMs: execTime,
        },
      });
    }
    return;
  }

  if (msg.type === 'GRADIO_INVOKE') {
    const { id, eventId, values } = msg;
    const startTime = performance.now();
    try {
      const py = await ensurePyodide();
      const invokeFn = py.globals.get('_pysmanaba_invoke_gradio');
      const jsonStr = invokeFn(eventId, JSON.stringify(values ?? {}));
      invokeFn.destroy();
      const parsed = JSON.parse(jsonStr);
      const execTime = Math.max(1, Math.round(performance.now() - startTime));
      self.postMessage({
        type: 'GRADIO_RESULT',
        id,
        result: {
          success: Boolean(parsed.success),
          outputs: parsed.outputs || undefined,
          error: parsed.error || undefined,
          executionTimeMs: execTime,
        },
      });
    } catch (err) {
      const execTime = Math.max(1, Math.round(performance.now() - startTime));
      self.postMessage({
        type: 'GRADIO_RESULT',
        id,
        result: {
          success: false,
          error: err && err.message ? err.message : String(err),
          executionTimeMs: execTime,
        },
      });
    }
  }
};
`;

interface PendingTask {
  id: number;
  resolve: (res: ExecutionResult) => void;
  timeoutId: number | null;
  timeoutMs: number;
  startedAt: number;
}

interface PendingGradioTask {
  id: number;
  resolve: (res: GradioInvokeResult) => void;
}

let workerInstance: Worker | null = null;
let workerBlobUrl: string | null = null;
let engineStatus: PythonEngineStatus = 'idle';
let loadingPackage: string | null = null;
let taskCounter = 0;
let activeRun: PendingTask | null = null;
let activeGradioInvoke: PendingGradioTask | null = null;
let preloadPromise: Promise<void> | null = null;
const statusListeners = new Set<(status: PythonEngineStatus) => void>();
const packageListeners = new Set<(pkg: string | null) => void>();

function setEngineStatus(next: PythonEngineStatus) {
  engineStatus = next;
  statusListeners.forEach((cb) => {
    try {
      cb(next);
    } catch {
      // ignore
    }
  });
}

function setLoadingPackage(pkg: string | null) {
  loadingPackage = pkg;
  packageListeners.forEach((cb) => {
    try {
      cb(pkg);
    } catch {
      // ignore
    }
  });
}

export function getEngineStatus(): PythonEngineStatus {
  return engineStatus;
}

export function subscribeEngineStatus(
  listener: (status: PythonEngineStatus) => void
): () => void {
  statusListeners.add(listener);
  listener(engineStatus);
  return () => {
    statusListeners.delete(listener);
  };
}

export function subscribeLoadingPackage(
  listener: (pkg: string | null) => void
): () => void {
  packageListeners.add(listener);
  listener(loadingPackage);
  return () => {
    packageListeners.delete(listener);
  };
}

function destroyWorker() {
  if (workerInstance) {
    workerInstance.terminate();
    workerInstance = null;
  }
  if (workerBlobUrl) {
    URL.revokeObjectURL(workerBlobUrl);
    workerBlobUrl = null;
  }
  preloadPromise = null;
  setLoadingPackage(null);
  setEngineStatus('idle');
}

function getOrCreateWorker(): Worker {
  if (workerInstance) return workerInstance;

  const blob = new Blob([WORKER_SCRIPT], { type: 'application/javascript' });
  workerBlobUrl = URL.createObjectURL(blob);
  const worker = new Worker(workerBlobUrl);

  worker.onmessage = (event: MessageEvent) => {
    const msg = event.data;
    if (!msg) return;

    if (msg.type === 'STATUS') {
      setEngineStatus(msg.status as PythonEngineStatus);
      return;
    }

    if (msg.type === 'LOADING_PACKAGE') {
      setLoadingPackage(msg.packageName || null);
      return;
    }

    if (msg.type === 'RUN_STARTED' && activeRun && activeRun.id === msg.id) {
      activeRun.startedAt = performance.now();
      if (activeRun.timeoutMs > 0) {
        activeRun.timeoutId = window.setTimeout(() => {
          if (activeRun && activeRun.id === msg.id) {
            const elapsed = Math.round(performance.now() - activeRun.startedAt);
            const resolver = activeRun.resolve;
            activeRun = null;
            destroyWorker();
            resolver({
              success: false,
              output: [],
              rawOutput: '',
              error:
                'TimeoutError: Program dihentikan otomatis karena berjalan lebih dari 10 detik (kemungkinan infinite loop / perulangan tak terbatas).',
              executionTimeMs: elapsed,
            });
          }
        }, activeRun.timeoutMs);
      }
      return;
    }

    if (msg.type === 'RESULT' && activeRun && activeRun.id === msg.id) {
      if (activeRun.timeoutId !== null) {
        window.clearTimeout(activeRun.timeoutId);
      }
      const resolver = activeRun.resolve;
      activeRun = null;
      resolver(msg.result as ExecutionResult);
      return;
    }

    if (msg.type === 'GRADIO_RESULT' && activeGradioInvoke && activeGradioInvoke.id === msg.id) {
      const resolver = activeGradioInvoke.resolve;
      activeGradioInvoke = null;
      resolver(msg.result as GradioInvokeResult);
    }
  };

  worker.onerror = (err) => {
    setEngineStatus('error');
    setLoadingPackage(null);
    if (activeRun) {
      if (activeRun.timeoutId !== null) {
        window.clearTimeout(activeRun.timeoutId);
      }
      const resolver = activeRun.resolve;
      activeRun = null;
      destroyWorker();
      resolver({
        success: false,
        output: [],
        rawOutput: '',
        error: `WorkerError: ${err?.message || 'Gagal menjalankan Python Web Worker.'}`,
        executionTimeMs: 0,
      });
    } else if (activeGradioInvoke) {
      const resolver = activeGradioInvoke.resolve;
      activeGradioInvoke = null;
      destroyWorker();
      resolver({
        success: false,
        error: `WorkerError: ${err?.message || 'Gagal menjalankan aksi Gradio.'}`,
        executionTimeMs: 0,
      });
    } else {
      destroyWorker();
    }
  };

  workerInstance = worker;
  return worker;
}

export function preloadPythonEngine(): Promise<void> {
  if (engineStatus === 'ready') return Promise.resolve();
  if (preloadPromise) return preloadPromise;

  preloadPromise = new Promise<void>((resolve) => {
    try {
      const worker = getOrCreateWorker();
      const id = ++taskCounter;
      const onMsg = (event: MessageEvent) => {
        if (event.data?.type === 'PRELOAD_DONE' && event.data?.id === id) {
          worker.removeEventListener('message', onMsg);
          resolve();
        }
      };
      worker.addEventListener('message', onMsg);
      worker.postMessage({ type: 'PRELOAD', id });
    } catch {
      resolve();
    }
  });

  return preloadPromise;
}

export function stopPythonExecution(): void {
  if (activeRun) {
    if (activeRun.timeoutId !== null) {
      window.clearTimeout(activeRun.timeoutId);
    }
    const elapsed = activeRun.startedAt
      ? Math.round(performance.now() - activeRun.startedAt)
      : 0;
    const resolver = activeRun.resolve;
    activeRun = null;
    destroyWorker();
    resolver({
      success: false,
      output: [],
      rawOutput: '',
      error: 'Eksekusi dihentikan oleh pengguna.',
      executionTimeMs: elapsed,
    });
  } else {
    destroyWorker();
  }
}

export async function runPythonCodeAsync(
  rawCode: string,
  options: RunPythonOptions = {}
): Promise<ExecutionResult> {
  const {
    stdinLines = [],
    interactive = false,
    timeoutMs = 10000,
    widgetValues = {},
    clickedButtonId = null,
    resetSessionState = false,
  } = options;

  if (!rawCode || !rawCode.trim()) {
    return {
      success: true,
      output: ['[Program selesai tanpa output]'],
      rawOutput: '',
      executionTimeMs: 0,
    };
  }

  if (activeRun) {
    stopPythonExecution();
  }

  const packages = detectRequiredPackages(rawCode);

  return new Promise<ExecutionResult>((resolve) => {
    const worker = getOrCreateWorker();
    const id = ++taskCounter;

    activeRun = {
      id,
      resolve,
      timeoutId: null,
      timeoutMs,
      startedAt: 0,
    };

    worker.postMessage({
      type: 'RUN',
      id,
      code: rawCode,
      stdinLines,
      interactive,
      packages,
      widgetValues,
      clickedButtonId,
      resetSessionState,
    });
  });
}

export async function invokeGradioActionAsync(
  eventId: string,
  values: Record<string, any> | any[]
): Promise<GradioInvokeResult> {
  return new Promise<GradioInvokeResult>((resolve) => {
    const worker = getOrCreateWorker();
    const id = ++taskCounter;
    activeGradioInvoke = { id, resolve };
    worker.postMessage({
      type: 'GRADIO_INVOKE',
      id,
      eventId,
      values,
    });
  });
}
