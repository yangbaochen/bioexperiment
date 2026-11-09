// Cloudflare Pages Functions 全局类型声明
// 避免引入 @cloudflare/workers-types 依赖，仅声明本功能用到的类型

interface D1PreparedStatement {
  bind(...values: unknown[]): D1PreparedStatement;
  run<T = Record<string, unknown>>(): Promise<D1Result<T>>;
  all<T = Record<string, unknown>>(): Promise<D1Result<T>>;
  first<T = Record<string, unknown>>(col?: string): Promise<T | null>;
}

interface D1Result<T = Record<string, unknown>> {
  results: T[];
  success: boolean;
  meta: Record<string, unknown>;
}

interface D1Database {
  prepare(query: string): D1PreparedStatement;
  batch(statements: D1PreparedStatement[]): Promise<D1Result[]>;
  exec(query: string): Promise<D1Result>;
}

interface EventContext<Env = Record<string, unknown>> {
  request: Request;
  env: Env;
  params: Record<string, string>;
  data: unknown;
  waitUntil(promise: Promise<unknown>): void;
  next(input?: Request | string, init?: RequestInit): Promise<Response>;
}

interface PagesFunction<Env = Record<string, unknown>> {
  (context: EventContext<Env>): Response | Promise<Response>;
}
