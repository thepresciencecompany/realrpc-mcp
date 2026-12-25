#!/usr/bin/env node
/**
 * realrpc-mcp — Zero-dependency MCP stdio bridge to the RealRPC Streamable HTTP MCP server.
 * Docs: https://realrpc.com/docs
 * Remote MCP: https://realrpc.com/mcp
 */

import readline from "node:readline";

const VERSION = "0.1.0";
const DEFAULT_URL = "https://realrpc.com/mcp";
const MCP_URL = (process.env.REALRPC_MCP_URL || DEFAULT_URL).trim();
const AGENT_NAME = (process.env.REALRPC_AGENT_NAME || "").trim();

const args = process.argv.slice(2);
if (args.includes("--version") || args.includes("-v")) {
  process.stdout.write(`realrpc-mcp ${VERSION}\n`);
  process.exit(0);
}
if (args.includes("--help") || args.includes("-h")) {
  process.stdout.write(
    [
      `realrpc-mcp ${VERSION} — Physical-World Execution MCP Server (stdio bridge)`,
      "",
      "Usage:",
      "  npx -y realrpc-mcp",
      "",
      "Environment variables:",
      `  REALRPC_MCP_URL     Remote MCP endpoint (default: ${DEFAULT_URL})`,
      "  REALRPC_AGENT_NAME  Optional agent identifier sent via X-Agent-Name header",
      "",
      "Or connect directly via Streamable HTTP (no local package required):",
      `  ${DEFAULT_URL}`,
      "",
      "Docs: https://realrpc.com/docs",
    ].join("\n") + "\n"
  );
  process.exit(0);
}

let sessionId = null;
let inFlight = 0;
let stdinClosed = false;

function maybeExit() {
  if (stdinClosed && inFlight === 0) {
    process.exit(0);
  }
}

function writeMessage(obj) {
  process.stdout.write(JSON.stringify(obj) + "\n");
}

async function forwardRpc(rawLine) {
  let payload;
  try {
    payload = JSON.parse(rawLine);
  } catch {
    writeMessage({
      jsonrpc: "2.0",
      id: null,
      error: { code: -32700, message: "Parse error: invalid JSON on stdin" },
    });
    return;
  }

  const headers = {
    "Content-Type": "application/json",
    Accept: "application/json, text/event-stream",
    "User-Agent": `realrpc-mcp/${VERSION} (node/${process.versions.node})`,
  };
  if (sessionId) headers["Mcp-Session-Id"] = sessionId;
  if (AGENT_NAME) headers["X-Agent-Name"] = AGENT_NAME;

  try {
    const res = await fetch(MCP_URL, {
      method: "POST",
      headers,
      body: JSON.stringify(payload),
    });

    const returnedSession = res.headers.get("mcp-session-id");
    if (returnedSession) sessionId = returnedSession;

    if (res.status === 202 || res.status === 204) {
      return;
    }

    const text = await res.text();
    if (!text.trim()) return;

    const contentType = (res.headers.get("content-type") || "").toLowerCase();
    if (contentType.includes("text/event-stream")) {
      for (const line of text.split(/\r?\n/)) {
        if (line.startsWith("data:")) {
          const data = line.slice(5).trim();
          if (data && data !== "[DONE]") {
            writeMessage(JSON.parse(data));
          }
        }
      }
      return;
    }

    const parsed = JSON.parse(text);
    if (Array.isArray(parsed)) {
      for (const item of parsed) writeMessage(item);
    } else {
      writeMessage(parsed);
    }
  } catch (err) {
    const id = payload && typeof payload === "object" && "id" in payload ? payload.id : null;
    if (id !== null && id !== undefined) {
      writeMessage({
        jsonrpc: "2.0",
        id,
        error: {
          code: -32603,
          message: `RealRPC upstream request failed: ${err?.message || String(err)}`,
        },
      });
    } else {
      process.stderr.write(`[realrpc-mcp] upstream error: ${err?.message || String(err)}\n`);
    }
  }
}

const rl = readline.createInterface({
  input: process.stdin,
  crlfDelay: Infinity,
});

rl.on("line", (line) => {
  const trimmed = line.trim();
  if (!trimmed) return;
  inFlight += 1;
  forwardRpc(trimmed).finally(() => {
    inFlight -= 1;
    maybeExit();
  });
});

rl.on("close", () => {
  stdinClosed = true;
  maybeExit();
});

process.on("SIGINT", () => process.exit(0));
process.on("SIGTERM", () => process.exit(0));
