# Local MCP Mini-Agent

This is a fully functioning, locally hosted, private AI agent running on Ollama and Qwen! 

It demonstrates how to build an autonomous agent that uses the **Model Context Protocol (MCP)** to interact with local files and tools. 

## The Story: Built with Antigravity
This project was entirely conceptualized and built via a pair-programming session in **Antigravity** (Google DeepMind's agentic IDE environment). 

The goal was to build a "Mini Claude Code" clone that runs locally and doesn't require paid API keys. To achieve this, we:
1. Cloned the source code of the Anthropic Claude Code CLI (`https://github.com/AvinashAnad/claude-code`).
2. Built the `mcp-server` package located within that repository.
3. Created this custom Node.js/TypeScript script that connects to that exact MCP server via Stdio.
4. Hooked the script up to a local Ollama instance (`qwen3.6:35b-mlx`).
5. Implemented a custom `undici` global dispatcher to bypass Node's default 5-minute timeout, giving the local GPU enough time to crunch massive context windows during tool calls.

By building this MCP client, we effectively extended Antigravity's capabilities by allowing it (and the user) to spawn a sub-agent that has access to all 40 specialized tools from the Claude Code architecture.

## The Claude Code Tools
By connecting to the `claude-code-explorer` MCP server, this agent gained access to 40 highly specialized tools, including:
- **`BashTool`**: Executes shell commands with deep semantic validation, sandboxing, auto-backgrounding for long tasks, and sleep-blocking.
- **`AgentTool`**: Used to fork, run, and manage sub-agents.
- **`FileEditTool`**: Intelligent regex-based file replacement.
- **`LSPTool`**: For Language Server Protocol queries.
- **`GlobTool` & `GrepTool`**: For fast repository searching.
- ...and dozens of others including Web Fetching, Notebook editing, and Cron scheduling.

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
