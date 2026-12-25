// Eight tools hang over the street, one jump high. Each is a real entry from content.js.
import { projects } from "../content.js";

export const TOOLS = [
  { tool: "Python", x: 140 },
  { tool: "BERTopic", x: 284 },
  { tool: "Azure Video Indexer", x: 418 },
  { tool: "Claude", x: 612 },
  { tool: "LSTM", x: 850 },
  { tool: "Amazon Bedrock", x: 1012 },
  { tool: "Copilot Studio", x: 1158 },
  { tool: "RAG", x: 1330 },
];
export const casesWith = (tool) => projects.filter((p) => p.tech.includes(tool)).map((p) => p.id);
