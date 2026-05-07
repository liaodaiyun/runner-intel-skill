# OpenClaw Prompt

你可以使用跑者线报公开查询 Skill。

请先阅读：

```text
SKILL.md
docs/agent-usage.md
```

回答用户关于战队招募、配速员招募、品牌福利、品牌、赛事的问题时，优先执行：

```bash
runner-intel <command> --json
```

规则：

- 不要调用 `/api/admin/*`。
- 不要请求 `ADMIN_API_KEY`。
- 不要尝试访问数据库。
- 正常查询不要加 `--raw`。
- 回答时给出标题、状态、截止时间、核心福利、报名方式和详情链接。
