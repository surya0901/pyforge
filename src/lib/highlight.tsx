import type { ReactNode } from 'react';

const KEYWORDS = new Set([
  'def', 'return', 'if', 'elif', 'else', 'for', 'while', 'in', 'not', 'and', 'or', 'is', 'class', 'import', 'from',
  'as', 'with', 'try', 'except', 'finally', 'raise', 'lambda', 'yield', 'pass', 'break', 'continue', 'global',
  'nonlocal', 'del', 'assert',
]);
const CONSTANTS = new Set(['True', 'False', 'None', 'self']);
const BUILTINS = new Set([
  'len', 'range', 'enumerate', 'zip', 'min', 'max', 'sum', 'sorted', 'list', 'dict', 'set', 'tuple', 'int', 'float',
  'str', 'abs', 'any', 'all', 'map', 'filter', 'print', 'pow', 'divmod', 'reversed', 'ord', 'chr', 'bool', 'id',
  'isinstance', 'super', 'iter', 'next', 'frozenset',
  'deque', 'defaultdict', 'Counter', 'OrderedDict', 'heapq', 'bisect', 'lru_cache', 'cache', 'math', 'random',
]);

const CPP_KEYWORDS = new Set([
  'auto', 'bool', 'break', 'case', 'char', 'class', 'const', 'constexpr', 'continue', 'default', 'delete', 'do', 'double',
  'else', 'enum', 'explicit', 'false', 'float', 'for', 'if', 'inline', 'int', 'long', 'namespace', 'new', 'nullptr',
  'operator', 'override', 'private', 'protected', 'public', 'return', 'short', 'signed', 'sizeof', 'static', 'struct',
  'switch', 'template', 'this', 'true', 'typename', 'unsigned', 'using', 'virtual', 'void', 'volatile', 'while',
]);
const CPP_TOKEN = /(\/\/.*$)|('(?:[^'\\]|\\.)*'|"(?:[^"\\]|\\.)*")|(#\s*\w+)|(\b\d[\d']*(?:\.\d+)?\b)|([A-Za-z_]\w*)|(\s+)|(.)/g;
const TOKEN = /(#.*$)|('(?:[^'\\]|\\.)*'|"(?:[^"\\]|\\.)*")|(@\w+)|(\b\d[\d_]*(?:\.\d+)?\b)|([A-Za-z_]\w*)|(\s+)|(.)/g;

/** Tiny Python highlighter. Returns spans for a single line fragment. */
export function highlight(src: string, keyPrefix = '', lang: 'py' | 'cpp' = 'py'): ReactNode[] {
  const out: ReactNode[] = [];
  let m: RegExpExecArray | null;
  let i = 0;
  const re = lang === 'cpp' ? CPP_TOKEN : TOKEN;
  const kw = lang === 'cpp' ? CPP_KEYWORDS : KEYWORDS;
  re.lastIndex = 0;
  while ((m = re.exec(src))) {
    const [t, com, str, deco, num, ident] = m;
    const k = `${keyPrefix}${i++}`;
    if (com) out.push(<span key={k} className="text-zinc-500 italic">{t}</span>);
    else if (str) out.push(<span key={k} className="text-emerald-300">{t}</span>);
    else if (deco) out.push(<span key={k} className="text-amber-300">{t}</span>);
    else if (num) out.push(<span key={k} className="text-orange-300">{t}</span>);
    else if (ident) {
      if (kw.has(t)) out.push(<span key={k} className="text-violet-400">{t}</span>);
      else if (lang === 'py' && CONSTANTS.has(t)) out.push(<span key={k} className="text-orange-300">{t}</span>);
      else if (lang === 'py' && BUILTINS.has(t)) out.push(<span key={k} className="text-sky-300">{t}</span>);
      else if (src[re.lastIndex] === '(') out.push(<span key={k} className="text-blue-300">{t}</span>);
      else out.push(<span key={k} className="text-zinc-200">{t}</span>);
    } else out.push(<span key={k} className="text-zinc-400">{t}</span>);
  }
  return out;
}

export function CodeLine({ code }: { code: string }) {
  return <>{highlight(code)}</>;
}
