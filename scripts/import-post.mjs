import { readFile, writeFile } from 'node:fs/promises';
import { basename, extname } from 'node:path';
import { parseArgs } from 'node:util';
import { convertPost } from '../src/lib/import-post.mjs';

const usage = 'npm run import:post -- <旧文章.md> [--slug path-name] [--title 标题] [--description 摘要] [--date YYYY-MM-DD] [--tag 标签]';

try {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      slug: { type: 'string' },
      title: { type: 'string' },
      description: { type: 'string' },
      date: { type: 'string' },
      tag: { type: 'string', multiple: true },
      help: { type: 'boolean' },
    },
  });

  if (values.help) {
    console.log(usage);
  } else {
    await importPost(positionals, values);
  }
} catch (error) {
  console.error(error.message);
  console.error(usage);
  process.exitCode = 1;
}

async function importPost(positionals, options) {
  const [input] = positionals;
  const extension = input ? extname(input) : '';
  if (positionals.length !== 1 || !['.md', '.markdown'].includes(extension.toLowerCase())) {
    throw new Error('请提供一份 UTF-8 Markdown 文件。');
  }

  const markdown = await readFile(input, 'utf8');
  const { slug, content } = convertPost(markdown, basename(input, extension), options);
  const target = new URL('../src/content/posts/' + encodeURIComponent(slug) + '.md', import.meta.url);

  try {
    await writeFile(target, content, { encoding: 'utf8', flag: 'wx' });
  } catch (error) {
    if (error.code === 'EEXIST') {
      throw new Error(`文章 ${slug}.md 已存在。请用 --slug 指定其他路径。`);
    }
    throw error;
  }
  console.log(`已导入 src/content/posts/${slug}.md`);
}
