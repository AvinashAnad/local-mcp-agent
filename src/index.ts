import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { default as ollama } from "ollama";
import { setGlobalDispatcher, Agent } from "undici";

// Increase Node.js fetch timeout to 30 minutes to allow local models to process massive inputs
setGlobalDispatcher(new Agent({
  headersTimeout: 30 * 60 * 1000,
  bodyTimeout: 30 * 60 * 1000,
  connectTimeout: 30 * 60 * 1000
}));

async function main() {
  const query = process.argv.slice(2).join(" ");
  if (!query) {
    console.error("Usage: npx tsx src/index.ts <your query>");
    process.exit(1);
  }

  console.log(`Starting local agent for query: "${query}"`);

  console.log("Connecting to MCP Server...");
  const transport = new StdioClientTransport({
    command: "/opt/homebrew/bin/node",
    args: ["/Users/avi/.gemini/antigravity/scratch/claude-code/mcp-server/dist/src/index.js"],
    env: {
      ...process.env,
      CLAUDE_CODE_SRC_ROOT: "/Users/avi/.gemini/antigravity/scratch/claude-code/src",
    },
  });

  const client = new Client(
    { name: "mini-agent", version: "1.0.0" },
    { capabilities: { tools: {} } }
  );

  await client.connect(transport);
  console.log("Connected to MCP Server!");

  const toolsResponse = await client.listTools();
  
  // Convert MCP tools to Ollama tool format
  const ollamaTools = toolsResponse.tools.map((t) => ({
    type: "function",
    function: {
      name: t.name,
      description: t.description || "",
      parameters: t.inputSchema,
    }
  }));

  console.log(`Discovered ${ollamaTools.length} tools. Booting up qwen3.6:35b-mlx...`);

  let messages: any[] = [{ role: "user", content: query }];

  while (true) {
    process.stdout.write("Thinking... ");
    
    const responseStream = await ollama.chat({
      model: "qwen3.6:35b-mlx",
      messages,
      tools: ollamaTools as any,
      stream: true,
    });

    let fullContent = "";
    let toolCalls: any[] = [];
    let isAssistantPrefixPrinted = false;

    for await (const chunk of responseStream) {
      if (chunk.message.content) {
        if (!isAssistantPrefixPrinted) {
          process.stdout.write("\nAssistant: ");
          isAssistantPrefixPrinted = true;
        }
        process.stdout.write(chunk.message.content);
        fullContent += chunk.message.content;
      }
      
      if (chunk.message.tool_calls) {
        for (const tc of chunk.message.tool_calls) {
          toolCalls.push(tc);
        }
      }
    }
    
    if (isAssistantPrefixPrinted) {
        process.stdout.write("\n");
    } else {
        process.stdout.write("\n");
    }

    messages.push({
      role: "assistant",
      content: fullContent,
      tool_calls: toolCalls.length > 0 ? toolCalls : undefined
    });

    if (toolCalls.length === 0) {
      break;
    }

    for (const toolCall of toolCalls) {
      console.log(`Executing tool: ${toolCall.function.name}`);
      try {
        const result = await client.callTool({
          name: toolCall.function.name,
          arguments: toolCall.function.arguments as any,
        });

        const textContent = result.content
          .filter((c) => c.type === "text")
          .map((c: any) => c.text)
          .join("\n");

        messages.push({
          role: "tool",
          name: toolCall.function.name,
          content: textContent,
        });
      } catch (err: any) {
        console.error(`Tool execution failed: ${err.message}`);
        messages.push({
          role: "tool",
          name: toolCall.function.name,
          content: `Error executing tool: ${err.message}`,
        });
      }
    }
  }

  console.log("\nDone!");
  process.exit(0);
}

main().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
