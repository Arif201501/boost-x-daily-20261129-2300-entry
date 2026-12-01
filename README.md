# Boost make.fun's newest posts on X — entry

Bounty: **boost-x-daily-20261129-2300** — "Boost make.fun's newest posts on X"
($121, top 50 share it). Entries close **1 Dec 2026, 11:00 WIB**
(2026-12-01T04:00:00Z).

The entry is up to 4 posts of our own on X, all from one public account
(@AAstina16), each one a quote of — or a direct reply to — a different one
of make.fun's posts on [@makefunai](https://x.com/makefunai), from the
floor post
[2126921423385944263](https://x.com/makefunai/status/2126921423385944263)
onward. Score: 2 points per repost, 2 per quote, 1 per like across all
listed posts, read by make.fun via FxTwitter.

## What is in this repo

- `main.ts` — offline validator (Node 22, standard library only). It reads
  `POSTS.json`, checks the list shape (1–4 entries), that every address is
  an `https` x.com / twitter.com `/<handle>/status/<numeric id>` URL with
  no query or fragment, that all posts are by one handle, none by
  @makefunai, and no id twice. It writes a deterministic `report.json` +
  `report.txt` to the output directory and exits 0. It uses no network,
  no wall clock, and reads no file outside this repo. Live checks (post
  is public, posted inside the window, own text carries make.fun or
  @makefunai plus a play code, quotes/replies a different pool post) are
  make.fun's own and are listed in the report as such.
- `POSTS.json` — the list of our posts, `{"posts": [...]}`. Currently a
  placeholder (`{"posts": []}`): the parent/coordinator fills it in once
  the 4 quote posts are live on X, then this repo is re-committed and
  re-submitted before the deadline.
- `.makefun/owner.json` — claim file naming the payout wallet, so the
  GitHub repo is proven ours.

## Run the validator

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Expected right now (placeholder state): exit 0, `out/report.txt` says
`posts: 0`, `valid (offline checks): no`, with the problem
`POSTS.json names no posts`. That is the correct placeholder state, not
a failure — the program must exit 0 either way.

## Before submitting (for the parent/coordinator)

1. Post the 4 quote/reply posts from @AAstina16, each tied to a different
   @makefunai pool post (id >= 2126921423385944263), inside the window.
2. **Each post's own text must carry make.fun (link or written out) or
   @makefunai, plus the play code `makefun-plume-ruby-sparrow`.**
   (A reply's "Replying to @makefunai" header added by X does not count.)
3. Liking the @makefunai posts answered is NOT required — RULES.txt
   lists no such refusal reason (the gate checks the quote/reply link,
   the post text, the window, one account, and distinct pool posts).
   A like is optional only; never treat it as a submission requirement.
4. Fill in `POSTS.json` with the 4 post URLs
   (`https://x.com/AAstina16/status/<id>`), re-run the validator, commit,
   then bundle the transcripts and submit before 11:00 WIB, 1 Dec 2026.
