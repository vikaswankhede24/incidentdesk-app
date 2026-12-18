import crypto from "node:crypto";
import mongoose from "mongoose";
import { createSchemaOptions } from "./schemaOptions.js";

const userSchema = new mongoose.Schema(
  {
    _id: { type: String, default: () => crypto.randomUUID() },
    email: { type: String, required: true, unique: true, trim: true, lowercase: true },
    passwordHash: { type: String, required: true },
    name: { type: String, required: true, trim: true },
    role: { type: String, required: true, default: "Engineer" },
    initials: { type: String, required: true },
    slackHandle: { type: String, required: true },
    timezone: { type: String, required: true, default: "America/New_York (EDT)" },
    availability: { type: String, required: true, default: "AVAILABLE" },
    phone: { type: String, default: null },
  },
  createSchemaOptions("User"),
);

export const User = mongoose.models.User || mongoose.model("User", userSchema);
