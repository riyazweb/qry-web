function splitPromptAndContent(combined: string): {
  instruction: string;
  content: string;
} {
  const colonIdx = combined.indexOf(": ");
  if (colonIdx > 0 && colonIdx < 160) {
    return {
      instruction: combined.slice(0, colonIdx).trim(),
      content: combined.slice(colonIdx + 2).trim(),
    };
  }
  return { instruction: "", content: combined.trim() };
}

function buildLocalMarkdownResponse(combinedPrompt: string): string {
  const { instruction, content } = splitPromptAndContent(combinedPrompt);
  const lower = instruction.toLowerCase();
  const source = content || combinedPrompt;
  const lines = source
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  const words = source.trim().split(/\s+/).filter(Boolean);
  const urls = source.match(/https?:\/\/[^\s]+/g) || [];
  const emails =
    source.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g) || [];

  if (lower.includes("json")) {
    return [
      "### Structured JSON Output",
      "",
      "```json",
      JSON.stringify(
        {
          wordCount: words.length,
          lineCount: lines.length,
          urls,
          emails,
          lines,
        },
        null,
        2
      ),
      "```",
    ].join("\n");
  }

  if (lower.includes("bullet") || lower.includes("list") || lower.includes("point")) {
    const bullets =
      lines.length > 1
        ? lines.map((l) => `- ${l}`)
        : source
            .split(/(?<=[.!?])\s+/)
            .filter(Boolean)
            .map((s) => `- ${s.trim()}`);
    return ["### Key Points", "", ...bullets].join("\n");
  }

  if (lower.includes("url") || lower.includes("link")) {
    if (urls.length === 0) {
      return "### Extracted Links\n\nNo URLs were found in the selected clipboard text.";
    }
    return [
      "### Extracted Links",
      "",
      ...urls.map((u, idx) => `${idx + 1}. [${u}](${u})`),
    ].join("\n");
  }

  if (lower.includes("code") || lower.includes("format")) {
    return ["### Formatted Snippet", "", "```", source, "```"].join("\n");
  }

  if (lower.includes("short") || lower.includes("summar")) {
    const sentences = source.split(/(?<=[.!?])\s+/).filter(Boolean);
    const summary =
      sentences.length > 2
        ? `${sentences.slice(0, 2).join(" ")}`
        : source.slice(0, 220) + (source.length > 220 ? "..." : "");
    return [
      "### Quick Summary",
      "",
      summary,
      "",
      `- **Words:** ${words.length}`,
      `- **Characters:** ${source.length}`,
      urls.length ? `- **Links found:** ${urls.length}` : "",
    ]
      .filter(Boolean)
      .join("\n");
  }

  const previewLines = lines.slice(0, 6).map((l) => `> ${l}`);
  return [
    "### Clipboard Analysis",
    "",
    instruction ? `**Instruction:** ${instruction}\n` : "",
    ...previewLines,
    "",
    "#### Details",
    `- **Words:** ${words.length}`,
    `- **Lines:** ${lines.length}`,
    urls.length ? `- **Detected URLs:** ${urls.map((u) => `[${u}](${u})`).join(", ")}` : "",
    emails.length ? `- **Detected Emails:** ${emails.join(", ")}` : "",
  ]
    .filter((line) => line !== "")
    .join("\n");
}

export async function generateSmartText(prompt: string): Promise<string> {
  const trimmed = prompt.trim();
  if (!trimmed) {
    return "No prompt provided.";
  }

  return buildLocalMarkdownResponse(trimmed);
}
