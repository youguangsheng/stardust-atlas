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

### 导入过往文章

打开「文章 → 导入旧文章」，选择 UTF-8 Markdown 文件，补齐信息后下载。将下载的文件放入 `src/content/posts/`，提交后随站点发布。也可以用下方命令直接在本地仓库生成文章。

```sh
npm run import:post -- "旧文章.md" --slug old-article --description "文章摘要" --date 2024-05-12 --tag "技术笔记"
```

已有 YAML 标题、摘要、日期和标签时可省略对应参数。标题也可以取自正文开头的一级标题。日期请使用旧文的实际发布日期。命令会生成新文件并保留 Markdown 正文，同名文件会提示冲突。图片、附件和相对链接需要随文章检查和迁移。导入后运行 `npm run dev` 预览。

## 收录 Skill

在 `src/content/skills/` 下新增一个 Markdown 文件。文件名决定 `/skills/<slug>/` 下的详情页地址。正文可以记录适用场景、使用方法和实践心得。

```yaml
---
title: Skill 名称
description: 用一句话说明它解决的问题
kind: own
tags: [代码审查]
---
```

自建 Skill 使用 `kind: own`，可用 `source` 链接到公开源码。采用的第三方 Skill 使用 `kind: adopted`，并填写 `author` 和原始链接 `source`。可复制目录里的 `skill-template.md` 开始写，删除 `draft: true` 后会生成公开详情页。

## GitHub Pages 发布

在 GitHub 仓库的 **Settings → Pages** 中，将发布来源设为 **GitHub Actions**。推送到 `main` 后，工作流会自动构建和部署，也可在 Actions 中手动运行。工作流从 Pages 配置读取域名和基础路径。

如果构建失败，在 Actions 中查看日志并修复。如果上线后发现问题，可以撤销相关提交并重新发布。
