# 🍔 雷霆外卖 - 智能点餐助手

雷霆外卖是一个全栈外卖点餐 Web 应用，支持用户注册登录、浏览每日特惠、点菜记录、优惠券管理等功能。后端基于 FastAPI + Supabase（PostgreSQL），前端为原生 HTML/JS/CSS，适合学习现代 Web 开发和快速原型搭建。

## ✨ 功能特性

- **用户认证**：基于 Supabase Auth 的邮箱注册/登录（支持 JWT 令牌）
- **特惠界面**：每周每日特价、今日优惠菜品、用户优惠券展示
- **点菜记录**：实时记录用户在什么时间点了什么菜品，存储到云端数据库
- **优惠活动**：限时新用户立减、会员免配送费、午间闪购卡片组件
- **数据安全**：Supabase 行级安全策略（RLS），用户只能访问自己的订单数据

## 🛠 技术栈

| 层级 | 技术 | 说明 |
|------|------|------|
| 后端 | FastAPI (Python 3.10+) | 高性能异步 API 框架 |
| 认证 & 数据库 | Supabase | PostgreSQL + Auth + 实时订阅 |
| 前端 | HTML5 / CSS3 / JavaScript | 原生三件套，无框架依赖 |
| 版本控制 | Git + GitHub | 代码托管 |

## 📁 项目结构
雷霆外卖/
├── 后端/
│ ├── main.py # FastAPI 主程序
│ ├── requirements.txt # Python 依赖
│ ├── .env.example # 环境变量模板
│ ├── supabase/
│ │ └── migrations/ # 数据库迁移 SQL
│ │ ├── 001_profiles.sql
│ │ └── 002_user_orders.sql
│ ├── API.md # 接口文档
│ └── README.md # 项目说明（本文件）
├── 前端/
│ └── index.html # 主页面（含特惠弹窗、登录注册）
└── README.md

text

## 🚀 快速开始

### 前置要求

- Python 3.10 或更高版本
- [Git](https://git-scm.com/)（可选，用于克隆仓库）
- [Supabase](https://supabase.com/) 免费账号

### 1. 克隆仓库

```bash
git clone https://github.com/xieji-star/-_new2.git
cd 雷霆外卖/后端
2. 配置 Supabase
登录 Supabase Dashboard → 新建项目。

获取项目的 URL 和 anon public key。

复制 .env.example 为 .env，填入你的 Supabase 信息：

ini
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
在 Supabase SQL Editor 中依次执行 supabase/migrations/001_profiles.sql 和 002_user_orders.sql 创建表及触发器。

3. 安装后端依赖
bash
cd 后端
pip install -r requirements.txt
requirements.txt 主要包含：

fastapi

uvicorn

supabase

python-dotenv

pydantic

4. 启动后端服务
bash
uvicorn main:app --host 0.0.0.0 --port 8000 --reload
启动成功后，访问 http://localhost:8000/docs 可查看自动生成的 API 文档。

5. 运行前端
前端是静态页面，可用任何 HTTP 服务器运行。推荐使用 Python 自带模块：

bash
cd ../前端   # 回到前端目录
python -m http.server 5173
浏览器打开 http://localhost:5173 即可使用。

📡 API 接口概览
方法	路径	功能	认证
POST	/api/auth/signup	用户注册	否
POST	/api/auth/signin	用户登录，返回 JWT	否
GET	/api/auth/me	获取当前用户信息	是
POST	/api/orders	记录用户点菜	是
GET	/api/orders	查询当前用户的历史点菜	是
详细接口格式请参考 后端/API.md。

🗄 数据库设计
表 profiles（用户资料）
字段	类型	说明
id	uuid	主键，关联 auth.users
email	text	用户邮箱
created_at	timestamptz	注册时间
updated_at	timestamptz	更新时间
表 user_orders（点菜记录）
字段	类型	说明
id	uuid	主键
user_id	uuid	外键 → auth.users
dish_name	text	菜品名称
dish_price	decimal(10,2)	点单时价格（可选）
quantity	integer	数量，默认 1
order_time	timestamptz	点菜时间（自动生成）
启用了行级安全策略（RLS），用户只能读写自己的订单。

🎨 前端功能截图
登录/注册表单（邮箱 + 密码）

首页：三个优惠活动卡片（限时、会员、闪购）

“查看特惠”弹窗：每周每日特价、今日优惠、我的优惠券、返回上级

🐛 常见问题
Q: 注册成功但登录提示“邮箱或密码错误”？
A: 检查 Supabase 项目的 Authentication → Settings 中是否开启了 “Confirm email”。若开启，用户需要点击邮件中的验证链接后才能登录，或在开发环境中关闭该选项。

Q: 前端请求后端出现 CORS 错误？
A: 确保 FastAPI 已添加 CORSMiddleware，并设置 allow_origins=["*"]（仅开发环境）。前端请求地址要写完整 http://localhost:8000。

Q: 点菜记录接口返回 401？
A: 说明未提供有效的 JWT 或 token 已过期。请先登录，并将 token 放到请求头的 Authorization: Bearer <token> 中。

Q: 推送代码到 GitHub 时报 src refspec main does not match any？
A: 先执行 git add . 和 git commit -m "first commit"，确保本地有提交历史；然后推送时使用 git push -u origin master:main（如果本地分支是 master）。

📄 License
MIT © 雷霆外卖开发组

🙏 致谢
FastAPI

Supabase

所有参与测试的小伙伴们

text

你可以直接将上述内容复制到项目根目录的 `README.md` 文件中。如果需要补充某些细节（如前端具体组件结构、环境变量完整列表等），请告诉我。
