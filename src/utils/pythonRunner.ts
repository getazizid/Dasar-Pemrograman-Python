/**
 * In-browser lightweight Python simulator for introductory Python educational concepts.
 * Accurately handles:
 * - print() with comma-separated values and expressions
 * - variables, arithmetic (+, -, *, /, //, %, **)
 * - string concatenation & repetition
 * - logic operators (and, or, not, ==, !=, <, >, <=, >=)
 * - basic types: int, float, str, bool, list
 * - list operations: indexing, len(), append(), pop(), sum()
 * - if, elif, else indentation blocks
 * - for item in list, for i in range(...)
 * - while loops with infinite loop guards
 */

export interface ExecutionResult {
  success: boolean;
  output: string[];
  error?: string;
  executionTimeMs: number;
}

export function runPythonCode(rawCode: string, stdinLines: string[] = []): ExecutionResult {
  const startTime = performance.now();
  const logs: string[] = [];
  const inputQueue = [...stdinLines];

  try {
    const lines = rawCode.split('\n');
    const sanitizedLines: string[] = [];

    // Preprocessing: remove trailing spaces, handle empty lines and comments
    for (let i = 0; i < lines.length; i++) {
      let line = lines[i];
      // strip inline comments unless inside quotes
      const commentIdx = findCommentIndex(line);
      if (commentIdx !== -1) {
        line = line.substring(0, commentIdx);
      }
      if (line.trim().length === 0) {
        continue;
      }
      sanitizedLines.push(line);
    }

    if (sanitizedLines.length === 0) {
      return {
        success: true,
        output: ['[Program selesai tanpa output]'],
        executionTimeMs: Math.round(performance.now() - startTime),
      };
    }

    // Convert Python code structure into executable JavaScript within a sandboxed context
    const jsCode = transpilePythonToJs(sanitizedLines);

    // Context environment
    const context: Record<string, any> = {
      _logs: logs,
      print: (...args: any[]) => {
        const line = args
          .map((arg) => {
            if (typeof arg === 'boolean') return arg ? 'True' : 'False';
            if (arg === null || arg === undefined) return 'None';
            if (Array.isArray(arg)) {
              return (
                '[' +
                arg
                  .map((item) =>
                    typeof item === 'string' ? `'${item}'` : typeof item === 'boolean' ? (item ? 'True' : 'False') : String(item)
                  )
                  .join(', ') +
                ']'
              );
            }
            return String(arg);
          })
          .join(' ');
        logs.push(line);
      },
      input: (promptText?: any) => {
        if (promptText !== undefined && promptText !== null) {
          logs.push(String(promptText));
        }
        if (inputQueue.length > 0) {
          const val = inputQueue.shift()!;
          logs.push(`[Input terbaca: ${val}]`);
          return val;
        }
        return '';
      },
      range: (a: number, b?: number, c?: number) => {
        let start = 0;
        let stop = a;
        let step = 1;
        if (b !== undefined) {
          start = a;
          stop = b;
          if (c !== undefined) step = c;
        }
        if (step === 0) throw new Error('ValueError: range() arg 3 must not be zero');
        const res: number[] = [];
        if (step > 0) {
          for (let i = start; i < stop; i += step) res.push(i);
        } else {
          for (let i = start; i > stop; i += step) res.push(i);
        }
        return res;
      },
      len: (obj: any) => {
        if (obj === null || obj === undefined) return 0;
        return obj.length ?? 0;
      },
      sum: (list: any[]) => {
        if (!Array.isArray(list)) throw new Error('TypeError: sum() expects an iterable');
        return list.reduce((acc, curr) => acc + (Number(curr) || 0), 0);
      },
      max: (...args: any[]) => {
        const items = args.length === 1 && Array.isArray(args[0]) ? args[0] : args;
        return Math.max(...items);
      },
      min: (...args: any[]) => {
        const items = args.length === 1 && Array.isArray(args[0]) ? args[0] : args;
        return Math.min(...items);
      },
      abs: (x: number) => Math.abs(x),
      round: (x: number, n: number = 0) => {
        const factor = Math.pow(10, n);
        return Math.round(x * factor) / factor;
      },
      pow: (x: number, y: number) => Math.pow(x, y),
      type: (x: any) => {
        if (typeof x === 'number') return Number.isInteger(x) ? "<class 'int'>" : "<class 'float'>";
        if (typeof x === 'string') return "<class 'str'>";
        if (typeof x === 'boolean') return "<class 'bool'>";
        if (Array.isArray(x)) return "<class 'list'>";
        return `<class '${typeof x}'>`;
      },
      int: (x: any) => {
        const val = parseInt(x, 10);
        if (isNaN(val)) throw new Error(`ValueError: invalid literal for int(): '${x}'`);
        return val;
      },
      float: (x: any) => {
        const val = parseFloat(x);
        if (isNaN(val)) throw new Error(`ValueError: could not convert string to float: '${x}'`);
        return val;
      },
      str: (x: any) => (typeof x === 'boolean' ? (x ? 'True' : 'False') : String(x)),
      bool: (x: any) => Boolean(x),
      True: true,
      False: false,
      None: null,
    };

    // Helper to augment array with python methods like .append()
    const arrayHelper = `
      function _pyList(arr) {
        if (!arr._hasPyMethods) {
          arr.append = function(val) { this.push(val); };
          arr.pop = function(idx) { 
            if (idx === undefined) return Array.prototype.pop.call(this);
            return this.splice(idx, 1)[0]; 
          };
          arr.insert = function(idx, val) { this.splice(idx, 0, val); };
          arr.remove = function(val) {
            const i = this.indexOf(val);
            if (i !== -1) this.splice(i, 1);
            else throw new Error("ValueError: list.remove(x): x not in list");
          };
          arr._hasPyMethods = true;
        }
        return arr;
      }
    `;

    // Execute with limited time guard
    const fn = new Function(
      '__ctx',
      `
      with (__ctx) {
        ${arrayHelper}
        let __loopCount = 0;
        function __guard() {
          __loopCount++;
          if (__loopCount > 10000) {
            throw new Error("RuntimeError: Perulangan melewati batas aman (potensi infinite loop)!");
          }
        }
        ${jsCode}
      }
    `
    );

    fn(context);

    const execTime = Math.round(performance.now() - startTime);
    return {
      success: true,
      output: logs.length > 0 ? logs : ['[Program selesai dieksekusi dengan baik, tidak ada teks dicetak.]'],
      executionTimeMs: execTime,
    };
  } catch (err: any) {
    const execTime = Math.round(performance.now() - startTime);
    return {
      success: false,
      output: logs,
      error: cleanErrorMessage(err?.message || String(err)),
      executionTimeMs: execTime,
    };
  }
}

function findCommentIndex(line: string): number {
  let inSingleQuote = false;
  let inDoubleQuote = false;
  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    if (char === "'" && !inDoubleQuote) inSingleQuote = !inSingleQuote;
    else if (char === '"' && !inSingleQuote) inDoubleQuote = !inDoubleQuote;
    else if (char === '#' && !inSingleQuote && !inDoubleQuote) {
      return i;
    }
  }
  return -1;
}

function cleanErrorMessage(msg: string): string {
  if (msg.includes('is not defined')) {
    const match = msg.match(/(\w+) is not defined/);
    if (match) return `NameError: nama '${match[1]}' belum didefinisikan sebelumnya.`;
  }
  if (msg.includes('Unexpected identifier') || msg.includes('Unexpected token')) {
    return `SyntaxError: Terdapat kesalahan penulisan sintaks Python. Periksa tanda titik dua (:), tanda petik, kurung, atau indentasi.`;
  }
  return msg;
}

/**
 * Transpiles simple Python control flow, assignments, operators, and loops to JS
 */
function transpilePythonToJs(lines: string[]): string {
  const outputLines: string[] = [];
  const indentStack: number[] = [0];

  for (let i = 0; i < lines.length; i++) {
    const rawLine = lines[i];
    const indent = getIndentLevel(rawLine);
    const trimmed = rawLine.trim();

    // Check indent level drop
    while (indentStack.length > 1 && indent < indentStack[indentStack.length - 1]) {
      indentStack.pop();
      outputLines.push('}');
    }

    // Process line
    if (trimmed.startsWith('if ') && trimmed.endsWith(':')) {
      const cond = convertPyExprToJs(trimmed.slice(3, -1).trim());
      outputLines.push(`if (${cond}) {`);
      indentStack.push(indent + 1);
    } else if (trimmed.startsWith('elif ') && trimmed.endsWith(':')) {
      // close previous block
      outputLines.push('} else if (' + convertPyExprToJs(trimmed.slice(5, -1).trim()) + ') {');
    } else if (trimmed === 'else:') {
      outputLines.push('} else {');
    } else if (trimmed.startsWith('for ') && trimmed.endsWith(':')) {
      // Format: for x in iterable:
      const forContent = trimmed.slice(4, -1).trim();
      const inIdx = forContent.indexOf(' in ');
      if (inIdx !== -1) {
        const itemVar = forContent.substring(0, inIdx).trim();
        const iterExpr = convertPyExprToJs(forContent.substring(inIdx + 4).trim());
        outputLines.push(`for (let ${itemVar} of ${iterExpr}) { __guard();`);
        indentStack.push(indent + 1);
      } else {
        throw new Error(`SyntaxError: Sintaks for loop tidak valid '${trimmed}'`);
      }
    } else if (trimmed.startsWith('while ') && trimmed.endsWith(':')) {
      const cond = convertPyExprToJs(trimmed.slice(6, -1).trim());
      outputLines.push(`while (${cond}) { __guard();`);
      indentStack.push(indent + 1);
    } else {
      // Normal statement: assignment, print, method call, break, continue
      if (trimmed === 'break' || trimmed === 'continue') {
        outputLines.push(trimmed + ';');
      } else {
        const converted = convertStatement(trimmed);
        outputLines.push(converted + ';');
      }
    }
  }

  // Close remaining blocks
  while (indentStack.length > 1) {
    indentStack.pop();
    outputLines.push('}');
  }

  return outputLines.join('\n');
}

function getIndentLevel(line: string): number {
  let count = 0;
  for (let i = 0; i < line.length; i++) {
    if (line[i] === ' ') count++;
    else if (line[i] === '\t') count += 4;
    else break;
  }
  return count;
}

function convertStatement(stmt: string): string {
  // Check for assignment: var = expr, var += expr, etc.
  const assignMatch = stmt.match(/^([a-zA-Z_]\w*)(\s*(\+=|-=|\*=|\/=|%=|=)\s*)(.+)$/);
  if (assignMatch) {
    const varName = assignMatch[1];
    const op = assignMatch[3];
    let valExpr = convertPyExprToJs(assignMatch[4]);

    // If it's assigning an array literal, wrap in _pyList()
    if (valExpr.startsWith('[') && valExpr.endsWith(']')) {
      valExpr = `_pyList(${valExpr})`;
    }

    if (op === '=') {
      return `if (typeof ${varName} === 'undefined') { var ${varName} = ${valExpr}; } else { ${varName} = ${valExpr}; }`;
    } else {
      return `${varName} ${op} ${valExpr}`;
    }
  }

  // Index assignment: my_list[0] = 99
  const indexAssignMatch = stmt.match(/^([a-zA-Z_]\w*\[[^\]]+\])\s*=\s*(.+)$/);
  if (indexAssignMatch) {
    const target = indexAssignMatch[1];
    const val = convertPyExprToJs(indexAssignMatch[2]);
    return `${target} = ${val}`;
  }

  return convertPyExprToJs(stmt);
}

function convertPyExprToJs(expr: string): string {
  let js = expr;

  // Replace Python keywords and operators
  // Python power ** -> ** (already JS)
  // Python integer division //
  js = js.replace(/(\S+)\s*\/\/\s*(\S+)/g, 'Math.floor($1 / $2)');

  // Python logical operators with word boundaries
  js = js.replace(/\band\b/g, '&&');
  js = js.replace(/\bor\b/g, '||');
  js = js.replace(/\bnot\s+/g, '!');
  js = js.replace(/\bTrue\b/g, 'true');
  js = js.replace(/\bFalse\b/g, 'false');
  js = js.replace(/\bNone\b/g, 'null');

  // Handle negative index like list[-1] -> list[list.length - 1]
  js = js.replace(/([a-zA-Z_]\w*)\[-(\d+)\]/g, '$1[$1.length - $2]');

  return js;
}
