# AAAI-RE 推荐系统论文工作台

这个文件夹用于集中管理三条论文线：

- `传统推荐系统`
- `大语言模型推荐系统`
- `VLM 推荐系统`

本地打开入口：

```text
/Users/liziwen/Desktop/AAAI-RE/index.html
```

文件结构：

```text
app/                 前端页面
data/                初始论文种子库
papers/traditional/  手动存放传统推荐系统 PDF
papers/llm/          手动存放 LLM 推荐系统 PDF
papers/vlm/          手动存放 VLM 推荐系统 PDF
notes/               taxonomy、汇报模板和人工笔记
exports/             从网页导出的 JSON / Markdown
assets/              后续图表、截图、汇报素材
```

备注：

- 网页里的新增论文、状态、摘要、文章思路、精读笔记会保存在当前浏览器的 localStorage。
- 在网页里上传的 PDF 会保存在浏览器 IndexedDB，本地文件夹里不会自动出现一份副本。若要团队共享，请把 PDF 手动放进对应 `papers/` 子目录。
- `data/papers.seed.js` 是当前精选论文库，一共 20 篇，包含你指定必须加入的三篇。
- `data/pdf-local-index.js` 只索引这 20 个本地 PDF；其它暂存 PDF 不会被默认发布到 GitHub。
- `notes/deep-reading-20.md` 是这 20 篇的精读笔记汇总，写法尽量保持像人工读论文后的短段落。
