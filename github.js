const assistants = new Map(
  Object.entries({
    claude: "Claude",
    "claude-code": "Claude Code",
    codex: "Codex",
    "openai-codex": "Codex",
    "chatgpt-codex": "Codex",
    gemini: "Gemini",
    "gemini-code-assist": "Gemini Code Assist",
    "google-gemini": "Gemini",
    "github-copilot": "GitHub Copilot",
    "copilot-swe-agent": "GitHub Copilot",
    copilot: "GitHub Copilot",
    "cursor-agent": "Cursor",
    "devin-ai-integration": "Devin",
    "jules-google": "Jules",
    "google-labs-jules": "Jules",
  }),
);

export function repository(input) {
  if (typeof input !== "string" || input.length > 2048) return null;
  try {
    const url = new URL(input.trim());
    if (url.origin !== "https://github.com" || url.username || url.password)
      return null;
    const parts = /^\/([a-z\d-]+)\/([a-z\d_.-]+)\/?$/i.exec(url.pathname);
    if (!parts) return null;
    const name = parts[2].replace(/\.git$/i, "");
    return name ? `${parts[1]}/${name}` : null;
  } catch {
    return null;
  }
}

const coauthors = [
  [
    /^claude(?:\b|$)/i,
    /^(?:noreply@anthropic\.com|(?:\d+\+)?claude(?:-code)?(?:\[bot\])?@users\.noreply\.github\.com)$/i,
    "Claude",
  ],
  [
    /^(?:openai )?codex\b/i,
    /^(?:[^@]+@openai\.com|(?:\d+\+)?(?:chatgpt-|openai-)?codex(?:\[bot\])?@users\.noreply\.github\.com)$/i,
    "Codex",
  ],
  [
    /^(?:google )?gemini\b/i,
    /^(?:[^@]+@google\.com|(?:\d+\+)?gemini(?:-code-assist)?(?:\[bot\])?@users\.noreply\.github\.com)$/i,
    "Gemini",
  ],
  [
    /^(?:github )?copilot\b/i,
    /^(?:\d+\+)?(?:github-)?copilot(?:-swe-agent)?(?:\[bot\])?@users\.noreply\.github\.com$/i,
    "GitHub Copilot",
  ],
];

function collectCredits(rows, matches) {
  const known = new Set(matches.map((match) => match.name));
  for (const { commit, sha } of rows) {
    const paragraphs = commit?.message?.trim().split(/\r?\n[ \t]*\r?\n/) ?? [];
    if (paragraphs.length < 2) continue;
    const footer = paragraphs.at(-1).replace(/\r?\n[ \t]+/g, " ");
    if (!footer.split(/\r?\n/).every((line) => /^[\w-]+\s*:\s+\S/.test(line)))
      continue;
    for (const [, credit, email] of footer.matchAll(
      /^Co-authored-by:\s+([^<\r\n]+?)\s*<([^>\s]+)>\s*$/gim,
    )) {
      const type = coauthors.find(
        ([label, address]) => label.test(credit) && address.test(email),
      );
      if (!type || known.has(type[2])) continue;
      known.add(type[2]);
      matches.push({
        name: type[2],
        credit,
        ...(typeof sha === "string" && /^[a-f0-9]{40}$/.test(sha)
          ? { sha }
          : {}),
      });
    }
  }
}

export async function check(repo, request = fetch) {
  const matches = [];
  let count = 0;
  const base = `https://api.github.com/repos/${repo}`;
  let next = new URL(`${base}/contributors?per_page=100`);
  const options = {
    headers: {
      accept: "application/vnd.github+json",
      "user-agent": "slop-or-not",
    },
    signal: AbortSignal.timeout(15000),
  };
  const limited = {
    error: "GitHub is limiting requests. Try again later.",
    status: 429,
  };
  const visited = new Set();
  while (next) {
    if (visited.has(next.href))
      throw new Error("Repeated GitHub contributor page");
    visited.add(next.href);
    const response = await request(next, options);
    if (response.status === 204) break;
    if (response.status === 404)
      return {
        error: "GitHub couldn't find that public repository.",
        status: 404,
      };
    if ([403, 429].includes(response.status)) return limited;
    if (!response.ok) throw new Error("GitHub contributor request failed");
    const rows = await response.json();
    if (!Array.isArray(rows))
      throw new Error("Unexpected GitHub contributor response");
    count += rows.length;
    for (const { login } of rows) {
      const name = assistants.get(login?.toLowerCase().replace(/\[bot\]$/, ""));
      if (name) matches.push({ login, name });
    }
    const link = response.headers
      .get("link")
      ?.match(/<([^>]+)>;\s*rel="next"/)?.[1];
    next = link ? new URL(link) : null;
    if (next && next.origin !== "https://api.github.com")
      throw new Error("Unexpected pagination URL");
  }

  const response = await request(
    new URL(`${base}/commits?per_page=100`),
    options,
  );
  if ([403, 429].includes(response.status)) return limited;
  if (response.status === 409)
    return { repo, count, commitsChecked: 0, matches };
  if (!response.ok) throw new Error("GitHub commit request failed");
  const commits = await response.json();
  if (!Array.isArray(commits))
    throw new Error("Unexpected GitHub commit response");
  collectCredits(commits, matches);
  return { repo, count, commitsChecked: commits.length, matches };
}

// Reuse successful checks briefly and let simultaneous callers share the same lookup.
export function cachedChecker(lookup = check, now = Date.now) {
  const recent = new Map();
  const pending = new Map();
  return async (repo) => {
    const key = repo.toLowerCase();
    const cached = recent.get(key);
    if (cached && cached.expires > now()) return cached.result;
    recent.delete(key);

    if (pending.has(key)) return pending.get(key);
    const task = Promise.resolve()
      .then(() => lookup(repo))
      .then((result) => {
        if (!result.error) {
          recent.set(key, { result, expires: now() + 60_000 });
          if (recent.size > 128) recent.delete(recent.keys().next().value);
        }
        return result;
      })
      .finally(() => pending.delete(key));
    pending.set(key, task);
    return task;
  };
}
