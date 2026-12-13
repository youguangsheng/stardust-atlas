---
title: 给 Astro 博客加一个 Strapi 后台，从导入一篇 Obsidian 旧文开始
description: 设计一条从 Obsidian 笔记、Strapi 草稿到 GitHub Pages 静态发布的流程，并保留旧文章链接。
published: 2026-12-13
tags: [Astro, Strapi, Obsidian, 工程实践]
---

「星屑成图」现在用 Markdown 写文章，由 Astro 生成静态页面，再通过 GitHub Pages 发布。这个流程发新文章很直接。导入 Obsidian 旧文时，事情就多了起来。以《从“许愿式”到“命令式”：前端 AI 辅助开发》为例，除了正文，还要找到流程图、改写图片引用、补齐文章信息，最后跑一次构建确认图片能显示。

我想用 Strapi 把这些步骤串起来。首版的目标很具体：在后台导入一篇带图旧文，检查草稿后发布，并确认原来的文章链接还能打开。

## Strapi 管内容，Astro 生成页面

Strapi 单独部署，第一阶段用 Strapi Cloud 验证。管理员通过后台编辑文章、管理草稿和上传图片。GitHub Actions 构建时，Astro 用只读 API Token 拉取已发布的内容，生成静态页面，再交给 GitHub Pages 发布。

访问博客时，读者从 GitHub Pages 读取正文，图片从媒体存储加载。构建用的 Token 存在 GitHub Actions Secrets 中。导入和编辑操作通过受认证的后台完成。

## 保留旧文章的地址和日期

以现有文章路径 `/posts/frontend-ai-development/` 为例。迁移时沿用 `frontend-ai-development` 作为 `slug`，再单独记录原始发布日期。Strapi 的 `publishedAt` 反映后台发布时间，博客展示和排序则使用旧文自己的日期。

首版文章模型包含标题、摘要、`slug`、原始发布日期、Markdown 正文和标签。采用 Markdown 正文，可以保留旧文里的代码块、表格和链接。

迁移分批进行。Astro 构建时同时读取仓库 Markdown 和 Strapi 内容。旧文还在 Strapi 草稿阶段时，博客继续展示仓库版本。迁移稿发布后，经确认的同一篇文章才切换到 Strapi 版本。遇到无法确认的同名 `slug`，构建应报错并指出冲突条目。

## 把 Obsidian 笔记导入为草稿

导入时选择 `.md` 文件和它引用的附件。导入工具先读取标题、摘要、日期和标签，让编辑者补齐缺失信息，再列出正文中的本地附件引用。

例如，`![[流程图.png]]` 需要匹配到实际文件。确认附件后上传到 Strapi 媒体库，并将引用转换为标准 Markdown 图片地址。遇到缺失附件或同名文件时，在草稿预览中提示需要确认的引用。

第一次导入生成草稿。再次导入同一个 `slug` 时，编辑者可以明确选择更新已有草稿，或指定新地址。附件上传中断后，重试时复用已上传且已匹配的文件。

## 用一次真实发布验收

首版先手动触发 GitHub Actions，走通之后再接发布 Webhook。用那篇前端 AI 开发旧文验证四件事：

1. 草稿阶段，线上页面继续显示原来的内容。
2. 发布后，原文章链接仍能打开，日期、流程图和表格显示正常。
3. 重复导入时，后台能发现同一路径的文章。
4. Strapi 不可用或内容拉取失败时，构建中止，线上保留上一次成功部署的版本。

如果发布了错误版本，先在 Strapi 恢复正确内容，再重建博客。批量迁移前，保留仓库中的原始 Markdown，并验证一次备份恢复。这样以后改一篇文章，可以在后台完成，也能追溯它是怎样进入线上博客的。

## 参考资料

- [Strapi 部署文档](https://docs.strapi.io/cms/deployment)
- [Strapi 草稿与发布](https://docs.strapi.io/cms/features/draft-and-publish)
- [Astro 部署到 GitHub Pages](https://docs.astro.build/en/guides/deploy/github/)