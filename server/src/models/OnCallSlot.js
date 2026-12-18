import crypto from "node:crypto";
import mongoose from "mongoose";
import { createSchemaOptions } from "./schemaOptions.js";

const onCallSlotSchema = new mongoose.Schema(
  {
    _id: { type: String, default: () => crypto.randomUUID() },
    date: { type: Date, required: true },
    label: { type: String, required: true },
    userId: { type: String, required: true },
  },
  createSchemaOptions("OnCallSlot"),
);

onCallSlotSchema.virtual("user", {
  ref: "User",
  localField: "userId",
  foreignField: "_id",
  justOne: true,
});

export const OnCallSlot =
  mongoose.models.OnCallSlot || mongoose.model("OnCallSlot", onCallSlotSchema);
