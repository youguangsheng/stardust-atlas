import { CORE_SCHEMA, dump, load } from 'js-yaml';

export function convertPost(markdown, filename, options = {}) {
  markdown = markdown.replace(/^\uFEFF/, '');
  const frontmatter = /^---[ \t]*\r?\n([\s\S]*?)^---[ \t]*(?:\r?\n|$)/m.exec(markdown);
  const startsWithFrontmatter = /^---[ \t]*\r?\n/.test(markdown);
  if (startsWithFrontmatter && frontmatter?.index !== 0) {
    throw new Error('文章开头的 YAML 元数据缺少结束分隔线。');
  }

  const metadata = startsWithFrontmatter
    ? (load(frontmatter[1], { schema: CORE_SCHEMA }) ?? {})
    : {};
  if (typeof metadata !== 'object' || Array.isArray(metadata)) {
    throw new Error('文章的 YAML 元数据应为键值对象。');
  }

  const body = startsWithFrontmatter ? markdown.slice(frontmatter[0].length) : markdown;
  if (!body.trim()) {
    throw new Error('文章正文为空。');
  }

  const heading = /^(?:[ \t]*\r?\n)*#\s+([^\r\n]+)/.exec(body);
  const title = options.title ?? metadata.title ?? heading?.[1];
  const description = options.description ?? metadata.description ?? metadata.summary;
  const published = options.date ?? metadata.published ?? metadata.date ?? metadata.pubDate ?? metadata.publishDate;
  const tags = options.tag ?? metadata.tags ?? [];

  if (typeof title !== 'string' || !title.trim() || typeof description !== 'string' || !description.trim()) {
    throw new Error('请提供文章标题和摘要，可用 --title 和 --description 补充。');
  }
  if (typeof published !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(published)) {
    throw new Error('请用 --date YYYY-MM-DD 提供原始发布日期。');
  }
  const date = new Date(published);
  if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== published) {
    throw new Error('发布日期无效。');
  }
  if (!Array.isArray(tags) || tags.some(tag => typeof tag !== 'string' || !tag.trim())) {
    throw new Error('标签需要使用 YAML 列表，也可以用多个 --tag 指定。');
  }

  const originalSlug = options.slug ?? metadata.slug ?? filename;
  if (typeof originalSlug !== 'string') {
    throw new Error('请用 --slug 指定文章路径。');
  }
  const slug = originalSlug.normalize('NFC').toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, '-').replace(/^-|-$/g, '');
  if (!slug || slug === 'index') {
    throw new Error('请用 --slug 指定非空且不为 index 的文章路径。');
  }

  const fields = { title: title.trim(), description: description.trim(), published, tags: tags.map(tag => tag.trim()) };
  const content = `---\n${dump(fields, { lineWidth: -1 })}---\n\n${body.replace(/^(?:[ \t]*\r?\n)+/, '')}`;

  return { slug, content };
}
