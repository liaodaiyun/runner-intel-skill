# 跑者线报公开查询 Skill

Use this skill when the user asks to query public 跑者线报 data:

- 有哪些战队招募、配速员招募、品牌福利、品牌或赛事
- 某个品牌有哪些战队或福利
- 某个赛事有哪些战队或配速员
- 哪些还没截止、哪些有跑鞋福利、哪些无粉丝要求
- 某条线报的报名方式、截止时间、来源和详情链接

## Scope

This skill is read-only.

Allowed:

- Query public data from `https://z.aizmy.com`.
- Use the bundled CLI `runner-intel`.
- Use public GET APIs documented in `docs/openapi.json`.
- Summarize public user-facing results.

Not allowed:

- Do not call `/api/admin/*`.
- Do not ask for `ADMIN_API_KEY`.
- Do not create, update, publish, hide, sync, or delete content.
- Do not require access to the private 跑者线报 codebase.
- Do not connect to any database.

## Install

If the Agent runtime supports installing a GitHub skill, install this repo:

```text
https://github.com/liaodaiyun/runner-intel-skill
```

If the Agent runtime supports shell tools, install the CLI:

```bash
npm install -g github:liaodaiyun/runner-intel-skill
```

Then verify:

```bash
runner-intel capabilities --json
```

## Preferred Workflow

Use CLI JSON output first:

```bash
runner-intel <command> --json
```

Common commands:

```bash
runner-intel brands --json
runner-intel races --json
runner-intel teams --hide-closed --json
runner-intel pacers --hide-closed --json
runner-intel benefits --hide-closed --json
runner-intel search "兰州 跑鞋" --types team,benefit --json
```

For specific detail, resolve id first, then call detail:

```bash
runner-intel brand <brand-id> --json
runner-intel race <race-id> --json
runner-intel team <team-id> --json
runner-intel pacer <pacer-id> --json
runner-intel benefit <benefit-id> --json
```

## Answering Rules

When replying to users:

- Mention status, deadline, and deadline time when present.
- For teams, include brand and race.
- For pacers, include race and organizer.
- For benefits, include brand, product, requirements, tasks, and benefits.
- Include application info and detail link when useful.
- If results are limited or paginated, say so.
- Use `--raw` only for debugging. Normal answers should not use raw API output.

## Environment

Default API base:

```text
https://z.aizmy.com
```

Override when needed:

```bash
RUNNER_INTEL_BASE_URL=https://z.aizmy.com runner-intel teams --json
runner-intel teams --base-url https://z.aizmy.com --json
```

No secrets are required.

## HTTP Fallback

If shell commands are unavailable, call the public APIs directly:

```text
GET https://z.aizmy.com/api/recruitments
GET https://z.aizmy.com/api/pacers
GET https://z.aizmy.com/api/brand-activities
GET https://z.aizmy.com/api/brands
GET https://z.aizmy.com/api/races
```

See `docs/openapi.json`.
