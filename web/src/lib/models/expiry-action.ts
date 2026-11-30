import mongoose, { Schema, type InferSchemaType, type Model } from "mongoose";

export const EXPIRY_ACTION_TYPES = ["return", "replacement", "transfer"] as const;
export type ExpiryActionType = (typeof EXPIRY_ACTION_TYPES)[number];

export const EXPIRY_ACTION_STATUSES = [
  "pending",
  "company_notified",
  "approved",
  "rejected",
  "completed",
] as const;
export type ExpiryActionStatus = (typeof EXPIRY_ACTION_STATUSES)[number];

/**
 * Stage 3 Near-Expiry Management:
 * Tracks Return to Company, Replacement from Manufacturer/CFA/Distributor,
 * or Transfer between stores/distributors to minimize expiry loss.
 */
const expiryActionSchema = new Schema(
  {
    businessId: { type: Schema.Types.ObjectId, ref: "Business", required: true, index: true },
    businessType: { type: String, enum: ["retailer", "wholesaler"], required: true },
    stockId: { type: Schema.Types.ObjectId },
    productId: { type: Schema.Types.ObjectId, ref: "Product" },
    productName: { type: String, required: true, trim: true },
    batchNo: { type: String, required: true, trim: true, uppercase: true },
    expiryDate: { type: Date, required: true },
    quantity: { type: Number, required: true, min: 1 },
    mrp: { type: Number, min: 0 },
    actionType: { type: String, enum: EXPIRY_ACTION_TYPES, required: true },
    targetCompany: { type: String, trim: true },
    reason: { type: String, trim: true, maxlength: 500 },
    status: { type: String, enum: EXPIRY_ACTION_STATUSES, default: "pending" },
    decisionNotes: { type: String, trim: true, maxlength: 500 },
    createdBy: { type: String, required: true },
    resolvedAt: Date,
  },
  { timestamps: true }
);

expiryActionSchema.index({ businessId: 1, status: 1 });
expiryActionSchema.index({ businessId: 1, expiryDate: 1 });

export type ExpiryActionDoc = InferSchemaType<typeof expiryActionSchema> & {
  _id: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
};

export const ExpiryAction: Model<ExpiryActionDoc> =
  (mongoose.models.ExpiryAction as Model<ExpiryActionDoc>) ??
  mongoose.model<ExpiryActionDoc>("ExpiryAction", expiryActionSchema);
