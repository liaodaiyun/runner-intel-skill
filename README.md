# runner-intel-skill

跑者线报公开查询 Skill。别人不需要拿到主项目源码，不需要数据库，也不需要密钥；安装这个独立包后，Agent 就可以查询公开的战队招募、配速员招募、品牌福利、品牌和赛事。

默认查询：

```text
https://z.aizmy.com
```

## 安装

从 GitHub 安装 CLI：

```bash
npm install -g github:liaodaiyun/runner-intel-skill
```

验证：

```bash
runner-intel capabilities --json
runner-intel brands --json
```

也可以一次性执行：

```bash
npm exec --yes --package github:liaodaiyun/runner-intel-skill -- runner-intel brands --json
```

## 给 Agent 安装 Skill

如果 Agent 平台支持从 GitHub 安装 Skill，填这个仓库：

```text
https://github.com/liaodaiyun/runner-intel-skill
```

让 Agent 先读：

```text
SKILL.md
```

然后它就可以调用：

```bash
runner-intel <command> --json
```

## 常用查询

```bash
runner-intel brands --json
runner-intel races --json
runner-intel teams --hide-closed --json
runner-intel pacers --hide-closed --json
runner-intel benefits --hide-closed --json
runner-intel search "兰州 跑鞋" --types team,benefit --json
```

查询详情：

```bash
runner-intel brand <brand-id> --json
runner-intel race <race-id> --json
runner-intel team <team-id> --json
runner-intel pacer <pacer-id> --json
runner-intel benefit <benefit-id> --json
```

## OpenClaw

推荐提示词：

```text
你可以使用跑者线报公开查询 Skill。
先阅读 SKILL.md。
回答战队、配速员、品牌福利、品牌、赛事问题时，优先执行 runner-intel <command> --json。
不要调用 /api/admin/*，不要请求 ADMIN_API_KEY。
```

## Hermes

如果 Hermes 支持 shell tool，注册：

```text
name: runner_intel_query
command: runner-intel {args} --json
read_only: true
secrets_required: false
```

更多示例见：

- `examples/hermes-tool.json`
- `examples/openclaw-prompt.md`

## HTTP / OpenAPI

不能执行 shell 的 Agent 可以直接按 `docs/openapi.json` 调公开接口。

公开 API：

```text
GET https://z.aizmy.com/api/recruitments
GET https://z.aizmy.com/api/pacers
GET https://z.aizmy.com/api/brand-activities
GET https://z.aizmy.com/api/brands
GET https://z.aizmy.com/api/races
```

## 边界

- 只读。
- 不包含跑者线报主项目源码。
- 不包含 Prisma、Next.js、Admin API、部署脚本或密钥。
- 不需要 `ADMIN_API_KEY`。
