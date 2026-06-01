import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

const __filename = fileURLToPath(import.meta.url);
const root = path.resolve(path.dirname(__filename), "..");
const seedPath = path.join(root, "data", "papers.seed.js");
const indexPath = path.join(root, "data", "pdf-local-index.js");
const reportPath = path.join(root, "notes", "pdf-download-report.md");
const downloadTimeoutMs = 30000;

const folderByCategory = {
  traditional: "traditional",
  llm: "llm",
  vlm: "vlm"
};

const manualPdfUrls = {
  "trad-matrix-factorization-2009": [
    "https://datajobs.com/data-science-repo/Recommender-Systems-[Netflix].pdf",
    "http://xplorestaging.ieee.org/ielx5/2/5197410/05197422.pdf?arnumber=5197422"
  ],
  "trad-bpr-2009": ["https://arxiv.org/pdf/1205.2618"],
  "trad-factorization-machines-2010": [
    "https://jame-zhang.github.io/assets/algo/Factorization-Machines-Rendle2010.pdf"
  ],
  "trad-admm-slim-2020": [
    "https://www.cs.columbia.edu/~jebara/papers/wsdm20_ADMM.pdf"
  ],
  "trad-neural-cf-2017": ["https://arxiv.org/pdf/1708.05031"],
  "trad-din-2018": ["https://arxiv.org/pdf/1706.06978"],
  "trad-dien-2019": [
    "https://arxiv.org/pdf/1809.03672",
    "https://ojs.aaai.org/index.php/AAAI/article/download/4545/4423"
  ],
  "llm-chatgpt-good-rec-2023": ["https://arxiv.org/pdf/2304.10149"],
  "llm-chat-rec-2023": ["https://arxiv.org/pdf/2303.14524"],
  "llm-llmrec-graph-2023": ["https://arxiv.org/pdf/2311.00423"],
  "llm-rlmrec-2023": ["https://arxiv.org/pdf/2310.15950"],
  "llm-collm-2023": ["https://arxiv.org/pdf/2310.19488"],
  "llm-kar-2023": ["https://arxiv.org/pdf/2306.10933"],
  "llm-recformer-2023": [
    "https://arxiv.org/pdf/2305.13731",
    "https://cdn.amazon.science/43/9f/85751eaf472a8a08a4de0a84d5d1/text-is-all-you-need-learning-language-representations-for-sequential-recommendation.pdf"
  ],
  "llm-unillmrec-2024": ["https://arxiv.org/pdf/2404.00702"],
  "llm-interecagent-2024": ["https://arxiv.org/pdf/2308.16505"],
  "llm-recagent-2023": ["https://arxiv.org/pdf/2306.02552"],
  "llm-recmind-2023": [
    "https://arxiv.org/pdf/2308.14296",
    "https://aclanthology.org/2024.findings-naacl.271.pdf",
    "https://assets.amazon.science/2e/2d/78f0834b41cf9338d4438a02173f/recmind-large-language-model-powered-agent-for-recommendation.pdf"
  ],
  "llm-agentcf-2024": [
    "https://arxiv.org/pdf/2310.09233",
    "https://openreview.net/attachment?id=knAtuqBXDV&name=pdf"
  ],
  "llm-popularity-bias-2024": ["https://openreview.net/pdf?id=NoOaKjOU0i"],
  "vlm-dvbpr-2017": [
    "https://arxiv.org/pdf/1711.02231",
    "https://cseweb.ucsd.edu/~jmcauley/pdfs/icdm17.pdf"
  ],
  "vlm-acf-2017": [
    "https://raw.githubusercontent.com/hexiangnan/hexiangnan.github.io/master/papers/sigir17-AttentiveCF.pdf"
  ],
  "vlm-mm-gcn-2019": [
    "https://liqiangnie.github.io/paper/MMGCN.pdf",
    "https://weiyinwei.github.io/papers/mmgcn.pdf"
  ],
  "vlm-grcn-2020": ["https://arxiv.org/pdf/2111.02036"],
  "vlm-lattice-2021": [
    "https://arxiv.org/pdf/2104.09036",
    "https://sxkdz.github.io/files/publications/ACMMM/LATTICE/LATTICE.pdf"
  ],
  "vlm-mgcn-2023": ["https://arxiv.org/pdf/2308.03588"],
  "vlm-micro-2021": ["https://arxiv.org/pdf/2111.00678"],
  "vlm-mmgcl-2022": ["https://eprints.gla.ac.uk/269019/1/269019.pdf"],
  "vlm-bm3-2023": ["https://arxiv.org/pdf/2207.05969"],
  "vlm-mmssl-2023": ["https://arxiv.org/pdf/2302.10632"],
  "vlm-freedom-2023": ["https://arxiv.org/pdf/2211.06924"],
  "vlm-dragon-2024": ["https://arxiv.org/pdf/2301.12097"]
};

async function loadPapers() {
  const code = await awaitText(seedPath);
  const context = { window: {} };
  vm.createContext(context);
  vm.runInContext(code, context, { filename: seedPath });
  return context.window.AAAI_RE_SEED;
}

function awaitText(file) {
  return fs.readFile(file, "utf8");
}

function sanitizeFilename(value) {
  return value
    .replace(/[^a-zA-Z0-9._-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 130);
}

async function existingPdfForPaper(dir, paperId) {
  const suffix = `-${sanitizeFilename(paperId)}.pdf`;
  const files = await fs.readdir(dir).catch(() => []);
  const filename = files.find(file => file.endsWith(suffix));
  return filename ? { filename, dest: path.join(dir, filename) } : null;
}

function arxivPdfFromUrl(url) {
  const match = String(url || "").match(/arxiv\.org\/(?:abs|pdf)\/([0-9]{4}\.[0-9]{4,5})(v[0-9]+)?/i);
  return match ? `https://arxiv.org/pdf/${match[1]}` : "";
}

function doiFromPaper(paper) {
  if (paper.doi) return paper.doi.replace(/^https?:\/\/doi\.org\//, "");
  const match = String(paper.url || "").match(/doi\.org\/(.+)$/);
  return match ? decodeURIComponent(match[1]) : "";
}

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function fetchJson(url) {
  const response = await fetch(url, {
    headers: {
      "User-Agent": "AAAI-RE paper organizer (mailto:research@example.com)"
    }
  });
  if (!response.ok) throw new Error(`${response.status} ${response.statusText}`);
  return response.json();
}

async function openAlexCandidates(paper) {
  const candidates = [];
  const doi = doiFromPaper(paper);
  const urls = [];
  if (doi) urls.push(`https://api.openalex.org/works/doi:${encodeURIComponent(doi)}`);
  urls.push(`https://api.openalex.org/works?search=${encodeURIComponent(paper.title)}&per-page=5`);

  for (const url of urls) {
    try {
      const data = await fetchJson(url);
      const works = Array.isArray(data.results) ? data.results : [data];
      for (const work of works) {
        const normalizedTitle = (work.title || "").toLowerCase();
        const expected = paper.title.toLowerCase();
        if (!normalizedTitle || (!normalizedTitle.includes(expected.slice(0, 40)) && !expected.includes(normalizedTitle.slice(0, 40)))) {
          if (!doi) continue;
        }
        if (work.open_access?.oa_url) candidates.push(work.open_access.oa_url);
        if (work.primary_location?.pdf_url) candidates.push(work.primary_location.pdf_url);
        for (const loc of work.locations || []) {
          if (loc?.pdf_url) candidates.push(loc.pdf_url);
          if (loc?.landing_page_url) {
            const arxiv = arxivPdfFromUrl(loc.landing_page_url);
            if (arxiv) candidates.push(arxiv);
          }
        }
      }
    } catch (error) {
      // OpenAlex is best-effort; download candidates from other sources still run.
    }
    await sleep(120);
  }
  return candidates;
}

async function arxivCandidatesByTitle(paper) {
  try {
    const cleanTitle = paper.title.replace(/[":]/g, " ").split("(")[0].trim();
    const url = `https://export.arxiv.org/api/query?search_query=ti:%22${encodeURIComponent(cleanTitle)}%22&start=0&max_results=3`;
    const response = await fetch(url, { headers: { "User-Agent": "AAAI-RE paper organizer" } });
    if (!response.ok) return [];
    const text = await response.text();
    const ids = [...text.matchAll(/<id>https?:\/\/arxiv\.org\/abs\/([^<]+)<\/id>/g)].map(match => match[1].trim());
    return ids.map(id => `https://arxiv.org/pdf/${id.replace(/v[0-9]+$/, "")}`);
  } catch {
    return [];
  } finally {
    await sleep(250);
  }
}

async function candidateUrls(paper) {
  const base = [
    ...(manualPdfUrls[paper.id] || []),
    paper.pdfUrl,
    paper.url?.endsWith(".pdf") ? paper.url : "",
    arxivPdfFromUrl(paper.url),
    arxivPdfFromUrl(paper.pdfUrl)
  ].filter(Boolean);
  const openAlex = await openAlexCandidates(paper);
  const arxiv = await arxivCandidatesByTitle(paper);
  return [...new Set([...base, ...openAlex, ...arxiv]
    .map(url => arxivPdfFromUrl(url) || url)
    .filter(Boolean))];
}

async function downloadPdf(url, dest) {
  const response = await fetch(url, {
    redirect: "follow",
    signal: AbortSignal.timeout(downloadTimeoutMs),
    headers: {
      "User-Agent": "Mozilla/5.0 AAAI-RE paper organizer",
      "Accept": "application/pdf,text/html;q=0.9,*/*;q=0.8"
    }
  });
  if (!response.ok) throw new Error(`${response.status} ${response.statusText}`);
  const buffer = Buffer.from(await response.arrayBuffer());
  const header = buffer.slice(0, 5).toString("utf8");
  const contentType = response.headers.get("content-type") || "";
  if (header !== "%PDF-" && !contentType.includes("pdf")) {
    throw new Error(`not a PDF (${contentType || header})`);
  }
  await fs.writeFile(dest, buffer);
  return { bytes: buffer.length, finalUrl: response.url };
}

async function main() {
  const papers = await loadPapers();
  const localIndex = {};
  const reportRows = [];
  const failures = [];

  for (const [index, paper] of papers.entries()) {
    const folder = folderByCategory[paper.category] || paper.category;
    const dir = path.join(root, "papers", folder);
    await fs.mkdir(dir, { recursive: true });
    const expectedFilename = `${String(index + 1).padStart(2, "0")}-${sanitizeFilename(paper.id)}.pdf`;
    const existingPdf = await existingPdfForPaper(dir, paper.id);
    const filename = existingPdf?.filename || expectedFilename;
    const dest = existingPdf?.dest || path.join(dir, filename);
    const relPath = `../papers/${folder}/${filename}`;

    try {
      const existing = await fs.stat(dest).catch(() => null);
      if (existing?.size > 1024) {
        localIndex[paper.id] = { path: relPath, filename, bytes: existing.size, source: "existing" };
        reportRows.push({ paper, status: "已存在", filename, source: "existing" });
        console.log(`[skip] ${paper.title}`);
        continue;
      }

      const urls = await candidateUrls(paper);
      let downloaded = null;
      const tried = [];
      for (const url of urls) {
        tried.push(url);
        try {
          downloaded = await downloadPdf(url, dest);
          localIndex[paper.id] = {
            path: relPath,
            filename,
            bytes: downloaded.bytes,
            source: downloaded.finalUrl || url
          };
          reportRows.push({ paper, status: "已下载", filename, source: downloaded.finalUrl || url });
          console.log(`[ok] ${paper.category} ${paper.title}`);
          break;
        } catch (error) {
          await fs.rm(dest, { force: true }).catch(() => {});
        }
        await sleep(150);
      }
      if (!downloaded) {
        failures.push({ paper, tried });
        reportRows.push({ paper, status: "未找到开放 PDF", filename: "", source: tried[0] || "" });
        console.log(`[miss] ${paper.category} ${paper.title}`);
      }
    } catch (error) {
      failures.push({ paper, tried: [], error: error.message });
      reportRows.push({ paper, status: `失败：${error.message}`, filename: "", source: "" });
      console.log(`[fail] ${paper.title}: ${error.message}`);
    }
  }

  const indexText = `window.AAAI_RE_LOCAL_PDFS = ${JSON.stringify(localIndex, null, 2)};\n`;
  await fs.writeFile(indexPath, indexText, "utf8");

  const lines = [
    "# PDF 下载报告",
    "",
    `生成时间：${new Date().toLocaleString("zh-CN")}`,
    "",
    `- 论文总数：${papers.length}`,
    `- 已有本地 PDF：${Object.keys(localIndex).length}`,
    `- 未完成：${papers.length - Object.keys(localIndex).length}`,
    "",
    "## 明细",
    "",
    "| 状态 | 分类 | 论文 | 本地文件 | 来源 |",
    "|---|---|---|---|---|",
    ...reportRows.map(row => `| ${row.status} | ${row.paper.category} | ${row.paper.title.replaceAll("|", "\\|")} | ${row.filename} | ${row.source || ""} |`),
    "",
    "## 未完成项",
    "",
    ...(failures.length ? failures.map(({ paper, tried, error }) => [
      `### ${paper.title}`,
      "",
      `- 分类：${paper.category}`,
      `- 页面：${paper.url || ""}`,
      `- 原因：${error || "未能通过开放接口找到可直接下载的 PDF，或目标站点限制自动下载。"}`,
      `- 尝试来源：${(tried || []).slice(0, 5).join(" ; ") || "无"}`,
      ""
    ].join("\n")) : ["无"])
  ];
  await fs.writeFile(reportPath, lines.join("\n"), "utf8");
  console.log(`\nDone. local PDFs: ${Object.keys(localIndex).length}/${papers.length}`);
  console.log(`Report: ${reportPath}`);
}

main().catch(error => {
  console.error(error);
  process.exit(1);
});
