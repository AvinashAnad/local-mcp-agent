# Local MCP Mini-Agent

This is a fully functioning, locally hosted, private AI agent running on Ollama and Qwen! 

It demonstrates how to build an autonomous agent that uses the **Model Context Protocol (MCP)** to interact with local files and tools.

## Features:
1. It uses an **MCP Server** to connect to external tools (by default, it connects to the `claude-code` repository tools).
2. It uses a **ReAct loop** written in TypeScript to think and act autonomously.
3. It hooks up to **Ollama** and **Qwen3.6**, completely bypassing the need for paid API keys.
4. It streams its thought process and responses back to your terminal word-by-word.

## Setup

1. Install dependencies:
```bash
npm install
```

2. Make sure you have Ollama installed and running with a model (e.g. `gemma4:31b-mlx` or `qwen3.6:35b-mlx`):
```bash
ollama run qwen3.6:35b-mlx
```

3. Run the agent:
```bash
npx tsx src/index.ts "Your query here"
```

## How to use it on ANY repository
Right now, the mini-agent is hardcoded to connect to the `claude-code-explorer` MCP server in `src/index.ts`. 

If you want to use it to explore **any normal repository** on your computer, you can swap the MCP server in `src/index.ts` to the official filesystem server:

**Change this:**
```typescript
  const transport = new StdioClientTransport({
    command: "/opt/homebrew/bin/node",
    args: ["/path/to/claude-code/mcp-server/dist/src/index.js"],
  });
```

**To this:**
```typescript
  const targetRepo = "/Users/avi/Documents/your-other-project"; 

  const transport = new StdioClientTransport({
    command: "npx",
    args: ["-y", "@modelcontextprotocol/server-filesystem", targetRepo],
  });
```

By making that one change, your local agent will have access to `read_file`, `list_directory`, and `search_files` for whatever folder you point it at!
