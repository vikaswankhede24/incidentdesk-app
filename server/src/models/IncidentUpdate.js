import crypto from "node:crypto";
import mongoose from "mongoose";
import { createSchemaOptions } from "./schemaOptions.js";

const incidentUpdateSchema = new mongoose.Schema(
  {
    _id: { type: String, default: () => crypto.randomUUID() },
    incidentId: { type: String, required: true, index: true },
    type: { type: String, required: true },
    body: { type: String, required: true },
    createdAt: { type: Date, default: Date.now },
    authorId: { type: String, default: null },
  },
  createSchemaOptions("IncidentUpdate"),
);

incidentUpdateSchema.virtual("author", {
  ref: "User",
  localField: "authorId",
  foreignField: "_id",
  justOne: true,
});

export const IncidentUpdate =
  mongoose.models.IncidentUpdate || mongoose.model("IncidentUpdate", incidentUpdateSchema);
