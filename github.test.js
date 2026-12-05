import { expect, test } from "bun:test";
import { cachedChecker, check } from "./github.js";

test("reports a wrapped co-author trailer and ignores a title that imitates one", async () => {
  const sha = "a".repeat(40);
  const rows = [
    {
      sha: "b".repeat(40),
      commit: { message: "Co-authored-by: Codex <codex@openai.com>" },
    },
    {
      sha,
      commit: {
        message:
          "Release\n\nCo-authored-by: Claude Opus\n <noreply@anthropic.com>",
      },
    },
  ];
  const result = await check("owner/repo", async (url) =>
    Response.json(
      url.pathname.endsWith("/contributors") ? [{ login: "human" }] : rows,
    ),
  );

  expect(result).toEqual({
    repo: "owner/repo",
    count: 1,
    commitsChecked: 2,
    matches: [{ name: "Claude", credit: "Claude Opus", sha }],
  });
});

test("a repeated contributor page fails instead of reporting a partial result", async () => {
  await expect(
    check("owner/repo", async (url) =>
      Response.json([], {
        headers: { link: `<${url.href}>; rel="next"` },
      }),
    ),
  ).rejects.toThrow("Repeated GitHub contributor page");
});

test("concurrent checks share a request and successful results expire", async () => {
  let calls = 0;
  let time = 0;
  const lookup = cachedChecker(
    async (repo) => ({ repo, count: ++calls }),
    () => time,
  );
  const [first, second] = await Promise.all([
    lookup("Owner/Repo"),
    lookup("owner/repo"),
  ]);

  expect(first).toEqual(second);
  expect(await lookup("owner/repo")).toEqual(first);
  time = 60_000;
  expect((await lookup("owner/repo")).count).toBe(2);
});

test("a rate-limited or rejected request can be retried", async () => {
  let calls = 0;
  const lookup = cachedChecker(async () => {
    calls++;
    if (calls === 1) throw new Error("Temporary network error");
    if (calls === 2) return { error: "Rate limited", status: 429 };
    return { matches: [] };
  });

  await expect(lookup("owner/repo")).rejects.toThrow("Temporary network error");
  expect((await lookup("owner/repo")).status).toBe(429);
  expect(await lookup("owner/repo")).toEqual({ matches: [] });
});
