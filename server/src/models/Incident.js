import crypto from "node:crypto";
import mongoose from "mongoose";
import { createSchemaOptions } from "./schemaOptions.js";

const incidentSchema = new mongoose.Schema(
  {
    _id: { type: String, default: () => crypto.randomUUID() },
    number: { type: String, required: true, unique: true },
    title: { type: String, required: true, trim: true },
    description: { type: String, required: true, trim: true },
    status: { type: String, required: true, default: "OPEN" },
    severity: { type: String, required: true },
    service: { type: String, required: true },
    affectedUsersPerMin: { type: Number, default: null },
    slackChannel: { type: String, default: null },
    zoomBridge: { type: String, default: null },
    createdAt: { type: Date, default: Date.now },
    acknowledgedAt: { type: Date, default: null },
    resolvedAt: { type: Date, default: null },
    ownerId: { type: String, default: null },
    reporterId: { type: String, required: true },
  },
  createSchemaOptions("Incident"),
);

incidentSchema.virtual("owner", {
  ref: "User",
  localField: "ownerId",
  foreignField: "_id",
  justOne: true,
});

incidentSchema.virtual("reporter", {
  ref: "User",
  localField: "reporterId",
  foreignField: "_id",
  justOne: true,
});

incidentSchema.virtual("updates", {
  ref: "IncidentUpdate",
  localField: "_id",
  foreignField: "incidentId",
});

export const Incident = mongoose.models.Incident || mongoose.model("Incident", incidentSchema);
