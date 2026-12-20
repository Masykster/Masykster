// Fetches live data from the GitHub GraphQL API and reduces it to a small snapshot.
//
// Public data only. Repos are requested with privacy: PUBLIC, and restrictedContributionsCount
// (the private-contribution counter) is never read. Authenticated as the Actions bot the API
// cannot return anything private anyway; the filters keep it that way when run locally with a
// personal token.
import { streaks, sumLast } from "../stats/derive.mjs";

const ENDPOINT = "https://api.github.com/graphql";
const LEVELS = { NONE: 0, FIRST_QUARTILE: 1, SECOND_QUARTILE: 2, THIRD_QUARTILE: 3, FOURTH_QUARTILE: 4 };
export const RECENT_DAYS = 140; // 20 weeks, enough for any 16-column heatmap alignment

async function gql(token, query, variables) {
  const res = await fetch(ENDPOINT, {
    method: "POST",
    headers: { authorization: `bearer ${token}`, "content-type": "application/json", "user-agent": "profile-cards" },
    body: JSON.stringify({ query, variables }),
  });
  if (!res.ok) throw new Error(`GitHub GraphQL HTTP ${res.status}`);
  const json = await res.json();
  if (json.errors?.length) throw new Error(`GitHub GraphQL: ${json.errors.map((e) => e.message).join("; ")}`);
  return json.data;
}

const USER_QUERY = `
query($login: String!, $after: String) {
  user(login: $login) {
    login
    name
    createdAt
    followers { totalCount }
    repositories(privacy: PUBLIC, ownerAffiliations: OWNER, isFork: false, first: 100, after: $after) {
      totalCount
      pageInfo { hasNextPage endCursor }
      nodes {
        stargazerCount
        languages(first: 12, orderBy: { field: SIZE, direction: DESC }) {
          edges { size node { name color } }
        }
      }
    }
  }
}`;

const CALENDAR_QUERY = `
query($login: String!, $from: DateTime!, $to: DateTime!) {
  user(login: $login) {
    contributionsCollection(from: $from, to: $to) {
      contributionCalendar {
        weeks { contributionDays { date contributionCount contributionLevel } }
      }
    }
  }
}`;

const iso = (d) => d.toISOString();
const day = (d) => d.toISOString().slice(0, 10);

async function fetchUser(token, login) {
  let after = null;
  let user = null;
  const repos = [];
  do {
    const data = await gql(token, USER_QUERY, { login, after });
    user = data.user;
    if (!user) throw new Error(`GitHub user "${login}" not found`);
    repos.push(...user.repositories.nodes);
    after = user.repositories.pageInfo.hasNextPage ? user.repositories.pageInfo.endCursor : null;
  } while (after);
  return { user, repos };
}

/** One calendar per year window (the API caps a collection at one year). */
async function fetchDays(token, login, createdAt, now) {
  const days = new Map();
  for (let y = createdAt.getUTCFullYear(); y <= now.getUTCFullYear(); y++) {
    const from = new Date(Math.max(createdAt.getTime(), Date.UTC(y, 0, 1)));
    const to = new Date(Math.min(now.getTime(), Date.UTC(y, 11, 31, 23, 59, 59)));
    const data = await gql(token, CALENDAR_QUERY, { login, from: iso(from), to: iso(to) });
    for (const w of data.user.contributionsCollection.contributionCalendar.weeks)
      for (const d of w.contributionDays) days.set(d.date, { c: d.contributionCount, l: LEVELS[d.contributionLevel] ?? 0 });
  }
  return [...days.entries()].sort(([a], [b]) => (a < b ? -1 : 1)).map(([date, v]) => ({ date, ...v }));
}

export async function collect(profile, now = new Date()) {
  const token = process.env.GH_TOKEN || process.env.GITHUB_TOKEN;
  if (!token) throw new Error("GH_TOKEN (or GITHUB_TOKEN) is not set");
  const login = profile.handle;

  const { user, repos } = await fetchUser(token, login);
  const bytes = new Map();
  for (const r of repos)
    for (const e of r.languages.edges) {
      const cur = bytes.get(e.node.name) ?? { name: e.node.name, color: e.node.color, bytes: 0 };
      cur.bytes += e.size;
      bytes.set(e.node.name, cur);
    }

  const days = await fetchDays(token, login, new Date(user.createdAt), now);
  // Never count days in the future or before the account existed.
  const valid = days.filter((d) => d.date <= day(now));
  const last = valid.at(-1)?.date ?? day(now);
  const s = streaks(valid);
  const recent = valid.slice(-RECENT_DAYS);

  return {
    user: {
      login: user.login,
      name: user.name,
      createdAt: user.createdAt.slice(0, 10),
      followers: user.followers.totalCount,
      publicRepos: user.repositories.totalCount,
      stars: repos.reduce((n, r) => n + r.stargazerCount, 0),
    },
    languages: [...bytes.values()].sort((a, b) => b.bytes - a.bytes),
    contrib: {
      lastDate: last,
      allTime: valid.reduce((n, d) => n + d.c, 0),
      last12: sumLast(valid, 365),
      currentStreak: s.current,
      longestStreak: s.longest,
      longestEnd: s.longestEnd,
      // Compact strings keep stats.json diffs readable.
      recent: {
        start: recent[0]?.date ?? last,
        counts: recent.map((d) => d.c).join(","),
        levels: recent.map((d) => d.l).join(""),
      },
    },
  };
}
