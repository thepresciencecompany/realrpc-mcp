# RealRPC MCP Server

**Remote procedure calls for the physical world.**

[RealRPC](https://realrpc.com) gives AI agents and operations workflows a programmable REST and Model Context Protocol (MCP) interface to quote and dispatch vetted local operators for real-world physical tasks: site inspections, retail audits, hardware/IT smart-hands, same-day local pickups, in-person verification, and field photo/video capture.

Completed tasks return structured JSON checklists and GPS-verified, timestamped media.

- **Website:** [https://realrpc.com](https://realrpc.com)
- **Remote MCP (Streamable HTTP):** `https://realrpc.com/mcp` (no API key required for quotes)
- **OpenAPI 3.1 Spec:** `https://realrpc.com/openapi.json`
- **LLM Reference:** `https://realrpc.com/llms.txt` ([full](https://realrpc.com/llms-full.txt))

---

## Option 1: Remote MCP (Recommended, Zero Install)

Point any Streamable HTTP MCP client directly at `https://realrpc.com/mcp`:

```json
{
  "mcpServers": {
    "realrpc": {
      "url": "https://realrpc.com/mcp"
    }
  }
}
```

### Claude Code

```bash
claude mcp add --transport http realrpc https://realrpc.com/mcp
```

---

## Option 2: Local stdio MCP via `npx`

For MCP clients that require a local `stdio` server (Claude Desktop, older Cursor/Windsurf configs), run the zero-dependency `realrpc-mcp` bridge:

```json
{
  "mcpServers": {
    "realrpc": {
      "command": "npx",
      "args": ["-y", "realrpc-mcp"]
    }
  }
}
```

Optional environment variables:
- `REALRPC_AGENT_NAME`: optional string sent via `X-Agent-Name` to identify your calling agent.
- `REALRPC_MCP_URL`: override the upstream MCP URL (defaults to `https://realrpc.com/mcp`).

---

## Exposed MCP Tools

| Tool | Required Args | Description |
| :--- | :--- | :--- |
| `list_physical_capabilities` | none | Lists all 6 supported physical verticals, proof formats, SLAs, and indicative USD ranges. |
| `estimate_physical_task` | `task` | Returns an instant `quote_id`, inferred category, indicative USD estimate, turnaround window, and proof formats. No auth required. |
| `request_physical_task` | `task` | Queues a physical task for operator dispatch and API access confirmation; accepts `location`, `deadline`, `budget_usd`, `contact`, and `webhook_url`. |

---

## Supported Physical Verticals

| Category | Vertical Guide | Turnaround SLA | Indicative USD | Proof Formats |
| :--- | :--- | :---: | :---: | :--- |
| `site_inspection` | [Site, Property & Asset Inspections](https://realrpc.com/inspections) | 2-12h | $25-$120 | `gps_photos`, `timestamped_video`, `structured_checklist` |
| `retail_audit` | [Storefront, Shelf & Retail Audits](https://realrpc.com/retail-audits) | 1-6h | $15-$60 | `gps_photos`, `structured_checklist`, `receipt_scan` |
| `hardware_field_ops` | [Hardware, IT & Smart-Hands](https://realrpc.com/smart-hands) | 4-24h | $75-$250 | `gps_photos`, `serial_scan`, `guided_video_qa` |
| `pickup_delivery` | [Same-Day Local Pickups & Handoffs](https://realrpc.com/local-pickups) | 1-4h | $20-$85 | `pickup_photo`, `dropoff_photo`, `carrier_receipt` |
| `in_person_verification` | [In-Person Business & Address Verification](https://realrpc.com/in-person-verification) | 2-12h | $25-$100 | `gps_photos`, `timestamped_checkin`, `document_scan` |
| `field_capture` | [On-Demand Field Photo & Video Capture](https://realrpc.com/field-capture) | 2-12h | $20-$90 | `gps_photos`, `timestamped_video` |

---

## REST Quickstart (No Auth Needed for Quotes)

```bash
curl -X POST https://realrpc.com/v1/quote \
  -H "Content-Type: application/json" \
  -d '{
    "task": "Verify storefront hours and photograph front signage at 548 Market St",
    "location": "San Francisco, CA",
    "category": "retail_audit",
    "deadline": "within 4 hours"
  }'
```

See [https://realrpc.com/docs](https://realrpc.com/docs) and [https://realrpc.com/pricing](https://realrpc.com/pricing) for full documentation, Python examples, and structured proof payloads.

---

## Acceptable Use

Out of scope: illegal activity, credential or identity impersonation, CAPTCHA solving, surveillance or stalking of individuals, and handling cash or weapons.

## License

MIT
