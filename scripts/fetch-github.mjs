#!/usr/bin/env node
// Fetches PUBLIC GitHub activity for the portfolio's activity section at build time.
// Same privacy rules as the profile generator: repositories are queried with privacy: PUBLIC,
// every contribution node is checked for repository.isPrivate === false, the contribution
// calendar is never used as a source, and only aggregates are written. If no token is
// available or the request fails, the committed src/data/github.json is kept as-is.
import { writeFileSync, existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const out = resolve(dirname(fileURLToPath(import.meta.url)), '../src/data/github.json');
const LOGIN = process.env.PROFILE_LOGIN || 'Izoo-dev';
const TOKEN = process.env.GITHUB_TOKEN || process.env.GH_TOKEN;

async function gql(query, variables) {
  const res = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: { Authorization: `bearer ${TOKEN}`, 'Content-Type': 'application/json', 'User-Agent': 'cx3-portfolio-build' },
    body: JSON.stringify({ query, variables }),
  });
  if (!res.ok) throw new Error(`GitHub GraphQL HTTP ${res.status}`);
  const json = await res.json();
  if (json.errors) throw new Error(json.errors.map((e) => e.message).join('; '));
  return json.data;
}

const BASE = `query($login:String!){ user(login:$login){ createdAt followers{ totalCount }
  repositories(privacy:PUBLIC, ownerAffiliations:OWNER, isFork:false, first:100){
    nodes{ isPrivate stargazerCount languages(first:10, orderBy:{field:SIZE, direction:DESC}){ edges{ size node{ name } } } } } } }`;
const WINDOW = `query($login:String!, $from:DateTime!, $to:DateTime!){ user(login:$login){ contributionsCollection(from:$from, to:$to){
  commitContributionsByRepository(maxRepositories:100){ repository{ isPrivate } contributions(first:100){ nodes{ occurredAt commitCount } } }
  issueContributions(first:100){ nodes{ occurredAt issue{ repository{ isPrivate } } } }
  pullRequestContributions(first:100){ nodes{ occurredAt pullRequest{ repository{ isPrivate } } } }
  pullRequestReviewContributions(first:100){ nodes{ occurredAt pullRequestReview{ repository{ isPrivate } } } }
  repositoryContributions(first:100){ nodes{ occurredAt repository{ isPrivate } } } } } }`;

async function main() {
  if (!TOKEN) {
    console.warn(`No GITHUB_TOKEN; keeping ${existsSync(out) ? 'committed' : 'empty'} github.json.`);
    return;
  }
  const { user } = await gql(BASE, { login: LOGIN });
  const repos = user.repositories.nodes.filter((r) => r.isPrivate === false);
  const today = new Date(new Date().toISOString().slice(0, 10) + 'T00:00:00Z');
  const start = new Date(today); start.setUTCDate(today.getUTCDate() - 363);
  const counts = new Map();
  for (let d = new Date(start); d <= today; d.setUTCDate(d.getUTCDate() + 1)) counts.set(d.toISOString().slice(0, 10), 0);
  const add = (iso, n = 1) => { const k = iso.slice(0, 10); if (counts.has(k)) counts.set(k, counts.get(k) + n); };
  const pub = (r) => r && r.isPrivate === false;
  for (let from = new Date(start); from <= today;) {
    const to = new Date(from); to.setUTCMonth(to.getUTCMonth() + 1);
    const end = to > today ? new Date(today.getTime() + 86399000) : new Date(to.getTime() - 1000);
    const cc = (await gql(WINDOW, { login: LOGIN, from: from.toISOString(), to: end.toISOString() })).user.contributionsCollection;
    for (const r of cc.commitContributionsByRepository) if (pub(r.repository)) for (const n of r.contributions.nodes) add(n.occurredAt, n.commitCount);
    for (const n of cc.issueContributions.nodes) if (pub(n.issue.repository)) add(n.occurredAt);
    for (const n of cc.pullRequestContributions.nodes) if (pub(n.pullRequest.repository)) add(n.occurredAt);
    for (const n of cc.pullRequestReviewContributions.nodes) if (pub(n.pullRequestReview.repository)) add(n.occurredAt);
    for (const n of cc.repositoryContributions.nodes) if (pub(n.repository)) add(n.occurredAt);
    from = to;
  }
  const bytes = new Map();
  for (const r of repos) for (const e of r.languages.edges) bytes.set(e.node.name, (bytes.get(e.node.name) || 0) + e.size);
  const total = [...bytes.values()].reduce((a, b) => a + b, 0);
  const days = [...counts.entries()].sort().map(([date, count]) => ({ date, count }));
  const data = {
    generatedAt: new Date().toISOString().slice(0, 10),
    since: new Date(user.createdAt).getUTCFullYear(),
    publicRepos: repos.length,
    stars: repos.reduce((a, r) => a + r.stargazerCount, 0),
    followers: user.followers.totalCount,
    contributions: days.reduce((a, d) => a + d.count, 0),
    activeDays: days.filter((d) => d.count > 0).length,
    languages: [...bytes.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([name, b]) => ({ name, share: Math.round((b / total) * 1000) / 1000 })),
    days,
  };
  writeFileSync(out, JSON.stringify(data, null, 2) + '\n');
  console.log(`github.json: ${data.contributions} public contributions, ${data.publicRepos} public repositories.`);
}

main().catch((e) => {
  console.warn(`GitHub fetch failed (${e.message}); keeping committed github.json.`);
});
