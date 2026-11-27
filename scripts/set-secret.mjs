// 安全设置 Cloudflare Pages 环境变量（本项目用于 ADMIN_PASSWORD）。
//
// 为什么不用 `wrangler pages secret put ADMIN_PASSWORD` 直接跑
//   那样密码会进 shell 历史、出现在进程列表里；粘贴时也可能误带回车或空格。
//   本脚本改为隐藏输入（不回显、不落历史），通过 stdin 管道交给 wrangler。
//
// 前置条件
//   wrangler 需要认证，二选一：
//   1) 交互式终端里执行一次 `npm run cf:login`（浏览器 OAuth，凭据存本地）
//   2) 设置环境变量 CLOUDFLARE_API_TOKEN（适合非交互 / 自动化场景）
//
// 用法
//   npm run secret:put                  # 交互式隐藏输入，写 ADMIN_PASSWORD
//   npm run secret:put -- SOME_KEY      # 写指定密钥名
//   BIOEXP_ADMIN_PASSWORD=xxx npm run secret:put   # 非交互（注意这种方式密码会进 shell 历史）
//
// 说明
//   写入后需要重新部署才生效：Cloudflare Pages 在构建时注入变量。

import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { stdin, stdout } from 'node:process';

// 默认写管理密码；传参可写其他密钥（如临时验证用 CLI_TEST）
const KEY = process.argv[2] || 'ADMIN_PASSWORD';
const PROJECT = 'bioexperiment';
const root = process.cwd();
const wranglerBin = join(root, 'node_modules', 'wrangler', 'bin', 'wrangler.js');

function readHidden(prompt) {
  return new Promise((resolve) => {
    stdout.write(prompt);
    const chars = [];
    stdin.setRawMode?.(true);
    stdin.resume();
    stdin.setEncoding('utf8');

    // 无真实终端（CI/自动化）时不要无限挂起
    const timer = setTimeout(() => {
      stdin.setRawMode?.(false);
      stdin.pause();
      stdin.removeListener('data', onData);
      stdout.write('\n[secret] 等待输入超时（60 秒），已退出。\n');
      process.exit(1);
    }, 60000);

    const onData = (chunk) => {
      for (const ch of chunk) {
        if (ch === '\r' || ch === '\n') {
          clearTimeout(timer);
          stdin.setRawMode?.(false);
          stdin.pause();
          stdin.removeListener('data', onData);
          stdout.write('\n');
          resolve(chars.join(''));
          return;
        }
        if (ch === '\u0003') {
          // Ctrl+C
          clearTimeout(timer);
          stdin.setRawMode?.(false);
          stdout.write('\n已取消。\n');
          process.exit(130);
        }
        if (ch === '\u007f' || ch === '\b') {
          if (chars.length) {
            chars.pop();
            stdout.write('\b \b');
          }
          continue;
        }
        chars.push(ch);
        stdout.write('*');
      }
    };

    stdin.on('data', onData);
  });
}

let value = process.env.BIOEXP_SECRET_VALUE ?? process.env.BIOEXP_ADMIN_PASSWORD;

if (!value) {
  if (!stdin.isTTY) {
    console.error(
      '[secret] 当前环境无法交互输入。\n' +
        '  请设置 BIOEXP_ADMIN_PASSWORD 环境变量后重试，\n' +
        '  或直接在自己的终端窗口里运行 npm run secret:put。',
    );
    process.exit(1);
  }

  const first = await readHidden(`请输入新的 ${KEY}（输入不显示）：`);
  if (first.length < 12) {
    console.error('\n[secret] 密码太短：建议至少 16 位字母数字符号混合。');
    process.exit(1);
  }
  const second = await readHidden('请再输入一遍确认：');
  if (first !== second) {
    console.error('\n[secret] 两次输入不一致，已取消。');
    process.exit(1);
  }
  value = first;
}

if (!value.trim()) {
  console.error('[secret] 密码为空，已取消。');
  process.exit(1);
}

if (!existsSync(wranglerBin)) {
  console.error('[secret] 未找到 wrangler，请先执行：npm install --save-dev wrangler');
  process.exit(1);
}

console.log(`\n[secret] 正在写入 ${PROJECT} 的 ${KEY}（${value.length} 字符）…`);

// 直接调用 wrangler 的 bin 入口，避免 Windows 上 spawn npx.cmd 触发 EINVAL
const child = spawn(
  process.execPath,
  [wranglerBin, 'pages', 'secret', 'put', KEY, '--project-name', PROJECT],
  { stdio: ['pipe', 'inherit', 'inherit'] },
);

// wrangler 在非 TTY stdin 时按行读取变量值
child.stdin.write(value + '\n');
child.stdin.end();

child.on('error', (err) => {
  console.error(`[secret] 启动 wrangler 失败：${err.message}`);
  process.exit(1);
});

child.on('exit', (code) => {
  if (code === 0) {
    console.log(
      `\n[secret] 已写入。变量在下次部署时才会注入 Functions：\n` +
        '  本项目接了 GitHub 自动部署，push 到 main 即可；\n' +
        '  或到 Cloudflare 控制台 Pages → bioexperiment → Deployments → Retry deployment。',
    );
  } else {
    console.error(
      '\n[secret] 写入失败。常见原因：\n' +
        '  · 未认证：先运行 npm run cf:login，或设置 CLOUDFLARE_API_TOKEN\n' +
        '  · 项目名不符：确认 Pages 项目名是否为 ' + PROJECT,
    );
  }
  process.exit(code ?? 1);
});
