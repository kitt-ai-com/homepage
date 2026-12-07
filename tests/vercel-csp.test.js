import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const projectFile = (path) => new URL(`../${path}`, import.meta.url);

test("the marketing archive can load every external script allowed by its CSP", async () => {
  const [vercelConfig, marketingPage] = await Promise.all([
    readFile(projectFile("vercel.json"), "utf8").then(JSON.parse),
    readFile(projectFile("archive/marketing/index.html"), "utf8"),
  ]);

  const globalHeaders = vercelConfig.headers.find(({ source }) => source === "/(.*)");
  const csp = globalHeaders.headers.find(
    ({ key }) => key.toLowerCase() === "content-security-policy",
  ).value;
  const allowedScriptSources = new Set(
    csp
      .split(";")
      .map((directive) => directive.trim())
      .find((directive) => directive.startsWith("script-src "))
      .split(/\s+/)
      .slice(1),
  );
  const externalScriptOrigins = [
    ...marketingPage.matchAll(/<script\b[^>]*\bsrc=["'](https?:\/\/[^"']+)["']/gi),
  ].map(([, src]) => new URL(src).origin);
  const blockedOrigins = externalScriptOrigins.filter(
    (origin) => !allowedScriptSources.has(origin),
  );

  assert.deepEqual(blockedOrigins, []);
});

test("the CSP lets every page script reach the APIs it calls", async () => {
  const { readdir } = await import("node:fs/promises");
  const vercelConfig = JSON.parse(await readFile(projectFile("vercel.json"), "utf8"));
  const csp = vercelConfig.headers
    .find(({ source }) => source === "/(.*)")
    .headers.find(({ key }) => key.toLowerCase() === "content-security-policy").value;
  const connectSources = new Set(
    csp.split(";").map((d) => d.trim()).find((d) => d.startsWith("connect-src ")).split(/\s+/).slice(1),
  );

  const scripts = ["assets/app.js", "assets/meta-events.js"];
  for (const name of await readdir(projectFile("assets/pages"))) {
    if (name.endsWith(".js")) scripts.push(`assets/pages/${name}`);
  }
  const apiOrigins = new Set();
  for (const file of scripts) {
    const source = await readFile(projectFile(file), "utf8");
    for (const [, url] of source.matchAll(/['"`](https:\/\/[a-z0-9.-]+\.(?:railway\.app|kitt\.ai\.kr|vercel\.app))/gi)) {
      apiOrigins.add(new URL(url).origin);
    }
  }

  assert.ok(apiOrigins.size > 0, "expected at least one API origin (the contact form)");
  assert.deepEqual([...apiOrigins].filter((origin) => !connectSources.has(origin)), []);
});

test("browsers revalidate HTML so a deploy shows up on the next visit", async () => {
  const vercelConfig = JSON.parse(await readFile(projectFile("vercel.json"), "utf8"));
  const cacheOf = (source) =>
    vercelConfig.headers
      .find((h) => h.source === source)
      .headers.find(({ key }) => key.toLowerCase() === "cache-control").value;

  assert.match(cacheOf("/(.*)"), /max-age=0, must-revalidate/);
  // versioned assets (?v=…) stay cached for a year
  assert.match(cacheOf("/assets/(.*)"), /max-age=31536000, immutable/);
});
