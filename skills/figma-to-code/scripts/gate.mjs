#!/usr/bin/env node
// Node 18+, no runtime dependencies. Review the actual UI separately.
import { readFileSync, writeFileSync, mkdirSync, existsSync, realpathSync, statSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { createHash } from 'node:crypto';
import { inflateSync } from 'node:zlib';

function requireThat(condition, message) {
  if (!condition) throw new Error(message);
}
function read(file) {
  try { return JSON.parse(readFileSync(file, 'utf8').replace(/^\uFEFF/, '')); }
  catch (err) { throw new Error(file + ' — ' + err.message); }
}
function nonempty(value) {
  return typeof value === 'string' && value.trim().length > 0 && value.trim() === value;
}
function indexRows(rows, label, fields) {
  requireThat(Array.isArray(rows) && rows.length, label + ' 需要非空数组');
  const map = new Map();
  for (const row of rows) {
    for (const key of ['id', ...fields]) {
      requireThat(nonempty(row?.[key]), label + ' ' + (row?.id ?? '?') + ' 缺少有效的 ' + key);
    }
    requireThat(!map.has(row.id), label + ' 重复 ID ' + row.id);
    map.set(row.id, row);
  }
  return map;
}
function inventory(document, label) {
  requireThat(nonempty(document?.source), label + ' 缺少 source');
  requireThat(typeof document.complete === 'boolean', label + ' 缺少布尔值 complete');
  return indexRows(document.items, label, ['view', 'expect']);
}

// Accept browser screenshots, never follow a path outside this capture directory.
function screenshot(folder, name, started) {
  requireThat(nonempty(name) && /^[^\\/:]+\.png$/i.test(name), 'shot 应为本轮 PNG 文件名');
  const file = realpathSync(join(folder, name));
  requireThat(dirname(file) === realpathSync(folder), '截图路径越界');
  const stat = statSync(file);
  requireThat(stat.isFile() && stat.mtimeMs >= started - 1, '截图早于本轮或文件无效');
  const png = readFileSync(file);
  requireThat(png.length > 44 && png.toString('hex', 0, 16) === '89504e470d0a1a0a0000000d49484452'
    && png.readUInt32BE(16) > 0 && png.readUInt32BE(20) > 0, '无效 PNG 头');
  const chunks = [];
  let p = 8;
  while (p + 12 <= png.length) {
    const n = png.readUInt32BE(p);
    const tag = png.toString('ascii', p + 4, p + 8);
    requireThat(p + n + 12 <= png.length, 'PNG 数据不完整');
    if (tag === 'IDAT') chunks.push(png.subarray(p + 8, p + 8 + n));
    p += 12 + n;
    if (tag === 'IEND') break;
  }
  requireThat(p === png.length && png.toString('hex', p - 12) === '0000000049454e44ae426082'
    && chunks.length, 'PNG 缺少图像数据或结尾');
  const pixels = inflateSync(Buffer.concat(chunks), { maxOutputLength: 512 * 1024 * 1024 });
  requireThat(pixels.length >= png.readUInt32BE(20) * 2, 'PNG 数据不完整');
  return createHash('sha256').update(png.subarray(16, 29)).update(pixels).digest('hex');
}

function run(action, directory) {
  requireThat(directory && ['start', 'check'].includes(action), 'Usage: node gate.mjs start|check <task-dir>');
  const root = resolve(directory);
  const stateFile = join(root, 'gate-state.json');
  const scope = read(join(root, 'scope.json'));
  const planned = inventory(scope, 'scope');
  const previous = existsSync(stateFile) ? read(stateFile) : null;
  if (previous) {
    requireThat(previous.source === scope.source, '来源已改变，请为新范围建立独立目录');
    for (const [id, old] of inventory(previous, 'gate-state')) {
      const row = planned.get(id);
      requireThat(row, '初始范围被删除 ' + id);
      requireThat(row.view === old.view && row.expect === old.expect, '原验收条件被改写 ' + id + '，保留原项并追加细项');
    }
  }
  if (action === 'start') {
    const started = Date.now();
    const name = 'run-' + started;
    mkdirSync(join(root, name));
    writeFileSync(stateFile, JSON.stringify({source: scope.source, complete: scope.complete,
      items: scope.items, started}, null, 2) + '\n');
    console.log('本轮目录 ' + join(root, name) + '，登记 ' + planned.size + ' 项');
    return;
  }
  requireThat(Number.isSafeInteger(previous?.started), '先执行 start');
  const folder = join(root, 'run-' + previous.started);
  const review = read(join(folder, 'review.json'));
  const audited = inventory(review, 'review');
  const results = indexRows(read(join(folder, 'results.json')), 'results', ['status']);
  const problems = [];
  if (!scope.complete || !review.complete) problems.push('来源或复查不完整，分母仅含已知项');
  if (scope.source !== review.source) problems.push('复查来源不一致');
  if (previous.items.length !== planned.size || previous.complete !== scope.complete)
    problems.push('范围已更新，重新执行 start 并验收');
  const ids = new Set([...planned.keys(), ...audited.keys()]);
  for (const id of results.keys()) if (!ids.has(id)) problems.push('未登记结果 ' + id);
  const shots = new Map(), owners = new Map(), passed = new Set();
  for (const id of ids) {
    const a = planned.get(id), b = audited.get(id), result = results.get(id);
    if (!a || !b) { problems.push(id + (a ? ' 复查漏项' : ' 初始清单漏项')); continue; }
    if (a.view !== b.view) { problems.push(id + ' 画面状态不一致'); continue; }
    if (result?.status !== 'VERIFIED') {
      problems.push(id + ' ' + (result?.status ?? '没有实测记录') + ' ' + (result?.actual ?? ''));
      continue;
    }
    try {
      requireThat(nonempty(result.actual), '缺少实测说明');
      if (!shots.has(result.shot)) shots.set(result.shot, screenshot(folder, result.shot, previous.started));
      const digest = shots.get(result.shot);
      const owner = owners.get(digest);
      if (!owner) owners.set(digest, {view: a.view, ids: [id], conflict: false});
      else {
        owner.ids.push(id);
        if (owner.view !== a.view) owner.conflict = true;
      }
      passed.add(id);
    } catch (err) { problems.push(id + ' ' + err.message); }
  }
  for (const owner of owners.values()) if (owner.conflict) {
    problems.push('不同画面共用了相同截图 ' + owner.ids.join(', '));
    for (const id of owner.ids) passed.delete(id);
  }
  console.log('证据记录齐备 ' + passed.size + '/' + ids.size + '（两次清单并集）');
  if (problems.length) {
    console.error('未通过\n' + problems.join('\n'));
    process.exitCode = 1;
  } else console.log('记录检查通过。仍须逐项核对原稿、复查预期与画面内容。');
}

try { run(...process.argv.slice(2)); }
catch (error) { console.error('无法验收：' + error.message); process.exitCode = 2; }
