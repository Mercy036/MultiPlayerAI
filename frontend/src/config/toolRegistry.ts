/**
 * TrustMeBro — Tool Registry with AI Agent Definitions
 */

export type ToolItem = {
  id: string;
  command: string;
  name: string;
  iconName: string;
  description: string;
  category: "ai" | "telemetry" | "memory" | "operations" | "manuals" | "governance";
  allowedRoles: string[];
  mockOutput?: () => {
    header: string;
    badge: string;
    details: Record<string, string>;
    summary: string;
  };
};

export const GLOBAL_TOOL_REGISTRY: ToolItem[] = [
  {
    id: "gemini-ai",
    command: "@ai",
    name: "Google Gemini Multi-Agent",
    iconName: "Sparkles",
    description: "Ask Google Gemini AI to analyze the incident, synthesize solutions, and coordinate team actions.",
    category: "ai",
    allowedRoles: [],
    mockOutput: () => ({
      header: "GOOGLE GEMINI MULTI-AGENT SYNTHESIS",
      badge: "AI REASONING",
      details: {
        "Status": "Analyzing active incident context across all operational departments",
        "Recommended Action": "Isolate Coach C-5 FIBA cock per CAMTECH 4.2",
        "Clearance Speed": "60 km/h restricted clearance to Tundla Platform 2"
      },
      summary: "Multi-agent consensus generated from Control Room, TXR Maintenance, and Loco Pilot shared data."
    })
  },
  {
    id: "train-status",
    command: "@train-status",
    name: "Kavach SIL-4 Telemetry",
    iconName: "Activity",
    description: "Query real-time speed, brake pipe pressure, Kavach BIU status, and signal aspect.",
    category: "telemetry",
    allowedRoles: [],
    mockOutput: () => ({
      header: "KAVACH SIL-4 TELEMETRY STREAM",
      badge: "LIVE FEED",
      details: {
        "Train ID": "12004 (Agra-Prayagraj Express)",
        "Location": "KM-142.5 Sector B (Tundla - Firozabad)",
        "Speed": "0.0 km/h (Emergency Halt Actuated)",
        "Brake Pipe": "2.8 kg/cm² (Deflated - Target: 5.0 kg/cm²)",
        "Aspect": "RED (Restricted Block Interlock)",
        "BIU State": "Brake Interface Unit Tripped (SIL-4 Certified)"
      },
      summary: "Kavach SIL-4 telemetry confirms emergency brake actuation triggered by secondary air suspension pressure drop on Coach C-5."
    })
  },
  {
    id: "shared-memory",
    command: "@shared-memory",
    name: "Shared AI Memory",
    iconName: "Database",
    description: "Inspect cross-department synchronized memory fragments and provenance vectors.",
    category: "memory",
    allowedRoles: [],
    mockOutput: () => ({
      header: "DUAL-TIER SHARED AI MEMORY",
      badge: "SYNCHRONIZED",
      details: {
        "Incident ID": "INC-9924-A (Sector B)",
        "Active Fragments": "4 Synchronized Fragments",
        "Provenance": "U(m)=cw_001, A(m)=maintenance_agent, R(m)=query_lhb_manual",
        "Consensus State": "Coach C-5 isolated. 60 km/h restricted transit cleared to Tundla Platform 2"
      },
      summary: "Unified operational state vector synchronized across Control Room, C&W Maintenance, Station Master, and Loco Pilot."
    })
  },
  {
    id: "incident-analysis",
    command: "@incident-analysis",
    name: "Root Cause Synthesis",
    iconName: "GitPullRequest",
    description: "Run multi-agent synthesis for cascading delays and interlocking recommendations.",
    category: "operations",
    allowedRoles: [],
    mockOutput: () => ({
      header: "MULTI-AGENT ROOT CAUSE SYNTHESIS",
      badge: "ANALYSIS",
      details: {
        "Root Cause": "Secondary air spring bellows rupture on Coach C-5",
        "Delay Exposure": "+24 mins cascading to Trailing Rajdhani 12424",
        "Action Window": "10-minute isolation required to avoid section gridlock",
        "Clearance Protocol": "Speed-restricted transit authorized up to Tundla TXR depot"
      },
      summary: "Strategic coordinator recommends holding trailing Rajdhani at Tundla outer signal while FIBA isolation is executed."
    })
  },
  {
    id: "lhb-manual",
    command: "@lhb-manual",
    name: "CAMTECH Maintenance Manual",
    iconName: "FileText",
    description: "Query CAMTECH / RDSO standard operating procedures for pneumatic FIBA isolation.",
    category: "manuals",
    allowedRoles: [],
    mockOutput: () => ({
      header: "CAMTECH PROTOCOL MANUAL (CH. 4.2)",
      badge: "FIBA PROTOCOL",
      details: {
        "Target Equipment": "Coach C-5 FIBA Isolating Cock",
        "Step 1": "Locate isolating cock handle under Coach C-5 bogie side-frame",
        "Step 2": "Rotate handle 90° clockwise to horizontal isolated position",
        "Step 3": "Press red indicator reset button until flush",
        "Step 4": "Recharge BP to 5.0 kg/cm² and verify continuity"
      },
      summary: "Isolating cock bypasses deflated air spring to permit restricted 60 km/h transit safely."
    })
  },
  {
    id: "coa-status",
    command: "@coa-status",
    name: "Control Office (COA) Status",
    iconName: "Sliders",
    description: "Access Control Office Application track charting, loop lines, and block occupancy.",
    category: "operations",
    allowedRoles: [],
    mockOutput: () => ({
      header: "CONTROL OFFICE APPLICATION (COA)",
      badge: "SECTION CHART",
      details: {
        "Block Section": "Tundla Jn (TDL) - Firozabad (FZD) UP Main",
        "Occupancy": "Train 12004 Stationary at KM-142.5",
        "Trailing Rake 1": "Train 12424 Dibrugarh Rajdhani (+18m held at Signal 14)",
        "Trailing Rake 2": "Train 12582 BSBS SF Express (+8m held at TDL Outer)",
        "Loop Reception": "Tundla Jn Platform 2 & Loop Line 4 clear"
      },
      summary: "COA section controller charting confirms priority reception path ready on Platform 2 at Tundla Junction."
    })
  },
  {
    id: "access-graph",
    command: "@access-graph",
    name: "RBAC Access Graph (G_UA)",
    iconName: "ShieldCheck",
    description: "Verify dynamic access control mapping from User identities to Agents and Tools.",
    category: "governance",
    allowedRoles: [],
    mockOutput: () => ({
      header: "BIPARTITE ACCESS GRAPH (G_UA / G_AR)",
      badge: "RBAC ENFORCED",
      details: {
        "Caller Clearance": "Active Operational Token Verified",
        "Active Grants G_UA": "control_agent, decision_agent",
        "Accessible Tools G_AR": "get_coa_status, get_cms_crew_info, get_rtis_tracking",
        "Audit Signature": "HMAC-SHA256 Provenance Verified"
      },
      summary: "Cryptographic audit trail active. All tool queries signed and logged to immutable provenance store."
    })
  }
];

export function getAuthorizedTools(roleId: string): ToolItem[] {
  return GLOBAL_TOOL_REGISTRY.filter(
    (tool) => tool.allowedRoles.length === 0 || tool.allowedRoles.includes(roleId)
  );
}
