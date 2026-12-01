// Hidden Jim mode: computer-science and C++ questions with typed numeric answers.
// Pure: all randomness comes from the Rng passed in. See docs/design.md "Hidden Jim mode".
//
// The pool mixes three kinds of question:
//  - 'cpp' topics below: read a short C++ snippet and type exactly what it prints;
//  - 'cs' topics below: algorithms and data structures (stacks, heaps, BSTs, BFS, DP, sorting, Big-O);
//  - the general software topics of Dad mode (binary, hex, bitwise, two's complement, loop counts,
//    binary search, hashing...), shown with a CS tag. Radar and DSP-specific topics are never used.
// Ladder: tier T1 = levels 1-2, T2 = 3-4, ... T6 = 11+ (same as Dad mode), numbers grow with the level.
//
// Every 'cpp' topic, and every 'cs' topic that has a natural program, stores a complete C++17 program
// in params.src that prints the answer; tests/jim.test.ts compiles and runs them with g++ to check.

import type { Problem, Rng } from '../types';
import { pick, randInt, shuffle, weighted } from './rng';
import { Built, Topic, buildTopic, dadTier, generateDadProblem } from './dad';

export type JimCategory = 'cpp' | 'cs';
type JTopic = Topic<JimCategory>;

const ri = randInt;
const cap = (L: number) => Math.min(L, 30);
const OUT = 'output';

const TOPICS: JTopic[] = [];
const topic = (id: string, category: JimCategory, tier: number, title: string, make: JTopic['make']) => {
  TOPICS.push({ id, category, tier, title, make });
};

/** Dad-mode software topics reused in Jim mode (general CS, no radar / DSP). */
export const JIM_REUSED_DAD_TOPICS = [
  's_bin', 's_hex', 's_shift', 's_mod', 's_pow2', 's_maxint',
  's_bitwise', 's_twos', 's_intdiv', 's_wrap',
  's_trace', 's_bsearch', 's_tree',
  's_endian', 's_struct', 's_hash',
  's_loops', 's_recur', 's_amdahl', 's_stride', 's_ieee', 's_ring',
] as const;
const REUSED_TIER: Record<string, number> = {
  s_bin: 1, s_hex: 1, s_shift: 1, s_mod: 1, s_pow2: 1, s_maxint: 1,
  s_bitwise: 2, s_twos: 2, s_intdiv: 2, s_wrap: 2,
  s_trace: 3, s_bsearch: 3, s_tree: 3,
  s_endian: 4, s_struct: 4, s_hash: 4,
  s_loops: 5, s_recur: 5, s_amdahl: 5, s_stride: 5, s_ieee: 5, s_ring: 5,
};

/** Catalogue of Jim's own topic ids (tests and docs). */
export const JIM_TOPICS = (): { id: string; category: JimCategory; tier: number; title: string }[] =>
  TOPICS.map(({ id, category, tier, title }) => ({ id, category, tier, title }));

// ---------------------------------------------------------------- helpers

/** C++ integer division and remainder (truncate toward zero; % takes the dividend's sign). */
export const cdiv = (a: number, b: number) => Math.trunc(a / b);
export const cmod = (a: number, b: number) => a - cdiv(a, b) * b;

/** Full program for g++: includes, optional top-level code, then the body inside main. */
function program(pre: string[], body: string[]): string {
  return ['#include <bits/stdc++.h>', ...pre, 'int main() {', ...body.map((l) => '    ' + l), '}'].join('\n');
}

/** Lines shown in the code box: top-level code, a blank line, then main's body (unindented). */
function shown(pre: string[], body: string[]): string[] {
  return pre.length ? [...pre, '', '// in main():', ...body] : body;
}

/** A 'cpp' question: the snippet prints exactly one integer, the answer. */
function cpp(o: {
  pre?: string[];
  body: string[];
  value: number;
  question?: string;
  hint: string;
  explain: (a: string) => string;
  near?: number[];
  params?: Record<string, number | string>;
  given?: string[];
}): Built {
  const pre = o.pre ?? [];
  return {
    params: { ...(o.params ?? {}), src: program(pre, o.body) },
    value: o.value,
    unit: OUT,
    decimals: 0,
    exact: true,
    question: o.question ?? 'What does this C++ print?',
    given: o.given,
    hint: o.hint,
    explain: o.explain,
    visual: { kind: 'code', lines: shown(pre, o.body) },
    near: o.near,
  };
}

const list = (xs: readonly (number | string)[]) => xs.join(', ');

/** `open` + comma list + `close` on one line, or wrapped over several when it would be too long. */
function wrapList(open: string, xs: readonly (number | string)[], close: string, max = 44): string[] {
  const one = `${open}${list(xs)}${close}`;
  if (one.length <= max) return [one];
  const lines: string[] = [open];
  let cur = '';
  for (const x of xs.map(String)) {
    if (cur && cur.length + x.length + 2 > max - 4) {
      lines.push('    ' + cur + ',');
      cur = '';
    }
    cur = cur ? `${cur}, ${x}` : x;
  }
  lines.push('    ' + cur);
  lines.push(close.trimStart());
  return lines;
}

const NUT_WORDS = ['squirrel', 'acorn', 'walnut', 'chipmunk', 'peanut', 'hazelnut', 'pecan', 'attic', 'chestnut', 'birdfeeder'];
const NAMES = ['nuts', 'acorns', 'stash', 'cache', 'count', 'total'];

// ================================================================ C++

// ---------- T1
topic('cpp_arith', 'cpp', 1, 'Integer arithmetic', (L, rng) => {
  const s = cap(L);
  const neg = L >= 5 && rng() < 0.4;
  const a = ri(rng, 11, 30 + 8 * s) * (neg ? -1 : 1);
  const b = ri(rng, 2, 5 + Math.min(6, s));
  const c = ri(rng, 2, 6);
  const forms: [string, number, string][] = [
    ['a / b * b', cdiv(a, b) * b, 'Integer division drops the fraction before the multiply.'],
    ['a / b + a % b', cdiv(a, b) + cmod(a, b), 'Work out the quotient and the remainder separately.'],
    ['a % b * c + a / c', cmod(a, b) * c + cdiv(a, c), '% and / bind tighter than +, and both truncate.'],
    ['(a + c) / b - a % c', cdiv(a + c, b) - cmod(a, c), 'Parentheses first, then / and %, then the subtraction.'],
    ['a - a / b * b', a - cdiv(a, b) * b, 'This is the remainder written the long way.'],
  ];
  const [expr, value, hint] = pick(rng, forms);
  return cpp({
    params: { a, b, c, expr },
    body: [`int a = ${a}, b = ${b}, c = ${c};`, `std::cout << ${expr};`],
    value,
    hint: neg ? `${hint} In C++, / truncates toward zero and % keeps the sign of the left operand.` : hint,
    explain: (ans) => `${expr} with a=${a}, b=${b}, c=${c}: a/b=${cdiv(a, b)}, a%b=${cmod(a, b)}, a/c=${cdiv(a, c)}, a%c=${cmod(a, c)} → ${ans}`,
    near: [value + 1, value - 1, Math.round(a / b) * b, (a / b) * b],
  });
});

topic('cpp_incr', 'cpp', 1, 'Pre- and post-increment', (L, rng) => {
  const s = cap(L);
  const x0 = ri(rng, 2, 9 + s);
  const k = ri(rng, 2, 5);
  const v = pick(rng, ['a', 'b', 'c']);
  let x = x0;
  let body: string[];
  let value: number;
  if (v === 'a') {
    const y = x * k; // y = x++ * k
    x += 1;
    x += 1; // ++x
    const z = x + y;
    value = z;
    body = [`int x = ${x0};`, `int y = x++ * ${k};`, 'int z = ++x + y;', 'std::cout << z;'];
  } else if (v === 'b') {
    x += 1; // ++x
    const y = x * k;
    const z = x; // z = x--
    x -= 1;
    value = y + z + x;
    body = [`int x = ${x0};`, `int y = ++x * ${k};`, 'int z = x--;', 'std::cout << y + z + x;'];
  } else {
    let t = 0;
    for (let i = 0; i < k; i++) t += x++;
    value = t * 10 + (x - x0);
    body = [`int x = ${x0}, t = 0;`, `for (int i = 0; i < ${k}; i++)`, '    t += x++;', 'std::cout << t * 10 + (x - ' + x0 + ');'];
  }
  return cpp({
    params: { v, x0, k },
    body,
    value,
    hint: 'x++ hands back the old value and then adds one; ++x adds one first and hands back the new value.',
    explain: (a) => `Track x line by line (it starts at ${x0}); the printed value is ${a}.`,
    near: [value + 1, value - 1, value + k],
  });
});

topic('cpp_for', 'cpp', 1, 'For loops', (L, rng) => {
  const s = cap(L);
  const A = ri(rng, 0, 6);
  const B = ri(rng, 10, 18 + 5 * s);
  const S = ri(rng, 2, 3 + Math.floor(s / 3));
  const le = rng() < 0.5;
  const v = pick(rng, ['sum', 'count', 'evens']);
  let value = 0;
  const cond = le ? `i <= ${B}` : `i < ${B}`;
  const inRange = (i: number) => (le ? i <= B : i < B);
  let line: string;
  if (v === 'sum') {
    for (let i = A; inRange(i); i += S) value += i;
    line = '    s += i;';
  } else if (v === 'count') {
    for (let i = A; inRange(i); i += S) value++;
    line = '    ++s;';
  } else {
    for (let i = A; inRange(i); i += S) if (i % 2 === 0) value += i;
    line = '    if (i % 2 == 0) s += i;';
  }
  return cpp({
    params: { v, A, B, S, le: le ? 1 : 0 },
    body: ['int s = 0;', `for (int i = ${A}; ${cond}; i += ${S})`, line, 'std::cout << s;'],
    value,
    hint: `List the values of i: start at ${A}, step by ${S}, and check whether the bound includes the end.`,
    explain: (a) => `i takes ${A}, ${A + S}, ${A + 2 * S}, … while ${cond}; s = ${a}`,
    near: [value + B, value - A, value + S],
  });
});

// ---------- T2
topic('cpp_vector', 'cpp', 2, 'std::vector', (L, rng) => {
  const s = cap(L);
  const n = ri(rng, 3, 5);
  const init = Array.from({ length: n }, () => ri(rng, 1, 9 + s));
  const v = init.slice();
  const ops: string[] = [];
  const nOps = ri(rng, 2, 3 + Math.min(3, Math.floor(s / 3)));
  for (let k = 0; k < nOps; k++) {
    const r = rng();
    if (r < 0.4) {
      const x = ri(rng, 1, 20 + s);
      v.push(x);
      ops.push(`v.push_back(${x});`);
    } else if (r < 0.6 && v.length > 2) {
      v.pop();
      ops.push('v.pop_back();');
    } else {
      const i = ri(rng, 0, v.length - 1);
      const d = ri(rng, 2, 9);
      v[i] += d;
      ops.push(`v[${i}] += ${d};`);
    }
  }
  const ask = pick(rng, ['size', 'back', 'sum', 'front']);
  let line: string;
  let value: number;
  if (ask === 'size') {
    line = 'std::cout << v.size() * 100 + v.back();';
    value = v.length * 100 + v[v.length - 1];
  } else if (ask === 'back') {
    line = 'std::cout << v.back() - v[1];';
    value = v[v.length - 1] - v[1];
  } else if (ask === 'front') {
    line = 'std::cout << v.front() * v.size();';
    value = v[0] * v.length;
  } else {
    line = 'int t = 0; for (int x : v) t += x;';
    value = v.reduce((a, b) => a + b, 0);
  }
  const body = [...wrapList('std::vector<int> v{', init, '};'), ...ops, ...(ask === 'sum' ? [line, 'std::cout << t;'] : [line])];
  return cpp({
    params: { ask, init: list(init), ops: ops.join(' ') },
    body,
    value,
    hint: 'Write the vector out after every line: push_back appends, pop_back removes the last element, v[i] is 0-based.',
    explain: (a) => `Final v = {${list(v)}} → ${a}`,
    near: [value + 1, value - 1, value + 100],
  });
});

topic('cpp_refptr', 'cpp', 2, 'References and pointers', (L, rng) => {
  const s = cap(L);
  const a0 = ri(rng, 2, 9 + s);
  const b0 = ri(rng, 2, 9 + s);
  const k = ri(rng, 2, 4);
  const d = ri(rng, 1, 9);
  const v = pick(rng, ['ref', 'swap', 'repoint']);
  let a = a0;
  let b = b0;
  let body: string[];
  let value: number;
  if (v === 'ref') {
    a += d; // r += d
    a *= k; // *p *= k
    value = a;
    body = [`int a = ${a0};`, 'int& r = a;', 'int* p = &a;', `r += ${d};`, `*p *= ${k};`, 'std::cout << a;'];
  } else if (v === 'swap') {
    // void f(int x, int& y) { x += d; y *= k; }
    b *= k;
    value = a * 100 + b;
    body = [`int a = ${a0}, b = ${b0};`, 'f(a, b);', 'std::cout << a * 100 + b;'];
    return cpp({
      params: { v, a0, b0, k, d },
      pre: [`void f(int x, int& y) {`, `    x += ${d};`, `    y *= ${k};`, '}'],
      body,
      value,
      hint: 'A parameter passed by value is a copy; only the reference parameter changes the caller\'s variable.',
      explain: (ans) => `a stays ${a0}, b becomes ${b0}×${k} = ${b}; ${a0}×100 + ${b} = ${ans}`,
      near: [(a0 + d) * 100 + b, a0 * 100 + b0, (a0 + d) * 100 + b0],
    });
  } else {
    // int* p = &a; *p += d; p = &b; *p = *p * k + a;
    a += d;
    b = b * k + a;
    value = a + b;
    body = [`int a = ${a0}, b = ${b0};`, 'int* p = &a;', `*p += ${d};`, 'p = &b;', `*p = *p * ${k} + a;`, 'std::cout << a + b;'];
  }
  return cpp({
    params: { v, a0, b0, k, d },
    body,
    value,
    hint: 'A reference is another name for the same int; *p changes whatever p points at right now.',
    explain: (ans) => `After the updates a = ${a}, b = ${b}; printed ${ans}`,
    near: [value + d, value - d, value * k],
  });
});

topic('cpp_while', 'cpp', 2, 'While loops', (L, rng) => {
  const s = cap(L);
  const v = pick(rng, ['halve', 'digits', 'collatz']);
  let n0: number;
  let value = 0;
  let body: string[];
  let hint: string;
  if (v === 'halve') {
    n0 = ri(rng, 20, 200 * s);
    let n = n0;
    while (n > 1) {
      n = Math.floor(n / 2);
      value++;
    }
    body = [`int n = ${n0}, c = 0;`, 'while (n > 1) {', '    n /= 2;', '    ++c;', '}', 'std::cout << c;'];
    hint = 'Each pass halves n (rounding down). Count halvings until n reaches 1; compare with powers of two.';
  } else if (v === 'digits') {
    n0 = ri(rng, 100, 10 ** Math.min(9, 3 + Math.floor(s / 2)));
    let n = n0;
    while (n > 0) {
      value += n % 10;
      n = Math.floor(n / 10);
    }
    body = [`int n = ${n0}, s = 0;`, 'while (n > 0) {', '    s += n % 10;', '    n /= 10;', '}', 'std::cout << s;'];
    hint = 'n % 10 is the last digit and n /= 10 drops it.';
  } else {
    n0 = ri(rng, 3, 12 + 2 * s);
    let n = n0;
    while (n !== 1) {
      n = n % 2 ? 3 * n + 1 : n / 2;
      value++;
    }
    body = [`int n = ${n0}, c = 0;`, 'while (n != 1) {', '    n = n % 2 ? 3 * n + 1 : n / 2;', '    ++c;', '}', 'std::cout << c;'];
    hint = 'Odd: 3n + 1. Even: halve. Count the steps until you reach 1.';
  }
  return cpp({ params: { v, n0 }, body, value, hint, explain: (a) => `Stepping from n = ${n0} gives ${a}.`, near: [value + 1, value - 1] });
});

topic('cpp_sizeof', 'cpp', 2, 'sizeof', (L, rng) => {
  const s = cap(L);
  const types: [string, number][] = [['char', 1], ['short', 2], ['int', 4], ['double', 8], ['long long', 8]];
  const [t, sz] = pick(rng, types);
  const v = pick(rng, ['array', 'std::array', 'count', '2d']);
  const N = ri(rng, 3, 12 + 2 * s);
  const M = ri(rng, 2, 9);
  let body: string[];
  let value: number;
  if (v === 'array') {
    body = [`${t} a[${N}];`, 'std::cout << sizeof(a);'];
    value = N * sz;
  } else if (v === 'std::array') {
    body = [`std::array<${t}, ${N}> a{};`, 'std::cout << sizeof(a);'];
    value = N * sz;
  } else if (v === 'count') {
    body = [`${t} a[${N}];`, 'std::cout << sizeof(a) / sizeof(a[0]);'];
    value = N;
  } else {
    body = [`${t} g[${N}][${M}];`, 'std::cout << sizeof(g[0]) + sizeof(g);'];
    value = M * sz + N * M * sz;
  }
  return cpp({
    params: { v, t, N, M },
    body,
    value,
    given: ['typical 64-bit platform: char 1, short 2, int 4, double 8, long long 8 bytes'],
    hint: 'sizeof an array is element count × element size; g[0] is one whole row.',
    explain: (a) => `${t} is ${sz} bytes → ${a}`,
    near: [N, N * 4, value * 2],
  });
});

// ---------- T3
topic('cpp_recur', 'cpp', 3, 'Recursion', (L, rng) => {
  const s = cap(L);
  const v = pick(rng, L >= 6 ? ['fib', 'digits', 'pow', 'calls', 'gcd'] : ['fib', 'digits', 'pow']);
  if (v === 'fib') {
    const n = ri(rng, 4, Math.min(24, 7 + s));
    const f = (k: number): number => (k <= 1 ? 1 : f(k - 1) + f(k - 2));
    const value = f(n);
    return cpp({
      params: { v, n },
      pre: ['int f(int n) {', '    return n <= 1 ? 1 : f(n - 1) + f(n - 2);', '}'],
      body: [`std::cout << f(${n});`],
      value,
      hint: 'f(0) and f(1) are both 1; build up f(2), f(3), … from the bottom rather than expanding the tree.',
      explain: (a) => `1, 1, 2, 3, 5, 8, … f(${n}) = ${a}`,
      near: [f(n - 1), f(n + 1), value + 1],
    });
  }
  if (v === 'digits') {
    const n = ri(rng, 1000, 10 ** Math.min(9, 4 + Math.floor(s / 3)));
    const g = (k: number): number => (k === 0 ? 0 : (k % 10) + g(Math.floor(k / 10)));
    const value = g(n);
    return cpp({
      params: { v, n },
      pre: ['int g(int n) {', '    return n == 0 ? 0 : n % 10 + g(n / 10);', '}'],
      body: [`std::cout << g(${n});`],
      value,
      hint: 'Each call peels off the last digit and recurses on the rest.',
      explain: (a) => `digit sum of ${n} = ${a}`,
      near: [value + 1, value - 1],
    });
  }
  if (v === 'pow') {
    const b = ri(rng, 2, 5);
    const e = ri(rng, 3, Math.min(13, 4 + Math.floor(s / 2)));
    const m = ri(rng, 3, 9) * 100 + ri(rng, 1, 99);
    let value = 1;
    for (let i = 0; i < e; i++) value = (value * b) % m;
    return cpp({
      params: { v, b, e, m },
      pre: ['int p(int b, int e, int m) {', '    if (e == 0) return 1;', '    return b * p(b, e - 1, m) % m;', '}'],
      body: [`std::cout << p(${b}, ${e}, ${m});`],
      value,
      hint: `Unroll from e = 0: each level multiplies by ${b} and reduces mod ${m}.`,
      explain: (a) => `${b}^${e} mod ${m} = ${a}`,
      near: [b ** e, value + b, (value * b) % m],
    });
  }
  if (v === 'calls') {
    const n = ri(rng, 4, Math.min(20, 5 + Math.floor(s / 2)));
    const c = (k: number): number => (k <= 1 ? 1 : 1 + c(k - 1) + c(k - 2));
    const value = c(n);
    return cpp({
      params: { v, n },
      pre: ['int calls = 0;', 'int f(int n) {', '    ++calls;', '    return n <= 1 ? n : f(n - 1) + f(n - 2);', '}'],
      body: [`f(${n});`, 'std::cout << calls;'],
      value,
      hint: 'calls(n) = 1 + calls(n − 1) + calls(n − 2), with calls(0) = calls(1) = 1.',
      explain: (a) => `calls(${n}) = ${a}`,
      near: [c(n - 1), value + 1, value - 1],
    });
  }
  const a0 = ri(rng, 30, 200 + 40 * s);
  const b0 = ri(rng, 12, 150 + 30 * s);
  let depth = 0;
  const gg = (a: number, b: number): number => {
    depth++;
    return b === 0 ? a : gg(b, a % b);
  };
  const g = gg(a0, b0);
  const value = g * 100 + depth;
  return cpp({
    params: { v, a0, b0 },
    pre: ['int depth = 0;', 'int gcd(int a, int b) {', '    ++depth;', '    return b == 0 ? a : gcd(b, a % b);', '}'],
    body: [`int g = gcd(${a0}, ${b0});`, 'std::cout << g * 100 + depth;'],
    value,
    hint: "Euclid: (a, b) → (b, a % b) until b is 0. Count every call, the last one included.",
    explain: (a) => `gcd = ${g} after ${depth} calls → ${a}`,
    near: [g * 100 + depth - 1, g * 100 + depth + 1, g],
  });
});

topic('cpp_string', 'cpp', 3, 'std::string', (L, rng) => {
  const w = pick(rng, NUT_WORDS);
  const v = pick(rng, ['find', 'substr', 'count', 'append', 'rfind']);
  const ch = pick(rng, [...new Set(w.split(''))]);
  let body: string[];
  let value: number;
  let hint: string;
  if (v === 'find') {
    value = w.indexOf(ch) * 10 + w.length;
    body = [`std::string s = "${w}";`, `std::cout << s.find('${ch}') * 10 + s.size();`];
    hint = 'find returns the 0-based index of the first match; size counts characters.';
  } else if (v === 'rfind') {
    value = w.lastIndexOf(ch) - w.indexOf(ch);
    body = [`std::string s = "${w}";`, `std::cout << s.rfind('${ch}') - s.find('${ch}');`];
    hint = 'rfind finds the last match, find the first; both are 0-based.';
  } else if (v === 'substr') {
    const pos = ri(rng, 0, w.length - 2);
    const len = ri(rng, 2, w.length + 2);
    const sub = w.substr(pos, len);
    value = sub.length * 100 + pos;
    body = [`std::string s = "${w}";`, `std::string t = s.substr(${pos}, ${len});`, `std::cout << t.size() * 100 + ${pos};`];
    hint = 'substr(pos, len) stops early at the end of the string.';
  } else if (v === 'count') {
    value = w.split('').filter((c) => c === ch).length;
    body = [`std::string s = "${w}";`, `std::cout << std::count(s.begin(), s.end(), '${ch}');`];
    hint = 'Count how many characters are equal to that one.';
  } else {
    const tail = pick(rng, ['s', '!', 'ies', 'pie']);
    const k = ri(rng, 2, 4);
    let s2 = w;
    for (let i = 0; i < k; i++) s2 += tail;
    value = s2.length;
    body = [`std::string s = "${w}";`, `for (int i = 0; i < ${k}; i++)`, `    s += "${tail}";`, 'std::cout << s.size();'];
    hint = 'Each += appends the whole literal.';
  }
  return cpp({ params: { v, w, ch }, body, value, hint, explain: (a) => `s = "${w}" → ${a}`, near: [value + 1, value - 1, w.length] });
});

topic('cpp_stack', 'cpp', 3, 'Stacks and queues', (L, rng) => {
  const s = cap(L);
  const isQ = rng() < 0.5;
  const ops: string[] = [];
  const box: number[] = [];
  const n = ri(rng, 5, 7 + Math.min(5, Math.floor(s / 2)));
  for (let k = 0; k < n; k++) {
    if (box.length > 1 && rng() < 0.4) {
      if (isQ) box.shift();
      else box.pop();
      ops.push('c.pop();');
    } else {
      const x = ri(rng, 1, 9 + s);
      box.push(x);
      ops.push(`c.push(${x});`);
    }
  }
  if (!box.length) {
    box.push(7);
    ops.push('c.push(7);');
  }
  const top = isQ ? box[0] : box[box.length - 1];
  const value = top * 10 + box.length;
  return cpp({
    params: { isQ: isQ ? 1 : 0, ops: ops.join(' ') },
    body: [isQ ? 'std::queue<int> c;' : 'std::stack<int> c;', ...ops, `std::cout << c.${isQ ? 'front' : 'top'}() * 10 + c.size();`],
    value,
    hint: isQ ? 'A queue is first in, first out: pop removes the oldest element.' : 'A stack is last in, first out: pop removes the newest element.',
    explain: (a) => `Remaining ${isQ ? 'front→back' : 'bottom→top'}: ${list(box)} → ${a}`,
    near: [(isQ ? box[box.length - 1] : box[0]) * 10 + box.length, value + 1, value - 10],
  });
});

topic('cpp_lifetime', 'cpp', 3, 'Constructors and destructors', (L, rng) => {
  const pre = ['struct Nut {', '    static int alive, made;', '    Nut() { ++alive; ++made; }', '    ~Nut() { --alive; }', '};', 'int Nut::alive = 0, Nut::made = 0;'];
  const a = ri(rng, 1, 3);
  const b = ri(rng, 1, 3);
  const c = ri(rng, 2, 5);
  const heap = L >= 5 && rng() < 0.6;
  const del = heap ? ri(rng, 0, 1) : 0;
  const body = [`Nut x[${a}];`, '{', `    Nut y[${b}];`, '}', ...(heap ? [`Nut* p = new Nut[${c}];`, ...(del ? ['delete[] p;'] : [])] : [`Nut z[${c}];`]), 'std::cout << Nut::made * 100 + Nut::alive;'];
  const made = a + b + c;
  const alive = a + c - (heap && del ? c : 0);
  const value = made * 100 + alive;
  return cpp({
    params: { a, b, c, heap: heap ? 1 : 0, del },
    pre,
    body,
    value,
    hint: 'Every element of an array is constructed. Objects in an inner { } are destroyed at its closing brace; heap objects live until delete.',
    explain: (ans) => `made = ${made}, still alive at the print = ${alive} → ${ans}`,
    near: [made * 100 + made, made * 100 + alive + b, value + 1],
  });
});

// ---------- T4
topic('cpp_map', 'cpp', 4, 'std::map and std::set', (L, rng) => {
  const s = cap(L);
  const pool = shuffle(rng, ['oak', 'elm', 'ash', 'fir', 'yew', 'pine', 'maple']).slice(0, ri(rng, 3, 5));
  const n = ri(rng, 6, 9 + Math.min(6, Math.floor(s / 2)));
  const words = Array.from({ length: n }, () => pick(rng, pool));
  const useSet = rng() < 0.35;
  const key = pick(rng, words);
  const counts = new Map<string, number>();
  for (const w of words) counts.set(w, (counts.get(w) ?? 0) + 1);
  // the word list, wrapped so no code line gets too long
  const litLines: string[] = [];
  let cur = '';
  for (const w of words.map((x) => `"${x}"`)) {
    if (cur && cur.length + w.length > 34) {
      litLines.push(cur + ',');
      cur = '';
    }
    cur = cur ? `${cur}, ${w}` : w;
  }
  litLines.push(cur);
  const wDecl = ['std::vector<std::string> w{', ...litLines.map((l) => '    ' + l), '};'];
  if (useSet) {
    const value = counts.size;
    return cpp({
      params: { useSet: 1, words: words.join(' ') },
      body: [...wDecl, 'std::set<std::string> s(w.begin(), w.end());', 'std::cout << s.size();'],
      value,
      hint: 'A set keeps one copy of each distinct value.',
      explain: (a) => `distinct trees: ${[...counts.keys()].join(', ')} → ${a}`,
      near: [n, value + 1, value - 1],
    });
  }
  const value = counts.size * 10 + (counts.get(key) ?? 0);
  return cpp({
    params: { useSet: 0, words: words.join(' '), key },
    body: [...wDecl, 'std::map<std::string, int> m;', 'for (auto& x : w) ++m[x];', `std::cout << m.size() * 10 + m["${key}"];`],
    value,
    hint: 'm[x] creates the key with value 0 the first time; size counts distinct keys.',
    explain: (a) => `${counts.size} distinct keys, "${key}" seen ${counts.get(key)} times → ${a}`,
    near: [n * 10 + (counts.get(key) ?? 0), value + 1, value - 10],
  });
});

topic('cpp_virtual', 'cpp', 4, 'Virtual functions', (L, rng) => {
  const A = ri(rng, 1, 9);
  const B = ri(rng, 10, 19);
  const C = ri(rng, 20, 29);
  const D = ri(rng, 30, 39);
  const viaRef = rng() < 0.5;
  const pre = [
    'struct Animal {',
    `    virtual int f() { return ${A}; }`,
    `    int g() { return ${B}; }`,
    '    virtual ~Animal() {}',
    '};',
    'struct Squirrel : Animal {',
    `    int f() override { return ${C}; }`,
    `    int g() { return ${D}; }`,
    '};',
  ];
  const v = pick(rng, ['base', 'both', 'slice']);
  let body: string[];
  let value: number;
  if (v === 'base') {
    body = ['Squirrel s;', viaRef ? 'Animal& p = s;' : 'Animal* p = &s;', `std::cout << p${viaRef ? '.' : '->'}f() * 100 + p${viaRef ? '.' : '->'}g();`];
    value = C * 100 + B;
  } else if (v === 'both') {
    body = ['Squirrel s;', 'Animal* p = &s;', 'std::cout << s.g() * 100 + p->g();'];
    value = D * 100 + B;
  } else {
    body = ['Squirrel s;', 'Animal a = s;', 'std::cout << a.f() * 100 + s.f();'];
    value = A * 100 + C;
  }
  return cpp({
    params: { v, A, B, C, D, viaRef: viaRef ? 1 : 0 },
    pre,
    body,
    value,
    hint: 'Virtual calls through a base pointer or reference use the real object type; non-virtual calls use the static type. Copying into a plain Animal slices the object.',
    explain: (a) => `→ ${a}`,
    near: [A * 100 + B, C * 100 + D, D * 100 + C],
  });
});

topic('cpp_algo', 'cpp', 4, '<algorithm>', (L, rng) => {
  const s = cap(L);
  const n = ri(rng, 5, 7 + Math.min(5, Math.floor(s / 3)));
  const v0 = Array.from({ length: n }, () => ri(rng, 1, 30 + 5 * s));
  const v = pick(rng, ['sort', 'count_if', 'accumulate', 'max_element', 'unique']);
  const head = wrapList('std::vector<int> v{', v0, '};');
  let body: string[];
  let value: number;
  let hint: string;
  if (v === 'sort') {
    const k = ri(rng, 0, n - 1);
    const sorted = v0.slice().sort((a, b) => b - a);
    body = [...head, 'std::sort(v.begin(), v.end(),', '          std::greater<int>());', `std::cout << v[${k}];`];
    value = sorted[k];
    hint = 'std::greater sorts largest first; then index from 0.';
  } else if (v === 'count_if') {
    const t = ri(rng, 5, 25 + 4 * s);
    body = [...head, `std::cout << std::count_if(v.begin(), v.end(),`, `    [](int x) { return x > ${t} && x % 2; });`];
    value = v0.filter((x) => x > t && x % 2 === 1).length;
    hint = 'Count elements that are both above the threshold and odd.';
  } else if (v === 'accumulate') {
    const init = ri(rng, 0, 20);
    body = [...head, 'std::cout << std::accumulate(', `    v.begin(), v.end(), ${init});`];
    value = v0.reduce((a, b) => a + b, init);
    hint = 'accumulate adds every element to the starting value.';
  } else if (v === 'max_element') {
    body = [...head, 'auto it = std::max_element(v.begin(), v.end());', 'std::cout << (it - v.begin()) * 1000 + *it;'];
    const mx = Math.max(...v0);
    value = v0.indexOf(mx) * 1000 + mx;
    hint = 'max_element points at the first largest value; it − begin() is its 0-based index.';
  } else {
    const w0 = v0.slice().sort((a, b) => a - b);
    // add a few repeats so unique has work to do
    for (let i = 0; i < 2; i++) w0.splice(ri(rng, 0, w0.length - 1), 0, w0[ri(rng, 0, w0.length - 1)]);
    w0.sort((a, b) => a - b);
    body = [...wrapList('std::vector<int> v{', w0, '};'), 'auto e = std::unique(v.begin(), v.end());', 'std::cout << (e - v.begin());'];
    value = new Set(w0).size;
    hint = 'On a sorted range, unique keeps one of each run of equal values; e marks the new logical end.';
  }
  return cpp({ params: { v, v0: list(v0) }, body, value, hint, explain: (a) => `→ ${a}`, near: [value + 1, value - 1] });
});

// ---------- T5
topic('cpp_ptrarith', 'cpp', 5, 'Pointer arithmetic', (L, rng) => {
  const s = cap(L);
  const n = ri(rng, 6, 9);
  const a = Array.from({ length: n }, () => ri(rng, 1, 20 + 3 * s));
  const k = ri(rng, 2, n - 3);
  const m = ri(rng, 1, n - 1 - k);
  const v = pick(rng, ['offset', 'diff', 'walk']);
  let body: string[];
  let value: number;
  if (v === 'offset') {
    body = [...wrapList('int a[] = {', a, '};'), `int* p = a + ${k};`, 'std::cout << *(p + 1) * 100 + p[-1];'];
    value = a[k + 1] * 100 + a[k - 1];
  } else if (v === 'diff') {
    body = [...wrapList('int a[] = {', a, '};'), `int* p = &a[${k}];`, `int* q = p + ${m};`, 'std::cout << (q - p) * 100 + *q;'];
    value = m * 100 + a[k + m];
  } else {
    let t = 0;
    for (let i = 0; i < n; i += 2) t += a[i];
    body = [...wrapList('int a[] = {', a, '};'), 'int t = 0;', `for (int* p = a; p < a + ${n}; p += 2)`, '    t += *p;', 'std::cout << t;'];
    value = t;
  }
  return cpp({
    params: { v, a: list(a), k, m },
    body,
    value,
    hint: 'p + 1 moves one element (not one byte); p[-1] is the element just before p; q − p counts elements.',
    explain: (ans) => `a = {${list(a)}} → ${ans}`,
    near: [value + 100, value - 1, value + 1],
  });
});

topic('cpp_copies', 'cpp', 5, 'Copies and references', (L, rng) => {
  const pre = [
    'struct Nut {',
    '    static int copies;',
    '    Nut() {}',
    '    Nut(const Nut&) { ++copies; }',
    '};',
    'int Nut::copies = 0;',
    'void byVal(Nut n) {}',
    'void byRef(const Nut& n) {}',
  ];
  const a = ri(rng, 1, 4);
  const b = ri(rng, 1, 4);
  const c = ri(rng, 1, 3);
  const e = ri(rng, 0, 2);
  const body = [
    'Nut x;',
    'std::vector<Nut> v;',
    'v.reserve(16);',
    `for (int i = 0; i < ${a}; i++) byVal(x);`,
    `for (int i = 0; i < ${b}; i++) byRef(x);`,
    `for (int i = 0; i < ${c}; i++) v.push_back(x);`,
    ...(e ? [`for (int i = 0; i < ${e}; i++) Nut y = x;`] : []),
    'std::cout << Nut::copies;',
  ];
  const value = a + c + e;
  return cpp({
    params: { a, b, c, e },
    pre,
    body,
    value,
    hint: 'Passing by value copies; passing by const reference does not. push_back of a named object copies it (reserve means no reallocation copies).',
    explain: (ans) => `${a} by value + ${c} push_backs${e ? ` + ${e} copy-inits` : ''} = ${ans}`,
    near: [value + b, a + b + c, value - c],
  });
});

topic('cpp_overload', 'cpp', 5, 'Overload resolution', (L, rng) => {
  const vi = ri(rng, 1, 9);
  const vd = ri(rng, 10, 99);
  const vc = ri(rng, 100, 999);
  const pre = [`int f(int) { return ${vi}; }`, `int f(double) { return ${vd}; }`, `int f(char) { return ${vc}; }`];
  const args: [string, number][] = [
    ['3', vi], ['2.5', vd], ["'q'", vc], ['true', vi], ['3.0f', vd], ['(short)4', vi], ['7L * 0 + 1.0', vd],
  ];
  const chosen = shuffle(rng, args).slice(0, ri(rng, 2, 3));
  const value = chosen.reduce((t, [, r]) => t + r, 0);
  return cpp({
    params: { args: chosen.map(([x]) => x).join(' | ') },
    pre,
    body: [`std::cout << ${chosen.map(([x]) => `f(${x})`).join(' + ')};`],
    value,
    hint: 'Exact matches win, then promotions: bool and short promote to int, float promotes to double; a char literal is a char.',
    explain: (a) => chosen.map(([x, r]) => `f(${x}) → ${r}`).join(', ') + ` → ${a}`,
    near: [value + vi, value - vi, chosen.length * vi],
  });
});

topic('cpp_bits', 'cpp', 5, 'Bits in C++', (L, rng) => {
  const s = cap(L);
  const x = ri(rng, 16, 2 ** Math.min(16, 8 + Math.floor(s / 2)) - 1);
  const v = pick(rng, ['count', 'lowbit', 'clear', 'field']);
  let body: string[];
  let value: number;
  let hint: string;
  if (v === 'count') {
    body = [`unsigned x = ${x};`, 'std::cout << std::bitset<16>(x).count();'];
    value = x.toString(2).split('').filter((c) => c === '1').length;
    hint = 'Write x in binary and count the 1 bits.';
  } else if (v === 'lowbit') {
    body = [`int x = ${x};`, 'std::cout << (x & -x);'];
    value = x & -x;
    hint = "x & -x keeps only the lowest set bit (two's complement).";
  } else if (v === 'clear') {
    body = [`unsigned x = ${x};`, 'int c = 0;', 'while (x) { x &= x - 1; ++c; }', 'std::cout << c * 1000 + x;'];
    value = x.toString(2).split('').filter((c) => c === '1').length * 1000;
    hint = 'x &= x − 1 clears the lowest set bit each pass.';
  } else {
    const sh = ri(rng, 1, 6);
    body = [`unsigned x = ${x};`, `std::cout << ((x >> ${sh}) & 0xF);`];
    value = (x >>> sh) & 0xf;
    hint = `Shift right by ${sh}, then keep the low four bits.`;
  }
  return cpp({ params: { v, x }, body, value, hint, explain: (a) => `x = ${x} = 0b${x.toString(2)} → ${a}`, near: [value + 1, value - 1, value * 2] });
});

// ---------- T6
topic('cpp_template', 'cpp', 6, 'Templates and constexpr', (L, rng) => {
  const s = cap(L);
  const v = pick(rng, ['sum', 'fact', 'constexpr']);
  if (v === 'sum') {
    const N = ri(rng, 5, 20 + 3 * s);
    const K = ri(rng, 1, 4);
    let value = 0;
    for (let n = 1; n <= N; n++) value += n * K;
    return cpp({
      params: { v, N, K },
      pre: [
        'template <int N> struct S {',
        `    static const int value = N * ${K} + S<N - 1>::value;`,
        '};',
        'template <> struct S<0> {', '    static const int value = 0;', '};',
      ],
      body: [`std::cout << S<${N}>::value;`],
      value,
      hint: `The compiler unrolls S<N> down to the S<0> specialisation: ${K}·(1 + 2 + … + N).`,
      explain: (a) => `${K} × ${N}·${N + 1}/2 = ${a}`,
      near: [value - N * K, value + K, (N * N * K) / 2],
    });
  }
  if (v === 'fact') {
    const N = ri(rng, 4, 10);
    const M = ri(rng, 7, 997);
    let value = 1;
    for (let n = 2; n <= N; n++) value *= n;
    value %= M;
    return cpp({
      params: { v, N, M },
      pre: ['template <int N> struct F {', '    static const long value = N * F<N - 1>::value;', '};', 'template <> struct F<0> {', '    static const long value = 1;', '};'],
      body: [`std::cout << F<${N}>::value % ${M};`],
      value,
      hint: 'F<N> is N factorial, worked out at compile time.',
      explain: (a) => `${N}! mod ${M} = ${a}`,
      near: [value + 1, value - 1],
    });
  }
  const b = ri(rng, 2, 4);
  const e = ri(rng, 3, 10);
  const m = ri(rng, 50, 999);
  let value = 1;
  for (let i = 0; i < e; i++) value = (value * b) % m;
  return cpp({
    params: { v, b, e, m },
    pre: ['constexpr int pw(int b, int e, int m) {', '    int r = 1;', '    while (e--) r = r * b % m;', '    return r;', '}', `static_assert(pw(${b}, 0, ${m}) == 1);`],
    body: [`constexpr int k = pw(${b}, ${e}, ${m});`, 'std::cout << k;'],
    value,
    hint: 'Run the loop by hand; the % keeps r below m after each step.',
    explain: (a) => `${b}^${e} mod ${m} = ${a}`,
    near: [b ** e, value + 1],
  });
});

topic('cpp_lambda', 'cpp', 6, 'Lambdas and captures', (L, rng) => {
  const k0 = ri(rng, 2, 9);
  const k1 = ri(rng, 10, 30);
  const x = ri(rng, 1, 20);
  const v = pick(rng, ['value', 'ref', 'mutable']);
  let body: string[];
  let value: number;
  if (v === 'value') {
    body = [`int k = ${k0};`, 'auto add = [k](int x) { return x + k; };', `k = ${k1};`, `std::cout << add(${x});`];
    value = x + k0;
  } else if (v === 'ref') {
    body = [`int k = ${k0};`, 'auto add = [&k](int x) { return x + k; };', `k = ${k1};`, `std::cout << add(${x});`];
    value = x + k1;
  } else {
    body = [`int k = ${k0};`, 'auto f = [k]() mutable { return ++k; };', 'f(); f();', `std::cout << f() * 100 + k;`];
    value = (k0 + 3) * 100 + k0;
  }
  return cpp({
    params: { v, k0, k1, x },
    body,
    value,
    hint: '[k] copies k when the lambda is created; [&k] refers to the live variable. A mutable lambda changes only its own copy.',
    explain: (a) => `→ ${a}`,
    near: [x + k0, x + k1, (k0 + 3) * 100 + k0 + 3],
  });
});

topic('cpp_shared', 'cpp', 6, 'Smart pointers', (L, rng) => {
  const n = ri(rng, 1, 3);
  const inner = ri(rng, 1, 3);
  const reset = rng() < 0.5;
  const body = [
    'auto a = std::make_shared<int>(42);',
    ...Array.from({ length: n }, (_, i) => `auto b${i} = a;`),
    '{',
    ...Array.from({ length: inner }, (_, i) => `    auto c${i} = a;`),
    '    std::cout << a.use_count() * 10;',
    '}',
    ...(reset ? ['b0.reset();'] : []),
    'std::cout << a.use_count();',
  ];
  const first = 1 + n + inner;
  const last = 1 + n - (reset ? 1 : 0);
  // the program prints two numbers back to back: first*10 then last, read as one integer
  const value = Number(`${first * 10}${last}`);
  return cpp({
    params: { n, inner, reset: reset ? 1 : 0 },
    body,
    value,
    question: 'What does this C++ print? (Both outputs run together.)',
    hint: 'Every shared_ptr copy adds one owner; leaving the { } scope and reset() each remove owners.',
    explain: (a) => `inside: ${first} owners (prints ${first * 10}), after: ${last} → ${a}`,
    near: [Number(`${first}${last}`), Number(`${first * 10}${last + 1}`)],
  });
});

// ================================================================ CS

topic('cs_graph', 'cs', 1, 'Counting edges', (L, rng) => {
  const s = cap(L);
  const n = ri(rng, 4, 10 + 3 * s);
  const v = pick(rng, ['complete', 'tree', 'directed'] as const);
  const value = v === 'complete' ? (n * (n - 1)) / 2 : v === 'tree' ? n - 1 : n * (n - 1);
  const q = {
    complete: `How many edges does a complete undirected graph on ${n} vertices have?`,
    tree: `A tree has ${n} vertices. How many edges does it have?`,
    directed: `How many edges does a complete directed graph on ${n} vertices have (no self-loops)?`,
  }[v];
  return {
    params: { v, n },
    value,
    unit: 'edges',
    decimals: 0,
    exact: true,
    question: q,
    hint: { complete: 'Each vertex connects to every other one; each edge is counted from both ends.', tree: 'A tree is connected with no cycles.', directed: 'Every ordered pair (u, v) with u ≠ v is an edge.' }[v],
    explain: (a) => `→ ${a}`,
    near: [n * (n - 1), n, (n * (n + 1)) / 2],
  };
});

topic('cs_rpn', 'cs', 2, 'Postfix with a stack', (L, rng) => {
  const s = cap(L);
  const nOps = ri(rng, 2, 3 + Math.min(4, Math.floor(s / 2)));
  // build a random valid postfix expression with small numbers; no division
  const toks: string[] = [];
  let depth = 0;
  let used = 0;
  while (used < nOps || depth > 1) {
    if (depth >= 2 && (used >= nOps || rng() < 0.45)) {
      toks.push(pick(rng, ['+', '-', '*']));
      depth--;
      used++;
    } else {
      toks.push(String(ri(rng, 1, 9)));
      depth++;
    }
    if (used >= nOps && depth === 1) break;
  }
  const st: number[] = [];
  for (const t of toks) {
    if (/\d/.test(t)) st.push(Number(t));
    else {
      const b = st.pop()!;
      const a = st.pop()!;
      st.push(t === '+' ? a + b : t === '-' ? a - b : a * b);
    }
  }
  const value = st[0];
  const src = program([], [
    `std::string e = "${toks.join(' ')}";`,
    'std::istringstream in(e); std::string t; std::stack<long> s;',
    'while (in >> t) { if (isdigit(t[0])) s.push(stol(t)); else { long b = s.top(); s.pop(); long a = s.top(); s.pop();',
    "  s.push(t == \"+\" ? a + b : t == \"-\" ? a - b : a * b); } }",
    'std::cout << s.top();',
  ]);
  return {
    params: { expr: toks.join(' '), src },
    value,
    unit: OUT,
    decimals: 0,
    exact: true,
    question: `Evaluate the postfix (RPN) expression with a stack:  ${toks.join(' ')}`,
    hint: 'Push numbers. On an operator pop b, then a, and push a op b. Order matters for −.',
    explain: (a) => `Final stack value = ${a}`,
    near: [value + 1, -value, value - 1],
  };
});

topic('cs_heap', 'cs', 3, 'Binary heaps', (L, rng) => {
  const s = cap(L);
  const v = pick(rng, ['left', 'right', 'parent', 'height', 'leaves']);
  const i = ri(rng, 1, 30 + 20 * s);
  const n = ri(rng, 10, 100 * s + 50);
  let value: number;
  let question: string;
  let hint: string;
  if (v === 'left') {
    value = 2 * i + 1;
    question = `In a 0-indexed array heap, what is the index of the left child of index ${i}?`;
    hint = 'Children of i sit at 2i + 1 and 2i + 2.';
  } else if (v === 'right') {
    value = 2 * i + 2;
    question = `In a 0-indexed array heap, what is the index of the right child of index ${i}?`;
    hint = 'Children of i sit at 2i + 1 and 2i + 2.';
  } else if (v === 'parent') {
    value = Math.floor((i - 1) / 2);
    question = `In a 0-indexed array heap, what is the index of the parent of index ${i}?`;
    hint = 'Parent of i is (i − 1) / 2 with integer division.';
  } else if (v === 'height') {
    value = Math.floor(Math.log2(n));
    question = `A binary heap holds ${n} elements. What is its height (edges on the longest root-to-leaf path)?`;
    hint = 'A complete tree of height h holds between 2^h and 2^(h+1) − 1 nodes.';
  } else {
    value = n - Math.floor(n / 2);
    question = `A binary heap holds ${n} elements. How many of them are leaves?`;
    hint = 'In an array heap, indices n/2 … n − 1 (0-indexed, integer division) have no children.';
  }
  return { params: { v, i, n }, value, unit: 'index', decimals: 0, exact: true, question, hint, explain: (a) => `→ ${a}`, near: [value + 1, value - 1, 2 * i] };
});

topic('cs_bigo', 'cs', 3, 'Big-O scaling', (L, rng) => {
  const v = pick(rng, ['n', 'n2', 'n3', 'log']);
  const t = ri(rng, 2, 40);
  const k = pick(rng, [2, 3, 4, 10]);
  const n = pick(rng, [1000, 2000, 5000]);
  let value: number;
  let label: string;
  if (v === 'n') {
    value = t * k;
    label = 'O(n)';
  } else if (v === 'n2') {
    value = t * k * k;
    label = 'O(n²)';
  } else if (v === 'n3') {
    value = t * k ** 3;
    label = 'O(n³)';
  } else {
    // binary search steps: from n to n^2 doubles the log
    value = t * 2;
    label = 'O(log n)';
    return {
      params: { v, t, n },
      value,
      unit: 'ms',
      decimals: 0,
      exact: true,
      question: `An ${label} search takes ${t} ms on n = ${n} items. Roughly how long on n = ${n}² items?`,
      hint: 'log(n²) = 2·log(n).',
      explain: (a) => `${t} × 2 = ${a}`,
      near: [t * n, t + 2, t * 4],
    };
  }
  return {
    params: { v, t, k, n },
    value,
    unit: 'ms',
    decimals: 0,
    exact: true,
    question: `An ${label} algorithm takes ${t} ms on n = ${n}. Roughly how long on n = ${n * k}?`,
    hint: `The input grew ${k}×; scale the time by ${label === 'O(n)' ? 'k' : label === 'O(n²)' ? 'k²' : 'k³'}.`,
    explain: (a) => `→ ${a}`,
    near: [t * k, t * k * k, t * k ** 3].filter((x) => x !== value),
  };
});

topic('cs_bubble', 'cs', 4, 'Sorting work', (L, rng) => {
  const s = cap(L);
  const n = ri(rng, 5, 7 + Math.min(4, Math.floor(s / 3)));
  const a = shuffle(rng, Array.from({ length: n + 4 }, (_, i) => (i + 1) * ri(rng, 1, 3) + i)).slice(0, n);
  const v = pick(rng, ['swaps', 'passes']);
  let inv = 0;
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) if (a[i] > a[j]) inv++;
  // passes of bubble sort with early exit (a final clean pass counts)
  const b = a.slice();
  let passes = 0;
  for (;;) {
    passes++;
    let swapped = false;
    for (let j = 0; j + 1 < n; j++) {
      if (b[j] > b[j + 1]) {
        [b[j], b[j + 1]] = [b[j + 1], b[j]];
        swapped = true;
      }
    }
    if (!swapped) break;
  }
  const value = v === 'swaps' ? inv : passes;
  const src = program([], [
    `std::vector<int> a{${list(a)}}; int sw = 0, ps = 0;`,
    'for (;;) { ++ps; bool any = false; for (size_t j = 0; j + 1 < a.size(); j++) if (a[j] > a[j + 1]) { std::swap(a[j], a[j + 1]); ++sw; any = true; } if (!any) break; }',
    `std::cout << ${v === 'swaps' ? 'sw' : 'ps'};`,
  ]);
  return {
    params: { v, a: list(a), src },
    value,
    unit: v,
    decimals: 0,
    exact: true,
    question:
      v === 'swaps'
        ? `Bubble sort (ascending) runs on [${list(a)}]. How many swaps does it make in total?`
        : `Bubble sort (ascending, stops after a pass with no swaps) runs on [${list(a)}]. How many passes does it make, the final clean pass included?`,
    hint: v === 'swaps' ? 'Each swap fixes exactly one inversion: count the pairs that are out of order.' : 'Each pass carries the largest unsorted value to the end; simulate a few.',
    explain: (x) => `→ ${x}`,
    near: [value + 1, value - 1, n],
  };
});

topic('cs_bst', 'cs', 4, 'Binary search trees', (L, rng) => {
  const s = cap(L);
  const n = ri(rng, 6, 8 + Math.min(5, Math.floor(s / 2)));
  const keys = shuffle(rng, Array.from({ length: 60 }, (_, i) => i + 1)).slice(0, n);
  interface N { k: number; l?: N; r?: N }
  let root: N | undefined;
  const depthOf = new Map<number, number>();
  for (const k of keys) {
    let d = 0;
    if (!root) root = { k };
    else {
      let cur = root;
      for (;;) {
        d++;
        if (k < cur.k) {
          if (!cur.l) { cur.l = { k }; break; }
          cur = cur.l;
        } else {
          if (!cur.r) { cur.r = { k }; break; }
          cur = cur.r;
        }
      }
    }
    depthOf.set(k, d);
  }
  const height = Math.max(...depthOf.values());
  const v = pick(rng, ['height', 'depth', 'leaves']);
  const target = pick(rng, keys.slice(1));
  const leaves = (() => {
    let c = 0;
    const walk = (x?: N) => {
      if (!x) return;
      if (!x.l && !x.r) c++;
      walk(x.l);
      walk(x.r);
    };
    walk(root);
    return c;
  })();
  const value = v === 'height' ? height : v === 'depth' ? depthOf.get(target)! : leaves;
  const q = {
    height: 'What is the height of the tree (edges on the longest root-to-leaf path)?',
    depth: `What is the depth of key ${target} (edges from the root)?`,
    leaves: 'How many leaves does the tree have?',
  }[v];
  return {
    params: { v, keys: list(keys), target },
    value,
    unit: 'count',
    decimals: 0,
    exact: true,
    question: `Insert into an empty BST in this order: ${list(keys)}. ${q}`,
    hint: 'Smaller keys go left, larger go right; sketch the tree as you insert.',
    explain: (a) => `→ ${a}`,
    near: [value + 1, value - 1, Math.ceil(Math.log2(n + 1))],
  };
});

topic('cs_bfs', 'cs', 5, 'Breadth-first search', (L, rng) => {
  const s = cap(L);
  const n = ri(rng, 6, 8 + Math.min(4, Math.floor(s / 3)));
  const names = 'ABCDEFGHIJKL'.slice(0, n).split('');
  const adj = names.map(() => new Set<number>());
  // a random spanning path-ish tree plus a few extra edges, so the graph is connected
  const order = shuffle(rng, names.map((_, i) => i));
  for (let i = 1; i < n; i++) {
    const a = order[i];
    const b = order[ri(rng, Math.max(0, i - 2), i - 1)];
    adj[a].add(b);
    adj[b].add(a);
  }
  for (let e = 0; e < ri(rng, 1, 3); e++) {
    const a = ri(rng, 0, n - 1);
    const b = ri(rng, 0, n - 1);
    if (a !== b) {
      adj[a].add(b);
      adj[b].add(a);
    }
  }
  const src0 = order[0];
  const dist = names.map(() => -1);
  dist[src0] = 0;
  const q = [src0];
  while (q.length) {
    const u = q.shift()!;
    for (const w of adj[u]) if (dist[w] < 0) {
      dist[w] = dist[u] + 1;
      q.push(w);
    }
  }
  let dst = 0;
  for (let i = 0; i < n; i++) if (dist[i] > dist[dst]) dst = i;
  const v = pick(rng, ['dist', 'far']);
  const value = v === 'dist' ? dist[dst] : dist.filter((d) => d === Math.max(...dist)).length;
  const lines = names.map((nm, i) => `${nm}: ${[...adj[i]].sort((a, b) => a - b).map((j) => names[j]).join(' ')}`);
  return {
    params: { v, from: names[src0], to: names[dst], adj: lines.join(' | ') },
    value,
    unit: v === 'dist' ? 'edges' : 'vertices',
    decimals: 0,
    exact: true,
    question:
      v === 'dist'
        ? `Undirected graph (adjacency list below). How many edges are on the shortest path from ${names[src0]} to ${names[dst]}?`
        : `Undirected graph (adjacency list below). BFS from ${names[src0]}: how many vertices are in the farthest level?`,
    hint: 'Run BFS level by level from the start vertex; a vertex\'s level is its shortest distance.',
    explain: (a) => `BFS levels from ${names[src0]}: ${names.map((nm, i) => `${nm}=${dist[i]}`).join(' ')} → ${a}`,
    visual: { kind: 'table', lines },
    near: [value + 1, value - 1, n - 1],
  };
});

topic('cs_dp', 'cs', 5, 'Dynamic programming', (L, rng) => {
  const s = cap(L);
  const v = pick(rng, ['paths', 'lcs', 'stairs']);
  if (v === 'paths') {
    const r = ri(rng, 2, 4 + Math.min(4, Math.floor(s / 3)));
    const c = ri(rng, 2, 4 + Math.min(4, Math.floor(s / 3)));
    let value = 1;
    for (let i = 1; i <= r; i++) value = (value * (c + i)) / i;
    return {
      params: { v, r, c },
      value,
      unit: 'paths',
      decimals: 0,
      exact: true,
      question: `A squirrel moves only right or down along a ${r + 1} × ${c + 1} grid of points, from the top-left corner to the bottom-right. How many different routes are there?`,
      hint: 'Each route is a sequence of moves of which a fixed number are "down": choose their positions, or fill a Pascal table.',
      explain: (a) => `C(${r + c}, ${r}) = ${a}`,
      near: [value + 1, r * c, 2 ** (r + c)],
    };
  }
  if (v === 'stairs') {
    const n = ri(rng, 5, 12 + s);
    const ways = [1, 1, 2];
    for (let i = 3; i <= n; i++) ways[i] = ways[i - 1] + ways[i - 2] + ways[i - 3];
    return {
      params: { v, n },
      value: ways[n],
      unit: 'ways',
      decimals: 0,
      exact: true,
      question: `A squirrel climbs a ${n}-step staircase taking 1, 2 or 3 steps at a time. In how many different ways can it reach the top?`,
      hint: 'ways(n) = ways(n − 1) + ways(n − 2) + ways(n − 3), with ways(0) = 1.',
      explain: (a) => `ways(${n}) = ${a}`,
      near: [ways[n - 1], ways[n] + 1],
    };
  }
  const A = pick(rng, NUT_WORDS).toUpperCase();
  let B = pick(rng, NUT_WORDS.filter((w) => w.toUpperCase() !== A)).toUpperCase();
  if (B.length > 9) B = B.slice(0, 9);
  const dp = Array.from({ length: A.length + 1 }, () => new Array(B.length + 1).fill(0));
  for (let i = 1; i <= A.length; i++) for (let j = 1; j <= B.length; j++) dp[i][j] = A[i - 1] === B[j - 1] ? dp[i - 1][j - 1] + 1 : Math.max(dp[i - 1][j], dp[i][j - 1]);
  const value = dp[A.length][B.length];
  const src = program([], [
    `std::string a = "${A}", b = "${B}";`,
    'std::vector<std::vector<int>> d(a.size() + 1, std::vector<int>(b.size() + 1));',
    'for (size_t i = 1; i <= a.size(); i++) for (size_t j = 1; j <= b.size(); j++)',
    '  d[i][j] = a[i-1] == b[j-1] ? d[i-1][j-1] + 1 : std::max(d[i-1][j], d[i][j-1]);',
    'std::cout << d[a.size()][b.size()];',
  ]);
  return {
    params: { v, A, B, src },
    value,
    unit: 'chars',
    decimals: 0,
    exact: true,
    question: `What is the length of the longest common subsequence of ${A} and ${B}?`,
    hint: 'A subsequence keeps order but may skip letters. Fill the LCS table: match → diagonal + 1, otherwise the max of up and left.',
    explain: (a) => `LCS(${A}, ${B}) = ${a}`,
    near: [value + 1, value - 1],
  };
});

topic('cs_knap', 'cs', 6, '0/1 knapsack', (L, rng) => {
  const s = cap(L);
  const n = ri(rng, 4, 5 + Math.min(2, Math.floor(s / 6)));
  const w = Array.from({ length: n }, () => ri(rng, 1, 9));
  const v = Array.from({ length: n }, () => ri(rng, 2, 20));
  const W = ri(rng, Math.max(...w), Math.floor(w.reduce((a, b) => a + b, 0) * 0.7));
  const best = new Array(W + 1).fill(0);
  for (let i = 0; i < n; i++) for (let c = W; c >= w[i]; c--) best[c] = Math.max(best[c], best[c - w[i]] + v[i]);
  const value = best[W];
  const lines = ['item  weight  nuts', ...w.map((wi, i) => `  ${String.fromCharCode(65 + i)}     ${String(wi).padStart(2)}     ${String(v[i]).padStart(2)}`)];
  const src = program([], [
    `std::vector<int> w{${list(w)}}, v{${list(v)}}; int W = ${W};`,
    'std::vector<int> b(W + 1);',
    'for (size_t i = 0; i < w.size(); i++) for (int c = W; c >= w[i]; c--) b[c] = std::max(b[c], b[c - w[i]] + v[i]);',
    'std::cout << b[W];',
  ]);
  return {
    params: { w: list(w), v: list(v), W, src },
    value,
    unit: 'nuts',
    decimals: 0,
    exact: true,
    question: `A squirrel's cheeks hold weight ${W}. Each stash below can be taken whole or not at all. What is the most nuts it can carry?`,
    hint: 'Classic 0/1 knapsack: best[c] = max(best[c], best[c − w] + v), looping capacity downward per item.',
    explain: (a) => `DP over capacity 0..${W} → ${a}`,
    visual: { kind: 'table', lines },
    near: [value + 1, value - 1, Math.max(...v)],
  };
});

// ---------------------------------------------------------------- assembly

/** Ladder tier of a level (same as Dad mode). */
export const jimTier = dadTier;

export interface JimOpts {
  /** Never pick this topic (no back-to-back repeats). */
  avoid?: string;
  /** Force a topic id: one of Jim's own ('cpp_*', 'cs_*') or a reused Dad software topic ('s_*'). */
  topic?: string;
}

function weightAt(tier: number, T: number): number {
  if (tier === T) return 3;
  if (tier === T - 1) return 2;
  return 1;
}

/** A reused Dad-mode software question, re-tagged as CS. */
function reused(id: string, L: number, rng: Rng): Problem {
  const p = generateDadProblem(L, rng, { topic: id });
  if (p.data.kind === 'dad') p.data = { ...p.data, category: 'cs' };
  return p;
}

/** One Jim-mode question at `level` (>= 1, unbounded). About half are C++ snippets. */
export function generateJimProblem(level: number, rng: Rng, opts: JimOpts = {}): Problem {
  const L = Number.isFinite(level) ? Math.max(1, Math.floor(level)) : 1;
  if (opts.topic) {
    const t = TOPICS.find((x) => x.id === opts.topic);
    if (t) return buildTopic(t, L, rng);
    if ((JIM_REUSED_DAD_TOPICS as readonly string[]).includes(opts.topic)) return reused(opts.topic, L, rng);
  }
  const T = jimTier(L);
  const r = rng();
  if (r < 0.25) {
    const pool = JIM_REUSED_DAD_TOPICS.filter((id) => REUSED_TIER[id] <= T && id !== opts.avoid);
    const id = weighted(rng, pool.map((x) => [x, weightAt(REUSED_TIER[x], T)] as const));
    return reused(id, L, rng);
  }
  const cat: JimCategory = r < 0.75 ? 'cpp' : 'cs';
  const pool = TOPICS.filter((t) => t.category === cat && t.tier <= T && t.id !== opts.avoid);
  const t = weighted(rng, pool.map((x) => [x, weightAt(x.tier, T)] as const));
  return buildTopic(t, L, rng);
}

/** The sequence used inside one Jim Lab visit: never the same topic twice in a row. */
export class JimDeck {
  private last: string | undefined;
  next(level: number, rng: Rng): Problem {
    const p = generateJimProblem(level, rng, { avoid: this.last });
    this.last = p.data.kind === 'dad' ? p.data.topic : undefined;
    return p;
  }
}
