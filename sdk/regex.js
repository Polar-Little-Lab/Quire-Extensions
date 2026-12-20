// Compatibility layer shared by all search workers.
export function pattern(source, exact = true) {
  const flags = new Set(exact ? "gmu" : "gmui");
  source = source.replace(
    /^\(\?([ims]*)(?:-([ims]+))?\)/,
    (_, on, off = "") => {
      for (const f of on) flags.add(f);
      for (const f of off) flags.delete(f);
      return "";
    },
  );
  let out = "",
    cls = false,
    keep = false;
  const h = "\\t \\u00a0\\u1680\\u180e\\u2000-\\u200a\\u202f\\u205f\\u3000",
    v = "\\n\\r\\f\\v\\u0085\\u2028\\u2029";
  for (let i = 0; i < source.length; i++) {
    let c = source[i];
    if (cls && c === "[") {
      const match=/^\[:([a-z]+):\]/.exec(source.slice(i));
      if(match){
        const classes={alpha:"\\p{L}", alnum:"\\p{L}\\p{N}", digit:"0-9",
          lower:"\\p{Ll}", upper:"\\p{Lu}", blank:h, space:"\\s", word:"\\p{L}\\p{M}\\p{N}_",
          xdigit:"0-9A-Fa-f", cntrl:"\\p{Cc}", punct:"\\p{P}\\p{S}"};
        if(!Object.hasOwn(classes,match[1]))throw Error("지원하지 않는 POSIX 문자 클래스입니다.");
        out+=classes[match[1]]; i+=match[0].length-1;continue;
      }
    }
    if(!cls && c==="(" && source.startsWith("(?'",i)){
      const name=/^\(\?'([a-zA-Z_]\w*)'/.exec(source.slice(i));
      if(name){out+="(?<"+name[1]+">";i+=name[0].length-1;continue;}
    }
    if (c === "[") cls = true;
    if (c === "]") cls = false;
    if (c !== "\\" || i + 1 === source.length) {
      out += c;
      continue;
    }
    const k = source[++i];
    if (!cls && k==="k" && source[i+1]==="'") {
      const name=/^'([a-zA-Z_]\w*)'/.exec(source.slice(i+1));
      if(name){out+="\\k<"+name[1]+">"; i+=name[0].length;continue;}
    }
    if(k==="x" && source[i+1]==="{") {
      const hex=/^\{([a-fA-F0-9]{1,6})\}/.exec(source.slice(i+1));
      if(hex){out+="\\u"+hex[0]; i+=hex[0].length;continue;}
    }
    if (k === "Q" && !cls) {
      let end = source.indexOf("\\E", i + 1);
      if (end === -1) end = source.length;
      out += source.slice(i + 1, end).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      i = end + 1;
      continue;
    }
    if (k === "h" || k === "v") {
      const chars = k === "h" ? h : v;
      out += cls ? chars : "[" + chars + "]";
      continue;
    }
    if (!cls) {
      if (k === "K") {
        if (keep || !out || out.includes("|"))
          throw Error("단순한 접두사 뒤에만 \\K를 한 번 사용할 수 있습니다.");
        out = "(?<=" + out + ")";
        keep = true;
        continue;
      }
      const sub = {
        R: "(?:\\r\\n|[" + v + "])",
        H: "[^" + h + "]",
        V: "[^" + v + "]",
        A: "(?<![\\s\\S])",
        z: "(?![\\s\\S])",
        Z: "(?=\\n?(?![\\s\\S]))",
        e: "\\x1b",
      };
      if (Object.hasOwn(sub, k)) {
        out += sub[k];
        continue;
      }
    }
    out += "\\" + k;
  }
  return new RegExp(out, [...flags].join(""));
}
export function expand(template, m) {
  let mode = "",
    once = "",
    out = "";
  for (const [token] of template.matchAll(
    /\$(?:\$|&|\d{1,2}|\{[\w]+\})|\\(?:\d{1,2}|[nrt\\ULulE])|[\s\S]/gu,
  )) {
    let value = token;
    if (token === "$$") value = "$";
    else if (token === "$&") value = m[0];
    else if (token.length > 1 && /^[$\\]/.test(token)) {
      const k = token.slice(1).replace(/^\{|\}$/g, "");
      if (token[0] === "\\" && "ULulE".includes(k)) {
        if (k === "E") mode = once = "";
        else if (k === "U" || k === "L") mode = k;
        else once = k;
        continue;
      }
      if (token[0] === "\\" && ["n", "r", "t", "\\"].includes(k))
        value = { n: "\n", r: "\r", t: "\t", "\\": "\\" }[k];
      else {
        const group = /^\d+$/.test(k) ? m : m.groups;
        if (!group || !Object.hasOwn(group, k))
          throw Error(token + "에 해당하는 괄호 묶음이 없습니다.");
        value = group[k] ?? "";
      }
    }
    if (mode === "U") value = value.toUpperCase();
    if (mode === "L") value = value.toLowerCase();
    if (once && value) {
      const first = String.fromCodePoint(value.codePointAt(0));
      value =
        (once === "u" ? first.toUpperCase() : first.toLowerCase()) +
        value.slice(first.length);
      once = "";
    }
    out += value;
  }
  return out;
}
