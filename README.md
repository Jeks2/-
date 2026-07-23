# FrameForge

单人私有的 AI 视频工作流画布。用主题、脚本、分镜、风格、图片提示词、关键帧和图生视频节点，生成可交给剪映 / CapCut / Premiere 剪辑的高质量素材。

## 已实现

- 邮箱 Magic Link 登录；前端预检、服务端邮箱校验、Supabase RLS 三层保护
- 项目列表、新建、打开、确认删除
- React Flow 无限画布：十种节点、连接、拖拽、删除、检查器、保存
- 单节点运行与整流程运行，高成本 / 超单次预算二次确认，每日预算服务端硬拦截
- OpenAI 文本 provider 真实接入（Responses API）；无 Key 时显式 mock
- 图片与视频 provider 契约、mock 结果及 fal / Wan / Kling 扩展位置
- 运行历史、输入输出、模型、状态、预计 / 实际费用详情
- 私有 Supabase Storage bucket 与素材表
- 独立设置页；API Key 不进入浏览器

## 本地运行

要求 Node.js 20.9+ 和 pnpm。

```bash
cp .env.example .env.local
pnpm install
pnpm dev
```

打开 `http://localhost:3000`。初次 UI 验收可保留 `NEXT_PUBLIC_DEMO_MODE=true` 且暂不填写 Supabase。生产部署必须设为 `false`。

## Supabase 配置

1. 新建 Supabase 项目。
2. 打开 SQL Editor，复制 `supabase/schema.sql`。
3. 将 SQL 内全部 `REPLACE_WITH_YOUR_EMAIL` 替换成你的实际邮箱，再执行整份 SQL。
4. Authentication → Providers → Email：启用 Email；关闭 Allow new users / 公共注册。项目代码也使用 `shouldCreateUser: false`。
5. Authentication → Users：由管理员手动创建唯一用户，邮箱必须与 SQL、环境变量一致。
6. Authentication → URL Configuration：本地 Site URL 设为 `http://localhost:3000`，Redirect URL 添加 `http://localhost:3000/auth/callback`；部署后再添加生产域名。
7. Project Settings → API：复制 Project URL、anon key 和 service role key 到 `.env.local`。

`service_role` 只用于后端预算统计和原子化历史写入；切勿使用 `NEXT_PUBLIC_` 前缀。Storage bucket 是私有的，下载时应生成短时 signed URL。

## 环境变量

复制 `.env.example`，至少填写：

```dotenv
NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=...
SUPABASE_SERVICE_ROLE_KEY=...
ALLOWED_USER_EMAIL=you@example.com
NEXT_PUBLIC_ALLOWED_USER_EMAIL=you@example.com
OPENAI_API_KEY=...
NEXT_PUBLIC_DEMO_MODE=false
```

`ALLOWED_USER_EMAIL` 是服务端最终判定；`NEXT_PUBLIC_ALLOWED_USER_EMAIL` 仅用于登录表单的即时反馈，不能替代服务端校验。预算由 `MAX_COST_PER_RUN_USD` 和 `MAX_COST_PER_DAY_USD` 控制。

## Provider 状态

| Provider | 文本 | 图片 | 视频 | 状态 |
|---|---:|---:|---:|---|
| OpenAI | ✓ | 契约预留 | 契约预留 | 文本真实接入 |
| fal.ai | — | mock | mock | 适配器预留 |
| Alibaba Wan | — | — | mock | 适配器预留 |
| Gemini | 预留 | 视觉理解预留 | — | 适配器预留 |
| Kling | — | — | 预留 | 占位 |
| SiliconFlow | 预留 | 预留 | — | 占位 |
| OpenRouter | 预留 | — | — | 占位 |

统一接口位于 `src/lib/providers/types.ts`。新增 provider 只需实现 `estimate()`、`execute()` 与支持的节点类型，再在 `src/lib/providers/index.ts` 注册。

## Vercel 部署

1. 将仓库推送到 GitHub，并确认 `.env.local` 没有被提交。
2. Vercel 新建项目并导入仓库，Framework Preset 选择 Next.js。
3. 在 Project Settings → Environment Variables 配置 `.env.example` 中需要的变量；`NEXT_PUBLIC_DEMO_MODE=false`。
4. Build Command 使用 `pnpm build`，Install Command 使用 `pnpm install`。
5. 部署后把 `https://你的域名/auth/callback` 加入 Supabase Redirect URLs，并把 Site URL 改为生产域名。
6. 用唯一允许邮箱进行登录、创建项目、运行一个低成本文本节点，再在 Supabase 的 `runs` / `model_calls` 验证记录。

## 安全说明

- `.gitignore` 已忽略 `.env*`（保留 `.env.example`）。任何密钥只在 Route Handler 中读取。
- 生产授权不能只依赖 Proxy / 中间件；工作台 layout 与每个模型 Route Handler 都调用服务端 `getUser()` 并核对邮箱。
- RLS 把每张表限制到 `auth.uid()` 且额外核对唯一邮箱；外键列均有索引。
- 所有视频调用均视为高成本。单次超阈值需要确认，每日超限直接拒绝。
- 没有付款、充值、订阅、银行卡或密码存储功能。

## 当前限制与下一步

1. 优先完成 fal.ai 图片 / Wan 图生视频真实适配和异步任务轮询，并把结果写入私有 Storage。
2. 画布整流程目前按画布节点顺序运行；下一步改为严格拓扑调度、分支并发、失败重试和取消。
3. 真实媒体还缺少签名下载、缩略图、上传进度和失败续传。
4. OpenAI 成本根据响应 usage 与内置费率表计算；生产前应把费率表移入可更新的服务端配置。
5. Settings 目前是本地偏好；硬预算始终来自服务端环境变量。若需要跨设备同步，可新增 `app_settings` 表。

## 目录

```text
src/app/                 页面与 Route Handlers
src/components/canvas/   React Flow 节点和编辑器
src/lib/providers/       统一 provider 与适配器
src/lib/supabase/        浏览器、服务端、service-role 客户端
supabase/schema.sql       表、索引、触发器、RLS、Storage 策略
docs/design-concept.png   实现所依据的视觉概念稿
```
