export const SERVICES = [
  "Paygate (Checkout)",
  "Auth API",
  "Database Cluster",
  "CDN / Asset Delivery",
  "Infrastructure / K8s",
] as const;

export const STATUSES = ["OPEN", "INVESTIGATING", "RESOLVED", "CLOSED"] as const;
export const SEVERITIES = ["CRITICAL", "HIGH", "MEDIUM", "LOW"] as const;

export const PAGE_SIZE = 4;
