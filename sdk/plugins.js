// Declarative text tools. Only validated options are passed to the isolated worker.
export function validatePlugin(x) {
  const fail = () => {
    throw Error(
      "Quire 확장 형식 1, 이름, 버전, 작성자와 1~32개 변환을 확인하세요.",
    );
  };
  if (
    x?.format !== 1 ||
    typeof x.id !== "string" ||
    !/^[a-z][a-z0-9.-]{1,62}$/.test(x.id) ||
    typeof x.version !== "string" ||
    !/^\d{1,5}\.\d{1,5}\.\d{1,5}$/.test(x.version) ||
    ![x.name, x.author].every(
      (v) => typeof v === "string" && v.trim() && v.length <= 100,
    ) ||
    !Array.isArray(x.steps) ||
    x.steps.length < 1 ||
    x.steps.length > 32
  )
    fail();
  const steps = x.steps.map((s) => {
    if (["sort", "unique", "trim"].includes(s?.kind)) return { kind: s.kind };
    if (
      s?.kind === "rx" &&
      typeof s.find === "string" &&
      s.find.length &&
      s.find.length <= 1024 &&
      typeof s.replace === "string" &&
      s.replace.length <= 4096
    )
      return {
        kind: "rx",
        find: s.find,
        replace: s.replace,
        rx: s.rx === true,
        exact: s.exact !== false,
      };
    fail();
  });
  return {
    format: 1,
    id: x.id,
    name: x.name,
    author: x.author,
    version: x.version,
    steps,
  };
}
export function newer(next, prev) {
  const b = prev.split(".").map(Number);
  for (const [i, n] of next.split(".").map(Number).entries())
    if (n !== b[i]) return n > b[i];
  return false;
}
export const sample = {
  format: 1,
  id: "quire.tidy",
  name: "로그 정리",
  author: "Quire",
  version: "1.0.0",
  steps: [
    { kind: "trim" },
    { kind: "rx", find: "^[\\t ]*\\n", replace: "", rx: true, exact: true },
    { kind: "unique" },
  ],
};
