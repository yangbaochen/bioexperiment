// 构建入口固定器：统一用「满足 Astro 版本要求」的 Node 执行 astro 命令。
//
// 背景
//   本机默认 node 为 v22.22.2，而 Astro 7.4.7 的 engines.node 是 >=22.23.4，
//   直接用 `astro build` 会在启动阶段因版本校验失败。机器上另装有 v24.21.0
//   （D:\tools\node）。此前每次构建都要手写长命令：
//     PATH="/d/tools/node:$PATH" node node_modules/astro/bin/astro.mjs build
//   漏一次就失败一次，且 node 版本升级后命令还要改，故固化到本脚本。
//
// 行为
//   1. 读 node_modules/astro/package.json 的 engines.node，取其中的 >=X.Y.Z
//   2. 当前 node 达标 → 直接委托给它
//   3. 不达标 → 按候选顺序找第一个达标的 node（环境变量 BIOEXP_NODE 优先，
//      可用于指定任意路径），全部不达标则给出明确报错与修复建议
//   4. 委托时透传 stdio 与退出码，Ctrl+C 会转发给子进程
//
// 用法
//   npm run build      -> node scripts/run-astro.mjs build
//   npm run dev        -> node scripts/run-astro.mjs dev
//   npm run preview    -> node scripts/run-astro.mjs preview
//   npm run astro -- info -> node scripts/run-astro.mjs info

import { spawn, spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const root = process.cwd();
const args = process.argv.slice(2);

// 候选 Node 可执行文件（仅在当前 node 不达标时才逐个探测）
const NODE_CANDIDATES = [
  process.env.BIOEXP_NODE,
  'D:\\tools\\node\\node.exe', // 本机 v24，当前唯一达标版本
  join(process.env.NVM_BIN ?? '', 'node.exe'), // nvm-windows 激活版本
  'C:\\Program Files\\nodejs\\node.exe', // 系统安装版
  '/usr/local/bin/node', // 非 Windows 环境
  '/usr/bin/node',
].filter(Boolean);

function readRequiredNode() {
  try {
    const pkg = JSON.parse(
      readFileSync(join(root, 'node_modules', 'astro', 'package.json'), 'utf8'),
    );
    const range = pkg.engines?.node ?? '';
    const m = range.match(/>=\s*(\d+)\.(\d+)\.(\d+)/);
    return m ? [Number(m[1]), Number(m[2]), Number(m[3])] : null;
  } catch {
    return null;
  }
}

function parseVersion(text) {
  const m = String(text).trim().replace(/^v/, '').match(/(\d+)\.(\d+)\.(\d+)/);
  return m ? [Number(m[1]), Number(m[2]), Number(m[3])] : null;
}

function versionAtLeast(a, b) {
  for (let i = 0; i < 3; i++) {
    if (a[i] !== b[i]) return a[i] > b[i];
  }
  return true;
}

function fmt(v) {
  return `v${v.join('.')}`;
}

function probe(nodePath) {
  if (!nodePath || !existsSync(nodePath)) return null;
  const r = spawnSync(nodePath, ['-v'], { encoding: 'utf8', timeout: 10000 });
  if (r.status !== 0 || !r.stdout) return null;
  return parseVersion(r.stdout);
}

function fail(message, hint) {
  console.error(`\n[run-astro] ${message}`);
  if (hint) console.error(`[run-astro] ${hint}`);
  console.error('');
  process.exit(1);
}

if (args.length === 0) {
  fail(
    '缺少 astro 子命令。',
    '用法：npm run build | npm run dev | npm run preview | npm run astro -- <命令>',
  );
}

const astroBin = join(root, 'node_modules', 'astro', 'bin', 'astro.mjs');
if (!existsSync(astroBin)) {
  fail('未找到 Astro CLI，依赖可能未安装。', '请先执行 npm install。');
}

const required = readRequiredNode();
const currentVersion = parseVersion(process.versions.node);

let execPath = process.execPath;
let execVersion = currentVersion;
let switched = false;

if (required && currentVersion && !versionAtLeast(currentVersion, required)) {
  // 当前 node 不达标，找替代版本
  let found = null;
  for (const candidate of NODE_CANDIDATES) {
    if (candidate === process.execPath) continue;
    const v = probe(candidate);
    if (v && versionAtLeast(v, required)) {
      found = { path: candidate, version: v };
      break;
    }
  }

  if (!found) {
    fail(
      `当前 Node ${fmt(currentVersion)} 低于 Astro 要求的 ${fmt(required)}，且未找到可用的替代版本。`,
      '请安装 ' + fmt(required) + ' 或更高版本的 Node，' +
        '或用环境变量 BIOEXP_NODE 指定 node 可执行文件的绝对路径。',
    );
  }

  execPath = found.path;
  execVersion = found.version;
  switched = true;
}

if (switched) {
  console.log(
    `[run-astro] 系统 Node ${fmt(currentVersion)} 不满足 Astro 要求 ${fmt(required)}，` +
      `已切换到 ${fmt(execVersion)}（${execPath}）`,
  );
}

const child = spawn(execPath, [astroBin, ...args], {
  cwd: root,
  stdio: 'inherit',
  env: process.env,
});

// Ctrl+C / 终止信号转发给子进程，避免留下游离进程
for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP']) {
  process.on(signal, () => {
    if (!child.killed) child.kill(signal);
  });
}

child.on('error', (err) => {
  fail(`启动 Astro 失败：${err.message}`, `执行路径：${execPath}`);
});

child.on('exit', (code, signal) => {
  if (signal) {
    process.exit(1);
  }
  process.exit(code ?? 0);
});
