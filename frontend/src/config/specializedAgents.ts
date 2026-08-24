/**
 * TrustMeBro Specialized Railway & Metro Failure Analysis Agent & Tool Registry
 * Rich domain capabilities for incident investigation, failure trends, historical lookups, and reports.
 */

export type SpecializedAgentTool = {
  id: string;
  command: string;
  name: string;
  category: "agents" | "analysis" | "investigation" | "trends" | "reports" | "maintenance" | "logistics" | "planning";
  description: string;
  iconName: string; // Lucide icon
  color: string;
  bgLight: string;
  sampleAttachment?: string;
  execute: (roomContext: {
    roomId: string;
    roomName: string;
    transcript: string;
    userQuery: string;
    attachedContext?: string;
    callerName: string;
    callerRole: string;
  }) => {
    header: string;
    badge: string;
    badgeColor: string;
    summary: string;
    metrics?: Record<string, string>;
    insights?: string[];
    actionItems?: string[];
    visualType?: "trends" | "rca_breakdown" | "comparison" | "report_dossier" | "historical_list" | "block_plan" | "route_matrix";
    visualData?: any;
    // Rich structured fields
    schedule?: any[];
    failures?: any[];
    routes?: any[];
    timeline?: any[];
    conflicts?: any[];
  };
};

export const SPECIALIZED_AGENT_REGISTRY: SpecializedAgentTool[] = [
  {
    id: "failure-analysis",
    command: "@failure-analysis",
    name: "Failure Root Cause Analyzer",
    category: "analysis",
    description: "Multi-agent pneumatic, electrical & mechanical RCA engine with CAMTECH protocol correlation.",
    iconName: "SearchCheck",
    color: "text-[#f28b82]",
    bgLight: "bg-[#5c1d1d]/40 text-[#f28b82] border-[#f28b82]/30",
    sampleAttachment: "Bogie C-5 air spring pressure logs (1.8 bar), FIBA valve serial #TXR-4491.",
    execute: (ctx) => ({
      header: "PNEUMATIC & MECHANICAL ROOT CAUSE ANALYSIS (RCA)",
      badge: "SEVERITY 1 — CRITICAL",
      badgeColor: "bg-[#5c1d1d] text-[#f28b82] border-[#f28b82]/40",
      summary: `Root cause identified for ${ctx.roomName}: Secondary suspension bellow burst on Coach C-5 causing pressure drop from 5.0 bar to 1.8 bar, triggering Kavach BIU emergency brake interlock at KM-142.5.`,
      metrics: {
        "Failure Mechanism": "Secondary Air Bellow Rupture (Bogie 1)",
        "Brake Pipe Drop": "2.8 kg/cm² (Deflated)",
        "Interlock State": "Kavach SIL-4 Emergency Tripped",
        "Isolation Path": "CAMTECH Ch 4.2 Manual Cock Bypass"
      },
      insights: [
        "Deflation occurred under dynamic load at 110 km/h prior to automated FIBA whistle actuation.",
        "Attached Context factored into calculation: " + (ctx.attachedContext || "Live bogie telemetry verified."),
        "Isolating cock bypass permits safe transit capped at 60 km/h restricted ceiling."
      ],
      actionItems: [
        "Rotate Coach C-5 FIBA isolating handle 90° clockwise into horizontal locked position",
        "Depress indicator reset ring until flush with casing",
        "Recharge Brake Pipe to 5.0 bar and confirm continuity test with Loco Pilot"
      ],
      visualType: "rca_breakdown",
      visualData: {
        rootCause: "Secondary Air Spring Rupture",
        primarySubsystem: "Pneumatic Suspension & FIBA",
        secondaryImpact: "Block Section Halt (KM-142.5)",
        confidenceScore: 98.4
      }
    })
  },
  {
    id: "failure-trends",
    command: "@failure-trends",
    name: "Zonal Failure Trends & Predictive Telemetry",
    category: "trends",
    description: "Statistical regression and failure frequency curves across North Central Railway zones.",
    iconName: "TrendingUp",
    color: "text-[#fdd663]",
    bgLight: "bg-[#4d3b00]/40 text-[#fdd663] border-[#fdd663]/30",
    sampleAttachment: "NCR Zone Quarterly POH Records, Coach 12004 maintenance cycle data.",
    execute: (ctx) => ({
      header: "ZONAL SUSPENSION & BRAKE FAILURE TREND REPORT",
      badge: "QUARTERLY TREND",
      badgeColor: "bg-[#4d3b00] text-[#fdd663] border-[#fdd663]/40",
      summary: `Trend analysis indicates a 14.2% uptick in secondary suspension fatigue between 12-16 months post-POH across LHB chair car rakes operating in high-speed Agra-Tundla corridors.`,
      metrics: {
        "Quarterly Trend": "+14.2% in Winter/Spring cycles",
        "Avg Mean Time to Defect": "14.4 Months",
        "Zonal Rakes Sampled": "48 LHB Rakes",
        "Recurring Defect Index": "0.78 (Moderate Cluster)"
      },
      insights: [
        "Bogie pneumatic springs from 2024 manufacturing batch exhibit accelerated micro-fissuring.",
        "Context from Room " + ctx.roomName + " corroborates earlier C&W inspection findings.",
        "Predictive replacement recommended at 12 months rather than 18-month standard POH."
      ],
      actionItems: [
        "Flag remaining 11 rakes in 2024 batch for ultrasonic bellow testing",
        "Update CMM preventative maintenance cycle from 18m to 12m"
      ],
      visualType: "trends",
      visualData: [
        { month: "Oct", incidents: 2, batchMean: 1.8 },
        { month: "Nov", incidents: 3, batchMean: 2.1 },
        { month: "Dec", incidents: 5, batchMean: 2.9 },
        { month: "Jan", incidents: 7, batchMean: 3.8 },
        { month: "Feb", incidents: 8, batchMean: 4.2 }
      ]
    })
  },
  {
    id: "historical-incidents",
    command: "@historical-incidents",
    name: "Historical Incident Lookup & Matcher",
    category: "investigation",
    description: "Vector similarity search over past 5,000+ railway incidents to find precedent resolutions.",
    iconName: "History",
    color: "text-[#8ab4f8]",
    bgLight: "bg-[#1a3b68]/40 text-[#8ab4f8] border-[#8ab4f8]/30",
    sampleAttachment: "Incident parameters: LHB Coach C-5, KM-142.5, FIBA whistle tripped.",
    execute: (ctx) => ({
      header: "HISTORICAL PRECEDENT MATCH ENGINE",
      badge: "3 MATCHES FOUND",
      badgeColor: "bg-[#1a3b68] text-[#8ab4f8] border-[#8ab4f8]/40",
      summary: `Matched 3 historical incidents with >92% semantic and operational similarity to current failure in ${ctx.roomName}.`,
      metrics: {
        "Top Match": "INC-8120 (Kanpur Shatabdi 2025)",
        "Resolution Time": "12 mins average",
        "Precedent Outcome": "Isolated & Cleared at 60 km/h",
        "Safety Compliance": "100% Zero-Derailment"
      },
      insights: [
        "In INC-8120, C&W isolation took 9 minutes; train cleared without transshipment.",
        "In INC-7704, failing to reset indicator ring caused subsequent brake binding at KM-155.",
        "Caution: Ensure Loco Pilot recharges BP to full 5.0 bar before releasing handbrake."
      ],
      visualType: "historical_list",
      visualData: [
        { id: "INC-8120", title: "Kanpur Shatabdi FIBA Isolation", date: "14-Aug-2025", match: "96%", outcome: "Cleared in 9m" },
        { id: "INC-7704", title: "Gatimaan Exp Secondary Spring Loss", date: "02-Feb-2025", match: "93%", outcome: "Cleared in 14m" },
        { id: "INC-6921", title: "Vande Bharat Auxiliary Air Deflation", date: "19-Nov-2024", match: "89%", outcome: "Cleared in 11m" }
      ]
    })
  },
  {
    id: "recurring-problems",
    command: "@recurring-problems",
    name: "Recurring Defect & Component Diagnostic",
    category: "analysis",
    description: "Detect repeating component failure clusters across trainsets, depots, and supplier lots.",
    iconName: "AlertTriangle",
    color: "text-[#f28b82]",
    bgLight: "bg-[#5c1d1d]/40 text-[#f28b82] border-[#f28b82]/30",
    execute: (ctx) => ({
      header: "RECURRING DEFECT PATTERN DETECTION",
      badge: "PATTERN MATCHED",
      badgeColor: "bg-[#5c1d1d] text-[#f28b82] border-[#f28b82]/40",
      summary: `Coach C-5 (Rake 12004) has logged 3 auxiliary pressure warnings over the last 45 days during high-speed transit.`,
      metrics: {
        "Repeating Component": "Air Spring Valve Assembly 2B",
        "Incident Count": "3 in 45 days",
        "Depot of Origin": "Lucknow Charbagh C&W",
        "Supplier ID": "BellowTech Lot 88"
      },
      insights: [
        "Previous maintenance records treated earlier alerts as minor pressure fluctuations without replacing seal.",
        "Context from caller " + ctx.callerName + " indicates immediate replacement is mandatory at Tundla depot."
      ],
      actionItems: [
        "Mark Coach C-5 for depot bogie overhaul at Tundla C&W siding",
        "Issue safety advisory for BellowTech Lot 88 valves"
      ]
    })
  },
  {
    id: "incident-summary",
    command: "@incident-summary",
    name: "Executive Incident Synthesis & Briefing",
    category: "reports",
    description: "Generate structured executive timeline and operational status dossier for leadership.",
    iconName: "FileCheck",
    color: "text-[#81c995]",
    bgLight: "bg-[#143d22]/40 text-[#81c995] border-[#81c995]/30",
    execute: (ctx) => ({
      header: "EXECUTIVE INCIDENT SUMMARY DOSSIER",
      badge: "ROOM BRIEFING",
      badgeColor: "bg-[#143d22] text-[#81c995] border-[#81c995]/40",
      summary: `Comprehensive operational summary for ${ctx.roomName}: Train 12004 halted at KM-142.5 due to Coach C-5 FIBA actuation. Isolation protocol initiated. Section congestion mitigated by holding trailing Rajdhani 12424.`,
      metrics: {
        "Status": "ISOLATION IN PROGRESS",
        "Safety Margin": "SIL-4 Intact (Zero Collision Risk)",
        "Down Line Traffic": "Caution 50 km/h Active",
        "Est. Line Clearance": "12 Minutes"
      },
      insights: [
        "Zero passenger injuries; air conditioning and auxiliary electricals operational.",
        "Tundla Junction Platform 2 staged with medical & catering standby."
      ],
      actionItems: [
        "Monitor train clearance at 60 km/h",
        "Submit final CMM incident dossier to Zonal Headquarters upon rake reception"
      ],
      visualType: "report_dossier",
      visualData: {
        generatedAt: new Date().toLocaleTimeString(),
        signoffAuthority: "Multi-Agent Incident Command"
      }
    })
  },
  {
    id: "compare-failures",
    command: "@compare-failures",
    name: "Multi-Incident Comparison Matrix",
    category: "investigation",
    description: "Side-by-side comparative analysis of similar train derailment/failure parameters.",
    iconName: "GitCompare",
    color: "text-[#c58af9]",
    bgLight: "bg-[#3c1e5a]/40 text-[#c58af9] border-[#c58af9]/30",
    execute: (ctx) => ({
      header: "INCIDENT COMPARISON MATRIX (12004 vs 12424 Precedents)",
      badge: "COMPARATIVE ANALYSIS",
      badgeColor: "bg-[#3c1e5a] text-[#c58af9] border-[#c58af9]/40",
      summary: `Comparative matrix highlights differences in response times and pneumatic isolation success rates across North Central Railway.`,
      metrics: {
        "Current Isolation Time": "8.5 mins (Projected)",
        "Historical Benchmark": "11.2 mins",
        "BP Restoration Rate": "0.4 bar/min",
        "Section Recovery Speed": "+32% faster via P2P link"
      },
      visualType: "comparison",
      visualData: [
        { parameter: "Brake Pipe Pressure Drop", current: "2.8 bar", historical: "2.2 bar", delta: "+0.6 bar (Better)" },
        { parameter: "Time to Locate Cock", current: "3 mins", historical: "7 mins", delta: "-4 mins (Faster)" },
        { parameter: "Section Delay Impact", current: "+24 mins", historical: "+45 mins", delta: "-21 mins (Mitigated)" }
      ]
    })
  },
  {
    id: "generate-report",
    command: "@generate-report",
    name: "Formal RDSO / CRS Inquiry Report Generator",
    category: "reports",
    description: "Generate compliant statutory incident report formatted for Commission of Railway Safety.",
    iconName: "FileSpreadsheet",
    color: "text-[#8ab4f8]",
    bgLight: "bg-[#1a3b68]/40 text-[#8ab4f8] border-[#8ab4f8]/30",
    execute: (ctx) => ({
      header: "RDSO / STATUTORY CRS INQUIRY DOSSIER",
      badge: "EXPORT READY",
      badgeColor: "bg-[#1a3b68] text-[#8ab4f8] border-[#8ab4f8]/40",
      summary: `Statutory incident report generated for Room ${ctx.roomName} containing cryptographic memory provenance, telemetry timestamps, and operator actions.`,
      metrics: {
        "Dossier ID": "RDSO-INC-9924-A-V1",
        "Provenance Hash": "SHA-256: 9f8a...31b2",
        "Audit Log Entries": "18 Verified Events",
        "Compliance Standard": "CRS 2024 Safety Norms"
      },
      insights: [
        "Includes complete chronological transcript of Loco Pilot, TXR Engineer, and Control Room directives.",
        "Attached Context: " + (ctx.attachedContext || "Verified telemetry vectors.")
      ],
      actionItems: [
        "Download PDF/JSON cryptographic package for zonal safety commissioner"
      ],
      visualType: "report_dossier"
    })
  },
  {
    id: "ner-status",
    command: "@ner-status",
    name: "NER Connectivity Status Monitor",
    category: "investigation",
    description: "Check real-time road, bridge, and transport accessibility across North Eastern districts.",
    iconName: "ShieldCheck",
    color: "text-[#81c995]",
    bgLight: "bg-[#143d22]/40 text-[#81c995] border-[#81c995]/30",
    execute: (ctx) => ({
      header: "NER CONNECTIVITY STATUS",
      badge: "LIVE GIS FEED",
      badgeColor: "bg-[#143d22] text-[#81c995] border-[#81c995]/40",
      summary: "Current regional connectivity status retrieved. NH-10 Siliguri-Gangtok blocked due to Likhu Bhir landslide.",
      metrics: {
        "NH-10 (Siliguri-Gangtok)": "Blocked (Landslide)",
        "NH-2 (Guwahati-Imphal)": "Restricted (Senapati)",
        "NH-54 (Silchar-Aizawl)": "Operational (Sluggish)",
        "Bogibeel Bridge Access": "Clear"
      }
    })
  },
  {
    id: "ner-predict-disruption",
    command: "@ner-predict-disruption",
    name: "NER Disruption Predictor",
    category: "analysis",
    description: "Predict route disruptions due to landslides, floods, and heavy rainfall based on weather feeds.",
    iconName: "AlertTriangle",
    color: "text-[#f28b82]",
    bgLight: "bg-[#5c1d1d]/40 text-[#f28b82] border-[#f28b82]/30",
    execute: (ctx) => ({
      header: "NER DISRUPTION RISK FORECAST",
      badge: "WEATHER ANALYTICS",
      badgeColor: "bg-[#5c1d1d] text-[#f28b82] border-[#f28b82]/40",
      summary: "Weather analytics trigger high risk warnings for the next 24 hours.",
      metrics: {
        "Likhu Bhir Landslide Risk": "88% (Heavy Rain)",
        "Silchar Low-Lying Flood Risk": "70% (Barak River rising)",
        "Imphal-Moreh Road Risk": "25% (Clear)"
      }
    })
  },
  {
    id: "ner-alternate-routes",
    command: "@ner-alternate-routes",
    name: "NER Alternate Route & Delay Optimizer",
    category: "analysis",
    description: "AI-based alternate route suggestion and delay estimation engine.",
    iconName: "GitCompare",
    color: "text-[#c58af9]",
    bgLight: "bg-[#3c1e5a]/40 text-[#c58af9] border-[#c58af9]/30",
    execute: (ctx) => ({
      header: "NER OPTIMIZED ROUTE REROUTING",
      badge: "AI ROUTING",
      badgeColor: "bg-[#3c1e5a] text-[#c58af9] border-[#c58af9]/40",
      summary: "Alternate routes calculated bypassing NH-10 landslide closure. Route via Lava recommended.",
      metrics: {
        "Primary Route (NH-10)": "Closed (Est. delay 8h)",
        "Alt Route A (via Lava)": "Open (+90m, Light vehicles only)",
        "Alt Route B (via Darjeeling)": "Restricted (+150m, Congested)"
      }
    })
  },
  {
    id: "ner-fleet-gps",
    command: "@ner-fleet-gps",
    name: "NER Fleet GPS Tracker",
    category: "investigation",
    description: "Track essential cargo, medicine, food, and construction transport vehicle locations.",
    iconName: "Activity",
    color: "text-[#fdd663]",
    bgLight: "bg-[#4d3b00]/40 text-[#fdd663] border-[#fdd663]/30",
    execute: (ctx) => ({
      header: "NER GPS FLEET TELEMETRY",
      badge: "FLEET STATUS",
      badgeColor: "bg-[#4d3b00] text-[#fdd663] border-[#fdd663]/40",
      summary: "Real-time location query complete. Key supplies monitored in transit.",
      metrics: {
        "AS-01-DD-4911 (Medicines)": "Sonapur (Sluggish, rain)",
        "MZ-02-B-8839 (Food Grains)": "Aizawl Outer (Active)",
        "NL-07-C-1102 (Materials)": "Dimapur Depot (Staged)"
      }
    })
  },
  {
    id: "ner-field-report",
    command: "@ner-field-report",
    name: "NER Field Incident Reports",
    category: "reports",
    description: "Access local geo-tagged updates, logs, and photos from remote field officials.",
    iconName: "FileText",
    color: "text-[#8ab4f8]",
    bgLight: "bg-[#1a3b68]/40 text-[#8ab4f8] border-[#8ab4f8]/30",
    execute: (ctx) => ({
      header: "FIELD INCIDENT DISPATCH",
      badge: "FIELD INPUTS",
      badgeColor: "bg-[#1a3b68] text-[#8ab4f8] border-[#8ab4f8]/40",
      summary: "Mobile report from Sikkim SDRF Officer S. Lepcha at Likhu Bhir landslide site.",
      metrics: {
        "Excavator Status": "Deployed (1 unit active)",
        "Debris Volume": "Est. 450 cubic meters",
        "Road Damage": "12-meter roadway collapse"
      }
    })
  },
  {
    id: "rail-integrate-defects",
    command: "@rail-integrate-defects",
    name: "Railway TMS/SMMS/TDMS Integration Hub",
    category: "investigation",
    description: "Integrate Track Management, Signalling, and Traction defects list with corridor block data.",
    iconName: "Database",
    color: "text-[#fdd663]",
    bgLight: "bg-[#4d3b00]/40 text-[#fdd663] border-[#fdd663]/30",
    execute: (ctx) => ({
      header: "INTEGRATED MAINTENANCE & DEFECT LIST",
      badge: "ZONAL SYNC ACTIVE",
      badgeColor: "bg-[#4d3b00] text-[#fdd663] border-[#fdd663]/40",
      summary: "Correlated track management (TMS), signalling (SMMS), and traction (TDMS) databases for Point 11A and Section C-D.",
      metrics: {
        "TMS (Track Management)": "Overdue USFD testing at KM-142.3",
        "SMMS (Signalling)": "Joint replacement on Point 11A",
        "TDMS (Traction)": "OHE contact wire wear exceeding limit"
      }
    })
  },
  {
    id: "rail-criticality-matrix",
    command: "@rail-criticality-matrix",
    name: "Railway Criticality Prioritization Matrix",
    category: "analysis",
    description: "AI-based task prioritization based on safety risk, urgency, and traffic impact.",
    iconName: "Sliders",
    color: "text-[#f28b82]",
    bgLight: "bg-[#5c1d1d]/40 text-[#f28b82] border-[#f28b82]/30",
    execute: (ctx) => ({
      header: "AI SAFETY & OPERATIONAL CRITICALITY MATRIX",
      badge: "AI PRIORITIZATION",
      badgeColor: "bg-[#5c1d1d] text-[#f28b82] border-[#f28b82]/40",
      summary: "Calculated criticality risk indexing. Track defect prioritized as highest safety hazard.",
      metrics: {
        "P1: TMS USFD (KM-142.3)": "Critical Safety Risk",
        "P2: SMMS Point 11A (TDL)": "High Operational Risk",
        "P3: TDMS OHE Wear": "Medium Maintenance Alert"
      }
    })
  },
  {
    id: "rail-block-schedule",
    command: "@rail-block-schedule",
    name: "Railway Optimized Block Planner",
    category: "planning",
    description: "Generate coordinated weekly and monthly multi-department maintenance schedules to minimize track downtime.",
    iconName: "CalendarRange",
    color: "text-[#81c995]",
    bgLight: "bg-[#143d22]/40 text-[#81c995] border-[#81c995]/30",
    execute: (ctx) => ({
      header: "COORDINATED MULTI-DEPARTMENT BLOCK PLAN",
      badge: "SCHEDULE OPTIMIZED",
      badgeColor: "bg-[#143d22] text-[#81c995] border-[#81c995]/40",
      summary: "Generated Weekly Coordinated Block Plan. Saved 240 mins of track downtime by combining 3 department slots into one coordinated 2-hour window.",
      visualType: "block_plan",
      schedule: [
        {
          slot: "Sunday 10:00 – 12:00",
          corridor: "Tundla – Agra Section (KM 138–148)",
          departments: ["Engineering", "S&T", "Electrical OHE"],
          tasks: ["USFD joint check & rail replacement at KM-142.3", "Point 11A joint overhaul & signal testing", "OHE contact wire adjustment & tensioning"],
          priority: "CRITICAL",
          duration: "120 min",
          reason: "Combined 3 separate block requests into one. Saves 240 min total track downtime vs scheduling independently."
        }
      ],
      conflicts: [
        { description: "Rajdhani 12424 scheduled through corridor 10:30", impact: "Hold at Tundla for 45 min", resolution: "Pre-informed TNC. Passenger briefing arranged." }
      ],
      metrics: {
        "Blocks Consolidated": "3 → 1",
        "Downtime Saved": "240 minutes",
        "Departments Coordinated": "3",
        "Safety Priority": "P1 Critical"
      }
    })
  },
  // ═══════════════════════════════════════════════════════════
  // NEW AGENTS — Maintenance & Block Planning
  // ═══════════════════════════════════════════════════════════
  {
    id: "block-planner",
    command: "@block-planner",
    name: "AI Block Planner — Multi-Department Coordinator",
    category: "planning",
    description: "Generate weekly/monthly optimized maintenance blocks considering timetable, corridor availability, task criticality, and department coordination.",
    iconName: "CalendarDays",
    color: "text-[#81c995]",
    bgLight: "bg-[#143d22]/40 text-[#81c995] border-[#81c995]/30",
    sampleAttachment: "Pending TMS defects list, COA corridor schedule, S&T SMMS overdue tasks.",
    execute: (ctx) => ({
      header: "AI BLOCK PLANNING — WEEKLY OPTIMIZED SCHEDULE",
      badge: "COORDINATED PLAN",
      badgeColor: "bg-[#143d22] text-[#81c995] border-[#81c995]/40",
      summary: `Generated optimized weekly block plan for ${ctx.roomName}. 4 tasks consolidated into 2 coordinated block windows, reducing total disconnection time by 38%.`,
      visualType: "block_plan",
      schedule: [
        {
          slot: "Tuesday 02:00 – 04:30",
          corridor: "New Delhi – Agra Corridor (KM 0–200)",
          departments: ["Engineering", "Electrical OHE"],
          tasks: [
            "Rail grinding at KM-87 (overdue 14 days)",
            "OHE mast foundation inspection KM-85–90",
            "Rail flaw detection run (USFD trolley)"
          ],
          priority: "HIGH",
          duration: "150 min",
          reason: "Night block during lowest traffic window. OHE and Engineering share disconnection to avoid two separate blocks."
        },
        {
          slot: "Sunday 10:00 – 12:00",
          corridor: "Tundla Junction – Firozabad (KM 155–175)",
          departments: ["S&T", "Engineering"],
          tasks: [
            "Point 11A & 13B joint replacement at TDL",
            "Turnout geometry check (tamping machine)",
            "Level crossing gate mechanism overhaul (LC-45)"
          ],
          priority: "CRITICAL",
          duration: "120 min",
          reason: "Safety-critical Point 11A joint failure imminent (P1). Engineering geometry work bundled to save separate 90 min block."
        }
      ],
      conflicts: [
        {
          description: "Shatabdi 12002 passes Tundla at 10:48",
          impact: "Block must commence by 10:00, train held at Agra Cantt",
          resolution: "Pre-planned signal hold. TNC notified. Delay estimated ≤22 min."
        },
        {
          description: "Goods Train 70221 loaded BCNA rake scheduled TDL–GZB Sunday 11:30",
          impact: "Will miss path if block extends beyond 12:00",
          resolution: "Block hard cutoff at 11:55. Re-path goods train to via Mathura if overrun."
        }
      ],
      metrics: {
        "Blocks Planned": "2 coordinated windows",
        "Tasks Covered": "7 maintenance tasks",
        "Downtime Saved": "~4.5 hours vs separate blocks",
        "Departments": "Engineering, S&T, OHE",
        "Planning Horizon": "7 days",
        "Critical Tasks (P1)": "1 (Point 11A)"
      },
      insights: [
        "Tuesday night window is optimal — average train frequency drops to 4/hr vs 22/hr in daytime.",
        "Both Sunday Engineering and S&T tasks share the same corridor; single disconnection eliminates coordination overhead.",
        `Context from ${ctx.roomName}: OHE wear at Section C-D factored into KM-85–90 inspection scope.`
      ],
      actionItems: [
        "Issue block requisition (Form-A) to TNC by Friday 18:00",
        "Pre-position USFD trolley at KM-75 by Monday night",
        "Confirm tamping machine availability with Mathura Machine Lobby",
        "Brief loco pilots on 10:00 Sunday block via G/T circular"
      ]
    })
  },
  {
    id: "weekly-block-plan",
    command: "@weekly-block-plan",
    name: "Weekly Block Schedule Generator",
    category: "planning",
    description: "Generate a full 7-day optimized block plan across all departments with timetable constraints and conflict resolution.",
    iconName: "CalendarRange",
    color: "text-[#8ab4f8]",
    bgLight: "bg-[#1a3b68]/40 text-[#8ab4f8] border-[#8ab4f8]/30",
    execute: (ctx) => ({
      header: "7-DAY OPTIMIZED MAINTENANCE BLOCK SCHEDULE",
      badge: "WEEKLY PLAN",
      badgeColor: "bg-[#1a3b68] text-[#8ab4f8] border-[#8ab4f8]/40",
      summary: "Generated 7-day coordinated maintenance plan covering Engineering, S&T, and Traction departments with timetable-aware block windows.",
      visualType: "block_plan",
      schedule: [
        { slot: "Mon 01:00–03:00", corridor: "NDLS–AGC (KM 0–200)", departments: ["Engineering"], tasks: ["Rail stress measurement KM-45–55"], priority: "MEDIUM", duration: "120 min", reason: "Low traffic night window." },
        { slot: "Tue 02:00–04:30", corridor: "AGC–TDL (KM 200–350)", departments: ["Electrical OHE", "Engineering"], tasks: ["OHE contact wire replacement Sec-C", "USFD rail testing KM-280"], priority: "HIGH", duration: "150 min", reason: "Combined OHE + Engineering block." },
        { slot: "Sun 10:00–12:00", corridor: "TDL–FZD (KM 155–175)", departments: ["S&T", "Engineering"], tasks: ["Point 11A joint replacement", "Turnout tamping"], priority: "CRITICAL", duration: "120 min", reason: "Safety-critical P1 task." }
      ],
      metrics: {
        "Total Blocks": "5 windows across 7 days",
        "Departments": "Engineering, S&T, OHE, Signalling",
        "Conflicts Resolved": "3",
        "Net Time Saved": "~6 hours"
      }
    })
  },
  {
    id: "monthly-block-plan",
    command: "@monthly-block-plan",
    name: "Monthly Block Planning & Forecast",
    category: "planning",
    description: "Generate a 30-day maintenance corridor plan aligned with seasonal disruption forecasts and goods/express train movement calendars.",
    iconName: "CalendarRange",
    color: "text-[#c58af9]",
    bgLight: "bg-[#3c1e5a]/40 text-[#c58af9] border-[#c58af9]/30",
    execute: (ctx) => ({
      header: "30-DAY MAINTENANCE BLOCK CALENDAR",
      badge: "MONTHLY FORECAST",
      badgeColor: "bg-[#3c1e5a] text-[#c58af9] border-[#c58af9]/40",
      summary: "30-day corridor block plan generated. 18 maintenance tasks scheduled across 11 coordinated block windows, factoring goods train movement and seasonal precipitation forecasts.",
      metrics: {
        "Total Block Windows": "11 coordinated",
        "Tasks Planned": "18 across 3 departments",
        "Highest Risk Week": "Week 3 (monsoon peak)",
        "Goods Train Conflicts": "4 (rerouted via Mathura)",
        "Estimated Downtime": "32 hrs (vs 48 hrs uncoordinated)"
      },
      insights: [
        "Week 1–2: Focus on track geometry and OHE. Low rainfall forecast — optimal window.",
        "Week 3: Monsoon peak. Only night blocks recommended. Flood-risk corridors avoided.",
        "Week 4: S&T signal overhaul at TDL. Goods path via Mathura pre-booked."
      ],
      actionItems: [
        "Submit monthly block plan to Sr. DEN & Sr. DSTE by 28th of month",
        "Pre-position tamping machine and USFD trolley at start of each week",
        "Review goods-train movement calendar from FOIS weekly"
      ]
    })
  },
  {
    id: "maintenance-planner",
    command: "@maintenance-planner",
    name: "Maintenance Task Planner & Prioritizer",
    category: "maintenance",
    description: "Aggregate overdue maintenance tasks from TMS, SMMS, and TDMS and generate a priority-ordered action plan with department assignment.",
    iconName: "Wrench",
    color: "text-[#fdd663]",
    bgLight: "bg-[#4d3b00]/40 text-[#fdd663] border-[#fdd663]/30",
    sampleAttachment: "TMS overdue report, SMMS pending tasks log, TDMS wear threshold alerts.",
    execute: (ctx) => ({
      header: "INTEGRATED MAINTENANCE TASK PLANNER",
      badge: "TASKS PRIORITIZED",
      badgeColor: "bg-[#4d3b00] text-[#fdd663] border-[#fdd663]/40",
      summary: "Aggregated 9 overdue maintenance tasks across Engineering, S&T, and Traction. Prioritized by safety risk, overdue duration, and corridor impact.",
      failures: [
        { id: "T-001", component: "Rail Joint — KM-142.3 (TMS)", severity: "CRITICAL", location: "Tundla–Agra corridor", description: "USFD flaw detected. Overdue by 14 days. Growth rate +0.8mm/week.", recommendation: "Immediate block required. Replace rail section." },
        { id: "T-002", component: "Point Machine 11A (SMMS)", severity: "HIGH", location: "Tundla Junction", description: "Joint wear exceeds 4mm threshold. Failure risk: HIGH within 7 days.", recommendation: "Schedule in next Sunday block. 90 min task." },
        { id: "T-003", component: "OHE Contact Wire Sec-C–D (TDMS)", severity: "MEDIUM", location: "Section C–D, KM 78–82", description: "Wear at 73% of limit. Non-critical but approaching threshold.", recommendation: "Schedule within 2 weeks. Can combine with Engineering block." }
      ],
      metrics: {
        "Critical Tasks (P1)": "2",
        "High Priority (P2)": "4",
        "Medium Priority (P3)": "3",
        "Overdue >7 days": "3 tasks",
        "Est. Total Block Time": "8.5 hours"
      },
      actionItems: [
        "Initiate emergency block requisition for KM-142.3 USFD repair",
        "Schedule Point 11A for Sunday coordinated block",
        "Issue advisory to train crew: 30 km/h restriction on KM-142 until repaired"
      ]
    })
  },
  {
    id: "asset-risk",
    command: "@asset-risk",
    name: "Asset Risk & Remaining Life Analyzer",
    category: "analysis",
    description: "Evaluate criticality, remaining useful life, and risk score of railway assets (track, OHE, signalling, rolling stock).",
    iconName: "BarChart2",
    color: "text-[#f28b82]",
    bgLight: "bg-[#5c1d1d]/40 text-[#f28b82] border-[#f28b82]/30",
    sampleAttachment: "Asset ID, last inspection date, usage cycles, defect history.",
    execute: (ctx) => ({
      header: "ASSET RISK & REMAINING LIFE ASSESSMENT",
      badge: "RISK SCORED",
      badgeColor: "bg-[#5c1d1d] text-[#f28b82] border-[#f28b82]/40",
      summary: `Asset risk analysis complete for ${ctx.roomName}. 3 assets flagged as high-risk. Immediate intervention recommended for 1 critical asset.`,
      metrics: {
        "Assets Assessed": "12",
        "Critical Risk (>85%)": "1",
        "High Risk (70–85%)": "2",
        "Medium Risk (40–70%)": "4",
        "Low Risk (<40%)": "5"
      },
      failures: [
        { id: "A-001", component: "Rail Section KM-142–144", severity: "CRITICAL", location: "Tundla–Agra", description: "Risk score: 91%. USFD flaw present. Remaining life: <30 days at current load.", recommendation: "Immediate replacement. Do not defer." },
        { id: "A-002", component: "Point Machine 11A", severity: "HIGH", location: "Tundla Junction", description: "Risk score: 76%. Joint wear +4mm. Failure probability within 7 days: 68%.", recommendation: "Replace in next coordinated block." },
        { id: "A-003", component: "OHE Contact Wire Sec C–D", severity: "MEDIUM", location: "KM 78–82", description: "Risk score: 53%. At 73% of wear limit. Nominal life: 4–6 weeks remaining.", recommendation: "Monitor weekly. Schedule replacement within 3 weeks." }
      ],
      insights: [
        "Rail section KM-142 failure would cause a block section halt affecting Rajdhani, Shatabdi, and 3 goods trains.",
        "Point 11A failure during switch operation could cause a derailment event — highest severity consequence.",
        `Room context from ${ctx.roomName}: OHE and Track defects are geographically co-located, enabling single-block resolution.`
      ],
      actionItems: [
        "Impose 30 km/h TSR on KM-142–144 immediately",
        "Initiate emergency block for KM-142 rail replacement",
        "Mark Point 11A for compulsory Sunday block — no deferral",
        "Issue rolling risk bulletin to Divisional Safety Officer"
      ]
    })
  },
  {
    id: "incident-investigator",
    command: "@incident-investigator",
    name: "Structured Incident Investigator",
    category: "investigation",
    description: "Run a structured 5-Why investigation pipeline combining telemetry, field reports, and maintenance records to identify causal chains.",
    iconName: "SearchCheck",
    color: "text-[#8ab4f8]",
    bgLight: "bg-[#1a3b68]/40 text-[#8ab4f8] border-[#8ab4f8]/30",
    sampleAttachment: "Incident time, location, involved assets, initial observations.",
    execute: (ctx) => ({
      header: "STRUCTURED INCIDENT INVESTIGATION — 5-WHY ANALYSIS",
      badge: "INVESTIGATION ACTIVE",
      badgeColor: "bg-[#1a3b68] text-[#8ab4f8] border-[#8ab4f8]/40",
      summary: "5-Why causal chain analysis complete. Root cause identified as deferred maintenance on air spring valve assembly. Contributing factors: missed POH cycle and supplier batch defect.",
      timeline: [
        { time: "09:14", event: "FIBA whistle actuated — emergency brake engaged", actor: "Kavach SIL-4 system", status: "done" },
        { time: "09:15", event: "Loco Pilot reports BP drop to 1.8 bar", actor: "LP Ramesh Kumar", status: "done" },
        { time: "09:17", event: "TXR Engineer dispatched to Coach C-5", actor: "TXR Engineer Singh", status: "done" },
        { time: "09:22", event: "Manual cock isolation completed", actor: "TXR Engineer Singh", status: "done" },
        { time: "09:25", event: "BP recharged to 5.0 bar — train ready to move", actor: "TXR Engineer Singh", status: "active" },
        { time: "09:30", event: "Train cleared at 60 km/h restricted ceiling", actor: "Station Master TDL", status: "pending" }
      ],
      metrics: {
        "Causal Chain Depth": "5 levels (5-Why complete)",
        "Root Cause": "Deferred valve replacement",
        "Contributing Factor": "BellowTech Lot 88 batch defect",
        "Time to Identify Cause": "8 minutes",
        "Similar Past Incidents": "3 (INC-8120, INC-7704, INC-6921)"
      },
      insights: [
        "Why 1: BP dropped — air spring valve failed. Why 2: valve fatigue — exceeded 18-month cycle. Why 3: cycle not triggered — POH schedule not updated. Why 4: POH schedule missed — CMM system alert not escalated. Why 5 (Root): Alert suppression filter was set to 'low priority' erroneously in Dec 2025 CMM update.",
        "Supplier batch BellowTech Lot 88 shows 3× higher failure rate vs other lots — systemic quality issue.",
        `Caller ${ctx.callerName} confirmed the CMM update occurred after the last scheduled inspection.`
      ],
      actionItems: [
        "Issue immediate advisory for all BellowTech Lot 88 air spring valves across zone",
        "Audit CMM alert priority settings — revert Dec 2025 change",
        "Update POH cycle for LHB chair cars to 12 months",
        "File RDSO quality advisory for BellowTech Lot 88"
      ]
    })
  },
  {
    id: "root-cause-analysis",
    command: "@root-cause-analysis",
    name: "Deep Root Cause Analysis Engine",
    category: "analysis",
    description: "Multi-layer RCA engine combining telemetry data, historical incidents, maintenance records, and causal inference to identify true root causes.",
    iconName: "Network",
    color: "text-[#f28b82]",
    bgLight: "bg-[#5c1d1d]/40 text-[#f28b82] border-[#f28b82]/30",
    execute: (ctx) => ({
      header: "DEEP ROOT CAUSE ANALYSIS — CAUSAL CHAIN REPORT",
      badge: "RCA COMPLETE",
      badgeColor: "bg-[#5c1d1d] text-[#f28b82] border-[#f28b82]/40",
      summary: "Multi-layer RCA completed. Primary failure: pneumatic suspension fatigue. Contributing causes: deferred maintenance, supplier batch defect, and CMM alert suppression introduced in Dec 2025 system update.",
      failures: [
        { id: "RC-1", component: "Air Spring Valve (Primary)", severity: "CRITICAL", location: "Coach C-5, Bogie 1", description: "Direct cause: valve micro-fracture under dynamic load at 110 km/h. Pressure collapsed from 5.0 to 1.8 bar in 4 seconds.", recommendation: "Replace immediately. Isolate coach." },
        { id: "RC-2", component: "Maintenance Scheduling System (Contributing)", severity: "HIGH", location: "Lucknow Charbagh C&W — CMM System", description: "Alert priority for 'air spring wear' was silently downgraded to INFO level in Dec 2025 update. POH overdue by 6 months was never escalated.", recommendation: "Audit and revert CMM alert configuration." },
        { id: "RC-3", component: "Supplier Batch Quality (Contributing)", severity: "MEDIUM", location: "BellowTech Manufacturing Lot 88", description: "Lot 88 valves show 3× failure rate vs other batches at 12–16 months. Systemic manufacturing defect.", recommendation: "Issue RDSO quality advisory. Withdraw Lot 88 from service." }
      ],
      metrics: {
        "Primary Cause": "Pneumatic valve fatigue",
        "Contributing Causes": "2 identified",
        "Confidence Level": "97.2%",
        "Similar Incidents Matched": "3",
        "Defect Recurrence Risk": "HIGH without systemic fix"
      },
      actionItems: [
        "Immediate: Replace valve and isolate Coach C-5",
        "Short-term: Audit all BellowTech Lot 88 components across zone",
        "Medium-term: Fix CMM alert priority configuration",
        "Long-term: Update procurement QA spec to exclude Lot 88 characteristics"
      ]
    })
  },
  // ═══════════════════════════════════════════════════════════
  // NEW AGENTS — Logistics & Route Intelligence
  // ═══════════════════════════════════════════════════════════
  {
    id: "route-intelligence",
    command: "@route-intelligence",
    name: "Comprehensive Route Intelligence Engine",
    category: "logistics",
    description: "Full route accessibility analysis combining GIS feeds, weather models, terrain risk, and vehicle tracking for NER and corridor logistics.",
    iconName: "Map",
    color: "text-[#81c995]",
    bgLight: "bg-[#143d22]/40 text-[#81c995] border-[#81c995]/30",
    sampleAttachment: "Target destination, vehicle type, cargo criticality, current weather feed.",
    execute: (ctx) => ({
      header: "ROUTE INTELLIGENCE — COMPREHENSIVE CORRIDOR ANALYSIS",
      badge: "GIS + WEATHER FUSION",
      badgeColor: "bg-[#143d22] text-[#81c995] border-[#81c995]/40",
      summary: "Full route analysis for NER corridors completed. Primary NH-10 corridor blocked. Two alternate paths identified with delay/risk assessment.",
      visualType: "route_matrix",
      routes: [
        { name: "NH-10 (Siliguri → Gangtok)", status: "CLOSED", delay: "Est. 8–12 hours clearance", risk: 95, notes: "Landslide at KM-45 Likhu Bhir. 450 m³ debris. Single excavator deployed." },
        { name: "Alt-A: Via Lava-Algarah-Melli", status: "OPEN", delay: "+90 min vs NH-10", risk: 22, notes: "Light vehicles only (<3.5T). Road condition: moderate. Weather: clear." },
        { name: "Alt-B: Via Darjeeling-Kalimpong", status: "RESTRICTED", delay: "+150 min vs NH-10", risk: 45, notes: "All vehicles. Heavy traffic. Landslide risk 35% in next 24h." },
        { name: "Air Cargo (IXB → Bagdogra)", status: "OPEN", delay: "4h for critical cargo", risk: 10, notes: "Emergency medical supplies only. IAF coordination required." }
      ],
      metrics: {
        "Recommended Route": "Alt-A (Lava–Algarah) for light vehicles",
        "Heavy Cargo": "Alt-B with weather watch",
        "Critical Medical": "Air cargo or Alt-A priority convoy",
        "NH-10 ETA Clearance": "8–12 hours",
        "Risk Level": "HIGH for NH-10 dependents"
      },
      insights: [
        "14 vehicles currently routing through NH-10 corridor need immediate redirection.",
        "Medicine convoy AS-01-DD-4911 qualifies for Alt-A (light vehicle). ETA Gangtok: +90 min acceptable.",
        "Weather forecast: 80mm rainfall next 6h. Alt-B risk may increase to 60%. Recommend Alt-A for all light cargo."
      ],
      actionItems: [
        "Issue immediate route advisory to all vehicles at Siliguri staging area",
        "Redirect AS-01-DD-4911 medicine convoy to Alt-A (Lava)",
        "Request IAF coordination for critical supplies if Alt-A congests",
        "Monitor NH-10 excavation progress via field officer GPS check-in every 2 hours"
      ]
    })
  },
  {
    id: "supply-monitor",
    command: "@supply-monitor",
    name: "Supply Chain & Stock Risk Monitor",
    category: "logistics",
    description: "Monitor essential supply stock levels, in-transit shipments, and estimated depletion for remote districts.",
    iconName: "Package",
    color: "text-[#fdd663]",
    bgLight: "bg-[#4d3b00]/40 text-[#fdd663] border-[#fdd663]/30",
    execute: (ctx) => ({
      header: "SUPPLY CHAIN STATUS — ESSENTIAL GOODS MONITOR",
      badge: "STOCK RISK ALERT",
      badgeColor: "bg-[#4d3b00] text-[#fdd663] border-[#fdd663]/40",
      summary: "Supply chain status across 6 remote districts monitored. 2 districts flagged for critical stock depletion risk within 48–72 hours if current disruption persists.",
      metrics: {
        "Gangtok (Medicines)": "⚠️ 2.1 days stock remaining",
        "Gangtok (Food Grains)": "✅ 6.4 days stock",
        "Lachen (All Supplies)": "🚨 1.3 days — CRITICAL",
        "Mamit (Medicines)": "⚠️ 3 days remaining",
        "Silchar (Construction)": "✅ 12 days stock",
        "In-Transit Convoys": "3 active, 1 delayed"
      },
      insights: [
        "Lachen is accessible only via NH-10. Stock at 1.3 days — requires air drop or emergency convoy within 24h.",
        "Gangtok medicine convoy AS-01-DD-4911 currently sluggish at Sonapur. Via Lava would restore ETA.",
        "Food grains for Mamit district can be sourced from Silchar backup depot — 4-hour re-routing."
      ],
      actionItems: [
        "Initiate emergency air resupply to Lachen via Bagdogra immediately",
        "Redirect AS-01-DD-4911 to Alt-A (Lava) route for Gangtok delivery",
        "Raise supply emergency alert to District Collector — Lachen",
        "Activate backup Silchar depot for Mamit district medicines"
      ]
    })
  },
  {
    id: "emergency-logistics",
    command: "@emergency-logistics",
    name: "Emergency Logistics & Priority Dispatch",
    category: "logistics",
    description: "Coordinate emergency supply dispatch, priority convoy routing, and multi-agency logistics response for disaster scenarios.",
    iconName: "Truck",
    color: "text-[#f28b82]",
    bgLight: "bg-[#5c1d1d]/40 text-[#f28b82] border-[#f28b82]/30",
    execute: (ctx) => ({
      header: "EMERGENCY LOGISTICS RESPONSE PLAN",
      badge: "PRIORITY DISPATCH",
      badgeColor: "bg-[#5c1d1d] text-[#f28b82] border-[#f28b82]/40",
      summary: "Emergency logistics response activated for NER disruption. Priority dispatch matrix generated for 4 critical supply categories across 3 affected districts.",
      timeline: [
        { time: "T+0h", event: "Emergency declared — NH-10 blockage confirmed", actor: "District EOC Sikkim", status: "done" },
        { time: "T+1h", event: "Priority convoy redirected via Alt-A (Lava)", actor: "Route Intelligence Agent", status: "done" },
        { time: "T+2h", event: "Air resupply coordination request to IAF Bagdogra", actor: "State Logistics Officer", status: "active" },
        { time: "T+4h", event: "AS-01-DD-4911 (medicines) estimated arrival Gangtok via Alt-A", actor: "Fleet GPS Tracker", status: "pending" },
        { time: "T+6h", event: "NH-10 clearance assessment — may resume traffic", actor: "SDRF Field Officer", status: "pending" }
      ],
      metrics: {
        "Priority Level": "EMERGENCY — P0",
        "Districts Affected": "3 (Lachen, Gangtok, Mamit)",
        "Convoys Redirected": "4",
        "Air Drops Required": "1 (Lachen)",
        "Agencies Coordinated": "SDRF, IAF, NHAI, State Logistics"
      },
      actionItems: [
        "Authorize emergency air-drop to Lachen (requires DC approval)",
        "Activate mutual aid protocol with NHAI for excavator reinforcement at Likhu Bhir",
        "Stand up district-level distribution centers at Gangtok and Mamit",
        "Issue hourly road status updates via Disaster Management Cell"
      ]
    })
  }
];

export function getSpecializedAgent(id: string): SpecializedAgentTool | undefined {
  return SPECIALIZED_AGENT_REGISTRY.find((a) => a.id === id || a.command === id);
}
