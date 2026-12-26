// Compare document vectors using smoothed inverse document frequency.
const tokens = (s) =>
  s
    .toLowerCase()
    .replace(/\b(react|node|vue|next|express)\.?js\b/g, "$1")
    .replace(/\bmachine learning\b/g, "machine_learning")
    .match(/[a-z][a-z0-9_+#-]*/g) || [];
export function rank(resume, jobs) {
  const documents = [
    resume,
    ...jobs.map((j) => j.title + " " + j.skills + " " + j.description),
  ].map(tokens);
  const df = new Map();
  for (const doc of documents)
    for (const word of new Set(doc)) df.set(word, (df.get(word) || 0) + 1);
  const vectors = documents.map((doc) => {
    const v = new Map();
    for (const word of doc) v.set(word, (v.get(word) || 0) + 1);
    let norm = 0;
    for (const [word, n] of v) {
      const x =
        (1 + Math.log(n)) *
        (1 + Math.log((documents.length + 1) / (df.get(word) + 1)));
      v.set(word, x);
      norm += x * x;
    }
    return { v, norm: Math.sqrt(norm) || 1 };
  });
  return jobs
    .map((j, i) => {
      let dot = 0;
      const other = vectors[i + 1];
      for (const [word, x] of other.v) dot += x * (vectors[0].v.get(word) || 0);
      const required = [
        ...new Set(
          j.skills
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean),
        ),
      ];
      const found = required.filter((skill) => {
        const t = tokens(skill);
        return (
          t.length &&
          (" " + documents[0].join(" ") + " ").includes(" " + t.join(" ") + " ")
        );
      });
      const missing = required.filter((s) => !found.includes(s));
      const similarity = dot / (vectors[0].norm * other.norm);
      return {
        ...j,
        found,
        missing,
        score: Math.round(
          (75 * found.length) / required.length + 25 * similarity,
        ),
      };
    })
    .sort((a, b) => b.score - a.score);
}
