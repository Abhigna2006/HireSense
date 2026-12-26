import { createServer } from "node:http";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { rank } from "./match.js";
const port = Number(process.env.PORT || 4180);
const db = new DatabaseSync(
  process.env.TEST_MODE ? ":memory:" : "hiresense.db",
);
db.exec(`CREATE TABLE IF NOT EXISTS jobs(id INTEGER PRIMARY KEY,title TEXT,company TEXT,location TEXT,pay TEXT,skills TEXT,description TEXT);
CREATE TABLE IF NOT EXISTS applications(id INTEGER PRIMARY KEY,job INTEGER UNIQUE REFERENCES jobs(id),name TEXT,status TEXT DEFAULT 'Applied',interview TEXT DEFAULT '',note TEXT DEFAULT '');
CREATE UNIQUE INDEX IF NOT EXISTS times ON applications(interview) WHERE interview!='';`);
const run = (sql, ...args) => db.prepare(sql).run(...args),
  all = (sql) => db.prepare(sql).all();
const add = (...a) =>
  run(
    "INSERT INTO jobs(title,company,location,pay,skills,description) VALUES(?,?,?,?,?,?)",
    ...a,
  );
if (!all("SELECT id FROM jobs").length)
  for (const row of [
    [
      "Full Stack Developer",
      "Pine Labs Studio",
      "Hyderabad",
      "₹6 LPA",
      "React,TypeScript,Node.js,MySQL,Git",
      "Build responsive booking screens and REST APIs.",
    ],
    [
      "Machine Learning Intern",
      "Kite Analytics",
      "Remote",
      "₹25,000/mo",
      "Python,SQL,pandas,scikit-learn",
      "Clean datasets and compare classification models.",
    ],
    [
      "Frontend Intern",
      "Coral Works",
      "Bengaluru",
      "₹20,000/mo",
      "React,JavaScript,CSS,HTML",
      "Build accessible components and test mobile layouts.",
    ],
    [
      "Backend Engineer",
      "Loop Systems",
      "Pune",
      "₹7 LPA",
      "Node.js,Express,SQL,Docker",
      "Design transactional services and write integration tests.",
    ],
    [
      "Data Analyst",
      "Cedar Metrics",
      "Chennai",
      "₹5 LPA",
      "SQL,Excel,Python,Power BI",
      "Prepare weekly dashboards and explain business trends.",
    ],
    [
      "AI Engineer",
      "Orbit Research",
      "Remote",
      "₹8 LPA",
      "Python,FastAPI,NLP,PyTorch",
      "Evaluate language models and serve predictions.",
    ],
    [
      "Java Developer",
      "Nova Tools",
      "Hyderabad",
      "₹5.5 LPA",
      "Java,Spring Boot,MySQL,Git",
      "Develop and test payment APIs.",
    ],
    [
      "Cloud Engineering Intern",
      "Fern Cloud",
      "Remote",
      "₹22,000/mo",
      "AWS,Linux,Docker,Git",
      "Automate deployment checks and monitor application uptime.",
    ],
  ])
    add(...row);
const prompts = {
  "Pine Labs Studio": [
    "How would you prevent two customers booking the same seat?",
    "Describe a React feature you connected to a REST API.",
  ],
  "Kite Analytics": [
    "How would you prevent data leakage when training a model?",
    "Which metric would you use for a rare positive class, and why?",
  ],
  "Coral Works": [
    "How would you make a modal keyboard accessible?",
    "Describe how you tested a responsive layout.",
  ],
  "Loop Systems": [
    "How would you handle retries for a payment endpoint?",
    "Describe an integration test you would write for a SQL transaction.",
  ],
  "Cedar Metrics": [
    "How would you check a sudden drop in weekly sales?",
    "Which SQL functions would you use to compare consecutive weeks?",
  ],
  "Orbit Research": [
    "How would you evaluate an NLP model on unseen examples?",
    "Describe how you would monitor a prediction API.",
  ],
  "Nova Tools": [
    "How would you validate a payment request in Spring Boot?",
    "Describe how you would test a Java service without a real bank.",
  ],
  "Fern Cloud": [
    "How would you diagnose a container that exits on startup?",
    "What checks would you automate before deployment?",
  ],
};
for (const [table, column] of [
  ["jobs", "questions"],
  ["applications", "submission"],
]) {
  if (!all("PRAGMA table_info(" + table + ")").some((x) => x.name === column))
    db.exec("ALTER TABLE " + table + " ADD COLUMN " + column + " TEXT");
}
function withQuestions(j) {
  const custom = j.questions ? JSON.parse(j.questions) : [];
  return {
    ...j,
    custom: !!custom.length,
    questions: custom.length
      ? custom
      : [
          "Why are you interested in the " +
            j.title +
            " role at " +
            j.company +
            "?",
          ...(prompts[j.company] || [
            "Describe a project that used " + j.skills + ".",
          ]),
          "When could you start, and does the " +
            j.location +
            " arrangement work for you?",
        ],
  };
}

const snapshot = () => ({
  jobs: all("SELECT * FROM jobs ORDER BY id DESC").map(withQuestions),
  apps: all(
    "SELECT id,job,name,status,interview,note,submission IS NOT NULL AS complete FROM applications ORDER BY id DESC",
  ),
});
function check(x, m) {
  if (!x) throw Error(m);
}
createServer(async (req, res) => {
  const send = (data, status = 200) => {
    res.writeHead(status, {
      "Content-Type": "application/json",
      "Cache-Control": "no-store",
    });
    res.end(JSON.stringify(data));
  };
  try {
    check(
      ["127.0.0.1:" + port, "localhost:" + port].includes(req.headers.host),
      "Invalid host",
    );
    res.setHeader(
      "Content-Security-Policy",
      "default-src 'self'; frame-ancestors 'none'; object-src 'none'",
    );
    const path = req.url;
    if (
      ["/", "/app.js", "/style.css", "/pdf.mjs", "/pdf.worker.mjs"].includes(
        path,
      )
    ) {
      const file = path.startsWith("/pdf")
        ? "node_modules/pdfjs-dist/legacy/build" + path
        : "public" + (path === "/" ? "/index.html" : path);
      const bytes = readFileSync(file);
      res.setHeader(
        "Content-Type",
        path === "/"
          ? "text/html; charset=utf-8"
          : path.endsWith("css")
            ? "text/css"
            : "text/javascript",
      );
      return res.end(bytes);
    }
    check(path === "/api", "Unknown endpoint");
    if (req.method === "GET") return send(snapshot());
    check(
      req.method === "POST" &&
        req.headers["content-type"] === "application/json",
      "Invalid request",
    );
    let raw = "";
    req.setEncoding("utf8");
    for await (const part of req) {
      raw += part;
      check(raw.length < 250000, "File too long");
    }
    const b = JSON.parse(raw);
    function field(k, max = 100) {
      check(
        typeof b[k] === "string" && b[k].trim() && b[k].length <= max,
        "Check " + k,
      );
      return b[k].trim();
    }
    if (b.action === "match")
      return send(rank(field("resume", 80000), snapshot().jobs));
    if (b.action === "post") {
      const skills = field("skills", 300);
      check(/[a-z]/i.test(skills), "Enter comma-separated skills");
      const qs = field("questions", 1800)
        .split(/\r?\n/)
        .map((q) => q.trim())
        .filter(Boolean);
      check(
        qs.length >= 1 && qs.length <= 8 && qs.every((q) => q.length <= 200),
        "Enter 1–8 questions, up to 200 characters each",
      );
      const created = add(
        field("title"),
        field("company"),
        field("location"),
        field("pay"),
        skills,
        field("description", 600),
      );
      run(
        "UPDATE jobs SET questions=? WHERE id=?",
        JSON.stringify(qs),
        created.lastInsertRowid,
      );
    } else if (b.action === "view") {
      const row = db
        .prepare("SELECT submission FROM applications WHERE id=?")
        .get(b.id);
      check(row?.submission, "No submission saved for this older application");
      return send(JSON.parse(row.submission));
    } else if (b.action === "apply") {
      check(
        Number.isInteger(b.id) && snapshot().jobs.some((j) => j.id === b.id),
        "Invalid role",
      );
      const j = snapshot().jobs.find((j) => j.id === b.id);
      const email = field("email", 150),
        name = field("name", 60);
      check(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email), "Enter a valid email");
      check(
        Array.isArray(b.answers) &&
          b.answers.length === j.questions.length &&
          b.answers.every(
            (v) => typeof v === "string" && v.trim() && v.length <= 2000,
          ),
        "Answer every question",
      );
      const packet = {
        name,
        email,
        resume: field("resume", 80000),
        questions: j.questions,
        answers: b.answers,
      };
      run(
        "INSERT INTO applications(job,name,submission) VALUES(?,?,?)",
        b.id,
        name,
        JSON.stringify(packet),
      );
    } else {
      const a = snapshot().apps.find((a) => a.id === b.id);
      check(a, "Application missing");
      if (b.action === "stage") {
        check(
          [
            "Applied",
            "Shortlisted",
            "Interview",
            "Offered",
            "Rejected",
            "Withdrawn",
          ].includes(b.status),
          "Invalid stage",
        );
        let time = "";
        if (b.status === "Interview") {
          time = field("interview", 16);
          const utc = Date.parse(time + "+05:30");
          check(
            /^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(time) &&
              utc > Date.now() &&
              new Date(utc + 19800000).toISOString().startsWith(time),
            "Choose a future interview time in IST",
          );
        }
        run(
          "UPDATE applications SET status=?,interview=? WHERE id=?",
          b.status,
          time,
          b.id,
        );
      } else if (b.action === "note")
        run(
          "UPDATE applications SET note=? WHERE id=?",
          field("note", 600),
          b.id,
        );
      else throw Error("Unknown action");
    }
    send(snapshot());
  } catch (e) {
    send(
      {
        error: e.message.includes("UNIQUE")
          ? "Already applied or interview time taken."
          : e.message.includes("ENOENT")
            ? "PDF support missing"
            : e.message,
      },
      400,
    );
  }
}).listen(port, "127.0.0.1", () =>
  console.log("HireSense http://127.0.0.1:" + port),
);
