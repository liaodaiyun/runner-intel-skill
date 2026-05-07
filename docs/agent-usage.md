# Agent 使用说明

这个包给第三方 Agent 使用。目标是让用户直接聊天查询跑者线报，而不是要求用户理解 API。

## 推荐系统提示

```text
你可以使用 runner-intel 查询跑者线报公开数据。
优先使用 runner-intel <command> --json。
不要调用 /api/admin/*。
不要请求任何密钥。
回答时总结标题、状态、截止时间、核心福利、报名方式和详情链接。
```

## 用户问题到命令的映射

用户问“有哪些品牌？”：

```bash
runner-intel brands --json
```

用户问“有哪些赛事？”：

```bash
runner-intel races --json
```

用户问“有哪些战队？”：

```bash
runner-intel teams --hide-closed --json
```

用户问“有哪些配速员招募？”：

```bash
runner-intel pacers --hide-closed --json
```

用户问“有哪些品牌福利？”：

```bash
runner-intel benefits --hide-closed --json
```

用户问“有没有跑鞋福利？”：

```bash
runner-intel teams --equipment shoes --hide-closed --json
runner-intel pacers --benefit-tag shoes --hide-closed --json
runner-intel benefits --equipment shoes --hide-closed --json
```

用户问“某品牌有什么？”：

```bash
runner-intel brands --json
runner-intel brand <brand-id> --json
```

用户问“某赛事有什么机会？”：

```bash
runner-intel races --json
runner-intel race <race-id> --json
```

用户给模糊关键词：

```bash
runner-intel search "<关键词>" --json
```

## 输出使用

正常使用 `--json`，返回的是用户层结构：

- `title` / `name`
- `brand`
- `race`
- `benefits`
- `deadline`
- `status`
- `application`
- `source`
- `links.detail`

只有排障时使用：

```bash
runner-intel teams --limit 1 --json --raw
```
