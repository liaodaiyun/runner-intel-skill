#!/usr/bin/env node

const DEFAULT_BASE_URL = "https://z.aizmy.com";
const DEFAULT_LIMIT = 20;

const HELP = `runner-intel-skill

Read-only CLI for querying public 跑者线报 data.

Usage:
  runner-intel <command> [args] [options]

Commands:
  capabilities                 Show Agent capabilities
  filters                      Show stable filter values
  search <query>               Search teams, pacers, benefits, brands, and races
  teams                        List team recruitments
  team <id-or-slug>            Show one team recruitment
  pacers                       List pacer recruitments
  pacer <id-or-slug>           Show one pacer recruitment
  benefits                     List brand benefit activities
  benefit <id-or-slug>         Show one brand benefit activity
  brands                       List brands
  brand <id-or-slug>           Show one brand and related public items
  races                        List races
  race <id-or-slug>            Show one race and related public items

Options:
  --base-url <url>             Defaults to RUNNER_INTEL_BASE_URL or ${DEFAULT_BASE_URL}
  --json                       Print normalized JSON
  --raw                        With --json, print raw public API response
  --page <n>                   List page, default 1
  --limit <n>                  List/search limit, default ${DEFAULT_LIMIT}
  --sort <newest|deadline|date|teams>
  --hide-closed                Hide closed items
  --brand <id>                 Filter teams or benefits by brand id
  --race <id>                  Filter teams or pacers by race id
  --equipment <value>          shoes, apparel, bag, socks, hat, watch, tape, gel, electrolyte, other
  --followers <value>          no, preferred, required, yes
  --gate <has>                 Filter teams with gate requirements
  --project <value>            Filter pacers by project type
  --benefit-tag <value>        Filter pacers or benefits by benefit tag
  --requirement-tag <value>    Filter benefits by requirement tag
  --task-tag <value>           Filter benefits by task tag
  --types <csv>                Search types: team,pacer,benefit,brand,race

Examples:
  runner-intel brands --json
  runner-intel teams --hide-closed --equipment shoes --json
  runner-intel search "兰州 跑鞋" --types team,benefit --json
`;

const CAPABILITIES = {
  name: "runner-intel-public-query",
  description: "Query public 跑者线报 data for team recruitments, pacer recruitments, brand benefits, brands, and races.",
  readOnly: true,
  secretsRequired: false,
  defaultBaseUrl: DEFAULT_BASE_URL,
  commands: {
    search: "Search across public content.",
    teams: "List brand team recruitments.",
    team: "Get one brand team recruitment detail.",
    pacers: "List official pacer recruitments.",
    pacer: "Get one official pacer recruitment detail.",
    benefits: "List brand benefit activities.",
    benefit: "Get one brand benefit activity detail.",
    brands: "List brands.",
    brand: "Get one brand with public teams and benefits.",
    races: "List races.",
    race: "Get one race with public recruitments."
  },
  publicApis: {
    teams: "/api/recruitments",
    team: "/api/recruitments/{id}",
    pacers: "/api/pacers",
    pacer: "/api/pacers/{id}",
    benefits: "/api/brand-activities",
    benefit: "/api/brand-activities/{id}",
    brands: "/api/brands",
    brand: "/api/brands/{id}",
    races: "/api/races",
    race: "/api/races/{id}"
  }
};

const FILTERS = {
  teams: {
    equipment: ["shoes", "apparel", "bag", "socks", "hat", "watch", "tape", "gel", "electrolyte", "other"],
    followers: ["no", "preferred", "required", "yes"],
    gate: ["has"]
  },
  pacers: {
    filters: ["race", "project", "benefit-tag"]
  },
  benefits: {
    filters: ["brand", "equipment", "benefit-tag", "requirement-tag", "task-tag"]
  },
  search: {
    types: ["team", "pacer", "benefit", "brand", "race"]
  }
};

function parseArgs(argv) {
  const flags = new Set();
  const values = new Map();
  const positionals = [];

  for (let index = 0; index < argv.length; index += 1) {
    const token = argv[index];
    if (!token.startsWith("--")) {
      positionals.push(token);
      continue;
    }

    const nextToken = argv[index + 1];
    if (!nextToken || nextToken.startsWith("--")) {
      flags.add(token);
      continue;
    }

    values.set(token, nextToken);
    index += 1;
  }

  return { flags, values, positionals };
}

function getBaseUrl(values) {
  return (values.get("--base-url") || process.env.RUNNER_INTEL_BASE_URL || DEFAULT_BASE_URL).replace(/\/$/, "");
}

function parsePositiveInt(value, fallback) {
  const parsed = Number.parseInt(value || "", 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

function setIfPresent(params, key, values, option) {
  const value = values.get(option);
  if (value) params.set(key, value);
}

function buildListParams(values, flags, kind) {
  const params = new URLSearchParams();
  params.set("page", String(parsePositiveInt(values.get("--page"), 1)));
  params.set("limit", String(parsePositiveInt(values.get("--limit"), DEFAULT_LIMIT)));
  if (values.get("--sort")) params.set("sort", values.get("--sort"));
  if (flags.has("--hide-closed")) params.set("hide_closed", "true");

  if (kind === "teams") {
    setIfPresent(params, "brand_id", values, "--brand");
    setIfPresent(params, "race_id", values, "--race");
    setIfPresent(params, "equipment", values, "--equipment");
    setIfPresent(params, "followers", values, "--followers");
    setIfPresent(params, "gate", values, "--gate");
  }

  if (kind === "pacers") {
    setIfPresent(params, "race_id", values, "--race");
    setIfPresent(params, "project", values, "--project");
    setIfPresent(params, "benefit_tag", values, "--benefit-tag");
  }

  if (kind === "benefits") {
    setIfPresent(params, "brand_id", values, "--brand");
    setIfPresent(params, "equipment", values, "--equipment");
    setIfPresent(params, "benefit_tag", values, "--benefit-tag");
    setIfPresent(params, "requirement_tag", values, "--requirement-tag");
    setIfPresent(params, "task_tag", values, "--task-tag");
  }

  return params;
}

async function fetchJson(baseUrl, pathname, params = null) {
  const url = new URL(pathname, baseUrl);
  if (params) {
    for (const [key, value] of params.entries()) url.searchParams.set(key, value);
  }

  const response = await fetch(url, { signal: AbortSignal.timeout(15000) });
  const body = await response.text();
  const payload = body ? JSON.parse(body) : null;

  if (!response.ok) {
    throw new Error(`${payload?.error || response.statusText}: ${url}`);
  }

  return { url: url.toString(), payload };
}

function printJson(value) {
  process.stdout.write(`${JSON.stringify(value, null, 2)}\n`);
}

function asDate(value) {
  return value ? String(value).slice(0, 10) : null;
}

function publicLink(baseUrl, type, id) {
  const path = {
    team: "recruitment",
    pacer: "pacer",
    benefit: "benefit",
    brand: "brand",
    race: "race"
  }[type];
  return `${baseUrl}/${path}/${encodeURIComponent(id)}`;
}

function brandRef(brand) {
  if (!brand) return null;
  return {
    id: brand.id,
    name: brand.name,
    englishName: brand.englishName ?? null,
    color: brand.color ?? null
  };
}

function raceRef(race) {
  if (!race) return null;
  return {
    id: race.id,
    name: race.name,
    year: race.year ?? null,
    city: race.city ?? null,
    province: race.province ?? null,
    raceDate: race.raceDate ?? null
  };
}

function status(item) {
  const code = item.statusCode ?? item.status?.code ?? null;
  const label = item.statusLabel ?? item.status?.label ?? null;
  const daysLeft = item.daysLeft ?? item.status?.daysLeft ?? null;
  return code || label || daysLeft !== null ? { code, label, daysLeft } : null;
}

function deadline(item) {
  return {
    date: item.deadline ?? null,
    time: item.deadlineTime ?? null,
    displayDate: asDate(item.deadline)
  };
}

function source(item) {
  return {
    platform: item.sourcePlatform ?? null,
    url: item.sourceUrl ?? null,
    isOfficial: item.sourceIsOfficial ?? null,
    credibility: item.credibility ?? null,
    verifiedAt: item.verifiedAt ?? null,
    imageUrls: Array.isArray(item.sourceImageUrls) ? item.sourceImageUrls : []
  };
}

function sources(items) {
  if (!Array.isArray(items)) return [];
  return items.map((item) => ({
    id: item.id,
    platform: item.platform,
    title: item.title ?? null,
    url: item.url ?? null,
    isOfficial: item.isOfficial ?? false,
    imageUrls: Array.isArray(item.imageUrls) ? item.imageUrls : [],
    collectedAt: item.collectedAt ?? null
  }));
}

function application(item) {
  return {
    mode: item.entryMode ?? null,
    entryNote: item.entryNote ?? null,
    applyUrl: item.applyUrl ?? null,
    applyNote: item.applyNote ?? null,
    applyQrcodeUrl: item.applyQrcodeUrl ?? null
  };
}

function normalizeTeam(item, baseUrl) {
  return {
    id: item.id,
    type: "team",
    title: item.title || item.teamName,
    teamName: item.teamName,
    brand: brandRef(item.brand || (item.brandName ? {
      id: item.brandId,
      name: item.brandName,
      englishName: item.brandEnglishName,
      color: item.brandColor
    } : null)),
    race: raceRef(item.race || (item.raceName ? {
      id: item.raceId,
      name: item.raceName,
      raceDate: item.raceDate
    } : null)),
    equipmentType: item.equipmentType ?? null,
    benefits: Array.isArray(item.benefits) ? item.benefits : [],
    benefitTags: Array.isArray(item.benefitTags) ? item.benefitTags : [],
    slots: item.slots ?? null,
    followersPolicy: item.followersPolicy ?? null,
    followerRequirement: item.followerRequirement ?? null,
    gate: {
      male: item.gateMaleDisplay ?? null,
      female: item.gateFemaleDisplay ?? null,
      maleSeconds: item.gateMale ?? item.gateMaleSeconds ?? null,
      femaleSeconds: item.gateFemale ?? item.gateFemaleSeconds ?? null
    },
    deadline: deadline(item),
    status: status(item),
    application: application(item),
    source: source(item),
    summary: item.summary ?? null,
    links: { detail: publicLink(baseUrl, "team", item.id) },
    sources: sources(item.sources)
  };
}

function normalizePacer(item, baseUrl) {
  return {
    id: item.id,
    type: "pacer",
    title: item.title || item.teamName,
    organizerName: item.organizerName || "赛事官方",
    race: raceRef(item.race || (item.raceName ? {
      id: item.raceId,
      name: item.raceName,
      raceDate: item.raceDate
    } : null)),
    projectTypes: Array.isArray(item.projectTypes) ? item.projectTypes : [],
    benefitTags: Array.isArray(item.benefitTags) ? item.benefitTags : [],
    benefits: Array.isArray(item.benefits) ? item.benefits : [],
    slots: item.slots ?? null,
    pacerPayload: item.typePayload ?? null,
    deadline: deadline(item),
    status: status(item),
    application: application(item),
    source: source(item),
    summary: item.summary ?? null,
    links: { detail: publicLink(baseUrl, "pacer", item.id) },
    sources: sources(item.sources)
  };
}

function normalizeBenefit(item, baseUrl, fallbackBrand = null) {
  return {
    id: item.id,
    type: "benefit",
    title: item.title,
    brand: brandRef(item.brand || fallbackBrand || (item.brandName ? {
      id: item.brandId,
      name: item.brandName,
      englishName: item.brandEnglishName,
      color: item.brandColor
    } : null)),
    officialRoleName: item.officialRoleName ?? null,
    productName: item.productName ?? null,
    equipmentType: item.equipmentType ?? null,
    benefits: Array.isArray(item.benefits) ? item.benefits : [],
    benefitTags: Array.isArray(item.benefitTags) ? item.benefitTags : [],
    requirements: Array.isArray(item.requirements) ? item.requirements : [],
    requirementTags: Array.isArray(item.requirementTags) ? item.requirementTags : [],
    tasks: Array.isArray(item.tasks) ? item.tasks : [],
    taskTags: Array.isArray(item.taskTags) ? item.taskTags : [],
    slots: item.slots ?? null,
    deadline: deadline(item),
    status: status(item),
    application: {
      applyUrl: item.applyUrl ?? null,
      applyNote: item.applyNote ?? null,
      applyQrcodeUrl: item.applyQrcodeUrl ?? null
    },
    source: source(item),
    summary: item.summary ?? null,
    links: { detail: publicLink(baseUrl, "benefit", item.id) }
  };
}

function countTeams(item) {
  return item.teamCount ?? item._count?.recruitments ?? 0;
}

function normalizeBrand(item, baseUrl, includeChildren = false) {
  const result = {
    id: item.id,
    type: "brand",
    name: item.name,
    englishName: item.englishName ?? null,
    category: item.category ?? null,
    intro: item.intro ?? null,
    officialUrl: item.officialUrl ?? null,
    counts: {
      teams: countTeams(item),
      races: item.raceCount ?? 0,
      benefits: item.activityCount ?? item._count?.activities ?? 0
    },
    links: { detail: publicLink(baseUrl, "brand", item.id) }
  };

  if (includeChildren) {
    result.teams = Array.isArray(item.recruitments) ? item.recruitments.map((team) => normalizeTeam(team, baseUrl)) : [];
    result.benefits = Array.isArray(item.activities) ? item.activities.map((benefit) => normalizeBenefit(benefit, baseUrl, item)) : [];
  }

  return result;
}

function normalizeRace(item, baseUrl, includeChildren = false) {
  const result = {
    id: item.id,
    type: "race",
    name: item.name,
    year: item.year ?? null,
    city: item.city ?? null,
    province: item.province ?? null,
    raceDate: item.raceDate ?? null,
    officialUrl: item.officialUrl ?? null,
    counts: {
      teams: item.teamCount ?? countTeams(item),
      pacers: item.pacerCount ?? 0,
      slots: item.totalSlots ?? 0
    },
    links: { detail: publicLink(baseUrl, "race", item.id) }
  };

  if (includeChildren) {
    result.recruitments = Array.isArray(item.recruitments)
      ? item.recruitments.map((recruitment) =>
          recruitment.kind === "pacer" ? normalizePacer(recruitment, baseUrl) : normalizeTeam(recruitment, baseUrl)
        )
      : [];
  }

  return result;
}

function normalize(command, item, baseUrl) {
  if (command === "teams" || command === "team") return normalizeTeam(item, baseUrl);
  if (command === "pacers" || command === "pacer") return normalizePacer(item, baseUrl);
  if (command === "benefits" || command === "benefit") return normalizeBenefit(item, baseUrl);
  if (command === "brands") return normalizeBrand(item, baseUrl);
  if (command === "brand") return normalizeBrand(item, baseUrl, true);
  if (command === "races") return normalizeRace(item, baseUrl);
  if (command === "race") return normalizeRace(item, baseUrl, true);
  return item;
}

function normalizeList(command, result, baseUrl) {
  const data = Array.isArray(result.payload?.data) ? result.payload.data : [];
  const output = {
    command,
    baseUrl,
    url: result.url,
    data: data.map((item) => normalize(command, item, baseUrl))
  };

  if (typeof result.payload?.total === "number") {
    output.pagination = {
      total: result.payload.total,
      page: result.payload.page,
      limit: result.payload.limit,
      hasMore: result.payload.page * result.payload.limit < result.payload.total
    };
  }

  return output;
}

function normalizeDetail(command, result, baseUrl) {
  return {
    command,
    baseUrl,
    url: result.url,
    data: normalize(command, result.payload, baseUrl)
  };
}

function compactItem(command, item) {
  if (command === "teams" || command === "team") {
    console.log(`[team] ${item.teamName || item.title} | ${item.brand?.name || "未知品牌"} | ${item.race?.name || "未知赛事"} | ${item.statusLabel || item.statusCode || "状态未知"} | id ${item.id}`);
    return;
  }
  if (command === "pacers" || command === "pacer") {
    console.log(`[pacer] ${item.title || item.teamName} | ${item.race?.name || "未知赛事"} | ${item.statusLabel || item.statusCode || "状态未知"} | id ${item.id}`);
    return;
  }
  if (command === "benefits" || command === "benefit") {
    console.log(`[benefit] ${item.title} | ${item.brand?.name || "未知品牌"} | ${item.statusLabel || item.statusCode || "状态未知"} | id ${item.id}`);
    return;
  }
  if (command === "brands" || command === "brand") {
    console.log(`[brand] ${item.name} | teams ${countTeams(item)} | benefits ${item.activityCount ?? item._count?.activities ?? 0} | id ${item.id}`);
    return;
  }
  if (command === "races" || command === "race") {
    console.log(`[race] ${item.name} | ${item.city || item.province || "未知城市"} | ${asDate(item.raceDate) || "日期未知"} | id ${item.id}`);
  }
}

function printList(command, result) {
  const data = Array.isArray(result.payload?.data) ? result.payload.data : [];
  console.log(`${command}: ${data.length}${typeof result.payload?.total === "number" ? ` / ${result.payload.total}` : ""}`);
  for (const item of data) compactItem(command, item);
}

function searchText(item) {
  return [
    item.id,
    item.title,
    item.teamName,
    item.name,
    item.englishName,
    item.summary,
    item.city,
    item.province,
    item.brand?.name,
    item.brandName,
    item.race?.name,
    item.raceName,
    item.productName,
    item.officialRoleName,
    ...(Array.isArray(item.benefits) ? item.benefits : []),
    ...(Array.isArray(item.benefitTags) ? item.benefitTags : []),
    ...(Array.isArray(item.requirementTags) ? item.requirementTags : []),
    ...(Array.isArray(item.taskTags) ? item.taskTags : [])
  ].filter(Boolean).join(" ").toLowerCase();
}

function matches(item, query) {
  const text = searchText(item);
  return query.toLowerCase().split(/\s+/).filter(Boolean).every((term) => text.includes(term));
}

async function search(baseUrl, values, flags, query) {
  if (!query) throw new Error("search requires a query.");
  const types = new Set((values.get("--types") || "team,pacer,benefit,brand,race").split(",").map((item) => item.trim()).filter(Boolean));
  const limit = parsePositiveInt(values.get("--limit"), DEFAULT_LIMIT);
  const results = [];

  const plans = [
    ["team", "teams", "/api/recruitments"],
    ["pacer", "pacers", "/api/pacers"],
    ["benefit", "benefits", "/api/brand-activities"],
    ["brand", "brands", "/api/brands"],
    ["race", "races", "/api/races"]
  ];

  for (const [type, command, path] of plans) {
    if (!types.has(type)) continue;
    const params = ["team", "pacer", "benefit"].includes(type) ? buildListParams(values, flags, command) : null;
    if (params) params.set("limit", "100");
    const result = await fetchJson(baseUrl, path, params);
    const data = Array.isArray(result.payload?.data) ? result.payload.data : [];
    for (const item of data) {
      if (matches(item, query)) results.push({ type, item });
    }
  }

  return {
    query,
    total: results.length,
    data: results.slice(0, limit)
  };
}

function normalizeSearch(result, baseUrl) {
  const commandByType = {
    team: "team",
    pacer: "pacer",
    benefit: "benefit",
    brand: "brand",
    race: "race"
  };

  return {
    query: result.query,
    total: result.total,
    data: result.data.map(({ type, item }) => ({ type, item: normalize(commandByType[type], item, baseUrl) }))
  };
}

function requireId(positionals, command) {
  if (!positionals[1]) throw new Error(`${command} requires an id or slug.`);
  return positionals[1];
}

async function main() {
  const { flags, values, positionals } = parseArgs(process.argv.slice(2));
  const command = positionals[0] || "help";
  const wantsJson = flags.has("--json");
  const wantsRaw = flags.has("--raw");
  const baseUrl = getBaseUrl(values);

  if (command === "help" || flags.has("--help")) {
    console.log(HELP);
    return;
  }

  if (command === "capabilities") {
    printJson(CAPABILITIES);
    return;
  }

  if (command === "filters") {
    printJson(FILTERS);
    return;
  }

  if (command === "search") {
    const result = await search(baseUrl, values, flags, positionals.slice(1).join(" "));
    wantsJson ? printJson({ command, baseUrl, ...(wantsRaw ? result : normalizeSearch(result, baseUrl)) }) : printJson(normalizeSearch(result, baseUrl));
    return;
  }

  const lists = {
    teams: ["/api/recruitments", "teams"],
    pacers: ["/api/pacers", "pacers"],
    benefits: ["/api/brand-activities", "benefits"],
    brands: ["/api/brands", "brands"],
    races: ["/api/races", "races"]
  };

  if (lists[command]) {
    const [path, kind] = lists[command];
    const params = command === "brands" ? null : buildListParams(values, flags, kind);
    const result = await fetchJson(baseUrl, path, params);
    if (Array.isArray(result.payload?.data) && typeof result.payload.total !== "number") {
      result.payload.data = result.payload.data.slice(0, parsePositiveInt(values.get("--limit"), DEFAULT_LIMIT));
    }
    wantsJson ? printJson(wantsRaw ? { command, baseUrl, url: result.url, ...result.payload } : normalizeList(command, result, baseUrl)) : printList(command, result);
    return;
  }

  const details = {
    team: "/api/recruitments",
    pacer: "/api/pacers",
    benefit: "/api/brand-activities",
    brand: "/api/brands",
    race: "/api/races"
  };

  if (details[command]) {
    const id = requireId(positionals, command);
    const result = await fetchJson(baseUrl, `${details[command]}/${encodeURIComponent(id)}`);
    wantsJson ? printJson(wantsRaw ? { command, baseUrl, url: result.url, data: result.payload } : normalizeDetail(command, result, baseUrl)) : compactItem(command, result.payload);
    return;
  }

  throw new Error(`Unknown command: ${command}. Run runner-intel --help.`);
}

main().catch((error) => {
  console.error(`runner-intel: ${error.message}`);
  process.exitCode = 1;
});
