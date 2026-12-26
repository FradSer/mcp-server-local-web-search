const { spawnSync } = require("node:child_process");
const assert = require("node:assert/strict");
const { chromium } = require("/app/node_modules/playwright-core");
const reqs = [
  {
    jsonrpc: "2.0",
    id: 1,
    method: "initialize",
    params: {
      protocolVersion: "2025-06-18",
      capabilities: {},
      clientInfo: { name: "offline-check", version: "1" },
    },
  },
  { jsonrpc: "2.0", method: "notifications/initialized" },
  { jsonrpc: "2.0", id: 2, method: "tools/list", params: {} },
];
async function verify() {
  assert(process.getuid() !== 0);
  const proc = spawnSync("node", ["/app/server.js"], {
    input: reqs.map((x) => JSON.stringify(x) + "\n").join(""),
    encoding: "utf8",
    timeout: 60000,
  });
  assert.equal(proc.status, 0, proc.stderr);
  const out = proc.stdout
    .trim()
    .split("\n")
    .map((s) => JSON.parse(s));
  const names = out.find((x) => x.id === 2).result.tools.map((x) => x.name);
  assert(names.includes("local_web_search"));
  console.log(
    "MCP ready",
    out.find((x) => x.id === 1).result.serverInfo.name,
    names,
  );
  const b = await chromium.launch({ headless: true });
  try {
    const page = await b.newPage();
    await page.setContent("<title>offline chromium</title>");
    assert.equal(await page.title(), "offline chromium");
    console.log(
      "UID",
      process.getuid(),
      "Chromium",
      b.version(),
      await page.title(),
      "OK",
    );
  } finally {
    await b.close();
  }
}
verify().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
