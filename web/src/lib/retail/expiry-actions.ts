import "server-only";
import mongoose from "mongoose";
import { connectDB } from "@/lib/db/mongo";
import { ExpiryAction, type ExpiryActionType, type ExpiryActionStatus } from "@/lib/models/expiry-action";

export type NewExpiryActionInput = {
  businessType: "retailer" | "wholesaler";
  productId?: string;
  stockId?: string;
  productName: string;
  batchNo: string;
  expiryDate: Date | string;
  quantity: number;
  mrp?: number;
  actionType: ExpiryActionType;
  targetCompany?: string;
  reason?: string;
};

export async function createExpiryAction(
  businessId: mongoose.Types.ObjectId,
  input: NewExpiryActionInput,
  userId: string
) {
  await connectDB();
  const doc = await ExpiryAction.create({
    businessId,
    businessType: input.businessType,
    productId: input.productId && mongoose.isValidObjectId(input.productId) ? new mongoose.Types.ObjectId(input.productId) : undefined,
    stockId: input.stockId && mongoose.isValidObjectId(input.stockId) ? new mongoose.Types.ObjectId(input.stockId) : undefined,
    productName: input.productName,
    batchNo: input.batchNo,
    expiryDate: new Date(input.expiryDate),
    quantity: input.quantity,
    mrp: input.mrp,
    actionType: input.actionType,
    targetCompany: input.targetCompany,
    reason: input.reason,
    status: "pending",
    createdBy: userId,
  });
  return doc.toObject();
}

export async function listExpiryActions(
  businessId: mongoose.Types.ObjectId,
  opts: { status?: ExpiryActionStatus; limit?: number } = {}
) {
  await connectDB();
  const filter: Record<string, unknown> = { businessId };
  if (opts.status) filter.status = opts.status;
  return ExpiryAction.find(filter).sort({ createdAt: -1 }).limit(opts.limit ?? 100).lean();
}

export async function updateExpiryActionStatus(
  businessId: mongoose.Types.ObjectId,
  actionId: string,
  status: ExpiryActionStatus,
  decisionNotes?: string
) {
  await connectDB();
  const resolvedAt = status === "completed" || status === "rejected" || status === "approved" ? new Date() : undefined;
  await ExpiryAction.updateOne(
    { _id: actionId, businessId },
    {
      $set: {
        status,
        decisionNotes,
        ...(resolvedAt ? { resolvedAt } : {}),
      },
    }
  );
  return true;
}
