# agent-brief-mcp

An MCP server that makes an AI coding agent (Claude Code, Cursor, Codex, Gemini CLI, a local model) write and check a **six-line project brief** before it starts work. No dependencies, one file, Node 18+.

Vague requests make agents guess, and they guess big. A brief with six parts keeps version one small and makes the agent's report easy to check:

1. **For**: who will use it, in one sentence
2. **Job**: the one thing version one must do end to end
3. **Done when**: two to five checks you can do yourself
4. **Out of scope**: what to leave for later
5. **Stack**: limits on the tech
6. **Report**: how the agent should tell you what changed

## Tools

| Tool | What it does |
|---|---|
| `check_brief` | Checks brief text, or the `BRIEF.md` / `AGENT-BRIEF.md` in a folder. Returns the problems to fix, or `ready`. |
| `write_brief` | Writes `BRIEF.md` to a project folder. Refuses an incomplete brief. |
| `brief_template` | Returns the empty six-line template. |

## Install

Claude Code:

```sh
claude mcp add agent-brief -- npx -y github:attila-albert/agent-brief-mcp
```

Cursor, Claude Desktop, Windsurf and other clients (`mcp.json`):

```json
{
  "mcpServers": {
    "agent-brief": { "command": "npx", "args": ["-y", "github:attila-albert/agent-brief-mcp"] }
  }
}
```

Then tell the agent: "Before you start, write the brief with write_brief and check it."

## Example

```
check_brief({ "text": "- **For**: a yoga teacher\n- **Job**: students book a class\n..." })
→ Fix before starting:
  - Missing "Done when:" (two to five checks a person can do themselves)
```

## About

Made by the Ninja Builder Team at [Ninja Builder](https://ninjabuilder.app), a desktop app for building software with AI coding agents: chat, files and a live preview in one window, for Mac, Windows and Linux. The same brief helper also exists for Go, PHP and TypeScript in [agent-brief](https://github.com/attila-albert/agent-brief).

License: MIT
