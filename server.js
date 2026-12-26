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
const snapshot = () => ({
  jobs: all("SELECT * FROM jobs ORDER BY id DESC"),
  apps: all("SELECT * FROM applications ORDER BY id DESC"),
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
      check(raw.length < 100000, "File too long");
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
      add(
        field("title"),
        field("company"),
        field("location"),
        field("pay"),
        skills,
        field("description", 600),
      );
    } else if (b.action === "apply") {
      check(
        Number.isInteger(b.id) && snapshot().jobs.some((j) => j.id === b.id),
        "Invalid role",
      );
      run(
        "INSERT INTO applications(job,name) VALUES(?,?)",
        b.id,
        field("name", 60),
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
