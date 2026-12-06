# 星屑成图 · Stardust Atlas

用 Astro 搭建的个人技术博客，从 AI 编程与应用实践出发，记录技术学习和项目复盘。每次调试、实验和阅读留下的收获，慢慢整理成自己的技术地图。

## 本地开发

需要 Node.js 22.19 或更新版本，以及 npm。

```sh
npm ci
npm run dev
```

运行 `npm run build` 生成静态站点，再运行 `npm run preview` 查看构建结果。

## 写文章

在 `src/content/posts/` 新增 Markdown 文件。文件名决定 `/posts/<slug>/` 下的文章路径，发布后建议保持稳定。

```yaml
---
title: 文章标题
description: 文章摘要
published: 2026-12-06
tags: [AI 编程, 技术笔记]
---
```

示例文章用于验证首页列表和文章详情，可以在正式上线前替换。

## GitHub Pages 发布

在 GitHub 仓库的 **Settings → Pages** 中，将发布来源设为 **GitHub Actions**。推送到 `main` 后，工作流会自动构建和部署，也可在 Actions 中手动运行。工作流从 Pages 配置读取域名和基础路径。

如果构建失败，在 Actions 中查看日志并修复。如果上线后发现问题，可以撤销相关提交并重新发布。
