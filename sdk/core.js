import {transforms} from "./transforms.js";
import { pattern, expand } from "./regex.js";
export function extended(value){
 return value.replace(/\\(?:[nrt0\\]|x[\da-fA-F]{2}|u[\da-fA-F]{4}|d\d{3}|o[0-7]{3}|b[01]{8})/g,t=>{
 const code=t[1],literal={n:"\n",r:"\r",t:"\t",0:"\0","\\":"\\"}
 if(Object.hasOwn(literal,code))return literal[code]
 const n=parseInt(t.slice(2),{x:16,u:16,d:10,o:8,b:2}[code])
 if(code!=="u"&&n>255)throw Error("확장 문자 값은 255 이하여야 합니다.")
 return String.fromCharCode(n)
 }).replace(/\r\n?/g,"\n")
}
export function scan({
  text,
  find,
  replace = "",
  rx = false,
  exact = true,
  whole=false, ext=false,limit = 30000,
}) {
  if (!find) return [];
  if(ext&&!rx){find=extended(find);replace=extended(replace)}
  let re = rx
    ? pattern(find, exact)
    : new RegExp(
        find.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
        "gmu" + (exact ? "" : "i"),
      );
  if(whole&&!rx)re=new RegExp("(?<![\\p{L}\\p{M}\\p{N}_])(?:"+re.source+")(?![\\p{L}\\p{M}\\p{N}_])",re.flags)
  const results = [];
  let size = 0;
  for (const m of text.matchAll(re)) {
    if (results.length >= limit)
      throw Error(
        "일치 항목이 " + limit + "개를 넘었습니다. 범위를 좁혀 주세요.",
      );
    const insert = rx ? expand(replace, m) : replace;
    size += insert.length;
    if (size > 16000000) throw Error("치환 결과가 너무 큽니다.");
    results.push({ from: m.index, to: m.index + m[0].length, insert });
  }
  return results;
}
export function apply(text, arr) {
  let pos = 0,
    out = "";
  for (const x of arr) {
    out += text.slice(pos, x.from) + x.insert;
    pos = x.to;
  }
  return out + text.slice(pos);
}
export function numberLabel(o, i) {
  const n =
    Number(o.value) + Number(o.step ?? 1) * Math.floor(i / (o.repeat || 1));
  if (!Number.isSafeInteger(n)) throw Error("번호 범위를 확인하세요.");
  return (
    (n < 0 ? "-" : "") +
    Math.abs(n)
      .toString(Number(o.radix || 10))
      .toUpperCase()
      .padStart(Math.min(64, o.width || 0), "0") +
    " "
  );
}
export function macro(text, ops) {
  let out = text;
  for (const o of ops) {
    if (o.kind === "rx") out = apply(out, scan({ ...o, text: out }));
    else if(o.kind==="transform"){
      const command=transforms.find(x=>x[0]===o.id)
      if(!command)throw Error("매크로 변환 명령이 없습니다.")
      out=command[2](out)
    }
    else if (o.kind === "trim") out = out.replace(/[ \t]+$/gm, "");
    else if (o.kind === "sort") out = out.split("\n").sort().join("\n");
    else if (o.kind === "unique")
      out = [...new Set(out.split("\n"))].join("\n");
    else if (o.kind === "col")
      out = out
        .split("\n")
        .map((s, i) =>
          o.mode === "앞에 추가"
            ? o.value + s
            : o.mode === "뒤에 추가"
              ? s + o.value
              : o.mode === "번호 매기기"
                ? numberLabel(o, i) + s
                : o.value,
        )
        .join("\n");
    if (out.length > 16000000) throw Error("결과가 너무 큽니다.");
  }
  return out;
}
export function formatJSON(txt, compact) {
  JSON.parse(txt);
  let indent = 0,
    out = "",
    last = "",
    toks = txt.match(/"(?:[^"\\]|\\.)*"|[^\s":,\[\]{}]+|[{}[\],:]/g);
  if (compact) return toks.join("");
  for (let t of toks) {
    if (t === "]" || t === "}") indent--;
    if ((last === "[" && t === "]") || (last === "{" && t === "}")) {
    } else if (
      last === "[" ||
      last === "{" ||
      last === "," ||
      t === "]" ||
      t === "}"
    )
      out += "\n" + "  ".repeat(Math.min(indent, 80));
    if (t === "[" || t === "{") indent++;
    out += t + (t === ":" ? " " : "");
    last = t;
    if (out.length > 16000000) throw Error("정렬 결과가 너무 큽니다.");
  }
  return out;
}
