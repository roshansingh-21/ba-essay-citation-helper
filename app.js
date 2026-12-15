const KEYS = {
  ESSAY: "ba_helper_essay_v1",
  BIB: "ba_helper_bib_v1",
  NOTES: "ba_helper_notes_v1",
  THEME: "ba_helper_theme_v1",
};

const esc = (s) =>
  String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

function downloadFile(name, content, type = "text/plain;charset=utf-8") {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const a = Object.assign(document.createElement("a"), { href: url, download: name });
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

const themeBtn = document.getElementById("theme-toggle");
const setTheme = (t) => {
  document.documentElement.setAttribute("data-theme", t);
  themeBtn.textContent = t === "dark" ? "Light Mode" : "Dark Mode";
  localStorage.setItem(KEYS.THEME, t);
};
setTheme(localStorage.getItem(KEYS.THEME) || "light");
themeBtn.addEventListener("click", () =>
  setTheme(document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark")
);

document.querySelectorAll(".tab-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".tab-btn, .tab-panel").forEach((el) => el.classList.remove("active"));
    btn.classList.add("active");
    document.getElementById(`tab-${btn.dataset.tab}`).classList.add("active");
  });
});

const essayTitle = document.getElementById("essay-title");
const essaySubject = document.getElementById("essay-subject");
const wordTarget = document.getElementById("word-target");
const essayBody = document.getElementById("essay-body");

function updateStats() {
  const text = essayBody.value;
  const trimmed = text.trim();
  const words = trimmed ? trimmed.split(/\s+/).length : 0;
  const sentences = trimmed ? trimmed.split(/[.!?]+/).filter((s) => s.trim()).length : 0;
  const paragraphs = trimmed ? trimmed.split(/\n\s*\n/).filter((p) => p.trim()).length : 0;
  const target = Math.max(1, parseInt(wordTarget.value, 10) || 1000);
  const pct = Math.min(100, Math.round((words / target) * 100));

  document.getElementById("stat-words").textContent = words.toLocaleString();
  document.getElementById("stat-chars").textContent = text.length.toLocaleString();
  document.getElementById("stat-sentences").textContent = sentences.toLocaleString();
  document.getElementById("stat-paragraphs").textContent = paragraphs.toLocaleString();
  document.getElementById("stat-readtime").textContent = `${words ? Math.max(1, Math.ceil(words / 200)) : 0} min`;
  document.getElementById("progress-label").textContent = `${pct}% of ${target.toLocaleString()}-word target`;
  document.getElementById("progress-fill").style.width = `${pct}%`;
}

function saveEssay() {
  localStorage.setItem(
    KEYS.ESSAY,
    JSON.stringify({ title: essayTitle.value, subject: essaySubject.value, target: wordTarget.value, body: essayBody.value })
  );
  document.getElementById("autosave-status").textContent =
    `Saved at ${new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`;
}

try {
  const saved = JSON.parse(localStorage.getItem(KEYS.ESSAY) || "null");
  if (saved) {
    essayTitle.value = saved.title || "";
    essaySubject.value = saved.subject || "English Literature";
    wordTarget.value = saved.target || 1000;
    essayBody.value = saved.body || "";
  }
} catch {}
updateStats();

[essayTitle, essaySubject, wordTarget, essayBody].forEach((el) =>
  el.addEventListener("input", () => { updateStats(); saveEssay(); })
);

document.getElementById("export-md").addEventListener("click", () => {
  const t = essayTitle.value.trim() || "Untitled Essay";
  downloadFile(`${t.toLowerCase().replace(/[^a-z0-9]+/g, "-") || "essay"}.md`, `# ${t}\n\n**Subject:** ${essaySubject.value}\n\n${essayBody.value}`, "text/markdown");
});
document.getElementById("export-txt").addEventListener("click", () => {
  const t = essayTitle.value.trim() || "Untitled Essay";
  downloadFile(`${t.toLowerCase().replace(/[^a-z0-9]+/g, "-") || "essay"}.txt`, `${t}\nSubject: ${essaySubject.value}\n\n${essayBody.value}`);
});
document.getElementById("clear-essay").addEventListener("click", () => {
  if ((essayBody.value || essayTitle.value) && confirm("Clear current essay draft?")) {
    essayTitle.value = ""; essayBody.value = ""; updateStats(); saveEssay();
  }
});

const sourceType = document.getElementById("source-type");
const containerLabel = document.getElementById("container-label");
const containerInput = document.getElementById("container-title");
const extraLabel = document.getElementById("extra-label");
const extraInput = document.getElementById("extra-info");
const urlRow = document.getElementById("url-row");
const urlInput = document.getElementById("source-url");
const mlaOut = document.getElementById("mla-output");
const apaOut = document.getElementById("apa-output");
const copyMla = document.getElementById("copy-mla");
const copyApa = document.getElementById("copy-apa");
const saveCit = document.getElementById("save-citation");
const bibList = document.getElementById("bib-list");

let latest = null;
let bib = [];
try { bib = JSON.parse(localStorage.getItem(KEYS.BIB) || "[]"); } catch {}

sourceType.addEventListener("change", () => {
  const v = sourceType.value;
  urlRow.classList.toggle("hidden", v !== "website");
  urlInput.required = v === "website";
  containerLabel.textContent = v === "book" ? "Publisher" : v === "journal" ? "Journal Name" : "Website Name";
  extraLabel.textContent = v === "book" ? "Edition / Pages (optional)" : v === "journal" ? "Vol., Issue & Pages (optional)" : "Access Date (optional)";
});

const initials = (f) => f.trim().split(/\s+/).map((p) => `${p[0].toUpperCase()}.`).join(" ");

document.getElementById("citation-form").addEventListener("submit", (e) => {
  e.preventDefault();
  const type = sourceType.value;
  const first = document.getElementById("author-first").value.trim();
  const last = document.getElementById("author-last").value.trim();
  const title = document.getElementById("source-title").value.trim();
  const container = containerInput.value.trim();
  const year = document.getElementById("pub-year").value.trim();
  const extra = extraInput.value.trim();
  const url = urlInput.value.trim();
  const ini = initials(first);

  let mlaHtml, mlaPlain, apaHtml, apaPlain;
  if (type === "book") {
    mlaHtml = `${esc(last)}, ${esc(first)}. <em>${esc(title)}</em>. ${extra ? `${esc(extra)}, ` : ""}${esc(container)}, ${esc(year)}.`;
    mlaPlain = `${last}, ${first}. ${title}. ${extra ? `${extra}, ` : ""}${container}, ${year}.`;
    apaHtml = `${esc(last)}, ${esc(ini)} (${esc(year)}). <em>${esc(title)}</em>${extra ? ` (${esc(extra)})` : ""}. ${esc(container)}.`;
    apaPlain = `${last}, ${ini} (${year}). ${title}${extra ? ` (${extra})` : ""}. ${container}.`;
  } else if (type === "journal") {
    mlaHtml = `${esc(last)}, ${esc(first)}. &ldquo;${esc(title)}.&rdquo; <em>${esc(container)}</em>, ${esc(year)}${extra ? `, ${esc(extra)}` : ""}.`;
    mlaPlain = `${last}, ${first}. "${title}." ${container}, ${year}${extra ? `, ${extra}` : ""}.`;
    apaHtml = `${esc(last)}, ${esc(ini)} (${esc(year)}). ${esc(title)}. <em>${esc(container)}</em>${extra ? `, ${esc(extra)}` : ""}.`;
    apaPlain = `${last}, ${ini} (${year}). ${title}. ${container}${extra ? `, ${extra}` : ""}.`;
  } else {
    mlaHtml = `${esc(last)}, ${esc(first)}. &ldquo;${esc(title)}.&rdquo; <em>${esc(container)}</em>, ${esc(year)}, ${esc(url)}.${extra ? ` Accessed ${esc(extra)}.` : ""}`;
    mlaPlain = `${last}, ${first}. "${title}." ${container}, ${year}, ${url}.${extra ? ` Accessed ${extra}.` : ""}`;
    apaHtml = `${esc(last)}, ${esc(ini)} (${esc(year)}). ${esc(title)}. <em>${esc(container)}</em>. ${esc(url)}`;
    apaPlain = `${last}, ${ini} (${year}). ${title}. ${container}. ${url}`;
  }

  latest = { mlaHtml, mlaPlain, apaHtml, apaPlain };
  mlaOut.classList.remove("muted"); apaOut.classList.remove("muted");
  mlaOut.innerHTML = mlaHtml; apaOut.innerHTML = apaHtml;
  copyMla.disabled = copyApa.disabled = saveCit.disabled = false;
});

const copyBtn = (btn, getVal) => btn.addEventListener("click", async () => {
  if (!latest) return;
  await navigator.clipboard.writeText(getVal());
  const old = btn.textContent; btn.textContent = "Copied!";
  setTimeout(() => (btn.textContent = old), 1200);
});
copyBtn(copyMla, () => latest.mlaPlain);
copyBtn(copyApa, () => latest.apaPlain);

function renderBib() {
  document.getElementById("bib-count").textContent = bib.length;
  bibList.innerHTML = bib.length
    ? bib.map((b, i) => `<li class="bib-item"><div><span class="badge">MLA</span><p>${b.mlaHtml}</p><span class="badge">APA</span><p>${b.apaHtml}</p></div><button class="btn btn-ghost btn-sm" data-rm="${i}" type="button">Remove</button></li>`).join("")
    : `<li class="muted">No saved citations yet.</li>`;
}
renderBib();

saveCit.addEventListener("click", () => {
  if (!latest) return;
  bib.unshift(latest);
  localStorage.setItem(KEYS.BIB, JSON.stringify(bib));
  renderBib();
});
bibList.addEventListener("click", (e) => {
  const b = e.target.closest("[data-rm]");
  if (!b) return;
  bib.splice(Number(b.dataset.rm), 1);
  localStorage.setItem(KEYS.BIB, JSON.stringify(bib));
  renderBib();
});
document.getElementById("export-bib").addEventListener("click", () => {
  if (!bib.length) return;
  const txt = `WORKS CITED (MLA 9th)\n${bib.map((b, i) => `${i + 1}. ${b.mlaPlain}`).join("\n")}\n\nREFERENCES (APA 7th)\n${bib.map((b, i) => `${i + 1}. ${b.apaPlain}`).join("\n")}\n`;
  downloadFile("bibliography.txt", txt);
});

const noteForm = document.getElementById("note-form");
const noteSearch = document.getElementById("note-search");
const notesList = document.getElementById("notes-list");
let notes = [];
try { notes = JSON.parse(localStorage.getItem(KEYS.NOTES) || "[]"); } catch {}

function renderNotes(q = "") {
  const s = q.trim().toLowerCase();
  const list = notes.filter((n) => !s || `${n.title} ${n.subject} ${n.tags.join(" ")} ${n.content}`.toLowerCase().includes(s));
  notesList.innerHTML = list.length
    ? list.map((n) => `<article class="note-card"><div class="note-card-head"><h3>${esc(n.title)}</h3><button class="btn btn-ghost btn-sm" data-del="${n.id}" type="button">Delete</button></div><div class="note-meta"><strong>${esc(n.subject)}</strong> &middot; ${esc(n.date)}<div>${n.tags.map((t) => `<span class="tag">#${esc(t)}</span>`).join("")}</div></div><p class="note-body">${esc(n.content)}</p></article>`).join("")
    : `<div class="card muted">${notes.length ? "No matching notes." : "No notes saved yet."}</div>`;
}
renderNotes();

noteForm.addEventListener("submit", (e) => {
  e.preventDefault();
  notes.unshift({
    id: Date.now(),
    title: document.getElementById("note-title").value.trim(),
    subject: document.getElementById("note-subject").value.trim(),
    tags: document.getElementById("note-tags").value.split(",").map((t) => t.trim()).filter(Boolean),
    content: document.getElementById("note-content").value.trim(),
    date: new Date().toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" }),
  });
  localStorage.setItem(KEYS.NOTES, JSON.stringify(notes));
  noteForm.reset();
  renderNotes(noteSearch.value);
});
noteSearch.addEventListener("input", () => renderNotes(noteSearch.value));
notesList.addEventListener("click", (e) => {
  const b = e.target.closest("[data-del]");
  if (!b) return;
  notes = notes.filter((n) => n.id !== Number(b.dataset.del));
  localStorage.setItem(KEYS.NOTES, JSON.stringify(notes));
  renderNotes(noteSearch.value);
});
document.getElementById("export-notes").addEventListener("click", () => {
  if (!notes.length) return;
  const md = notes.map((n) => `## ${n.title}\n- **Subject:** ${n.subject}\n- **Date:** ${n.date}\n\n${n.content}\n`).join("\n");
  downloadFile("semester-notes.md", `# Semester Notes\n\n${md}`, "text/markdown");
});
