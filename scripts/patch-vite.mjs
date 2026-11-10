// postinstall 脚本：修复 Astro 7.4.x + Vite 8.3.x 的 dev server 报错
// "Failed to create the dev server app: require is not defined"
//
// 根因：Vite 8 的 module runner（ESModulesEvaluator）默认按纯 ESM 执行内联模块，
// 而 picomatch 4.x 是 CommonJS 包（其 package.json 无 "type" 字段）。
// 当它以 root-relative 路径 /node_modules/picomatch/index.js 被请求时，
// Vite 的 fetchModule 没有把它 externalize（bare import 分支要求 url 不以 "/" 开头），
// 于是 CJS 的 require 原样进入 ESM 执行器，报 "require is not defined"。
//
// 本脚本在 fetchModule 的 bare import 分支前插入一个分支：
// 对 root-relative 的 /node_modules/ 路径，若目标文件是 CJS，则走 externalize。
// 这是临时 workaround：官方修复后，删除本脚本与 package.json 的 postinstall 即可。
//
// 用法：在 package.json 的 scripts 里配置 "postinstall": "node scripts/patch-vite.mjs"
// npm install 结束后会自动执行本脚本，重新应用对 Vite 源码的 patch。

import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const root = process.cwd();
const viteDir = join(root, 'node_modules', 'vite');
const target = join(viteDir, 'dist', 'node', 'chunks', 'node.js');

// 读取 vite 版本（仅用于日志展示）
function readVersion() {
  try {
    return JSON.parse(readFileSync(join(viteDir, 'package.json'), 'utf8')).version;
  } catch {
    return 'unknown';
  }
}

try {
  if (!existsSync(target)) {
    console.warn('[patch-vite] 未找到 vite 源码，跳过（可能 vite 未安装或路径变化）。');
    process.exit(0);
  }

  const version = readVersion();
  const src = readFileSync(target, 'utf8');

  // 幂等：已 patch 则跳过
  if (src.includes('url.startsWith("/node_modules/")')) {
    console.log(`[patch-vite] Vite ${version} 已应用修复，跳过。`);
    process.exit(0);
  }

  // 插入锚点：fetchModule 函数里 bare import 分支的开头（Vite 8.3.x 中唯一）
  const ANCHOR = '\tif (!isFileUrl && importer && url[0] !== "." && url[0] !== "/") {';

  if (!src.includes(ANCHOR)) {
    console.warn(
      `[patch-vite] Vite ${version} 的源码结构已变化，未找到 patch 锚点。\n` +
        '  可能该版本已修复此 bug，或需要更新本脚本。请检查 dev server 是否正常。',
    );
    process.exit(0);
  }

  const PATCH = `\tif (!isFileUrl && importer && url.startsWith("/node_modules/")) {
\t\tconst resolvedPath = path.resolve(environment.config.root, url.slice(1));
\t\tif (!isFilePathESM(resolvedPath, environment.config.packageCache)) {
\t\t\treturn {
\t\t\t\texternalize: pathToFileURL(resolvedPath).toString(),
\t\t\t\ttype: "commonjs"
\t\t\t};
\t\t}
\t}
`;

  const patched = src.replace(ANCHOR, PATCH + ANCHOR);
  writeFileSync(target, patched, 'utf8');
  console.log(
    `[patch-vite] 已修复 Vite ${version}（dev server 的 "require is not defined"）。`,
  );
} catch (err) {
  // patch 失败不应阻塞 npm install
  console.warn(`[patch-vite] 修复失败：${err.message}`);
  process.exit(0);
}
