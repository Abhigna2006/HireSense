import assert from "node:assert/strict";
import { rank } from "./match.js";
const jobs = [
  { title: "Web", skills: "React,Node.js,SQL", description: "Build APIs" },
  { title: "Research", skills: "Python,NLP", description: "Data science" },
];
const result = rank("React.js Node.js MySQL", jobs);
assert.equal(result[0].title, "Web");
assert.deepEqual(result[0].missing, ["SQL"]);
assert.equal(result[1].score, 0);
assert.equal(rank("Web React Node.js SQL Build APIs", jobs)[0].score, 100);
console.log("Passed: ranking, aliases, SQL boundaries and score limits");
