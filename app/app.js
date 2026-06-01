const STORAGE_KEY = "aaai-re-papers-v1";
const PDF_META_KEY = "aaai-re-pdf-meta-v1";
const SEED_SIGNATURE_KEY = "aaai-re-seed-signature-v1";
const DB_NAME = "aaai-re-pdfs";
const DB_STORE = "pdfs";

const CATEGORY_META = {
  all: { label: "全部论文", short: "ALL", accent: "#1d1b18", desc: "三大方向总览" },
  traditional: { label: "传统推荐系统", short: "TR", accent: "#a95733", desc: "CF、CTR、序列、图、可信" },
  llm: { label: "大语言模型推荐系统", short: "LLM", accent: "#1d6f68", desc: "Prompt、微调、生成、Agent" },
  vlm: { label: "VLM 推荐系统", short: "VLM", accent: "#674967", desc: "视觉、多模态、VLM、可信" }
};

const state = {
  papers: [],
  pdfMeta: {},
  filters: {
    category: "all",
    subtopic: "all",
    query: ""
  },
  selectedId: null,
  sort: "year",
  editingId: null
};

const els = {
  metricGrid: document.getElementById("metricGrid"),
  categoryNav: document.getElementById("categoryNav"),
  directionStrip: document.getElementById("directionStrip"),
  subtopicRow: document.getElementById("subtopicRow"),
  paperCards: document.getElementById("paperCards"),
  detailPanel: document.getElementById("detailPanel"),
  resultCount: document.getElementById("resultCount"),
  activeLabel: document.getElementById("activeLabel"),
  searchInput: document.getElementById("searchInput"),
  sortSelect: document.getElementById("sortSelect"),
  addPaperBtn: document.getElementById("addPaperBtn"),
  exportJsonBtn: document.getElementById("exportJsonBtn"),
  exportMarkdownBtn: document.getElementById("exportMarkdownBtn"),
  importJsonInput: document.getElementById("importJsonInput"),
  resetSeedBtn: document.getElementById("resetSeedBtn"),
  paperDialog: document.getElementById("paperDialog"),
  paperForm: document.getElementById("paperForm"),
  dialogTitle: document.getElementById("dialogTitle"),
  savePaperBtn: document.getElementById("savePaperBtn"),
  pdfInput: document.getElementById("pdfInput"),
  sidebarToggle: document.getElementById("sidebarToggle")
};

function escapeHTML(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function normalizePaper(paper) {
  const category = CATEGORY_META[paper.category] ? paper.category : "traditional";
  return {
    id: paper.id || `paper-${Date.now()}-${Math.random().toString(16).slice(2)}`,
    category,
    subtopic: paper.subtopic || "未分类",
    title: paper.title || "Untitled paper",
    authors: paper.authors || "",
    year: Number(paper.year) || new Date().getFullYear(),
    venue: paper.venue || "",
    url: paper.url || "",
    pdfUrl: paper.pdfUrl || "",
    doi: paper.doi || "",
    tags: Array.isArray(paper.tags)
      ? paper.tags.filter(Boolean).filter(tag => !/^must-?read$/i.test(tag))
      : String(paper.tags || "").split(",").map(tag => tag.trim()).filter(Boolean).filter(tag => !/^must-?read$/i.test(tag)),
    abstract: paper.abstract || "",
    idea: paper.idea || "",
    relation: paper.relation || "",
    notes: paper.notes || ""
  };
}

function seedSignature(seed) {
  const payload = JSON.stringify(seed || []);
  let hash = 2166136261;
  for (let index = 0; index < payload.length; index += 1) {
    hash ^= payload.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return `${seed.length}-${payload.length}-${hash >>> 0}`;
}

function mergeSeedWithLocal(seed, storedPapers) {
  const normalizedSeed = seed.map(normalizePaper);
  const storedById = new Map(storedPapers.map(paper => [paper.id, normalizePaper(paper)]));
  const seedIds = new Set(normalizedSeed.map(paper => paper.id));

  const mergedSeed = normalizedSeed.map(seedPaper => {
    const stored = storedById.get(seedPaper.id);
    if (!stored) return seedPaper;
    return {
      ...seedPaper,
      notes: seedPaper.notes || stored.notes || ""
    };
  });

  const customPapers = storedPapers
    .map(normalizePaper)
    .filter(paper => !seedIds.has(paper.id) && /^paper-\d+/.test(paper.id));

  return [...mergedSeed, ...customPapers];
}

function loadState() {
  const stored = localStorage.getItem(STORAGE_KEY);
  const seed = Array.isArray(window.AAAI_RE_SEED) ? window.AAAI_RE_SEED : [];
  const currentSeedSignature = seedSignature(seed);
  const storedSeedSignature = localStorage.getItem(SEED_SIGNATURE_KEY);
  const storedPapers = stored ? JSON.parse(stored) : null;

  state.papers = storedPapers && storedSeedSignature === currentSeedSignature
    ? storedPapers.map(normalizePaper)
    : mergeSeedWithLocal(seed, storedPapers || []);
  state.pdfMeta = JSON.parse(localStorage.getItem(PDF_META_KEY) || "{}");
  state.selectedId = null;
  saveState();
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state.papers));
  localStorage.setItem(PDF_META_KEY, JSON.stringify(state.pdfMeta));
  localStorage.setItem(SEED_SIGNATURE_KEY, seedSignature(window.AAAI_RE_SEED || []));
}

function currentCategoryPapers() {
  if (state.filters.category === "all") return state.papers;
  return state.papers.filter(paper => paper.category === state.filters.category);
}

function visiblePapers() {
  const query = state.filters.query.trim().toLowerCase();
  const filtered = state.papers.filter(paper => {
    if (state.filters.category !== "all" && paper.category !== state.filters.category) return false;
    if (state.filters.subtopic !== "all" && paper.subtopic !== state.filters.subtopic) return false;
    if (!query) return true;
    const haystack = [
      paper.title,
      paper.authors,
      paper.venue,
      paper.subtopic,
      paper.abstract,
      paper.idea,
      paper.relation,
      paper.notes,
      paper.tags.join(" ")
    ].join(" ").toLowerCase();
    return haystack.includes(query);
  });

  return filtered.sort((a, b) => {
    if (state.sort === "subtopic") return a.subtopic.localeCompare(b.subtopic, "zh-Hans-CN") || b.year - a.year;
    if (state.sort === "title") return a.title.localeCompare(b.title, "zh-Hans-CN");
    return b.year - a.year || a.title.localeCompare(b.title, "zh-Hans-CN");
  });
}

function countsByCategory() {
  return state.papers.reduce((acc, paper) => {
    acc[paper.category] = (acc[paper.category] || 0) + 1;
    acc.all = (acc.all || 0) + 1;
    return acc;
  }, {});
}

function renderMetrics() {
  const counts = countsByCategory();
  els.metricGrid.innerHTML = [
    ["总论文", state.papers.length],
    ["传统", counts.traditional || 0],
    ["LLM", counts.llm || 0],
    ["VLM", counts.vlm || 0]
  ].map(([label, value]) => `
    <div class="metric">
      <strong>${value}</strong>
      <span>${label}</span>
    </div>
  `).join("");
}

function renderCategoryNav() {
  const counts = countsByCategory();
  els.categoryNav.innerHTML = Object.entries(CATEGORY_META).map(([key, meta]) => `
    <button class="category-btn ${state.filters.category === key ? "active" : ""}" data-category="${key}" type="button">
      <span class="category-code" style="background:${meta.accent}">${meta.short}</span>
      <span class="category-copy">
        <strong>${meta.label}</strong>
        <span>${meta.desc}</span>
      </span>
      <span class="count-badge">${counts[key] || 0}</span>
    </button>
  `).join("");
}

function renderDirectionStrip() {
  const categories = ["traditional", "llm", "vlm"];
  els.directionStrip.innerHTML = categories.map(category => {
    const meta = CATEGORY_META[category];
    const papers = state.papers.filter(p => p.category === category);
    const topicCounts = papers.reduce((acc, paper) => {
      acc[paper.subtopic] = (acc[paper.subtopic] || 0) + 1;
      return acc;
    }, {});
    const max = Math.max(...Object.values(topicCounts), 1);
    const topics = Object.entries(topicCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4);

    return `
      <article class="direction-card" data-direction="${category}" role="button" tabindex="0" aria-label="查看${meta.label}">
        <header>
          <h3>${meta.label}</h3>
          <span class="count-pill">${papers.length} 篇</span>
        </header>
        <div class="mini-bars">
          ${topics.map(([topic, count]) => `
            <div class="mini-bar" title="${escapeHTML(topic)}">
              <span>${escapeHTML(topic)}</span>
              <span class="bar-track"><span class="bar-fill" style="width:${Math.max(14, count / max * 100)}%; background:${meta.accent}"></span></span>
              <span>${count}</span>
            </div>
          `).join("")}
        </div>
      </article>
    `;
  }).join("");
}

function renderSubtopics() {
  const papers = currentCategoryPapers();
  const topics = Array.from(new Set(papers.map(p => p.subtopic))).sort((a, b) => a.localeCompare(b, "zh-Hans-CN"));
  const chips = [`<button class="topic-chip ${state.filters.subtopic === "all" ? "active" : ""}" data-subtopic="all" type="button">全部小方向</button>`]
    .concat(topics.map(topic => `
      <button class="topic-chip ${state.filters.subtopic === topic ? "active" : ""}" data-subtopic="${escapeHTML(topic)}" type="button">${escapeHTML(topic)}</button>
    `));
  els.subtopicRow.innerHTML = chips.join("");
}

function renderCards() {
  const papers = visiblePapers();
  const activeMeta = CATEGORY_META[state.filters.category];
  els.resultCount.textContent = `${papers.length} 篇`;
  els.activeLabel.textContent = state.filters.subtopic === "all"
    ? activeMeta.label
    : state.filters.subtopic;

  if (!papers.length) {
    els.paperCards.innerHTML = `<div class="empty-state">没有匹配的论文。</div>`;
    return;
  }

  els.paperCards.innerHTML = papers.map(paper => {
    const meta = CATEGORY_META[paper.category];
    const tags = paper.tags.slice(0, 4).map(tag => `<span class="tag">${escapeHTML(tag)}</span>`).join("");
    const localPdf = window.AAAI_RE_LOCAL_PDFS?.[paper.id];
    const pdfBadge = state.pdfMeta[paper.id] || localPdf || paper.pdfUrl ? `<span class="tag">PDF</span>` : "";
    return `
      <article class="paper-card ${state.selectedId === paper.id ? "active" : ""}" data-select="${paper.id}" style="--accent:${meta.accent}">
        <div>
          <h3 class="paper-title">${escapeHTML(paper.title)}</h3>
          <div class="paper-meta">
            <span>${paper.year || ""}</span>
            <span>${escapeHTML(paper.venue || "未填 venue")}</span>
            <span>${escapeHTML(paper.subtopic)}</span>
          </div>
          <div class="tag-row">${tags}${pdfBadge}</div>
        </div>
        <div class="paper-card-side">
          <span class="category-code" style="background:${meta.accent}">${meta.short}</span>
        </div>
      </article>
    `;
  }).join("");
}

function selectedPaper() {
  return state.papers.find(paper => paper.id === state.selectedId) || state.papers[0] || null;
}

function toHref(value) {
  if (!value) return "";
  if (/^https?:\/\//i.test(value) || /^file:\/\//i.test(value)) return value;
  if (value.startsWith("/")) return `file://${value}`;
  return value;
}

function renderDetail() {
  const paper = selectedPaper();
  if (!paper) {
    els.detailPanel.innerHTML = `<div class="detail-empty"><h3>论文库为空</h3></div>`;
    return;
  }

  const meta = CATEGORY_META[paper.category];
  const pdfMeta = state.pdfMeta[paper.id];
  const localPdf = window.AAAI_RE_LOCAL_PDFS?.[paper.id];
  const tags = paper.tags.map(tag => `<span class="tag">${escapeHTML(tag)}</span>`).join("");
  const pdfName = pdfMeta
    ? escapeHTML(pdfMeta.name)
    : localPdf
      ? escapeHTML(localPdf.filename || "本地 PDF")
      : paper.pdfUrl ? "链接 PDF" : "未上传 PDF";
  const url = toHref(paper.url);
  const pdfUrl = localPdf ? toHref(localPdf.path) : toHref(paper.pdfUrl);

  els.detailPanel.innerHTML = `
    <div class="detail-view">
      <div class="detail-kicker">
        <span class="category-code" style="background:${meta.accent}">${meta.short}</span>
        <span class="count-pill">${escapeHTML(paper.subtopic)}</span>
      </div>
      <h3>${escapeHTML(paper.title)}</h3>
      <div class="paper-meta">
        <span>${escapeHTML(paper.authors || "未填作者")}</span>
        <span>${paper.year || ""}</span>
        <span>${escapeHTML(paper.venue || "未填 venue")}</span>
      </div>
      <div class="tag-row">${tags}</div>
      <div class="detail-actions">
        ${url ? `<a href="${escapeHTML(url)}" target="_blank" rel="noreferrer">打开链接</a>` : ""}
        ${pdfUrl ? `<a href="${escapeHTML(pdfUrl)}" target="_blank" rel="noreferrer">${localPdf ? "打开本地 PDF" : "打开 PDF 链接"}</a>` : ""}
        <button id="openStoredPdfBtn" type="button" ${pdfMeta ? "" : "disabled"}>打开上传 PDF</button>
        <button id="uploadPdfBtn" type="button">上传 PDF</button>
        <button id="editPaperBtn" type="button">编辑</button>
      </div>
      <div class="note-box">PDF：${pdfName}${paper.doi ? ` · DOI：${escapeHTML(paper.doi)}` : ""}</div>
      ${detailSection("摘要", paper.abstract)}
      ${detailSection("文章思路", paper.idea)}
      ${detailSection("和 ours 的关系", paper.relation)}
      ${detailSection("精读笔记", paper.notes || "还没有笔记。")}
      <div class="detail-edit-actions">
        <button class="danger-action" id="deletePaperBtn" type="button">删除</button>
      </div>
    </div>
  `;
}

function detailSection(title, content) {
  return `
    <section class="detail-section">
      <h4>${escapeHTML(title)}</h4>
      <p>${escapeHTML(content || "待补充。")}</p>
    </section>
  `;
}

function renderEmptyInsight() {
  const categories = ["traditional", "llm", "vlm"];
  return `
    <div class="detail-empty">
      <h3>阅读密度</h3>
      <div class="density-map">
        ${categories.map(category => {
          const meta = CATEGORY_META[category];
          const count = state.papers.filter(p => p.category === category).length;
          return `
            <div class="density-cell" style="background:${meta.accent}">
              <span>${meta.label}</span>
              <strong>${count}</strong>
            </div>
          `;
        }).join("")}
      </div>
    </div>
  `;
}

function renderAll() {
  syncSelectedToVisible();
  renderMetrics();
  renderCategoryNav();
  renderDirectionStrip();
  renderSubtopics();
  renderCards();
  renderDetail();
}

function syncSelectedToVisible() {
  const papers = visiblePapers();
  if (!papers.length) {
    state.selectedId = null;
    return;
  }
  if (!papers.some(paper => paper.id === state.selectedId)) {
    state.selectedId = papers[0].id;
  }
}

function activateCategory(category) {
  state.filters.category = category;
  state.filters.subtopic = "all";
  state.filters.query = "";
  els.searchInput.value = "";
  renderAll();
}

function openEditor(paper = null) {
  state.editingId = paper?.id || null;
  els.dialogTitle.textContent = paper ? "编辑论文" : "新增论文";
  const form = els.paperForm;
  form.reset();

  form.elements.category.innerHTML = ["traditional", "llm", "vlm"].map(key => `
    <option value="${key}">${CATEGORY_META[key].label}</option>
  `).join("");

  const data = paper || normalizePaper({
    category: state.filters.category === "all" ? "traditional" : state.filters.category,
    subtopic: state.filters.subtopic === "all" ? "" : state.filters.subtopic
  });

  form.elements.title.value = data.title === "Untitled paper" ? "" : data.title;
  form.elements.authors.value = data.authors;
  form.elements.year.value = data.year;
  form.elements.venue.value = data.venue;
  form.elements.category.value = data.category;
  form.elements.subtopic.value = data.subtopic === "未分类" ? "" : data.subtopic;
  form.elements.url.value = data.url;
  form.elements.pdfUrl.value = data.pdfUrl;
  form.elements.doi.value = data.doi;
  form.elements.tags.value = data.tags.join(", ");
  form.elements.abstract.value = data.abstract;
  form.elements.idea.value = data.idea;
  form.elements.relation.value = data.relation;
  form.elements.notes.value = data.notes;
  els.paperDialog.showModal();
}

function readFormPaper() {
  const form = els.paperForm;
  const existing = state.papers.find(p => p.id === state.editingId);
  return normalizePaper({
    id: existing?.id || `paper-${Date.now()}`,
    title: form.elements.title.value.trim(),
    authors: form.elements.authors.value.trim(),
    year: Number(form.elements.year.value),
    venue: form.elements.venue.value.trim(),
    category: form.elements.category.value,
    subtopic: form.elements.subtopic.value.trim(),
    url: form.elements.url.value.trim(),
    pdfUrl: form.elements.pdfUrl.value.trim(),
    doi: form.elements.doi.value.trim(),
    tags: form.elements.tags.value,
    abstract: form.elements.abstract.value.trim(),
    idea: form.elements.idea.value.trim(),
    relation: form.elements.relation.value.trim(),
    notes: form.elements.notes.value.trim()
  });
}

function saveEditor() {
  if (!els.paperForm.reportValidity()) return;
  const paper = readFormPaper();
  const index = state.papers.findIndex(p => p.id === paper.id);
  if (index >= 0) {
    state.papers[index] = paper;
  } else {
    state.papers.unshift(paper);
  }
  state.selectedId = paper.id;
  saveState();
  els.paperDialog.close();
  renderAll();
}

function deleteSelectedPaper() {
  const paper = selectedPaper();
  if (!paper) return;
  const ok = confirm(`删除「${paper.title}」？`);
  if (!ok) return;
  state.papers = state.papers.filter(p => p.id !== paper.id);
  delete state.pdfMeta[paper.id];
  state.selectedId = state.papers[0]?.id || null;
  saveState();
  renderAll();
}

function exportJson() {
  const payload = {
    exportedAt: new Date().toISOString(),
    papers: state.papers
  };
  downloadFile("aaai-re-papers.json", JSON.stringify(payload, null, 2), "application/json");
}

function buildReportMarkdown() {
  const picked = [...state.papers]
    .sort((a, b) => a.category.localeCompare(b.category) || b.year - a.year || a.title.localeCompare(b.title, "zh-Hans-CN"));

  const categoryBlock = category => {
    const papers = picked.filter(p => p.category === category);
    if (!papers.length) return `### ${CATEGORY_META[category].label}\n\n- 暂无论文。\n`;
    const rows = papers.map(p => `| ${p.title} | ${p.year || ""} | ${p.subtopic} | ${p.relation || p.idea || ""} |`);
    return [
      `### ${CATEGORY_META[category].label}`,
      "",
      "| 论文 | 年份 | 小方向 | 和 ours 的关系 |",
      "|---|---:|---|---|",
      ...rows,
      ""
    ].join("\n");
  };

  return [
    "# AAAI-RE 两周 Report",
    "",
    `> 导出时间：${new Date().toLocaleString("zh-CN")}`,
    "",
    "## 论文目录",
    "",
    categoryBlock("traditional"),
    categoryBlock("llm"),
    categoryBlock("vlm"),
    "## 下一步",
    "",
    "- 给高相关论文补充 problem / method / dataset / limitation。",
    "- 把高相关论文整理成 related work 段落。"
  ].join("\n");
}

function exportMarkdown() {
  downloadFile("aaai-re-report.md", buildReportMarkdown(), "text/markdown");
}

function downloadFile(filename, content, type) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

function importJson(file) {
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const parsed = JSON.parse(reader.result);
      const incoming = Array.isArray(parsed) ? parsed : parsed.papers;
      if (!Array.isArray(incoming)) throw new Error("JSON 中没有 papers 数组");
      state.papers = incoming.map(normalizePaper);
      state.selectedId = state.papers[0]?.id || null;
      saveState();
      renderAll();
    } catch (error) {
      alert(`导入失败：${error.message}`);
    }
  };
  reader.readAsText(file);
}

function resetSeed() {
  const ok = confirm("恢复种子库会覆盖当前浏览器里的论文编辑记录，确定继续？");
  if (!ok) return;
  state.papers = (window.AAAI_RE_SEED || []).map(normalizePaper);
  state.selectedId = state.papers[0]?.id || null;
  saveState();
  renderAll();
}

function openDb() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(DB_STORE)) {
        db.createObjectStore(DB_STORE, { keyPath: "id" });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function putPdf(paperId, file) {
  const db = await openDb();
  await new Promise((resolve, reject) => {
    const tx = db.transaction(DB_STORE, "readwrite");
    tx.objectStore(DB_STORE).put({
      id: paperId,
      name: file.name,
      size: file.size,
      type: file.type || "application/pdf",
      updatedAt: new Date().toISOString(),
      blob: file
    });
    tx.oncomplete = resolve;
    tx.onerror = () => reject(tx.error);
  });
  state.pdfMeta[paperId] = {
    name: file.name,
    size: file.size,
    updatedAt: new Date().toISOString()
  };
  saveState();
}

async function getPdf(paperId) {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(DB_STORE, "readonly");
    const request = tx.objectStore(DB_STORE).get(paperId);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function openStoredPdf() {
  const paper = selectedPaper();
  if (!paper) return;
  try {
    const record = await getPdf(paper.id);
    if (!record?.blob) {
      alert("这篇论文还没有上传到本地 PDF 库。");
      return;
    }
    const url = URL.createObjectURL(record.blob);
    window.open(url, "_blank", "noreferrer");
  } catch (error) {
    alert(`打开 PDF 失败：${error.message}`);
  }
}

function bindEvents() {
  els.categoryNav.addEventListener("click", event => {
    const btn = event.target.closest("[data-category]");
    if (!btn) return;
    activateCategory(btn.dataset.category);
  });

  els.directionStrip.addEventListener("click", event => {
    const card = event.target.closest("[data-direction]");
    if (!card) return;
    activateCategory(card.dataset.direction);
  });

  els.directionStrip.addEventListener("keydown", event => {
    if (!["Enter", " "].includes(event.key)) return;
    const card = event.target.closest("[data-direction]");
    if (!card) return;
    event.preventDefault();
    activateCategory(card.dataset.direction);
  });

  els.subtopicRow.addEventListener("click", event => {
    const btn = event.target.closest("[data-subtopic]");
    if (!btn) return;
    state.filters.subtopic = btn.dataset.subtopic;
    renderAll();
  });

  els.paperCards.addEventListener("click", event => {
    const card = event.target.closest("[data-select]");
    if (!card) return;
    state.selectedId = card.dataset.select;
    renderAll();
  });

  els.searchInput.addEventListener("input", event => {
    state.filters.query = event.target.value;
    renderAll();
  });

  els.sortSelect.addEventListener("change", event => {
    state.sort = event.target.value;
    renderAll();
  });

  els.sidebarToggle.addEventListener("click", () => {
    const collapsed = document.body.classList.toggle("sidebar-collapsed");
    els.sidebarToggle.textContent = collapsed ? "›" : "‹";
    els.sidebarToggle.title = collapsed ? "展开侧边栏" : "收起侧边栏";
    els.sidebarToggle.setAttribute("aria-label", collapsed ? "展开侧边栏" : "收起侧边栏");
  });

  els.addPaperBtn.addEventListener("click", () => openEditor());
  els.savePaperBtn.addEventListener("click", saveEditor);
  els.exportJsonBtn.addEventListener("click", exportJson);
  els.exportMarkdownBtn.addEventListener("click", exportMarkdown);
  els.importJsonInput.addEventListener("change", event => importJson(event.target.files[0]));
  els.resetSeedBtn.addEventListener("click", resetSeed);

  els.detailPanel.addEventListener("click", event => {
    if (event.target.closest("#editPaperBtn")) openEditor(selectedPaper());
    if (event.target.closest("#deletePaperBtn")) deleteSelectedPaper();
    if (event.target.closest("#uploadPdfBtn")) els.pdfInput.click();
    if (event.target.closest("#openStoredPdfBtn")) openStoredPdf();
  });

  els.pdfInput.addEventListener("change", async event => {
    const paper = selectedPaper();
    const file = event.target.files[0];
    if (!paper || !file) return;
    try {
      await putPdf(paper.id, file);
      renderAll();
    } catch (error) {
      alert(`保存 PDF 失败：${error.message}`);
    } finally {
      event.target.value = "";
    }
  });
}

loadState();
bindEvents();
renderAll();
