# 雷霆外卖后端

FastAPI + Supabase Auth，接口说明见 [API.md](./API.md)。

## 1. 环境准备

```bash
cd 后端
python -m venv .venv
.venv\Scripts\activate        # Windows
pip install -r requirements.txt
```

复制 `.env.example` 为 `.env`，填入 Supabase 凭据：

```env
SUPABASE_URL=https://xxxx.supabase.co
SUPABASE_KEY=your-anon-or-service-role-key
```

在 Supabase Dashboard → **Project Settings → API** 获取：
- **Project URL** → `SUPABASE_URL`
- **anon public** 或 **service_role** key → `SUPABASE_KEY`

> 开发环境推荐使用 `service_role` key（仅放服务端 `.env`，勿提交到 Git）。

## 2. 初始化 Supabase 数据库

在 Supabase Dashboard → **SQL Editor** 中执行：

```
supabase/migrations/001_profiles.sql
supabase/migrations/002_user_orders.sql
```

将创建 `profiles` 表、注册触发器、`user_orders` 点菜记录表与 RLS 策略。

### 邮箱验证（可选）

若 Supabase 开启了 **Confirm email**，注册后需先验证邮箱才能登录。  
测试阶段可在 **Authentication → Providers → Email** 中关闭 Confirm email。

## 3. 启动服务

```bash
uvicorn main:app --host 0.0.0.0 --port 8080 --reload
```

- 根路径：`http://127.0.0.1:8080/`
- Swagger：`http://127.0.0.1:8080/docs`
- 健康检查：`GET /api/health/supabase`

## 4. 接口一览

| 方法 | 路径 | 说明 |
|------|------|------|
| POST | `/api/auth/signup` | 注册（email + password，可选 username） |
| POST | `/api/auth/signin` | 登录，返回 access_token |
| GET | `/api/auth/me?token=...` | 当前用户 + profiles |
| POST | `/api/orders` | 记录点菜（Bearer Token） |
| GET | `/api/orders` | 查询当前用户点菜历史 |

### 点菜接口示例

```bash
# 记录点菜
curl -X POST http://127.0.0.1:8080/api/orders \
  -H "Authorization: Bearer <access_token>" \
  -H "Content-Type: application/json" \
  -d '{"dish_name":"宫保鸡丁","dish_price":29.9,"quantity":1}'

# 查询历史
curl "http://127.0.0.1:8080/api/orders?limit=20" \
  -H "Authorization: Bearer <access_token>"
```

## 5. 前端联调

前端项目 `my-vue-app` 已配置 Vite 代理：

```
/api → http://127.0.0.1:8080
```

同时启动后端与 `npm run dev` 即可在浏览器测试登录/注册。
