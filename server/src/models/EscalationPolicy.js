import crypto from "node:crypto";
import mongoose from "mongoose";
import { createSchemaOptions } from "./schemaOptions.js";

const escalationPolicySchema = new mongoose.Schema(
  {
    _id: { type: String, default: () => crypto.randomUUID() },
    name: { type: String, required: true },
    status: { type: String, required: true, default: "ACTIVE" },
    description: { type: String, default: "" },
    steps: { type: String, required: true },
  },
  createSchemaOptions("EscalationPolicy"),
);

export const EscalationPolicy =
  mongoose.models.EscalationPolicy || mongoose.model("EscalationPolicy", escalationPolicySchema);
