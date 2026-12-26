const $ = (s) => document.querySelector(s),
  main = $("main"),
  modal = $("dialog");
const esc = (x) =>
  String(x)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const btn = (action, text, id = "", cls = "") =>
  `<button class="${cls}" data-action="${action}" data-id="${id}">${text}</button>`;
let state,
  tab = "Jobs",
  matches = [],
  resume = "",
  search = "";
const tabs = [
  "Jobs",
  "Résumé match",
  "Applications",
  "Interviews",
  "Recruiter",
  "Job sites",
];
const sites = {
  "LinkedIn Jobs": "www.linkedin.com/jobs/",
  Internshala: "internshala.com",
  Naukri: "www.naukri.com",
  "Indeed India": "in.indeed.com",
  Unstop: "unstop.com",
  Wellfound: "wellfound.com/jobs",
  Foundit: "www.foundit.in",
  Freshersworld: "www.freshersworld.com",
  Cutshort: "cutshort.io",
  Hirist: "www.hirist.tech",
  Instahyre: "www.instahyre.com",
  Glassdoor: "www.glassdoor.co.in",
  Shine: "www.shine.com",
  Apna: "apna.co",
  "National Career Service": "www.ncs.gov.in",
  "AICTE internships": "internship.aicte-india.org",
  "Remote OK": "remoteok.com",
  "We Work Remotely": "weworkremotely.com",
  "YC Work at a Startup": "www.workatastartup.com",
  "Google Careers": "www.google.com/about/careers/applications/",
  "Amazon Jobs": "www.amazon.jobs",
  "Microsoft Careers": "careers.microsoft.com",
  "IBM Careers": "www.ibm.com/careers",
  Accenture: "www.accenture.com/in-en/careers",
  Infosys: "www.infosys.com/careers/",
  TCS: "www.tcs.com/careers",
  Wipro: "careers.wipro.com",
  Deloitte: "www.deloitte.com/in/en/careers.html",
  Adobe: "careers.adobe.com",
  Oracle: "careers.oracle.com",
  Salesforce: "careers.salesforce.com",
  SAP: "jobs.sap.com",
};
async function api(body) {
  const r = await fetch("/api", {
    method: body ? "POST" : "GET",
    body: JSON.stringify(body),
    headers: { "Content-Type": "application/json" },
  });
  const obj = await r.json();
  if (!r.ok) throw Error(obj.error);
  return obj;
}
const job = (id) => state.jobs.find((j) => j.id === id);
function card(j) {
  const applied = state.apps.some((a) => a.job === j.id);
  return `<article><div class="row"><span class="avatar">${esc(j.company[0])}</span><small>${j.score === undefined ? esc(j.location) : j.score + "% match"}</small></div><h2>${esc(j.title)}</h2><p>${esc(j.company)} · ${esc(j.location)}</p><p>${esc(j.description)}</p><div class="skills">${j.skills
    .split(",")
    .map((s) => `<span>${esc(s.trim())}</span>`)
    .join("")}</div>
 ${j.missing ? `<p>Matched · ${esc(j.found.join(", ") || "None")}<br>Missing · ${esc(j.missing.join(", ") || "None")}</p>` : ""}
 <div class="row bottom"><b>${esc(j.pay)}</b>${applied ? btn("tab", "View application", "Applications") : btn("apply", "Apply now →", j.id, "primary")}</div></article>`;
}
function results() {
  const q = search.trim().toLowerCase();
  const items =
    tab === "Job sites"
      ? Object.entries(sites)
          .filter(([name]) => name.toLowerCase().includes(q))
          .map(
            ([name, url]) =>
              `<a target="_blank" rel="noopener noreferrer" href="https://${url}">${name} ↗</a>`,
          )
      : state.jobs
          .filter((j) =>
            [j.title, j.company, j.skills, j.location]
              .join(" ")
              .toLowerCase()
              .includes(q),
          )
          .reverse()
          .map(card);
  $("#items").innerHTML = items.join("") || "No matches. Try another search.";
}
function render() {
  $("#tabs").innerHTML = tabs
    .map((t) => btn("tab", t, t, t === tab ? "active" : ""))
    .join("");
  if (tab === "Jobs" || tab === "Job sites") {
    const sitesTab = tab === "Job sites";
    main.innerHTML = `<section><small>${sitesTab ? "EXTERNAL DIRECTORY" : "CANDIDATE WORKSPACE · DEMO"}</small><h1>${sitesTab ? "Explore 32 job sites" : "Find your next role."}</h1><p>${sitesTab ? "Links open in a new tab. No résumé data is shared." : "Browse sample openings or compare your résumé with each role."}</p><div class="row"><input id="search" placeholder="${sitesTab ? "Search websites" : "Job title, company, skill or location"}" value="${esc(search)}">${sitesTab ? "" : btn("tab", "Match my résumé →", "Résumé match", "mint")}</div></section><div id="items" class="grid"></div>`;
    $("#search").oninput = (e) => {
      search = e.target.value;
      results();
    };
    results();
    return;
  }
  if (tab === "Résumé match") {
    main.innerHTML = `<h1>Résumé match</h1><article><p>Upload a text-based PDF or TXT, or paste your résumé. Matching text clears on reload. Submitted applications are saved locally.</p><input type="file" id="file" accept=".pdf,.txt"><textarea id="resume" placeholder="Paste résumé text here…">${esc(resume)}</textarea><div class="row">${btn("sample", "Use sample")}${btn("match", "Compare roles →", "", "primary")}</div><p>75% listed skill coverage + 25% TF-IDF cosine similarity. A study aid, not an employer’s ATS score.</p></article><div class="grid" id="ranks">${matches.map(card).join("")}</div>`;
    $("#resume").oninput = (e) => {
      resume = e.target.value;
      matches = [];
      $("#ranks").innerHTML = "";
    };
    $("#file").onchange = async (e) => {
      try {
        const f = e.target.files[0];
        if (!f) return;
        const text = await readResume(f);
        resume = text;
        matches = [];
        render();
      } catch (err) {
        alert(err.message + " You can also paste text.");
      }
    };
    return;
  }
  const staff = tab === "Recruiter",
    interviews = tab === "Interviews";
  const rows = interviews
    ? state.apps
        .filter((a) => a.interview)
        .sort((a, b) => a.interview.localeCompare(b.interview))
    : state.apps;
  main.innerHTML =
    `<div class="row"><h1>${tab}</h1>${staff ? btn("post", "+ Post a local job", "", "primary") : btn("tab", "Browse jobs", "Jobs")}</div><p>${staff ? "Recruiter simulation · manage your demo applications" : interviews ? "Scheduled interviews · India Standard Time" : "Your local application tracker"}</p>` +
    (rows
      .map(
        (a) =>
          `<article><div class="row"><small>${esc(a.name)} · ${esc(job(a.job).company)}</small><b>${a.status}</b></div><h2>${esc(job(a.job).title)}</h2><p>${a.interview ? a.interview.replace("T", " · ") + " IST" : ""}</p><p>${esc(a.note)}</p><div class="row">${a.complete ? btn("view", "View submission", a.id) : ""}${staff ? btn("stage", "Update stage / schedule", a.id, "primary") : btn("note", "Add or edit note", a.id)}${!staff && a.status !== "Withdrawn" ? btn("withdraw", "Withdraw", a.id) : ""}</div></article>`,
      )
      .join("") ||
      "<article>No entries yet. Apply locally to a job, then open Recruiter to schedule an interview.</article>");
}
function form(title, action, id, fields) {
  modal.innerHTML = `<div class="row"><h2>${title}</h2>${btn("close", "×")}</div><form>${fields}<button class="primary">Save locally</button></form>`;
  modal.showModal();
  $("form").onsubmit = async (e) => {
    e.preventDefault();
    try {
      state = await api({
        action,
        id,
        ...Object.fromEntries(new FormData(e.target)),
      });
      modal.close();
      matches = [];
      if (action === "apply") tab = "Applications";
      if (action === "post") tab = "Jobs";
      search = "";
      render();
    } catch (err) {
      alert(err.message);
    }
  };
}
document.onclick = async (e) => {
  const { action: a, id: val } = e.target.dataset,
    id = +val,
    item = state?.apps.find((x) => x.id === id);
  try {
    if (a === "tab") {
      tab = val;
      search = "";
      render();
    }
    if (a === "close") modal.close();
    if (a === "sample") {
      resume =
        "Full stack developer with React.js, TypeScript, Node.js, REST APIs, MySQL and Git. Built booking screens.";
      matches = [];
      render();
    }
    if (a === "match") {
      matches = await api({ action: "match", resume });
      render();
      $("#ranks").scrollIntoView();
    }
    if (a === "apply") application(job(id));
    if (a === "view") {
      const packet = await api({ action: "view", id });
      modal.innerHTML = btn("close", "Close") + detail(job(item.job), packet);
      modal.showModal();
    }
    if (a === "post")
      form(
        "New demo role",
        a,
        id,
        ["title", "company", "location", "pay", "skills", "description"]
          .map(
            (k) =>
              `<label>${k === "skills" ? "Skills, separated by commas" : k}<input required name="${k}"></label>`,
          )
          .join("") +
          '<label>Screening questions · one per line (1–8)<textarea name="questions" required maxlength="1800"></textarea></label>',
      );
    if (a === "stage")
      form(
        "Application stage",
        a,
        id,
        `<select name="status">${["Applied", "Shortlisted", "Interview", "Offered", "Rejected", "Withdrawn"].map((t) => `<option ${t === item.status ? "selected" : ""}>${t}</option>`).join("")}</select><label>Choose Interview above to schedule · IST<input type="datetime-local" name="interview" value="${item.interview}"></label>`,
      );
    if (a === "note")
      form(
        "Application note",
        a,
        id,
        `<textarea name="note" required>${esc(item.note)}</textarea>`,
      );
    if (a === "withdraw" && confirm("Withdraw this demo application?")) {
      state = await api({ action: "stage", id, status: "Withdrawn" });
      render();
    }
  } catch (err) {
    alert(err.message);
  }
};
state = await api();
render();

async function readResume(f) {
  if (!/\.(pdf|txt)$/i.test(f.name)) throw Error("Choose PDF or TXT");
  if (f.size > 5000000) throw Error("Choose a file below 5 MB.");
  let text = "";
  if (f.name.toLowerCase().endsWith(".pdf")) {
    const pdf = await import("/pdf.mjs");
    pdf.GlobalWorkerOptions.workerSrc = "/pdf.worker.mjs";
    const doc = await pdf.getDocument({
      data: await f.arrayBuffer(),
      isEvalSupported: false,
    }).promise;
    for (let n = 1; n <= Math.min(10, doc.numPages); n++)
      text +=
        (await (await doc.getPage(n)).getTextContent()).items
          .map((i) => i.str)
          .join(" ") + "\n";
    await doc.destroy();
  } else text = await f.text();
  if (!text.trim())
    throw Error("No selectable text. Paste your résumé instead.");
  if (text.length > 80000) throw Error("Use at most 80,000 characters.");
  return text;
}
function detail(j, packet) {
  return `<article><small>${esc(j.company)} · ${esc(j.location)}</small><h2>${esc(j.title)}</h2><p>${esc(packet.name)} · ${esc(packet.email)}</p>
 ${packet.questions.map((q, i) => `<b>${esc(q)}</b><p class="answer">${esc(packet.answers[i])}</p>`).join("")}
 <details><summary>View submitted résumé text</summary><p class="answer">${esc(packet.resume)}</p></details></article>`;
}
function application(j) {
  tab = "Apply";
  $("#tabs")
    .querySelectorAll(".active")
    .forEach((b) => b.classList.remove("active"));
  main.innerHTML = `<div class="row">${btn("tab", "← All jobs", "Jobs")}<small>LOCAL APPLICATION · DEMO</small></div>
 <div class="layout"><aside><article><small>${esc(j.company)}</small><h2>${esc(j.title)}</h2><p>${esc(j.location)} · ${esc(j.pay)}</p><p>${esc(j.description)}</p><b>Required skills</b><p>${esc(j.skills)}</p></article></aside>
 <form id="apply"><article><small>01 · CONTACT</small><h2>Candidate details</h2><p>Use sample details. All submissions are visible to anyone using this local app.</p>
 <label>Full name<input name="name" required maxlength="60"></label><label>Email<input name="email" type="email" required maxlength="150"></label></article>
 <article><small>02 · RÉSUMÉ</small><h2>Choose a résumé for this role</h2><p>PDF or TXT, up to 5 MB. Check the extracted text below or paste a different version. Only this text is submitted.</p>
 <input type="file" aria-label="Choose résumé" accept=".pdf,.txt" id="upload"><label>Résumé text<textarea required name="resume" maxlength="80000">${esc(resume)}</textarea></label></article>
 <article><small>03 · SCREENING</small><h2>Questions from ${esc(j.company)}</h2><p>${j.custom ? "Set by the local recruiter" : "Sample questions written for this demo"}</p>
 ${j.questions.map((q, i) => `<label>${i + 1}. ${esc(q)}<textarea name="answer" required maxlength="2000"></textarea></label>`).join("")}
 <button class="primary">Review application →</button></article></form></div>`;
  window.scrollTo(0, 0);
  const form = $("#apply"),
    input = $("#upload"),
    area = form.elements.resume;
  input.onchange = async () => {
    const f = input.files[0];
    if (!f) return;
    area.value = "";
    input.disabled = true;
    area.readOnly = true;
    form.querySelector("button").disabled = true;
    try {
      area.value = await readResume(f);
    } catch (e) {
      alert(e.message);
      input.value = "";
    } finally {
      input.disabled = false;
      area.readOnly = false;
      form.querySelector("button").disabled = false;
    }
  };
  form.onsubmit = (e) => {
    e.preventDefault();
    const fields = new FormData(form);
    const packet = {
      name: fields.get("name").trim(),
      email: fields.get("email").trim(),
      resume: area.value.trim(),
      questions: j.questions,
      answers: fields.getAll("answer").map((s) => s.trim()),
    };
    if (!packet.name || !packet.resume || packet.answers.some((x) => !x))
      return alert("Complete all required fields.");
    modal.innerHTML =
      "<h2>Review application</h2>" +
      detail(j, packet) +
      '<p>Saved in this local demo only. Nothing is sent to the employer.</p><div class="row">' +
      btn("close", "Edit answers") +
      '<button class="primary" id="submitLocal">Submit locally</button></div>';
    modal.showModal();
    $("#submitLocal").onclick = async (e) => {
      e.target.disabled = true;
      try {
        state = await api({ action: "apply", id: j.id, ...packet });
        modal.close();
        tab = "Applications";
        render();
        window.scrollTo(0, 0);
      } catch (err) {
        alert(err.message);
        e.target.disabled = false;
      }
    };
  };
}
