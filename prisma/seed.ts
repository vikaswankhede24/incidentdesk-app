import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

function ago(minutes: number) {
  return new Date(Date.now() - minutes * 60 * 1000);
}

function todayAt(hours: number, minutes: number) {
  const d = new Date();
  d.setHours(hours, minutes, 0, 0);
  return d;
}

function mondayOfThisWeek() {
  const d = new Date();
  const day = d.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diff);
  d.setHours(0, 0, 0, 0);
  return d;
}

async function main() {
  await prisma.incidentUpdate.deleteMany();
  await prisma.incident.deleteMany();
  await prisma.onCallSlot.deleteMany();
  await prisma.escalationPolicy.deleteMany();
  await prisma.alertChannel.deleteMany();
  await prisma.setting.deleteMany();
  await prisma.user.deleteMany();

  const passwordHash = await bcrypt.hash("password123", 10);

  const users = [
    {
      id: "jane",
      email: "jane.d@incidentdesk.com",
      name: "Jane Doe",
      role: "Engineer",
      initials: "JD",
      slackHandle: "@janed",
      timezone: "America/New_York (EDT)",
      availability: "AVAILABLE",
    },
    {
      id: "alex",
      email: "alex.m@incidentdesk.com",
      name: "Alex Mitchell",
      role: "Principal Platform Engineer",
      initials: "AM",
      slackHandle: "@alexm",
      timezone: "America/New_York (EDT)",
      availability: "ON_CALL",
    },
    {
      id: "sarah",
      email: "sarah.k@incidentdesk.com",
      name: "Sarah Kim",
      role: "Senior Backend Engineer",
      initials: "SK",
      slackHandle: "@skim",
      timezone: "Asia/Seoul (KST)",
      availability: "AVAILABLE",
    },
    {
      id: "james",
      email: "james.w@incidentdesk.com",
      name: "James Wilson",
      role: "DevOps Engineer",
      initials: "JW",
      slackHandle: "@jwilson",
      timezone: "Europe/London (BST)",
      availability: "IN_MEETING",
    },
    {
      id: "lisa",
      email: "lisa.z@incidentdesk.com",
      name: "Lisa Zhang",
      role: "Full Stack Engineer",
      initials: "LZ",
      slackHandle: "@lzhang",
      timezone: "America/Los_Angeles (PDT)",
      availability: "AVAILABLE",
    },
    {
      id: "marcus",
      email: "marcus.j@incidentdesk.com",
      name: "Marcus Johnson",
      role: "Backend Engineer",
      initials: "MJ",
      slackHandle: "@mjohnson",
      timezone: "America/New_York (EDT)",
      availability: "OFF_HOURS",
    },
    {
      id: "emma",
      email: "emma.r@incidentdesk.com",
      name: "Emma Rodriguez",
      role: "QA Engineer",
      initials: "ER",
      slackHandle: "@emma_r",
      timezone: "America/New_York (EDT)",
      availability: "AVAILABLE",
    },
  ];

  for (const user of users) {
    await prisma.user.create({ data: { ...user, passwordHash } });
  }

  const featured = [
    {
      id: "inc-2045",
      number: "INC-2045",
      title: "Payment Gateway Timeout - Stripe API",
      description:
        "Internal infrastructure is failing to complete the TLS handshake with Stripe's API. This is causing all checkout attempts to fail with a 504 Gateway Timeout. The issue appears localized to our North America production cluster.",
      status: "INVESTIGATING",
      severity: "CRITICAL",
      service: "Paygate (Checkout)",
      ownerId: "alex",
      reporterId: "alex",
      createdAt: ago(14),
      acknowledgedAt: ago(12),
      affectedUsersPerMin: 1200,
      slackChannel: "#inc-payment-gate",
      zoomBridge: "https://zoom.us/j/20452045",
    },
    {
      id: "inc-2042",
      number: "INC-2042",
      title: "Database High Latency in us-east-1",
      description: "Read replicas showing delayed replication.",
      status: "OPEN",
      severity: "HIGH",
      service: "Database Cluster",
      ownerId: null,
      reporterId: "james",
      createdAt: ago(42),
    },
    {
      id: "inc-2039",
      number: "INC-2039",
      title: "Broken CSS in Checkout Page (Safari)",
      description: "Visual bug reported by multiple users.",
      status: "RESOLVED",
      severity: "MEDIUM",
      service: "CDN / Asset Delivery",
      ownerId: "sarah",
      reporterId: "emma",
      createdAt: ago(180),
      resolvedAt: ago(40),
    },
    {
      id: "inc-2038",
      number: "INC-2038",
      title: "Typo in Terms of Service",
      description: "Legal request to update paragraph 4.",
      status: "CLOSED",
      severity: "LOW",
      service: "Auth API",
      ownerId: "jane",
      reporterId: "jane",
      createdAt: ago(300),
      resolvedAt: ago(240),
    },
    {
      id: "inc-2044",
      number: "INC-2044",
      title: "Auth API elevated 5xx in us-west-2",
      description: "Token exchange endpoints returning 503 during peak traffic.",
      status: "INVESTIGATING",
      severity: "CRITICAL",
      service: "Auth API",
      ownerId: "sarah",
      reporterId: "james",
      createdAt: ago(28),
    },
  ];

  // MongoDB: store empty fields as explicit null so null filters can match them.
  const empty = { ownerId: null, acknowledgedAt: null, resolvedAt: null };

  for (const incident of featured) {
    await prisma.incident.create({ data: { ...empty, ...incident } });
  }

  const extraOpen = [
    ["INC-2041", "Queue backlog on payments workers", "HIGH", "Paygate (Checkout)", "lisa"],
    ["INC-2040", "K8s node pressure in prod-a", "HIGH", "Infrastructure / K8s", "james"],
    ["INC-2037", "CDN cache miss storm on assets", "MEDIUM", "CDN / Asset Delivery", "lisa"],
    ["INC-2036", "Slow queries on orders replica", "MEDIUM", "Database Cluster", "marcus"],
    ["INC-2035", "Webhook retries saturating egress", "HIGH", "Paygate (Checkout)", "alex"],
    ["INC-2034", "Session store memory spike", "MEDIUM", "Auth API", "sarah"],
    ["INC-2033", "Feature flag service timeouts", "LOW", "Infrastructure / K8s", "jane"],
  ] as const;

  let mins = 55;
  for (const [number, title, severity, service, ownerId] of extraOpen) {
    await prisma.incident.create({
      data: {
        ...empty,
        number,
        title,
        description: `${title} — auto-seeded active incident.`,
        status: "OPEN",
        severity,
        service,
        ownerId,
        reporterId: "emma",
        createdAt: ago(mins),
      },
    });
    mins += 18;
  }

  const resolvedToday = [
    ["INC-2031", "Checkout retry storm", "HIGH", "Paygate (Checkout)", 165, "sarah"],
    ["INC-2030", "Auth JWKS cache miss", "MEDIUM", "Auth API", 90, "alex"],
    ["INC-2029", "DB failover drill leftover", "LOW", "Database Cluster", 40, "james"],
    ["INC-2027", "Empty search results on help", "LOW", "CDN / Asset Delivery", 55, "emma"],
    ["INC-2026", "Pod CrashLoop on ingest", "HIGH", "Infrastructure / K8s", 210, "lisa"],
    ["INC-2024", "Rate limiter false positives", "MEDIUM", "Auth API", 120, "marcus"],
    ["INC-2023", "Stripe webhook signature mismatch", "CRITICAL", "Paygate (Checkout)", 180, "alex"],
    ["INC-2022", "Stale feature banner", "LOW", "CDN / Asset Delivery", 30, "jane"],
  ] as const;

  for (const [number, title, severity, service, duration, ownerId] of resolvedToday) {
    const resolvedAt = ago(20 + Number(number.slice(-2)));
    await prisma.incident.create({
      data: {
        ...empty,
        number,
        title,
        description: `${title} — resolved today.`,
        status: "RESOLVED",
        severity,
        service,
        ownerId,
        reporterId: "jane",
        createdAt: new Date(resolvedAt.getTime() - duration * 60 * 1000),
        resolvedAt,
      },
    });
  }

  const archive = [
    {
      number: "INC-2032",
      title: "Checkout Latency Spike - EU West",
      description: "Service timeout due to cache eviction.",
      status: "RESOLVED",
      severity: "CRITICAL",
      service: "Paygate (Checkout)",
      ownerId: "sarah",
      createdAt: ago(60 * 24 * 2 + 45),
      resolvedAt: ago(60 * 24 * 2),
    },
    {
      number: "INC-2028",
      title: "API Documentation Typo",
      description: "Endpoint description incorrect.",
      status: "CLOSED",
      severity: "LOW",
      service: "Auth API",
      ownerId: "alex",
      createdAt: ago(60 * 24 * 3 + 12),
      resolvedAt: ago(60 * 24 * 3),
    },
    {
      number: "INC-2025",
      title: "Webhook Delivery Failure",
      description: "Payload size limit reached.",
      status: "RESOLVED",
      severity: "HIGH",
      service: "Paygate (Checkout)",
      ownerId: "jane",
      createdAt: ago(60 * 24 * 4 + 192),
      resolvedAt: ago(60 * 24 * 4),
    },
    {
      number: "INC-2021",
      title: "Broken Images in Blog",
      description: "S3 bucket permissions issue.",
      status: "CLOSED",
      severity: "MEDIUM",
      service: "CDN / Asset Delivery",
      ownerId: "sarah",
      createdAt: ago(60 * 24 * 5 + 65),
      resolvedAt: ago(60 * 24 * 5),
    },
  ];

  for (const incident of archive) {
    await prisma.incident.create({
      data: {
        ...empty,
        ...incident,
        reporterId: "emma",
      },
    });
  }

  await prisma.incidentUpdate.createMany({
    data: [
      {
        incidentId: "inc-2045",
        type: "CREATED",
        body: "System alert triggered by Grafana: Checkout Success Rate < 10% in the last 5 minutes.",
        createdAt: ago(14),
        authorId: null,
      },
      {
        incidentId: "inc-2045",
        type: "ASSIGNMENT",
        body: "Incident was assigned to Alex M. from On-call Pool.",
        createdAt: ago(12),
        authorId: "jane",
      },
      {
        incidentId: "inc-2045",
        type: "STATUS:INVESTIGATING",
        body: "Alex M. identified a potential root cause in the egress proxy configuration. Investigating logs for recent deployments.",
        createdAt: ago(10),
        authorId: "alex",
      },
    ],
  });

  const monday = mondayOfThisWeek();
  const labels = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  for (let i = 0; i < 7; i++) {
    const date = new Date(monday);
    date.setDate(monday.getDate() + i);
    await prisma.onCallSlot.create({
      data: {
        date,
        label: `${labels[i]} ${date.getDate()}`,
        userId: i < 4 ? "alex" : "sarah",
      },
    });
  }

  await prisma.escalationPolicy.createMany({
    data: [
      {
        name: "Standard On-Call",
        status: "ACTIVE",
        description: "Default policy for P2 and P3 incidents.",
        steps: JSON.stringify(["On-Call Engineer", "Team Lead (15m)", "VP Eng (30m)"]),
      },
      {
        name: "Critical Incident",
        status: "PAUSED",
        description: "Immediate escalation for P0/P1 system-wide outages.",
        steps: JSON.stringify(["SWAT Team", "CTO (5m)", "Broadcast (10m)"]),
      },
    ],
  });

  await prisma.alertChannel.createMany({
    data: [
      {
        type: "EMAIL",
        value: "alice@acme.com",
        label: "Primary",
        verified: true,
        primary: true,
      },
      {
        type: "SMS",
        value: "+1 (555) 123-4567",
        label: "SMS",
        verified: true,
        primary: false,
      },
    ],
  });

  await prisma.setting.create({
    data: {
      slackAuthorizedAt: new Date("2023-10-12T12:00:00Z"),
      zoomDefaultUrl: "https://zoom.us/j/incidentdesk",
    },
  });

  void todayAt;
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
