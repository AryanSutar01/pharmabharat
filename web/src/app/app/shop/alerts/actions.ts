"use server";

import { revalidatePath } from "next/cache";
import { isValidObjectId } from "mongoose";
import { setReorderLevel } from "@/lib/retail/alerts";
import { requireShop } from "@/lib/retail/guard";
import { createExpiryAction, updateExpiryActionStatus } from "@/lib/retail/expiry-actions";
import type { ExpiryActionStatus, ExpiryActionType } from "@/lib/models/expiry-action";

/** The shop overrides the computed reorder level, or hands it back to us. */
export async function saveReorderLevel(productId: string, level: number | null) {
  const { business } = await requireShop("retail.manage");
  if (!isValidObjectId(productId)) return { error: "invalid" };
  if (level !== null && (!Number.isInteger(level) || level < 0 || level > 100_000)) return { error: "invalid" };
  await setReorderLevel(business._id, productId, level);
  revalidatePath("/app/shop/alerts");
  return { ok: true };
}

/** Initiates a Return to Company, Replacement, or Transfer for a near-expiry batch */
export async function submitExpiryAction(input: {
  productName: string;
  batchNo: string;
  expiryDate: string;
  quantity: number;
  mrp?: number;
  actionType: ExpiryActionType;
  targetCompany?: string;
  reason?: string;
  stockId?: string;
  productId?: string;
}) {
  const { business, session } = await requireShop("retail.manage");
  if (!input.productName || !input.batchNo || !input.quantity || input.quantity <= 0) {
    return { error: "invalid" };
  }
  await createExpiryAction(
    business._id,
    {
      ...input,
      businessType: "retailer",
    },
    session.user.id
  );
  revalidatePath("/app/shop/alerts");
  return { ok: true };
}

/** Updates near-expiry claim status (e.g. company notified, approved, replaced, completed) */
export async function changeExpiryActionStatus(actionId: string, status: ExpiryActionStatus, decisionNotes?: string) {
  const { business } = await requireShop("retail.manage");
  if (!isValidObjectId(actionId)) return { error: "invalid" };
  await updateExpiryActionStatus(business._id, actionId, status, decisionNotes);
  revalidatePath("/app/shop/alerts");
  return { ok: true };
}
