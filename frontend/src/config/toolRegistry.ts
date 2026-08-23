export type ToolItem = {
  id: string;
  command: string;
  name: string;
  iconName: string;
  description: string;
  category: "ai" | "telemetry" | "memory" | "operations" | "manuals" | "governance";
  allowedRoles: string[];
};

export const GLOBAL_TOOL_REGISTRY: ToolItem[] = [
  {
    id: "gemini-ai",
    command: "@ai",
    name: "AI Assistant",
    iconName: "Sparkles",
    description: "Ask the AI Assistant to summarize or answer questions based on chat history.",
    category: "ai",
    allowedRoles: ["admin", "editor"],
  }
];

export function getAuthorizedTools(roleId: string): ToolItem[] {
  return GLOBAL_TOOL_REGISTRY.filter(
    (tool) => tool.allowedRoles.length === 0 || tool.allowedRoles.includes(roleId)
  );
}
