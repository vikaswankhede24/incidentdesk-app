import crypto from "node:crypto";
import mongoose from "mongoose";
import { createSchemaOptions } from "./schemaOptions.js";

const alertChannelSchema = new mongoose.Schema(
  {
    _id: { type: String, default: () => crypto.randomUUID() },
    type: { type: String, required: true },
    value: { type: String, required: true },
    label: { type: String, required: true },
    verified: { type: Boolean, default: true },
    primary: { type: Boolean, default: false },
  },
  createSchemaOptions("AlertChannel"),
);

export const AlertChannel =
  mongoose.models.AlertChannel || mongoose.model("AlertChannel", alertChannelSchema);
