/**
 * Genuine CPython 3.12 WebAssembly execution engine powered by Pyodide v0.27.5
 * inside an isolated Web Worker with:
 * - Full Python 3.12 standard library & syntax support (def, class, dict, set,
 *   comprehensions, try/except, recursion, math, random, datetime, json, re, etc.)
 * - Authentic Programiz-style interactive stdin/input() handling
 * - Clean main.py tracebacks
 * - Infinite-loop protection via configurable timeout & instant worker termination
 */

export type PythonEngineStatus = 'idle' | 'loading' | 'ready' | 'error';

export interface ExecutionResult {
  success: boolean;
  output: string[];
  rawOutput: string;
  error?: string;
  executionTimeMs: number;
  needsInput?: boolean;
  inputPrompt?: string;
}

export interface RunPythonOptions {
  stdinLines?: string[];
  interactive?: boolean;
  timeoutMs?: number;
}

const PYODIDE_BASE_URL = 'https://cdn.jsdelivr.net/pyodide/v0.27.5/full/';

const PYTHON_BOOTSTRAP_SCRIPT = `
import sys
import io
import builtins
import traceback

class _PySmanabaNeedInput(Exception):
    pass

def _pysmanaba_exec(code, stdin_lines, interactive):
    stdout_buf = io.StringIO()
    stderr_buf = io.StringIO()
    orig_stdout = sys.stdout
    orig_stderr = sys.stderr
    orig_input = builtins.input
    stdin_queue = list(stdin_lines) if stdin_lines else []
    stdin_idx = [0]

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
        return {
            "success": True,
            "needsInput": False,
            "inputPrompt": "",
            "rawOutput": raw_out,
            "output": lines,
            "error": None,
        }
    except _PySmanabaNeedInput as need_inp:
        prompt_str = str(need_inp)
        raw_out = stdout_buf.getvalue()
        if prompt_str and raw_out.endswith(prompt_str):
            raw_out = raw_out[: len(raw_out) - len(prompt_str)]
        lines = raw_out.splitlines() if raw_out else []
        return {
            "success": True,
            "needsInput": True,
            "inputPrompt": prompt_str,
            "rawOutput": raw_out,
            "output": lines,
            "error": None,
        }
    except SyntaxError as syn_err:
        raw_out = stdout_buf.getvalue()
        err_text = "".join(traceback.format_exception_only(type(syn_err), syn_err)).rstrip()
        return {
            "success": False,
            "needsInput": False,
            "inputPrompt": "",
            "rawOutput": raw_out,
            "output": raw_out.splitlines() if raw_out else [],
            "error": err_text,
        }
    except BaseException as exc:
        raw_out = stdout_buf.getvalue()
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
            err_text = "".join(formatted).rstrip()
        else:
            err_text = "".join(traceback.format_exception_only(type(exc), exc)).rstrip()
        return {
            "success": False,
            "needsInput": False,
            "inputPrompt": "",
            "rawOutput": raw_out,
            "output": raw_out.splitlines() if raw_out else [],
            "error": err_text,
        }
    finally:
        sys.stdout = orig_stdout
        sys.stderr = orig_stderr
        builtins.input = orig_input
`;

const WORKER_SCRIPT = `
let pyodideInstance = null;
let initPromise = null;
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
    const { id, code, stdinLines, interactive } = msg;
    let py;
    try {
      py = await ensurePyodide();
    } catch (err) {
      self.postMessage({
        type: 'RESULT',
        id,
        result: {
          success: false,
          output: [],
          rawOutput: '',
          error: 'Gagal memuat runtime CPython 3.12 (Pyodide). Periksa koneksi internet Anda: ' + (err && err.message ? err.message : String(err)),
          executionTimeMs: 0,
        },
      });
      return;
    }

    const startTime = performance.now();
    self.postMessage({ type: 'RUN_STARTED', id });

    try {
      const execFn = py.globals.get('_pysmanaba_exec');
      const pyResult = execFn(code, stdinLines || [], Boolean(interactive));
      const jsResult = pyResult.toJs({ dict_converter: Object.fromEntries });
      pyResult.destroy();
      execFn.destroy();

      const execTime = Math.max(1, Math.round(performance.now() - startTime));
      self.postMessage({
        type: 'RESULT',
        id,
        result: {
          success: Boolean(jsResult.success),
          needsInput: Boolean(jsResult.needsInput),
          inputPrompt: jsResult.inputPrompt || '',
          rawOutput: jsResult.rawOutput || '',
          output: Array.isArray(jsResult.output) ? Array.from(jsResult.output) : [],
          error: jsResult.error || undefined,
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

let workerInstance: Worker | null = null;
let workerBlobUrl: string | null = null;
let engineStatus: PythonEngineStatus = 'idle';
let taskCounter = 0;
let activeRun: PendingTask | null = null;
let preloadPromise: Promise<void> | null = null;
const statusListeners = new Set<(status: PythonEngineStatus) => void>();

function setEngineStatus(next: PythonEngineStatus) {
  engineStatus = next;
  statusListeners.forEach((cb) => {
    try {
      cb(next);
    } catch {
      // ignore listener errors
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
    }
  };

  worker.onerror = (err) => {
    setEngineStatus('error');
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
  const { stdinLines = [], interactive = false, timeoutMs = 10000 } = options;

  if (!rawCode || !rawCode.trim()) {
    return {
      success: true,
      output: ['[Program selesai tanpa output]'],
      rawOutput: '',
      executionTimeMs: 0,
    };
  }

  // Cancel any previous running task cleanly
  if (activeRun) {
    stopPythonExecution();
  }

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
    });
  });
}
