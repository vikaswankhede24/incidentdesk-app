import mongoose from "mongoose";
import { createSchemaOptions } from "./schemaOptions.js";

const settingSchema = new mongoose.Schema(
  {
    _id: { type: String, default: "default" },
    emailAlerts: { type: Boolean, default: true },
    smsAlerts: { type: Boolean, default: false },
    incidentTypes: { type: String, default: "ALL" },
    slackConnected: { type: Boolean, default: true },
    slackWorkspace: { type: String, default: "Acme Corp Workspace" },
    slackAuthorizedBy: { type: String, default: "Jane Doe" },
    slackAuthorizedAt: { type: Date, required: true, default: Date.now },
    defaultChannel: { type: String, default: "#incidents-alerts" },
    criticalMentions: { type: String, default: "@here" },
    zoomDefaultUrl: { type: String, default: "https://zoom.us/j/incidentdesk" },
  },
  createSchemaOptions("Setting"),
);

export const Setting = mongoose.models.Setting || mongoose.model("Setting", settingSchema);
