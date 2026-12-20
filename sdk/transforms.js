export function tabStops(text, expand, leading = false, width = 4) {
  let col = 0,
    out = "",
    indent = true;
  for (let i = 0; i < text.length;) {
    const c = String.fromCodePoint(text.codePointAt(i));
    const step = width - (col % width);
    if (c === "\n") {
      col = 0;
      out += c;
      indent = true;
      i++;
      continue;
    }
    if (c === "\t") {
      out += expand ? " ".repeat(step) : c;
      col += step;
      i++;
      continue;
    }
    if (
      c === " " &&
      !expand &&
      (!leading || indent) &&
      text.startsWith(" ".repeat(step), i) &&
      (step > 1 || /[ \t]/.test(text[i + 1] || ""))
    ) {
      out += "\t";
      col += step;
      i += step;
      continue;
    }
    if (c !== " ") indent = false;
    out += c;
    col++;
    i += c.length;
  }
  return out;
}
export function linesJoin(text) {
  return text.replace(/ *\n+/g, (match, index) =>
    match.startsWith(" ") ? match.replaceAll("\n", "") : index ? " " : "",
  );
}

const letters = (s, fn) => s.replace(/\p{L}/gu, fn);
const title = (s) =>
  s.replace(/(^|[^\p{L}\p{N}])(\p{L})/gu, (_, a, b) => a + b.toUpperCase());
const sentence = (s) =>
  s.replace(
    /(^|[.!?。！？]\s+|\n)(\s*\p{L})/gu,
    (_, a, b) => a + b.toUpperCase(),
  );
const each = (fn) => (s) => s.split("\n").map(fn).join("\n");
function rows(fn) {
  return (s) => {
    const e = s.endsWith("\n");
    return (
      fn((e ? s.slice(0, -1) : s).split("\n")).join("\n") + (e ? "\n" : "")
    );
  };
}
const cmp = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
function numeric(type, value) {
  const s = value.trim();
  if (type === "INTEGER" && /^[+-]?\d+$/.test(s)) return BigInt(s);
  if (type === "DECIMALCOMMA" && s.includes("."))
    throw Error("소수점에 쉼표를 사용하세요.");
  const n = type === "DECIMALCOMMA" ? s.replace(",", ".") : s;
  if (
    type !== "INTEGER" &&
    /^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(n) &&
    Number.isFinite(+n)
  )
    return Number(n);
  throw Error("모든 행을 같은 형식의 숫자로 입력하세요.");
}
export const transforms = [
  ["UPPERCASE", "대문자로", (s) => s.toUpperCase()],
  ["LOWERCASE", "소문자로", (s) => s.toLowerCase()],
  [
    "PROPERCASE_FORCE",
    "단어 첫 글자만 대문자로",
    (s) => title(s.toLowerCase()),
  ],
  ["PROPERCASE_BLEND", "단어 첫 글자를 대문자로", title],
  [
    "SENTENCECASE_FORCE",
    "문장 첫 글자만 대문자로",
    (s) => sentence(s.toLowerCase()),
  ],
  ["SENTENCECASE_BLEND", "문장 첫 글자를 대문자로", sentence],
  [
    "INVERTCASE",
    "대소문자 반전",
    (s) =>
      letters(s, (c) =>
        c === c.toLowerCase() ? c.toUpperCase() : c.toLowerCase(),
      ),
  ],
  [
    "RANDOMCASE",
    "대소문자 무작위 전환",
    (s) =>
      letters(s, (c) =>
        Math.random() < 0.5 ? c.toUpperCase() : c.toLowerCase(),
      ),
  ],
  ["TRIMLINEHEAD", "행 앞 공백 제거", each((s) => s.trimStart())],
  ["TRIMTRAILING", "행 뒤 공백 제거", each((s) => s.trimEnd())],
  ["TRIM_BOTH", "행 양끝 공백 제거", each((s) => s.trim())],
  ["EOL2WS", "줄바꿈을 공백으로", linesJoin],
  [
    "TRIMALL",
    "행 양끝 공백 제거 후 합치기",
    (s) =>
      s
        .split("\n")
        .map((x) => x.trim())
        .join(" "),
  ],
  ["TAB2SW", "탭 → 다음 탭 위치까지 공백", (s) => tabStops(s, true)],
  ["SW2TAB_ALL", "공백 → 탭", (s) => tabStops(s, false)],
  ["SW2TAB_LEADING", "들여쓰기 공백 → 탭", (s) => tabStops(s, false, true)],
  ["REMOVEEMPTYLINES", "빈 행 삭제", (s) => s.replace(/^(\n|$)/gm, "")],
  [
    "REMOVEEMPTYLINESWITHBLANK",
    "공백뿐인 행과 빈 행 삭제",
    (s) => s.replace(/^[ \t]*(?:\n|$)/gm, ""),
  ],
  ["REMOVE_ANY_DUP_LINES", "중복 행 제거", rows((a) => [...new Set(a)])],
  [
    "REMOVE_CONSECUTIVE_DUP_LINES",
    "연속 중복 행 제거",
    rows((a) => a.filter((s, i) => s !== a[i - 1])),
  ],
  ["SORTLINES_REVERSE_ORDER", "행 역순", rows((a) => a.reverse())],
  [
    "SORTLINES_RANDOMLY",
    "행 섞기",
    rows((a) => {
      for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
      }
      return a;
    }),
  ],
];
for (const [type, label, key] of [
  ["LEXICOGRAPHIC", "문자열", (s) => s],
  ["LEXICO_CASE_INSENS", "대소문자 무시", (s) => s.toLowerCase()],
  ["LOCALE", "지역 언어", (s) => s],
  ["INTEGER", "정수"],
  ["DECIMALCOMMA", "소수 (쉼표)"],
  ["DECIMALDOT", "소수 (점)"],
  ["LENGTH", "글자 수", (s) => [...s].length],
]) {
  for (const [dir, name, sign] of [
    ["ASCENDING", "오름차순", 1],
    ["DESCENDING", "내림차순", -1],
  ]) {
    const compare = type === "LOCALE" ? new Intl.Collator().compare : cmp;
    transforms.push([
      "SORTLINES_" + type + "_" + dir,
      label + " · " + name,
      rows((a) =>
        a
          .map((s) => ({ s, k: key ? key(s) : numeric(type, s) }))
          .sort((a, b) => sign * compare(a.k, b.k))
          .map((x) => x.s),
      ),
    ]);
  }
}
