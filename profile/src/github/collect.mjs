// Fetches live data from the GitHub GraphQL API and reduces it to a small snapshot.
//
// Nothing private is itemised. Repos are requested with privacy: PUBLIC, and commit and pull
// request counts are summed over repositories with isPrivate: false only. The one private figure
// read is restrictedContributionsCount: a single anonymous total that GitHub reports only because
// the profile setting "include private contributions" is on (it is the same number the public
// contribution graph already includes). It cannot be split by type and carries no repository
// names. Authenticated as the Actions bot the API cannot return anything private anyway; the
// filters keep that true when run locally with a personal token. Repository names are never
// stored.
import { streaks, sumLast } from "../stats/derive.mjs";

const ENDPOINT = "https://api.github.com/graphql";
const LEVELS = { NONE: 0, FIRST_QUARTILE: 1, SECOND_QUARTILE: 2, THIRD_QUARTILE: 3, FOURTH_QUARTILE: 4 };
export const RECENT_DAYS = 371; // 53 weeks: a full-year heatmap in any weekday alignment, plus 12 whole months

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

// Kept apart from the calendar so that if this breakdown is ever unavailable, only the counters it
// feeds fall back to their previous values; the calendar keeps updating.
const BREAKDOWN_QUERY = `
query($login: String!, $from: DateTime!, $to: DateTime!) {
  user(login: $login) {
    contributionsCollection(from: $from, to: $to) {
      restrictedContributionsCount
      commitContributionsByRepository(maxRepositories: 100) {
        repository { isPrivate }
        contributions { totalCount }
      }
      pullRequestContributionsByRepository(maxRepositories: 100) {
        repository { isPrivate }
        contributions { totalCount }
      }
    }
  }
}`;

/** Sum contributions over public repositories only. */
const publicTotal = (byRepo) =>
  byRepo.filter((r) => r.repository && r.repository.isPrivate === false).reduce((n, r) => n + r.contributions.totalCount, 0);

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

/** Year windows from account creation to now (the API caps a collection at one year). */
function years(createdAt, now) {
  const out = [];
  for (let y = createdAt.getUTCFullYear(); y <= now.getUTCFullYear(); y++) {
    const from = new Date(Math.max(createdAt.getTime(), Date.UTC(y, 0, 1)));
    const to = new Date(Math.min(now.getTime(), Date.UTC(y, 11, 31, 23, 59, 59)));
    out.push({ from: iso(from), to: iso(to) });
  }
  return out;
}

async function fetchDays(token, login, windows) {
  const days = new Map();
  for (const w of windows) {
    const col = (await gql(token, CALENDAR_QUERY, { login, ...w })).user.contributionsCollection;
    for (const wk of col.contributionCalendar.weeks)
      for (const d of wk.contributionDays) days.set(d.date, { c: d.contributionCount, l: LEVELS[d.contributionLevel] ?? 0 });
  }
  return [...days.entries()].sort(([a], [b]) => (a < b ? -1 : 1)).map(([date, v]) => ({ date, ...v }));
}

async function fetchBreakdown(token, login, windows) {
  let commits = 0;
  let prs = 0;
  let restricted = 0;
  for (const w of windows) {
    const col = (await gql(token, BREAKDOWN_QUERY, { login, ...w })).user.contributionsCollection;
    commits += publicTotal(col.commitContributionsByRepository);
    prs += publicTotal(col.pullRequestContributionsByRepository);
    restricted += col.restrictedContributionsCount;
  }
  return { commits, prs, restricted };
}

/** previous: the last snapshot, used only if the commit/PR breakdown cannot be fetched. */
export async function collect(profile, now = new Date(), previous = null) {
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

  const windows = years(new Date(user.createdAt), now);
  const days = await fetchDays(token, login, windows);
  const breakdown = await fetchBreakdown(token, login, windows).catch((err) => {
    console.error(`WARNING: contribution breakdown unavailable (${err.message}); keeping the previous counts.`);
    return null;
  });
  const commits = breakdown?.commits ?? previous?.contrib?.publicCommits ?? 0;
  const prs = breakdown?.prs ?? previous?.contrib?.publicPRs ?? 0;
  const privateContributions = breakdown?.restricted ?? previous?.contrib?.privateContributions ?? 0;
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
      publicCommits: commits,
      publicPRs: prs,
      privateContributions,
      // Compact strings keep stats.json diffs readable.
      recent: {
        start: recent[0]?.date ?? last,
        counts: recent.map((d) => d.c).join(","),
        levels: recent.map((d) => d.l).join(""),
      },
    },
  };
}
