"use server";

import { revalidatePath } from "next/cache";
import { isValidObjectId } from "mongoose";
import { requireShop } from "@/lib/retail/guard";
import { markContacted } from "@/lib/retail/refills";
import { connectDB } from "@/lib/db/mongo";
import { Business } from "@/lib/models/business";
import { Customer } from "@/lib/models/customer";
import { Product } from "@/lib/models/product";
import { RefillNudge } from "@/lib/models/refill";
import { sendMail } from "@/lib/mail";
import { customerMedicineReminderEmail } from "@/lib/mail/templates";
import { recordCustomerReminder } from "@/lib/retail/customers";

/** Ticks a customer off the counter's call-list for this refill cycle. */
export async function markRefillContacted(customerId: string, productId: string, dueOn: string) {
  const { business, session } = await requireShop("retail.sell");
  if (!isValidObjectId(customerId) || !isValidObjectId(productId) || !/^\d{4}-\d{2}-\d{2}$/.test(dueOn)) {
    return { error: "invalid" };
  }
  await markContacted(business._id, { customerId, productId, dueOn }, session.user.id);
  await recordCustomerReminder(business._id, customerId, "call", session.user.id, `Refill contacted on ${dueOn}`);
  revalidatePath("/app/shop/refills");
  return { ok: true };
}

/** Sends an immediate refill reminder email for a specific due item */
export async function sendRefillEmail(customerId: string, productId: string, dueOn: string) {
  const { business, session } = await requireShop("retail.sell");
  if (!isValidObjectId(customerId) || !isValidObjectId(productId)) {
    return { error: "invalid" };
  }
  await connectDB();
  const [customer, product, shop] = await Promise.all([
    Customer.findOne({ _id: customerId, businessId: business._id }).lean(),
    Product.findById(productId, { name: 1 }).lean(),
    Business.findById(business._id, { legalName: 1, tradeName: 1, phone: 1 }).lean(),
  ]);

  if (!customer || !customer.email) return { error: "no_email" };
  const shopName = shop?.tradeName || shop?.legalName || "PharmaBharat Medical Store";

  const mail = customerMedicineReminderEmail({
    customerName: customer.name,
    shopName,
    shopPhone: shop?.phone ?? undefined,
    medicines: product?.name || customer.medicines || "Prescription Refill",
    reference: customer.reference ?? undefined,
    reminderDate: dueOn,
  });

  await sendMail({ to: customer.email, ...mail });
  await RefillNudge.updateOne(
    { businessId: business._id, customerId, productId, dueOn },
    { $set: { emailedAt: new Date() } },
    { upsert: true }
  );
  await recordCustomerReminder(business._id, customerId, "email", session.user.id, `Refill reminder email sent for ${product?.name ?? "medicine"}`);
  revalidatePath("/app/shop/refills");
  return { ok: true };
}

/** Ticks a customer off after WhatsApp reminder link is opened */
export async function markRefillWhatsApp(customerId: string, productId: string, dueOn: string) {
  const { business, session } = await requireShop("retail.sell");
  if (!isValidObjectId(customerId) || !isValidObjectId(productId) || !/^\d{4}-\d{2}-\d{2}$/.test(dueOn)) {
    return { error: "invalid" };
  }
  await markContacted(business._id, { customerId, productId, dueOn }, session.user.id);
  await recordCustomerReminder(business._id, customerId, "whatsapp", session.user.id, `WhatsApp refill reminder triggered for ${dueOn}`);
  revalidatePath("/app/shop/refills");
  return { ok: true };
}
