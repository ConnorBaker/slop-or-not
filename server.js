import { cachedChecker, repository } from "./github.js";

const check = cachedChecker();

const assets = new Map([
  ["/", "index.html"],
  ["/style.css", "style.css"],
  ["/app.js", "app.js"],
  ["/pasture.jpg", "pasture.jpg"],
  ["/pig.png", "pig.png"],
  ["/trough.png", "trough.png"],
  ["/pig-squeal.wav", "pig-squeal.wav"],
  ["/pig-grunt.wav", "pig-grunt.wav"],
  ["/pig-snort.wav", "pig-snort.wav"],
  ["/flowers.png", "flowers.png"],
  ["/stalk.png", "stalk.png"],
  ["/fell-english-sc.woff2", "fell-english-sc.woff2"],
]);

const server = Bun.serve({
  hostname: process.env.HOST ?? "127.0.0.1",
  port: Number(process.env.PORT ?? 3000),
  async fetch(request) {
    const url = new URL(request.url);
    if (request.method === "GET" && url.pathname === "/api/check") {
      const repo = repository(url.searchParams.get("url"));
      if (!repo)
        return Response.json(
          {
            error:
              "Enter a GitHub repository URL, like https://github.com/owner/repo.",
          },
          { status: 400 },
        );
      try {
        const result = await check(repo);
        return Response.json(result, { status: result.status ?? 200 });
      } catch {
        return Response.json(
          { error: "Couldn't finish checking GitHub. Try again in a moment." },
          { status: 502 },
        );
      }
    }
    const asset = assets.get(url.pathname);
    if (asset && ["GET", "HEAD"].includes(request.method)) {
      const file = Bun.file(`${import.meta.dir}/public/${asset}`);
      if (await file.exists()) {
        return new Response(request.method === "HEAD" ? null : file, {
          headers: {
            "content-type": file.type,
            "x-content-type-options": "nosniff",
          },
        });
      }
    }
    return new Response("Not found", { status: 404 });
  },
});

console.log(`Slop or Not is running at ${server.url}`);
