import fs from "node:fs";
import path from "node:path";
import {
  forceSimulation,
  forceLink,
  forceManyBody,
  forceCollide,
  forceX,
  forceY,
} from "d3-force";

const TEAM_SECTORS = {
  "Hardware & Robotics": -Math.PI / 2,
  "Embedded & IoT": -Math.PI / 6,
  "Software & Web": Math.PI / 6,
  "Industrial Design": Math.PI / 2,
  "Events & Community": (5 * Math.PI) / 6,
  Media: -(5 * Math.PI) / 6,
};

const RAW_ROSTER = [
  // 1. Gateway (Faculty)
  {
    id: "bc-01",
    slug: "faculty-coordinator",
    role: "Faculty Coordinator",
    roleAbbrev: "FC",
    tier: "faculty",
    team: "Hardware & Robotics",
    branch: "Faculty",
    year: "Faculty",
  },
  // 2. Core Club Leads (Routers)
  {
    id: "bc-02",
    slug: "club-lead",
    role: "Club Lead",
    roleAbbrev: "CL",
    tier: "lead",
    team: "Embedded & IoT",
    branch: "CSE",
    year: "4th Year",
  },
  {
    id: "bc-03",
    slug: "technical-lead",
    role: "Technical Lead",
    roleAbbrev: "TL",
    tier: "lead",
    team: "Software & Web",
    branch: "ECE",
    year: "4th Year",
  },
  // 3. Domain Leads (6 Routers)
  {
    id: "bc-04",
    slug: "hardware-robotics-lead",
    role: "Hardware & Robotics Lead",
    roleAbbrev: "HRL",
    tier: "domain-lead",
    team: "Hardware & Robotics",
    branch: "MECH",
    year: "3rd Year",
  },
  {
    id: "bc-05",
    slug: "embedded-iot-lead",
    role: "Embedded & IoT Lead",
    roleAbbrev: "EIL",
    tier: "domain-lead",
    team: "Embedded & IoT",
    branch: "ECE",
    year: "3rd Year",
  },
  {
    id: "bc-06",
    slug: "software-web-lead",
    role: "Software & Web Lead",
    roleAbbrev: "SWL",
    tier: "domain-lead",
    team: "Software & Web",
    branch: "CSE",
    year: "3rd Year",
  },
  {
    id: "bc-07",
    slug: "industrial-design-lead",
    role: "Industrial Design Lead",
    roleAbbrev: "IDL",
    tier: "domain-lead",
    team: "Industrial Design",
    branch: "MECH",
    year: "3rd Year",
  },
  {
    id: "bc-08",
    slug: "events-community-lead",
    role: "Events & Community Lead",
    roleAbbrev: "ECL",
    tier: "domain-lead",
    team: "Events & Community",
    branch: "IT",
    year: "3rd Year",
  },
  {
    id: "bc-09",
    slug: "media-lead",
    role: "Media Lead",
    roleAbbrev: "MDL",
    tier: "domain-lead",
    team: "Media",
    branch: "CSE",
    year: "3rd Year",
  },

  // Hardware & Robotics Builders (9)
  { id: "bc-10", slug: "autonomous-rover-builder", role: "Autonomous Rover Builder", roleAbbrev: "ARB", tier: "builder", team: "Hardware & Robotics", branch: "ECE", year: "3rd Year" },
  { id: "bc-11", slug: "kinematics-drivetrain-builder", role: "Kinematics & Drivetrain Builder", roleAbbrev: "KDB", tier: "builder", team: "Hardware & Robotics", branch: "MECH", year: "3rd Year" },
  { id: "bc-12", slug: "actuator-servo-builder", role: "Actuator & Servo Builder", roleAbbrev: "ASB", tier: "builder", team: "Hardware & Robotics", branch: "EEE", year: "2nd Year" },
  { id: "bc-13", slug: "chassis-fabrication-builder", role: "Chassis Fabrication Builder", roleAbbrev: "CFB", tier: "builder", team: "Hardware & Robotics", branch: "MECH", year: "2nd Year" },
  { id: "bc-14", slug: "power-systems-builder", role: "Power Systems Builder", roleAbbrev: "PSB", tier: "builder", team: "Hardware & Robotics", branch: "EEE", year: "3rd Year" },
  { id: "bc-15", slug: "ros2-navigation-builder", role: "ROS2 Navigation Builder", roleAbbrev: "RNB", tier: "builder", team: "Hardware & Robotics", branch: "CSE", year: "3rd Year" },
  { id: "bc-16", slug: "sensor-fusion-builder", role: "Sensor Fusion Builder", roleAbbrev: "SFB", tier: "builder", team: "Hardware & Robotics", branch: "ECE", year: "2nd Year" },
  { id: "bc-17", slug: "autonomous-drone-builder", role: "Autonomous Drone Builder", roleAbbrev: "ADB", tier: "builder", team: "Hardware & Robotics", branch: "MECH", year: "2nd Year" },
  { id: "bc-18", slug: "mechanical-assembly-builder", role: "Mechanical Assembly Builder", roleAbbrev: "MAB", tier: "builder", team: "Hardware & Robotics", branch: "MECH", year: "1st Year" },

  // Embedded & IoT Builders (8)
  { id: "bc-19", slug: "esp32-firmware-builder", role: "ESP32 Firmware Builder", roleAbbrev: "EFB", tier: "builder", team: "Embedded & IoT", branch: "ECE", year: "3rd Year" },
  { id: "bc-20", slug: "pcb-layout-specialist", role: "PCB Layout Specialist", roleAbbrev: "PLS", tier: "builder", team: "Embedded & IoT", branch: "ECE", year: "3rd Year" },
  { id: "bc-21", slug: "lora-rf-builder", role: "LoRa RF Builder", roleAbbrev: "LRB", tier: "builder", team: "Embedded & IoT", branch: "ECE", year: "2nd Year" },
  { id: "bc-22", slug: "rtos-driver-builder", role: "RTOS & Driver Builder", roleAbbrev: "RDB", tier: "builder", team: "Embedded & IoT", branch: "EEE", year: "2nd Year" },
  { id: "bc-23", slug: "telemetry-hardware-builder", role: "Telemetry Hardware Builder", roleAbbrev: "THB", tier: "builder", team: "Embedded & IoT", branch: "ECE", year: "2nd Year" },
  { id: "bc-24", slug: "edge-sensor-builder", role: "Edge Sensor Builder", roleAbbrev: "ESB", tier: "builder", team: "Embedded & IoT", branch: "EEE", year: "2nd Year" },
  { id: "bc-25", slug: "circuit-bringup-builder", role: "Circuit Bring-Up Builder", roleAbbrev: "CBB", tier: "builder", team: "Embedded & IoT", branch: "ECE", year: "1st Year" },
  { id: "bc-26", slug: "iot-gateway-builder", role: "IoT Gateway Builder", roleAbbrev: "IGB", tier: "builder", team: "Embedded & IoT", branch: "CSE", year: "2nd Year" },

  // Software & Web Builders (8)
  { id: "bc-27", slug: "full-stack-web-builder", role: "Full-Stack Web Builder", roleAbbrev: "FSB", tier: "builder", team: "Software & Web", branch: "CSE", year: "3rd Year" },
  { id: "bc-28", slug: "webgl-graphics-builder", role: "WebGL & 3D Graphics Builder", roleAbbrev: "WGB", tier: "builder", team: "Software & Web", branch: "CSE", year: "3rd Year" },
  { id: "bc-29", slug: "backend-api-builder", role: "Backend API Builder", roleAbbrev: "BAB", tier: "builder", team: "Software & Web", branch: "IT", year: "3rd Year" },
  { id: "bc-30", slug: "systems-linux-builder", role: "Systems & Linux Builder", roleAbbrev: "SLB", tier: "builder", team: "Software & Web", branch: "CSE", year: "2nd Year" },
  { id: "bc-31", slug: "frontend-ui-builder", role: "Frontend UI Builder", roleAbbrev: "FUB", tier: "builder", team: "Software & Web", branch: "IT", year: "2nd Year" },
  { id: "bc-32", slug: "cloud-mqtt-builder", role: "Cloud & MQTT Builder", roleAbbrev: "CMB", tier: "builder", team: "Software & Web", branch: "CSE", year: "2nd Year" },
  { id: "bc-33", slug: "devtools-cli-builder", role: "DevTools & CLI Builder", roleAbbrev: "DCB", tier: "builder", team: "Software & Web", branch: "CSE", year: "2nd Year" },
  { id: "bc-34", slug: "database-auth-builder", role: "Database & Auth Builder", roleAbbrev: "DAB", tier: "builder", team: "Software & Web", branch: "IT", year: "1st Year" },

  // Industrial Design Builders (6)
  { id: "bc-35", slug: "cad-enclosures-builder", role: "CAD & Enclosures Builder", roleAbbrev: "CEB", tier: "builder", team: "Industrial Design", branch: "MECH", year: "3rd Year" },
  { id: "bc-36", slug: "3d-printing-specialist", role: "3D Printing Specialist", roleAbbrev: "3DP", tier: "builder", team: "Industrial Design", branch: "MECH", year: "2nd Year" },
  { id: "bc-37", slug: "laser-fabrication-builder", role: "Laser Fabrication Builder", roleAbbrev: "LFB", tier: "builder", team: "Industrial Design", branch: "CIVIL", year: "2nd Year" },
  { id: "bc-38", slug: "material-ergonomics-builder", role: "Material & Ergonomics Builder", roleAbbrev: "MEB", tier: "builder", team: "Industrial Design", branch: "MECH", year: "2nd Year" },
  { id: "bc-39", slug: "ui-ux-systems-designer", role: "UI/UX Systems Designer", roleAbbrev: "UXD", tier: "builder", team: "Industrial Design", branch: "CSE", year: "2nd Year" },
  { id: "bc-40", slug: "kinetic-rig-designer", role: "Kinetic Rig Designer", roleAbbrev: "KRD", tier: "builder", team: "Industrial Design", branch: "MECH", year: "1st Year" },

  // Events & Community Ops (5)
  { id: "bc-41", slug: "workshop-coordinator", role: "Workshop Coordinator", roleAbbrev: "WKC", tier: "ops", team: "Events & Community", branch: "IT", year: "3rd Year" },
  { id: "bc-42", slug: "hackathon-ops-coordinator", role: "Hackathon Ops Coordinator", roleAbbrev: "HOC", tier: "ops", team: "Events & Community", branch: "CSE", year: "2nd Year" },
  { id: "bc-43", slug: "member-onboarding-coordinator", role: "Member Onboarding Coordinator", roleAbbrev: "MOC", tier: "ops", team: "Events & Community", branch: "ECE", year: "2nd Year" },
  { id: "bc-44", slug: "lab-safety-bench-coordinator", role: "Lab Safety & Bench Coordinator", roleAbbrev: "LSC", tier: "ops", team: "Events & Community", branch: "EEE", year: "2nd Year" },
  { id: "bc-45", slug: "outreach-coordinator", role: "Outreach Coordinator", roleAbbrev: "ORC", tier: "ops", team: "Events & Community", branch: "IT", year: "1st Year" },

  // Media Ops (5)
  { id: "bc-46", slug: "photography-coordinator", role: "Photography Coordinator", roleAbbrev: "PHC", tier: "ops", team: "Media", branch: "ECE", year: "3rd Year" },
  { id: "bc-47", slug: "video-reels-producer", role: "Video & Reels Producer", roleAbbrev: "VRP", tier: "ops", team: "Media", branch: "CSE", year: "2nd Year" },
  { id: "bc-48", slug: "technical-documentation-lead", role: "Technical Documentation Coordinator", roleAbbrev: "TDC", tier: "ops", team: "Media", branch: "IT", year: "2nd Year" },
  { id: "bc-49", slug: "graphic-design-coordinator", role: "Graphic Design Coordinator", roleAbbrev: "GDC", tier: "ops", team: "Media", branch: "CSE", year: "2nd Year" },
  { id: "bc-50", slug: "social-media-coordinator", role: "Social Media Coordinator", roleAbbrev: "SMC", tier: "ops", team: "Media", branch: "IT", year: "1st Year" },
];

const members = RAW_ROSTER.map((m) => ({
  id: m.id,
  slug: m.slug,
  name: "Name coming soon",
  role: m.role,
  roleAbbrev: m.roleAbbrev,
  tier: m.tier,
  team: m.team,
  branch: m.branch,
  year: m.year,
  photo: null,
  bio: "",
  skills: [],
  links: {},
}));

// Build deterministic network edges (~120 edges)
const edges = [];
const edgeSet = new Set();
const addEdge = (a, b, kind) => {
  if (a === b) return;
  const key = a < b ? `${a}->${b}` : `${b}->${a}`;
  if (edgeSet.has(key)) return;
  edgeSet.add(key);
  edges.push({ source: a, target: b, kind });
};

const gateway = members[0];
const coreLeads = members.filter((m) => m.tier === "lead");
const domainLeads = members.filter((m) => m.tier === "domain-lead");

// 1. Gateway <-> Core Leads & Domain Leads
coreLeads.forEach((l) => addEdge(gateway.id, l.id, "backbone"));
domainLeads.forEach((dl) => {
  addEdge(gateway.id, dl.id, "backbone");
  coreLeads.forEach((l) => addEdge(l.id, dl.id, "router"));
});

// 2. Domain Lead <-> Team members + intra-team ring connections
for (const dl of domainLeads) {
  const teamMembers = members.filter(
    (m) => m.team === dl.team && (m.tier === "builder" || m.tier === "ops")
  );
  teamMembers.forEach((tm, idx) => {
    addEdge(dl.id, tm.id, "domain");
    if (teamMembers.length > 1) {
      const next = teamMembers[(idx + 1) % teamMembers.length];
      addEdge(tm.id, next.id, "mesh");
    }
    if (teamMembers.length > 4 && idx % 2 === 0) {
      const skip = teamMembers[(idx + 2) % teamMembers.length];
      addEdge(tm.id, skip.id, "mesh");
    }
  });
}

// 3. Cross-team bridge links (makes the mesh look authentically interdisciplinary)
const crossBridges = [
  ["bc-10", "bc-19"], // Autonomous Rover <-> ESP32 Firmware
  ["bc-15", "bc-28"], // ROS2 Nav <-> WebGL 3D
  ["bc-16", "bc-24"], // Sensor Fusion <-> Edge Sensor
  ["bc-13", "bc-35"], // Chassis Fab <-> CAD Enclosures
  ["bc-14", "bc-20"], // Power Systems <-> PCB Layout
  ["bc-17", "bc-36"], // Autonomous Drone <-> 3D Printing
  ["bc-21", "bc-32"], // LoRa RF <-> Cloud MQTT
  ["bc-26", "bc-29"], // IoT Gateway <-> Backend API
  ["bc-27", "bc-39"], // Full-Stack <-> UI/UX Systems
  ["bc-31", "bc-49"], // Frontend UI <-> Graphic Design
  ["bc-41", "bc-46"], // Workshop Coord <-> Photography
  ["bc-42", "bc-47"], // Hackathon Ops <-> Video Reels
  ["bc-48", "bc-33"], // Tech Docs <-> DevTools CLI
  ["bc-40", "bc-12"], // Kinetic Rig <-> Actuator Servo
  ["bc-37", "bc-18"], // Laser Fab <-> Mechanical Assembly
  ["bc-43", "bc-50"], // Onboarding <-> Social Media
];
crossBridges.forEach(([a, b]) => addEdge(a, b, "bridge"));

// Precompute d3-force layout in 1000x760 coordinate space, then normalize to [-1, 1]
const WIDTH = 1000;
const HEIGHT = 760;

const simNodes = members.map((m, idx) => {
  const sectorAngle = TEAM_SECTORS[m.team] ?? 0;
  let r = 0;
  let angle = sectorAngle;
  if (m.tier === "faculty") {
    r = 0;
  } else if (m.tier === "lead") {
    r = 110;
    angle = m.id === "bc-02" ? -Math.PI * 0.35 : Math.PI * 0.65;
  } else if (m.tier === "domain-lead") {
    r = 185;
  } else {
    const teamSiblings = members.filter(
      (x) => x.team === m.team && (x.tier === "builder" || x.tier === "ops")
    );
    const localIdx = teamSiblings.findIndex((x) => x.id === m.id);
    const spread = 0.72;
    const offset =
      teamSiblings.length > 1
        ? ((localIdx / (teamSiblings.length - 1)) - 0.5) * spread
        : 0;
    angle = sectorAngle + offset;
    r = 285 + (idx % 3) * 38;
  }
  return {
    id: m.id,
    tier: m.tier,
    team: m.team,
    targetX: Math.cos(angle) * r,
    targetY: Math.sin(angle) * r * 0.82,
    x: Math.cos(angle) * r,
    y: Math.sin(angle) * r * 0.82,
    fx: m.tier === "faculty" ? 0 : undefined,
    fy: m.tier === "faculty" ? 0 : undefined,
  };
});

const simLinks = edges.map((e) => ({
  source: e.source,
  target: e.target,
  kind: e.kind,
}));

const simulation = forceSimulation(simNodes)
  .force(
    "link",
    forceLink(simLinks)
      .id((d) => d.id)
      .distance((l) =>
        l.kind === "backbone" ? 155 : l.kind === "router" ? 130 : l.kind === "domain" ? 105 : 88
      )
      .strength((l) =>
        l.kind === "backbone" ? 0.45 : l.kind === "domain" ? 0.65 : l.kind === "mesh" ? 0.35 : 0.08
      )
  )
  .force("charge", forceManyBody().strength(-240))
  .force(
    "collide",
    forceCollide().radius((d) =>
      d.tier === "faculty" ? 48 : d.tier === "lead" ? 36 : d.tier === "domain-lead" ? 34 : 27
    )
  )
  .force("x", forceX((d) => d.targetX).strength(0.52))
  .force("y", forceY((d) => d.targetY).strength(0.52))
  .stop();

for (let i = 0; i < 360; i++) {
  simulation.tick();
}

// Compute bounds and normalize cleanly into [-0.88, 0.88] keeping gateway centered
let maxAbsX = 1;
let maxAbsY = 1;
for (const n of simNodes) {
  maxAbsX = Math.max(maxAbsX, Math.abs(n.x));
  maxAbsY = Math.max(maxAbsY, Math.abs(n.y));
}

const positions = {};
for (const n of simNodes) {
  positions[n.id] = {
    x: Number(((n.x / maxAbsX) * 0.86).toFixed(4)),
    y: Number(((n.y / maxAbsY) * 0.84).toFixed(4)),
  };
}

fs.mkdirSync(path.join(process.cwd(), "data"), { recursive: true });
fs.writeFileSync(
  path.join(process.cwd(), "data", "team.json"),
  JSON.stringify(members, null, 2) + "\n",
  "utf8"
);
fs.writeFileSync(
  path.join(process.cwd(), "data", "team-network.json"),
  JSON.stringify(
    {
      width: WIDTH,
      height: HEIGHT,
      positions,
      edges,
    },
    null,
    2
  ) + "\n",
  "utf8"
);

console.log(`Generated ${members.length} members and ${edges.length} network edges.`);
