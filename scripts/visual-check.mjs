// 视觉验收工具：无头 Edge + CDP，一次启动完成「多视口截图 + 溢出检测 + 自定义求值」。
//
// 由来
//   此前验收改版效果全靠 /tmp/cdp.mjs 与 /tmp/shot2.mjs 两个临时脚本：
//   每个视口启动一次浏览器、手动拼 --window-size（无头模式实际视口不准，
//   必须用 Emulation.setDeviceMetricsOverride 才可靠）、横向溢出靠肉眼看截图。
//   /tmp 随时被清理，脚本一丢就得重写。此文件把它们合并固化，作为项目内的
//   标准验收入口。
//
// 能力
//   - 内置静态服务器（默认 serve ./dist），无需先另开 astro preview
//   - 一次启动浏览器，按多个宽度循环截图，输出到 --out 目录
//   - 每个视口自动检测横向溢出，并列出越界元素（最多 5 个）
//   - --eval 可注入任意表达式，返回值随报告一起打印（用于断言某元素状态）
//
// 用法
//   npm run visual                                  # 首页，默认三个视口
//   npm run visual -- tools --width 1440,1024,390   # 用相对写法，脚本自动补前导 /
//   npm run visual -- experiments/pcr --eval "..."
//   npm run visual -- https://bioexperiment.pages.dev/tools/ --width 1440
//
// 注意：Git Bash（MSYS）会把以 / 开头的参数改写成 Windows 盘符路径
//   （/tools/ -> D:/.../PortableGit/tools/），因此本地页面一律用相对写法。
//
// 参数
//   [path|url]        可选。相对写法（tools、tools/、/tools/ 均可）从本地 dist 提供；
//                     http(s) 开头则直接访问。省略时为首页
//   --width a,b,c     视口宽度列表，默认 1440,1024,390
//   --out <dir>       截图输出目录，默认 .tmp-visual
//   --eval "<js>"     在每个视口求值，结果打印到报告
//   --wait <ms>       导航后等待时间，默认 2200（等字体/mermaid/动画落定）
//   --full            截整页（默认只截视口首屏）
//   --keep            保留浏览器临时用户目录（排查登录态等问题时用）

import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { existsSync, mkdirSync, readFileSync, writeFileSync, statSync } from 'node:fs';
import { extname, join, normalize, resolve } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';

const root = process.cwd();
const distDir = join(root, 'dist');

// ---------- 参数解析 ----------

function parseArgs(argv) {
  const opts = { widths: [1440, 1024, 390], out: '.tmp-visual', wait: 2200, full: false };
  const rest = [];
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--width') opts.widths = String(argv[++i]).split(',').map(Number).filter(Boolean);
    else if (a === '--out') opts.out = argv[++i];
    else if (a === '--eval') opts.eval = argv[++i];
    else if (a === '--wait') opts.wait = Number(argv[++i]);
    else if (a === '--full') opts.full = true;
    else if (a === '--keep') opts.keep = true;
    else rest.push(a);
  }
  opts.target = rest[0];
  return opts;
}

const opts = parseArgs(process.argv.slice(2));

// 省略路径时检查首页
if (!opts.target) {
  opts.target = '/';
} else if (!/^https?:\/\//.test(opts.target)) {
  // 相对写法补前导斜杠，规避 Git Bash 的路径改写
  opts.target = '/' + opts.target.replace(/^\/+/, '');
}

// ---------- 定位浏览器 ----------

const BROWSER_CANDIDATES = [
  process.env.BIOEXP_BROWSER,
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  '/usr/bin/microsoft-edge',
  '/usr/bin/google-chrome',
  '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
].filter(Boolean);

const browserPath = BROWSER_CANDIDATES.find((p) => existsSync(p));
if (!browserPath) {
  console.error('[visual] 未找到 Edge/Chrome。可用环境变量 BIOEXP_BROWSER 指定可执行文件路径。');
  process.exit(1);
}

// ---------- 静态服务器（仅本地路径需要） ----------

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
};

function startStaticServer(dir) {
  const server = createServer((req, res) => {
    try {
      const urlPath = decodeURIComponent((req.url ?? '/').split('?')[0]);
      let filePath = join(dir, normalize(urlPath).replace(/^(\.\.[/\\])+/, ''));
      if (existsSync(filePath) && statSync(filePath).isDirectory()) {
        filePath = join(filePath, 'index.html');
      }
      if (!filePath.startsWith(dir) || !existsSync(filePath)) {
        res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' });
        res.end('404');
        return;
      }
      res.writeHead(200, { 'content-type': MIME[extname(filePath).toLowerCase()] ?? 'application/octet-stream' });
      res.end(readFileSync(filePath));
    } catch (err) {
      res.writeHead(500, { 'content-type': 'text/plain; charset=utf-8' });
      res.end(String(err.message));
    }
  });
  return new Promise((res) => server.listen(0, '127.0.0.1', () => res(server)));
}

// ---------- CDP 胶水 ----------

async function launchBrowser(port, profileDir) {
  const proc = spawn(
    browserPath,
    [
      '--headless=new',
      '--disable-gpu',
      '--hide-scrollbars',
      '--no-first-run',
      '--no-default-browser-check',
      `--remote-debugging-port=${port}`,
      `--user-data-dir=${profileDir}`,
      'about:blank',
    ],
    { stdio: 'ignore' },
  );

  for (let i = 0; i < 60; i++) {
    await sleep(200);
    try {
      const list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
      const page = list.find((t) => t.type === 'page');
      if (page) return { proc, wsUrl: page.webSocketDebuggerUrl };
    } catch {
      // 浏览器还没起来，继续等
    }
  }
  proc.kill();
  throw new Error('浏览器启动超时（CDP 端口无响应）');
}

function connect(wsUrl) {
  const sock = new WebSocket(wsUrl);
  let id = 0;
  const pending = new Map();

  const ready = new Promise((res, rej) => {
    sock.onopen = res;
    sock.onerror = () => rej(new Error('CDP WebSocket 连接失败'));
  });

  sock.onmessage = (ev) => {
    const msg = JSON.parse(ev.data);
    if (msg.id && pending.has(msg.id)) {
      pending.get(msg.id)(msg);
      pending.delete(msg.id);
    }
  };

  const send = (method, params = {}) =>
    new Promise((res) => {
      const i = ++id;
      pending.set(i, res);
      sock.send(JSON.stringify({ id: i, method, params }));
    });

  return { ready, send, close: () => sock.close() };
}

// 横向溢出检测：滚动宽超过视口即判定溢出，并抓出越界元素便于定位。
// 落在 overflow-x: auto/scroll/hidden 祖先里的元素属「设计上就可横向滚动」
// （如窄屏顶部导航、代码块、表格），不计入越界，否则会淹没真正的问题。
const OVERFLOW_EXPR = `(() => {
  const vw = window.innerWidth;
  const isClipped = (el) => {
    let p = el.parentElement;
    while (p && p !== document.documentElement) {
      const ox = getComputedStyle(p).overflowX;
      if (ox === 'auto' || ox === 'scroll' || ox === 'hidden' || ox === 'clip') return true;
      p = p.parentElement;
    }
    return false;
  };
  const offenders = [];
  for (const el of document.querySelectorAll('body *')) {
    const r = el.getBoundingClientRect();
    if (r.width > 0 && r.height > 0 && r.right > vw + 1 && !isClipped(el)) {
      offenders.push({
        tag: el.tagName.toLowerCase(),
        cls: (typeof el.className === 'string' ? el.className : '').slice(0, 48),
        right: Math.round(r.right),
      });
      if (offenders.length >= 5) break;
    }
  }
  return {
    innerWidth: vw,
    scrollWidth: document.documentElement.scrollWidth,
    scrollHeight: document.documentElement.scrollHeight,
    overflowX: document.documentElement.scrollWidth > vw + 1,
    offenders,
  };
})()`;

// ---------- 主流程 ----------

const isRemote = /^https?:\/\//.test(opts.target);
let server = null;
let baseUrl = '';

if (isRemote) {
  baseUrl = opts.target;
} else {
  if (!existsSync(join(distDir, 'index.html'))) {
    console.error('[visual] dist/ 不存在或不完整，请先 npm run build。');
    process.exit(1);
  }
  server = await startStaticServer(distDir);
  baseUrl = `http://127.0.0.1:${server.address().port}${opts.target}`;
}

const outDir = resolve(root, opts.out);
mkdirSync(outDir, { recursive: true });

const profileDir = join(
  process.env.TEMP ?? process.env.TMPDIR ?? '/tmp',
  `bioexp-visual-${Date.now()}`,
);
const port = 9400 + Math.floor(Math.random() * 200);

const { proc, wsUrl } = await launchBrowser(port, profileDir);
const { ready, send, close } = connect(wsUrl);
await ready;

await send('Page.enable');
await send('Runtime.enable');

const slug =
  (opts.target.startsWith('http') ? new URL(opts.target).pathname : opts.target)
    .replace(/\/+$/, '')
    .replace(/[^\w-]+/g, '_') || 'root';

const results = [];

for (const width of opts.widths) {
  // 无头模式 --window-size 不等于可视视口，必须走 Emulation 覆盖
  await send('Emulation.setDeviceMetricsOverride', {
    width,
    height: width <= 560 ? 780 : 900,
    deviceScaleFactor: 1,
    mobile: width <= 560,
  });

  await send('Page.navigate', { url: baseUrl });
  await sleep(opts.wait);

  const overflow = await send('Runtime.evaluate', {
    expression: OVERFLOW_EXPR,
    returnByValue: true,
  });

  let custom = null;
  if (opts.eval) {
    const r = await send('Runtime.evaluate', {
      expression: opts.eval,
      awaitPromise: true,
      returnByValue: true,
    });
    custom = r.result?.result?.value ?? r.result?.exceptionDetails?.text ?? null;
  }

  // --full 需配合 captureBeyondViewport，否则只截视口首屏（此前 --full 只解析未生效）
  const shot = await send('Page.captureScreenshot', {
    format: 'png',
    captureBeyondViewport: opts.full,
    ...(opts.full ? { clip: { x: 0, y: 0, width, height: Math.min(overflow.result?.result?.value?.scrollHeight ?? 4000, 20000), scale: 1 } } : {}),
  });

  const file = join(outDir, `${slug}-${width}.png`);
  writeFileSync(file, Buffer.from(shot.result.data, 'base64'));

  results.push({
    width,
    file,
    metrics: overflow.result?.result?.value ?? null,
    custom,
  });
}

close();
proc.kill();
server?.close();

// ---------- 报告 ----------

let hasIssue = false;
const lines = [`\n[visual] ${baseUrl}`, `[visual] 截图目录：${outDir}`];

for (const r of results) {
  const m = r.metrics ?? {};
  const flag = m.overflowX ? '✗ 横向溢出' : '✓ 无溢出';
  if (m.overflowX) hasIssue = true;
  lines.push(
    `  ${String(r.width).padStart(4)}px  ${flag}  scrollW=${m.scrollWidth}/${m.innerWidth}  scrollH=${m.scrollHeight}  -> ${r.file.split(/[\\/]/).pop()}`,
  );
  if (m.offenders?.length) {
    for (const o of m.offenders) {
      lines.push(`          越界：<${o.tag} class="${o.cls}"> right=${o.right}`);
    }
  }
  if (r.custom !== null && r.custom !== undefined) {
    lines.push(`          eval → ${typeof r.custom === 'string' ? r.custom : JSON.stringify(r.custom)}`);
  }
}

console.log(lines.join('\n'));
console.log(hasIssue ? '\n[visual] 存在横向溢出，见上方越界元素。\n' : '\n[visual] 全部视口通过。\n');

if (opts.keep) console.log(`[visual] 浏览器用户目录已保留：${profileDir}`);

process.exit(hasIssue ? 2 : 0);
