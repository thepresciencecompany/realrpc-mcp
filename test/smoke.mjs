import { spawn } from "node:child_process";
import assert from "node:assert/strict";

const url = process.env.REALRPC_MCP_URL || "https://realrpc.com/mcp";
const child = spawn(process.execPath, ["bin/realrpc-mcp.js"], {
  env: { ...process.env, REALRPC_MCP_URL: url, REALRPC_AGENT_NAME: "realrpc-mcp-smoke" },
  stdio: ["pipe", "pipe", "pipe"],
});

const requests = [
  {
    jsonrpc: "2.0",
    id: 1,
    method: "initialize",
    params: {
      protocolVersion: "2025-03-26",
      capabilities: {},
      clientInfo: { name: "realrpc-mcp-smoke", version: "0.1.0" },
    },
  },
  { jsonrpc: "2.0", id: 2, method: "tools/list", params: {} },
  {
    jsonrpc: "2.0",
    id: 3,
    method: "tools/call",
    params: { name: "list_physical_capabilities", arguments: {} },
  },
];

let out = "";
let err = "";
child.stdout.on("data", (d) => (out += d.toString()));
child.stderr.on("data", (d) => (err += d.toString()));

for (const req of requests) {
  child.stdin.write(JSON.stringify(req) + "\n");
}
child.stdin.end();

const code = await new Promise((resolve) => child.on("close", resolve));
assert.equal(code, 0, `Process exited with ${code}. stderr=${err}`);

const lines = out
  .trim()
  .split(/\r?\n/)
  .filter(Boolean)
  .map((l) => JSON.parse(l));

assert.equal(lines.length, 3, `Expected 3 JSON-RPC responses, got ${lines.length}`);
const byId = Object.fromEntries(lines.map((m) => [m.id, m]));
assert.equal(byId[1].result.serverInfo.name, "realrpc-api");
assert.equal(byId[2].result.tools.length, 3);
assert.ok(byId[3].result.content[0].text.includes("site_inspection"));
console.log("realrpc-mcp stdio smoke test passed against", url);
