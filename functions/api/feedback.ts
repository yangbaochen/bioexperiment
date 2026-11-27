// 留言反馈 API（Cloudflare Pages Functions）
// POST /api/feedback            —— 提交留言
// GET  /api/feedback            —— 读取留言（需请求头 Authorization: Bearer <ADMIN_PASSWORD>）
//
// 安全约定：
// 1. 管理密码只从 Cloudflare 环境变量 ADMIN_PASSWORD 读取，代码里不保留任何默认值。
//    未配置时管理接口一律拒绝（fail closed），避免「忘了配」退化成公开可读。
// 2. 不再接受 ?pw= 查询参数：URL 会进访问日志、浏览器历史与 Referer，等于把密码写进日志。
// 3. 密码比较走定长比较，避免通过响应时间逐字符试探。

interface FeedbackEnv {
  DB: D1Database;
  ADMIN_PASSWORD?: string;
}

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
    },
  });
}

function clientIp(request: Request): string {
  return request.headers.get('cf-connecting-ip') || 'unknown';
}

/** 定长比较，避免时序侧信道 */
function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

/** 从 Authorization: Bearer <pw> 中取出密码；不接受查询参数 */
function readPassword(request: Request): string {
  const header = request.headers.get('authorization') ?? '';
  const match = /^Bearer\s+(.+)$/i.exec(header.trim());
  return match ? match[1].trim() : '';
}

export const onRequestPost: PagesFunction<FeedbackEnv> = async ({ request, env }) => {
  try {
    let body: { content?: unknown; contact?: unknown; page?: unknown };
    try {
      body = await request.json();
    } catch {
      return json({ ok: false, error: '请求格式错误' }, 400);
    }

    const content = String(body.content ?? '').trim();
    const contact = String(body.contact ?? '').trim();
    const page = String(body.page ?? '').trim();

    if (!content) return json({ ok: false, error: '留言内容不能为空' }, 400);
    if (content.length > 2000) return json({ ok: false, error: '留言过长（最多 2000 字）' }, 400);
    if (contact.length > 100) return json({ ok: false, error: '联系方式过长（最多 100 字）' }, 400);
    if (page.length > 200) return json({ ok: false, error: '来源页面过长' }, 400);

    const ip = clientIp(request);

    // 简单防刷：同一 IP 1 分钟内最多 5 条
    const recent = await env.DB.prepare(
      "SELECT COUNT(*) AS c FROM feedback WHERE ip = ? AND created_at > datetime('now', '+8 hours', '-1 minutes')"
    ).bind(ip).first<{ c: number }>();
    if ((recent?.c ?? 0) >= 5) {
      return json({ ok: false, error: '提交太频繁，请稍后再试' }, 429);
    }

    await env.DB.prepare(
      'INSERT INTO feedback (content, contact, page, ip) VALUES (?, ?, ?, ?)'
    ).bind(content, contact, page, ip).run();

    return json({ ok: true });
  } catch {
    return json({ ok: false, error: '服务器错误，请稍后重试' }, 500);
  }
};

export const onRequestGet: PagesFunction<FeedbackEnv> = async ({ request, env }) => {
  const expected = (env.ADMIN_PASSWORD ?? '').trim();
  if (!expected) {
    return json(
      { ok: false, error: '未配置管理密码：请在 Cloudflare 项目设置里添加环境变量 ADMIN_PASSWORD 后重新部署' },
      503,
    );
  }

  const pw = readPassword(request);
  if (!pw || !safeEqual(pw, expected)) {
    return json({ ok: false, error: '密码错误或无权限' }, 403);
  }

  const { results } = await env.DB.prepare(
    'SELECT id, content, contact, page, created_at FROM feedback ORDER BY id DESC LIMIT 200'
  ).all();

  return json({ ok: true, list: results });
};
