// Boost make.fun's newest posts on X — offline validator for this entry.
//
// What this program does, and nothing more: it reads POSTS.json next to
// itself, checks every address it can check without the network, and writes
// a deterministic report (report.json + report.txt) into the output
// directory. It never fetches anything, never looks at the clock, and never
// reads a file outside this repository, so running it twice writes the same
// bytes both times.
//
// The score itself is not computed here. make.fun reads each listed post
// from X (FxTwitter) and scores likes + 2 * reposts + 2 * quotes across
// them. This program only proves the list is well-formed before it is
// handed in.
//
// Offline checks performed here:
//   * POSTS.json parses and has the shape {"posts": [...]}
//   * the list holds between 1 and 4 addresses (an empty list is reported
//     as a problem, but the program still exits 0 — the placeholder state)
//   * each address is an https URL on x.com / twitter.com shaped like
//     /<handle>/status/<numeric id>, with no query string or fragment
//   * all posts come from one X handle, none of them from @makefunai
//   * no status id is listed twice
//
// Checks only make.fun can do live (listed in the report, never claimed
// here): the post is public and still up, it was posted inside the bounty
// window, its own text carries make.fun or @makefunai plus one of the
// entrant's play codes, and it quotes (or directly replies to) a different
// @makefunai pool post at or above the floor post below.
//
// Local run:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// Grader run: node main.ts with /output as the output directory.

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const BOUNTY = "boost-x-daily-20261129-2300";
const POOL_FIRST_ID = "2126921423385944263";
const MAX_POSTS = 4;

const repoDir = dirname(fileURLToPath(import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

type PerPost = {
  url: string;
  handle: string | null;
  statusId: string | null;
  ok: boolean;
  problems: string[];
};

type Report = {
  bounty: string;
  poolFirstId: string;
  postsFile: string;
  postsCount: number;
  handles: string[];
  valid: boolean;
  problems: string[];
  posts: PerPost[];
  checkedOffline: string[];
  checkedLiveByMakefun: string[];
};

const CHECKED_OFFLINE: string[] = [
  'POSTS.json parses as {"posts": [...]} with 1 to 4 entries',
  "each address is an https x.com / twitter.com status URL with a numeric id",
  "each address has no query string or fragment",
  "all posts are by the same X handle",
  "no post is by @makefunai",
  "no status id appears twice",
];

const CHECKED_LIVE: string[] = [
  "each post is public (not deleted, account not protected)",
  "each post was posted inside the bounty window (opening to deadline)",
  "each post's own text carries make.fun (link or written out) or @makefunai",
  "each post's own text carries one of the entrant's play codes",
  `each post quotes, or replies directly to, a different @makefunai pool post (id >= ${POOL_FIRST_ID})`,
  "score: sum over posts of likes + 2 * reposts + 2 * quotes, read by make.fun via FxTwitter",
];

function inspectOne(raw: unknown): PerPost {
  const entry: PerPost = {
    url: typeof raw === "string" ? raw : "",
    handle: null,
    statusId: null,
    ok: false,
    problems: [],
  };
  if (typeof raw !== "string" || raw === "") {
    entry.problems.push("post entry is not a non-empty string");
    return entry;
  }
  let parsed: URL;
  try {
    parsed = new URL(raw);
  } catch {
    entry.problems.push("not a parseable URL");
    return entry;
  }
  const host = parsed.hostname.toLowerCase();
  const allowedHosts = [
    "x.com",
    "www.x.com",
    "mobile.x.com",
    "twitter.com",
    "www.twitter.com",
    "mobile.twitter.com",
  ];
  if (!allowedHosts.includes(host)) {
    entry.problems.push("host is not x.com or twitter.com");
  }
  if (parsed.protocol !== "https:") {
    entry.problems.push("scheme is not https");
  }
  if (parsed.search !== "" || parsed.hash !== "") {
    entry.problems.push("URL carries a query string or fragment; canonical X links have neither");
  }
  const segments = parsed.pathname.split("/").filter((part) => part !== "");
  if (segments.length !== 3 || segments[1] !== "status") {
    entry.problems.push("path is not /<handle>/status/<id>");
    return entry;
  }
  const [handle, , id] = segments;
  if (/^[A-Za-z0-9_]{1,15}$/.test(handle)) {
    entry.handle = handle;
  } else {
    entry.problems.push("handle is not a valid X handle");
  }
  if (/^[0-9]+$/.test(id)) {
    entry.statusId = id;
  } else {
    entry.problems.push("status id is not numeric");
  }
  if (entry.handle !== null && entry.handle.toLowerCase() === "makefunai") {
    entry.problems.push("post is @makefunai's own, not an entrant post");
  }
  entry.ok = entry.problems.length === 0;
  return entry;
}

function buildReport(): Report {
  const postsPath = join(repoDir, "POSTS.json");
  const problems: string[] = [];
  const posts: PerPost[] = [];

  if (!existsSync(postsPath)) {
    problems.push("POSTS.json not found beside main.ts");
  } else {
    let parsed: unknown = null;
    try {
      parsed = JSON.parse(readFileSync(postsPath, "utf8"));
    } catch {
      problems.push("POSTS.json does not parse as JSON");
    }
    if (parsed !== null) {
      const list = (parsed as { posts?: unknown }).posts;
      if (typeof parsed !== "object" || parsed === null || !Array.isArray(list)) {
        problems.push('POSTS.json is not {"posts": [...]}');
      } else {
        if (list.length === 0) {
          problems.push("POSTS.json names no posts");
        }
        if (list.length > MAX_POSTS) {
          problems.push(
            `POSTS.json names ${list.length} posts, at most ${MAX_POSTS} allowed`,
          );
        }
        for (const raw of list) posts.push(inspectOne(raw));
      }
    }
  }

  const handles = [...new Set(
    posts
      .map((p) => (p.handle === null ? null : p.handle.toLowerCase()))
      .filter((h): h is string => h !== null),
  )].sort();
  if (handles.length > 1) {
    problems.push(
      `posts are by ${handles.length} different handles: ${handles.join(", ")}`,
    );
  }

  const seenIds = new Set<string>();
  for (const post of posts) {
    if (post.statusId !== null) {
      const normalised = post.statusId.replace(/^0+/, "") || "0";
      if (seenIds.has(normalised)) {
        problems.push(`status id ${post.statusId} appears twice`);
      }
      seenIds.add(normalised);
    }
  }
  for (const post of posts) problems.push(...post.problems);

  return {
    bounty: BOUNTY,
    poolFirstId: POOL_FIRST_ID,
    postsFile: "POSTS.json",
    postsCount: posts.length,
    handles,
    valid: problems.length === 0 && posts.length >= 1 && posts.length <= MAX_POSTS,
    problems,
    posts,
    checkedOffline: CHECKED_OFFLINE,
    checkedLiveByMakefun: CHECKED_LIVE,
  };
}

const report = buildReport();

const textLines: string[] = [
  `bounty: ${report.bounty}`,
  `pool first id: ${report.poolFirstId}`,
  `posts: ${report.postsCount}`,
  `handles: ${report.handles.length === 0 ? "(none)" : report.handles.join(", ")}`,
  `valid (offline checks): ${report.valid ? "yes" : "no"}`,
  ...report.problems.map((problem) => `problem: ${problem}`),
  ...report.posts.map(
    (post, index) =>
      `post ${index + 1}: ${post.url} handle=${post.handle ?? "(none)"} id=${post.statusId ?? "(none)"} valid=${post.ok ? "yes" : "no"}`,
  ),
  "checked offline:",
  ...report.checkedOffline.map((item) => `  - ${item}`),
  "checked live by make.fun:",
  ...report.checkedLiveByMakefun.map((item) => `  - ${item}`),
];

try {
  mkdirSync(outputDir, { recursive: true });
  writeFileSync(join(outputDir, "report.json"), `${JSON.stringify(report, null, 2)}\n`, "utf8");
  writeFileSync(join(outputDir, "report.txt"), `${textLines.join("\n")}\n`, "utf8");
} catch (err) {
  console.error(
    `main.ts: cannot write report to ${outputDir}: ${err instanceof Error ? err.message : String(err)}`,
  );
  process.exitCode = 1;
}

for (const line of textLines) console.log(line);
console.log(`report written: ${join(outputDir, "report.json")}`);
console.log(`report written: ${join(outputDir, "report.txt")}`);
