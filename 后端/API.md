# 前端接口文档

本文档与当前 FastAPI 后端（`main.py`）一一对应，供 Web / 移动端前端对接使用。

---

## 1. 基础信息

| 项 | 说明 |
|---|---|
| 默认 Base URL（本地） | `http://127.0.0.1:8080` |
| 局域网访问 | `http://<服务器IP>:8080`（后端需 `--host 0.0.0.0`） |
| 协议 | HTTP / HTTPS |
| 数据格式 | JSON（`Content-Type: application/json`） |
| 跨域 CORS | 已开启，`allow_origins: *`，前端可直接浏览器调用 |
| 在线调试 | `GET {baseUrl}/docs`（Swagger UI） |

### 1.1 前端环境变量示例

```env
# .env.local / .env.development
VITE_API_BASE_URL=http://127.0.0.1:8080
# 或 Next.js: NEXT_PUBLIC_API_BASE_URL
```

封装请求时统一前缀：

```ts
const API_BASE = import.meta.env.VITE_API_BASE_URL ?? "http://127.0.0.1:8080";
```

---

## 2. 通用约定

### 2.1 请求头

| 场景 | Header |
|------|--------|
| JSON 接口 | `Content-Type: application/json` |
| 登录后访问 `/api/auth/me` | 见下文「认证方式」 |

### 2.2 成功响应

- 状态码 `2xx`
- 认证、健康检查接口返回 **JSON 对象**
- `/`、`/ping` 返回 **纯文本**（`text/plain`）

### 2.3 错误响应（FastAPI 默认格式）

```json
{
  "detail": "错误描述字符串"
}
```

或校验失败时：

```json
{
  "detail": [
    {
      "loc": ["body", "email"],
      "msg": "value is not a valid email address",
      "type": "value_error"
    }
  ]
}
```

| HTTP 状态码 | 含义 |
|-------------|------|
| 400 | 注册等业务错误 |
| 401 | 登录失败或 token 无效 |
| 422 | 请求体字段校验失败 |
| 503 | Supabase 未配置（后端环境变量缺失） |

### 2.4 认证方式

1. 调用 `POST /api/auth/signin` 获取 `access_token`
2. 前端本地保存（推荐 `localStorage`）
3. 需要登录的接口（`/api/orders`、`/api/auth/me`）使用请求头：

```
Authorization: Bearer <access_token>
```

`/api/auth/me` 也支持 Query：`?token=<access_token>`（兼容旧调用）。

---

## 3. 接口列表总览

| 方法 | 路径 | 认证 | 说明 |
|------|------|------|------|
| GET | `/` | 否 | 根路径探活 |
| GET | `/ping` | 否 | 服务探活 |
| GET | `/api/health/supabase` | 否 | Supabase 连接检查 |
| POST | `/api/auth/signup` | 否 | 用户注册 |
| POST | `/api/auth/signin` | 否 | 用户登录 |
| GET | `/api/auth/me` | 是 | 当前用户 + profiles |
| POST | `/api/orders` | 是（Bearer） | 记录用户点菜 |
| GET | `/api/orders` | 是（Bearer） | 查询点菜历史 |

---

## 4. 接口详情

### 4.1 根路径探活

**`GET /`**

**响应**

- Content-Type: `text/plain`
- Body: `Hello World`

**示例**

```http
GET / HTTP/1.1
Host: 127.0.0.1:8080
```

```ts
const res = await fetch(`${API_BASE}/`);
const text = await res.text(); // "Hello World"
```

---

### 4.2 服务探活

**`GET /ping`**

**响应**

- Content-Type: `text/plain`
- Body: `pong`

**示例**

```ts
const res = await fetch(`${API_BASE}/ping`);
const text = await res.text(); // "pong"
```

---

### 4.3 Supabase 连接检查

**`GET /api/health/supabase`**

用于部署后确认后端能否连上 Supabase。

**响应 `200`**

```json
{
  "status": "connected",
  "url": "https://xxxx.supabase.co"
}
```

若 `profiles` 表查询异常，仍可能返回 200，但带 `note` 字段：

```json
{
  "status": "connected",
  "url": "https://xxxx.supabase.co",
  "note": "具体错误信息"
}
```

**失败 `503`**

```json
{
  "detail": "Supabase 未配置，请设置环境变量 SUPABASE_URL 和 SUPABASE_KEY"
}
```

---

### 4.4 用户注册

**`POST /api/auth/signup`**

**请求体**

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| email | string | 是 | 邮箱 |
| password | string | 是 | 密码 |

```json
{
  "email": "user@example.com",
  "password": "your-secure-password"
}
```

**成功 `200`**

```json
{
  "message": "注册成功，请查收验证邮件",
  "user": {
    "id": "uuid",
    "email": "user@example.com",
    "app_metadata": {},
    "user_metadata": {},
    "aud": "authenticated",
    "created_at": "2026-01-01T00:00:00Z"
  }
}
```

> `user` 结构来自 Supabase Auth，字段可能随 Supabase 版本略有增减；前端按需取用 `id`、`email` 等。

若项目开启邮箱验证，`user` 可能为 `null`，仍以 `message` 提示用户查收邮件。

**失败 `400`**

```json
{
  "detail": "User already registered"
}
```

**示例（fetch）**

```ts
async function signUp(email: string, password: string) {
  const res = await fetch(`${API_BASE}/api/auth/signup`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.detail ?? "注册失败");
  }
  return res.json();
}
```

---

### 4.5 用户登录

**`POST /api/auth/signin`**

**请求体**

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| email | string | 是 | 邮箱 |
| password | string | 是 | 密码 |

```json
{
  "email": "user@example.com",
  "password": "your-secure-password"
}
```

**成功 `200`**

```json
{
  "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "token_type": "bearer"
}
```

**前端建议**

```ts
const { access_token, token_type } = await signIn(email, password);
localStorage.setItem("access_token", access_token);
localStorage.setItem("token_type", token_type); // 固定为 "bearer"
```

**失败 `401`**

```json
{
  "detail": "邮箱或密码错误"
}
```

**示例（fetch）**

```ts
async function signIn(email: string, password: string) {
  const res = await fetch(`${API_BASE}/api/auth/signin`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.detail ?? "登录失败");
  }
  return res.json() as Promise<{
    access_token: string;
    token_type: "bearer";
  }>;
}
```

---

### 4.6 获取当前用户

**`GET /api/auth/me`**

**认证（二选一）**

| 方式 | 说明 |
|------|------|
| Header | `Authorization: Bearer <access_token>`（推荐） |
| Query | `?token=<access_token>` |

```
GET /api/auth/me
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

**成功 `200`**

```json
{
  "user": {
    "id": "uuid",
    "email": "user@example.com",
    "app_metadata": {},
    "user_metadata": {},
    "aud": "authenticated",
    "created_at": "2026-01-01T00:00:00Z"
  },
  "profile": {
    "id": "uuid",
    "username": "nickname"
  }
}
```

- `profile`：来自 Supabase 表 `profiles`，按 `id = user.id` 查询
- 无 profile 记录时：`"profile": null`

**失败 `401`**

```json
{
  "detail": "无效的认证凭据"
}
```

**示例（fetch）**

```ts
async function getCurrentUser(token: string) {
  const url = new URL(`${API_BASE}/api/auth/me`);
  url.searchParams.set("token", token);

  const res = await fetch(url.toString());
  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.detail ?? "未登录或 token 已失效");
  }
  return res.json() as Promise<{
    user: Record<string, unknown>;
    profile: Record<string, unknown> | null;
  }>;
}
```

---

### 4.7 记录用户点菜

**`POST /api/orders`**

**请求头**

```
Authorization: Bearer <access_token>
Content-Type: application/json
```

**请求体**

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| dish_name | string | 是 | 菜品名称 |
| dish_price | number | 否 | 下单时价格 |
| quantity | integer | 否 | 数量，默认 `1` |

```json
{
  "dish_name": "宫保鸡丁",
  "dish_price": 29.9,
  "quantity": 1
}
```

**成功 `201`**

```json
{
  "success": true,
  "message": "点菜记录成功",
  "data": {
    "id": "a1b2c3d4-...",
    "dish_name": "宫保鸡丁",
    "quantity": 1,
    "order_time": "2026-05-28T14:35:22.123456+00:00"
  }
}
```

**失败 `400`**

```json
{
  "success": false,
  "message": "dish_name 不能为空"
}
```

**失败 `401`**

```json
{
  "detail": "Missing authentication token"
}
```

**示例（fetch）**

```ts
async function recordOrder(
  dishName: string,
  dishPrice?: number,
  quantity = 1
) {
  const token = localStorage.getItem("access_token");
  const res = await fetch(`${API_BASE}/api/orders`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      dish_name: dishName,
      dish_price: dishPrice ?? null,
      quantity,
    }),
  });
  return res.json();
}
```

> 建议：前端可先完成点菜 UI 逻辑，再异步调用本接口，避免等待网络阻塞体验。

---

### 4.8 查询点菜历史

**`GET /api/orders`**

**请求头**

```
Authorization: Bearer <access_token>
```

**Query 参数**

| 参数 | 类型 | 默认 | 说明 |
|------|------|------|------|
| limit | int | 50 | 每页条数（最大 100） |
| offset | int | 0 | 偏移量 |

```
GET /api/orders?limit=50&offset=0
```

**成功 `200`**

```json
{
  "success": true,
  "data": [
    {
      "id": "...",
      "dish_name": "宫保鸡丁",
      "dish_price": 29.9,
      "quantity": 1,
      "order_time": "2026-05-28T14:35:22.123456+00:00"
    }
  ],
  "total": 1
}
```

`total` 为当前用户订单总数（非仅本页条数）。按 `order_time` 降序。

**示例（fetch）**

```ts
async function fetchOrders(limit = 50, offset = 0) {
  const token = localStorage.getItem("access_token");
  const url = new URL(`${API_BASE}/api/orders`);
  url.searchParams.set("limit", String(limit));
  url.searchParams.set("offset", String(offset));
  const res = await fetch(url.toString(), {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error("加载订单失败");
  return res.json();
}
```

---

## 5. 推荐前端对接流程

```mermaid
sequenceDiagram
    participant FE as 前端
    participant API as FastAPI 后端
    participant SB as Supabase

    FE->>API: POST /api/auth/signup
    API->>SB: auth.sign_up
    SB-->>API: user
    API-->>FE: message + user

    FE->>API: POST /api/auth/signin
    API->>SB: auth.sign_in_with_password
    SB-->>API: session.access_token
    API-->>FE: access_token

    FE->>FE: 保存 access_token

    FE->>API: GET /api/auth/me (Bearer)
    API->>SB: auth.get_user + profiles 查询
    SB-->>API: user + profile
    API-->>FE: user + profile

    FE->>API: POST /api/orders (Bearer)
    API->>SB: user_orders insert (RLS)
    API-->>FE: success + data

    FE->>API: GET /api/orders (Bearer)
    API->>SB: user_orders select
    API-->>FE: data + total
```

### 5.1 页面级建议

| 页面 | 调用接口 |
|------|----------|
| 注册页 | `POST /api/auth/signup` |
| 登录页 | `POST /api/auth/signin` → 存 token → 跳转首页 |
| 个人中心 / 需要登录的页 | `GET /api/auth/me`（Bearer 或 Query token） |
| 点菜 / 菜单页 | `POST /api/orders`（异步记录，不阻塞 UI） |
| 订单历史页 | `GET /api/orders` |
| 全局探活 / 设置页 | `GET /ping` 或 `GET /api/health/supabase` |

### 5.2 统一请求封装示例（TypeScript）

```ts
const API_BASE = import.meta.env.VITE_API_BASE_URL ?? "http://127.0.0.1:8080";

type ApiError = { detail: string | { loc: string[]; msg: string; type: string }[] };

async function request<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...options.headers,
    },
  });
  if (!res.ok) {
    const err: ApiError = await res.json().catch(() => ({ detail: res.statusText }));
    const msg = typeof err.detail === "string" ? err.detail : "请求失败";
    throw new Error(msg);
  }
  const ct = res.headers.get("content-type") ?? "";
  if (ct.includes("application/json")) return res.json();
  return (await res.text()) as T;
}

function authHeaders(token: string): HeadersInit {
  return { Authorization: `Bearer ${token}` };
}

export const api = {
  ping: () => request<string>("/ping"),
  signUp: (body: { email: string; password: string }) =>
    request("/api/auth/signup", { method: "POST", body: JSON.stringify(body) }),
  signIn: (body: { email: string; password: string }) =>
    request<{ access_token: string; token_type: string }>("/api/auth/signin", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  me: (token: string) =>
    request("/api/auth/me", { headers: authHeaders(token) }),
  createOrder: (
    token: string,
    body: { dish_name: string; dish_price?: number; quantity?: number }
  ) =>
    request("/api/orders", {
      method: "POST",
      headers: { ...authHeaders(token), "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }),
  listOrders: (token: string, limit = 50, offset = 0) =>
    request(`/api/orders?limit=${limit}&offset=${offset}`, {
      headers: authHeaders(token),
    }),
};
```

### 5.3 Axios 示例

```ts
import axios from "axios";

const http = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL ?? "http://127.0.0.1:8080",
  headers: { "Content-Type": "application/json" },
});

export async function signIn(email: string, password: string) {
  const { data } = await http.post("/api/auth/signin", { email, password });
  return data;
}

export async function fetchMe(token: string) {
  const { data } = await http.get("/api/auth/me", { params: { token } });
  return data;
}
```

---

## 6. TypeScript 类型定义（可选）

```ts
export interface SignUpBody {
  email: string;
  password: string;
}

export interface SignInBody {
  email: string;
  password: string;
}

export interface SignInResponse {
  access_token: string;
  token_type: "bearer";
}

export interface SignUpResponse {
  message: string;
  user: SupabaseUser | null;
}

export interface MeResponse {
  user: SupabaseUser;
  profile: Profile | null;
}

export interface SupabaseUser {
  id: string;
  email?: string;
  app_metadata: Record<string, unknown>;
  user_metadata: Record<string, unknown>;
  aud?: string;
  created_at?: string;
}

/** 与 Supabase profiles 表结构一致，按实际表字段扩展 */
export interface Profile {
  id: string;
  [key: string]: unknown;
}
```

---

## 7. 注意事项

1. **密码与 token**：不要写入日志；生产环境使用 HTTPS。
2. **token 过期**：Supabase JWT 有过期时间，401 时需引导用户重新登录。
3. **邮箱验证**：若 Supabase 项目开启 Confirm email，注册后可能需先验证邮箱才能登录。
4. **profiles 表**：需在后端 Supabase 中存在，且 `id` 与 `auth.users.id` 对应；否则 `profile` 恒为 `null`。
5. **Base URL**：开发、测试、生产环境分别配置，不要写死 IP（除非内网固定）。

---

## 8. 变更记录

| 版本 | 日期 | 说明 |
|------|------|------|
| 1.0 | 2026-05-27 | 初始版本 |
| 1.1 | 2026-05-28 | 新增点菜 `POST/GET /api/orders`，Bearer 认证 |
