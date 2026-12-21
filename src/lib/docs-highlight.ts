// A small syntax highlighter for the developer docs (components/docs/code-block.tsx): enough colour for
// shell, JavaScript, Python, JSON and HTML samples, done on the server so no highlighter ships to the browser.
// Output is a list of [kind, text] pieces; kind "" is plain text.

export type Lang = "shell" | "js" | "python" | "json" | "html" | "text";
export type Token = [kind: "" | "str" | "num" | "kw" | "com" | "key" | "fn" | "tag" | "attr" | "var" | "flag", text: string];

const KEYWORDS: Record<Lang, string[]> = {
  shell: ["curl", "export"],
  js: ["const", "let", "await", "async", "function", "return", "if", "else", "new", "import", "from", "true", "false", "null", "of", "for"],
  python: ["import", "from", "def", "return", "if", "else", "for", "in", "True", "False", "None", "with", "as", "print"],
  json: ["true", "false", "null"],
  html: [],
  text: [],
};

const RULES: Record<Lang, [Token[0], RegExp][]> = {
  shell: [["com", /#[^\n]*/y], ["str", /"(?:\\.|[^"\\])*"|'[^']*'/y], ["var", /\$[A-Za-z_]\w*|\$\{[^}]+\}/y], ["flag", /(?<=\s)--?[A-Za-z][\w-]*/y]],
  js: [["com", /\/\/[^\n]*/y], ["str", /`(?:\\.|[^`\\])*`|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'/y], ["num", /\b\d+(?:\.\d+)?\b/y], ["fn", /\b[A-Za-z_]\w*(?=\()/y]],
  python: [["com", /#[^\n]*/y], ["str", /f?"(?:\\.|[^"\\])*"|f?'(?:\\.|[^'\\])*'/y], ["num", /\b\d+(?:\.\d+)?\b/y], ["fn", /\b[A-Za-z_]\w*(?=\()/y]],
  json: [["key", /"(?:\\.|[^"\\])*"(?=\s*:)/y], ["str", /"(?:\\.|[^"\\])*"/y], ["num", /-?\b\d+(?:\.\d+)?(?:e[+-]?\d+)?\b/y]],
  html: [["com", /<!--[\s\S]*?-->/y], ["tag", /<\/?[A-Za-z][\w-]*|\/?>/y], ["attr", /\b[A-Za-z-]+(?==)/y], ["str", /"[^"]*"|'[^']*'/y]],
  text: [],
};

export function highlight(code: string, lang: Lang): Token[] {
  const rules = RULES[lang];
  const words = new Set(KEYWORDS[lang]);
  const out: Token[] = [];
  const push = (kind: Token[0], text: string) => {
    const last = out[out.length - 1];
    if (last && last[0] === kind) last[1] += text;
    else out.push([kind, text]);
  };
  let i = 0;
  outer: while (i < code.length) {
    for (const [kind, re] of rules) {
      re.lastIndex = i;
      const m = re.exec(code);
      if (m && m[0]) {
        push(kind, m[0]);
        i += m[0].length;
        continue outer;
      }
    }
    const word = /[A-Za-z_]\w*/y;
    word.lastIndex = i;
    const w = word.exec(code);
    if (w) {
      push(words.has(w[0]) ? "kw" : "", w[0]);
      i += w[0].length;
      continue;
    }
    push("", code[i]);
    i += 1;
  }
  return out;
}
