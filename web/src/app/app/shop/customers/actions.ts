"use server";

import { revalidatePath } from "next/cache";
import { isValidObjectId } from "mongoose";
import { requireShop } from "@/lib/retail/guard";
import { anonymiseCustomer, createCustomer, recordCustomerReminder, updateCustomer } from "@/lib/retail/customers";
import { customerSchema } from "@/lib/validation/customer";
import { connectDB } from "@/lib/db/mongo";
import { Customer } from "@/lib/models/customer";
import { Business } from "@/lib/models/business";
import { sendMail } from "@/lib/mail";
import { customerMedicineReminderEmail } from "@/lib/mail/templates";

export type CustomerState = { ok?: boolean; errors?: Record<string, string>; customerId?: string };

function parse(formData: FormData) {
  return customerSchema.safeParse({
    ...Object.fromEntries(formData),
    conditions: formData.getAll("conditions"),
    consent: formData.get("consent") === "on",
    reminders: formData.get("reminders") === "on",
  });
}

export async function saveCustomer(_: CustomerState, formData: FormData): Promise<CustomerState> {
  const { business, session } = await requireShop("retail.manage");
  const parsed = parse(formData);
  if (!parsed.success) {
    const errors: Record<string, string> = {};
    for (const issue of parsed.error.issues) errors[String(issue.path[0] ?? "form")] = issue.message;
    return { errors };
  }
  if (!parsed.data.consent) return { errors: { consent: "consent_required" } };

  const id = String(formData.get("customerId") ?? "");
  if (id) {
    if (!isValidObjectId(id)) return { errors: { form: "not_found" } };
    const updated = await updateCustomer(business._id, id, parsed.data);
    if (!updated) return { errors: { form: "not_found" } };
    revalidatePath(`/app/shop/customers/${id}`);
    revalidatePath("/app/shop/customers");
    return { ok: true, customerId: id };
  }

  const { customer } = await createCustomer(business._id, parsed.data, session.user.id);
  revalidatePath("/app/shop/customers");
  return { ok: true, customerId: String(customer._id) };
}

/** DPDP erasure — wipes the personal details and scrubs old bills. */
export async function deleteCustomer(customerId: string) {
  const { business } = await requireShop("retail.manage");
  if (!isValidObjectId(customerId)) return { error: "invalid" };
  const done = await anonymiseCustomer(business._id, customerId);
  revalidatePath("/app/shop/customers");
  return done ? { ok: true } : { error: "not_found" };
}

/** Sends an explicit medicine reminder via Email/Gmail to the customer and logs delivery */
export async function sendCustomerEmailReminderAction(customerId: string) {
  const { business, session } = await requireShop("retail.manage");
  if (!isValidObjectId(customerId)) return { error: "invalid" };
  await connectDB();
  const customer = await Customer.findOne({ _id: customerId, businessId: business._id, status: "active" }).lean();
  if (!customer || !customer.email) return { error: "no_email" };

  const shop = await Business.findById(business._id, { legalName: 1, tradeName: 1, phone: 1 }).lean();
  const shopName = shop?.tradeName || shop?.legalName || "PharmaBharat Medical Store";

  const mail = customerMedicineReminderEmail({
    customerName: customer.name,
    shopName,
    shopPhone: shop?.phone ?? undefined,
    medicines: customer.medicines || "Prescribed medicines",
    reference: customer.reference ?? undefined,
    reminderDate: customer.reminderDate ? new Date(customer.reminderDate).toLocaleDateString("en-IN") : undefined,
  });

  await sendMail({ to: customer.email, ...mail });
  await recordCustomerReminder(business._id, customerId, "email", session.user.id, "Direct medicine reminder sent");
  revalidatePath(`/app/shop/customers/${customerId}`);
  return { ok: true };
}

/** Logs a WhatsApp reminder dispatched to the customer */
export async function recordCustomerWhatsAppAction(customerId: string) {
  const { business, session } = await requireShop("retail.manage");
  if (!isValidObjectId(customerId)) return { error: "invalid" };
  await recordCustomerReminder(business._id, customerId, "whatsapp", session.user.id, "WhatsApp reminder link triggered");
  revalidatePath(`/app/shop/customers/${customerId}`);
  return { ok: true };
}

/** Logs a Phone Call reminder to the customer */
export async function recordCustomerCallAction(customerId: string) {
  const { business, session } = await requireShop("retail.manage");
  if (!isValidObjectId(customerId)) return { error: "invalid" };
  await recordCustomerReminder(business._id, customerId, "call", session.user.id, "Phone call reminder placed");
  revalidatePath(`/app/shop/customers/${customerId}`);
  return { ok: true };
}
