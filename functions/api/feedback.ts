// 留言反馈 API（Cloudflare Pages Functions）
// POST /api/feedback            —— 提交留言
// GET  /api/feedback?pw=<密码>  —— 读取留言（仅管理页）

interface FeedbackEnv {
  DB: D1Database;
  ADMIN_PASSWORD?: string;
}

// 管理页默认密码；可在 Cloudflare Dashboard 设环境变量 ADMIN_PASSWORD 覆盖
const DEFAULT_PASSWORD = 'bio2026';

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
  const url = new URL(request.url);
  const pw = url.searchParams.get('pw') ?? '';
  if (pw !== (env.ADMIN_PASSWORD || DEFAULT_PASSWORD)) {
    return json({ ok: false, error: '无权限' }, 403);
  }

  const { results } = await env.DB.prepare(
    'SELECT id, content, contact, page, created_at FROM feedback ORDER BY id DESC LIMIT 200'
  ).all();

  return json({ ok: true, list: results });
};
