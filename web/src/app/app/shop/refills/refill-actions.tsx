"use client";

import { useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import { buttonClass } from "@/components/ui";
import { markRefillContacted, markRefillWhatsApp, sendRefillEmail } from "./actions";

export function RefillActions({
  customerId,
  customerName,
  phone,
  email,
  productId,
  productName,
  dueOn,
  shopName,
  shopPhone,
  contactedAt,
  emailedAt,
}: {
  customerId: string;
  customerName: string;
  phone?: string;
  email?: string;
  productId: string;
  productName: string;
  dueOn: string;
  shopName: string;
  shopPhone?: string;
  contactedAt?: string | null;
  emailedAt?: string | null;
}) {
  const t = useTranslations("shop");
  const [pending, startTransition] = useTransition();
  const [emailStatus, setEmailStatus] = useState<string | null>(null);

  const cleanPhone = phone?.replace(/\D/g, "");
  const formattedPhone = cleanPhone && cleanPhone.length === 10 ? `91${cleanPhone}` : cleanPhone;

  const reminderMessage = [
    `Namaste ${customerName},`,
    `This is a friendly medicine refill reminder from ${shopName}.`,
    `Medicine: ${productName}`,
    `Refill Due Date: ${dueOn}`,
    shopPhone ? `Store Contact: ${shopPhone}` : null,
    `\n(Important Notice: This is an administrative refill reminder only, not medical advice. Strictly follow your physician's guidance.)`,
  ]
    .filter(Boolean)
    .join("\n");

  const waUrl = formattedPhone ? `https://wa.me/${formattedPhone}?text=${encodeURIComponent(reminderMessage)}` : null;

  const handleWhatsApp = () => {
    startTransition(async () => {
      await markRefillWhatsApp(customerId, productId, dueOn);
    });
  };

  const handleEmail = () => {
    setEmailStatus(null);
    startTransition(async () => {
      const res = await sendRefillEmail(customerId, productId, dueOn);
      if (res?.ok) setEmailStatus("sent");
      else setEmailStatus("failed");
    });
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      {waUrl ? (
        <a
          href={waUrl}
          target="_blank"
          rel="noopener noreferrer"
          onClick={handleWhatsApp}
          className={buttonClass("primary", "px-2.5 py-1 text-xs bg-emerald-600 hover:bg-emerald-700 text-white inline-flex items-center gap-1")}
          title="WhatsApp Reminder"
        >
          <span>💬</span> WhatsApp
        </a>
      ) : null}

      {email && !emailedAt ? (
        <button
          type="button"
          disabled={pending}
          onClick={handleEmail}
          className="rounded-lg border border-line px-2.5 py-1 text-xs font-medium text-brand-700 hover:bg-brand-50 disabled:opacity-50 inline-flex items-center gap-1"
          title="Send Gmail/Email"
        >
          <span>✉️</span> {pending ? t("sendingReminder") : emailStatus === "sent" ? t("sent") : "Email"}
        </button>
      ) : null}

      {phone ? (
        <a
          href={`tel:${phone}`}
          onClick={() => startTransition(async () => void (await markRefillContacted(customerId, productId, dueOn)))}
          className={buttonClass("secondary", "px-2.5 py-1 text-xs inline-flex items-center gap-1")}
        >
          <span>📞</span> {t("call")}
        </a>
      ) : null}

      {!contactedAt && !emailedAt ? (
        <button
          type="button"
          disabled={pending}
          onClick={() => startTransition(async () => void (await markRefillContacted(customerId, productId, dueOn)))}
          className="rounded-lg border border-line px-2.5 py-1 text-xs font-medium text-muted hover:text-ink disabled:opacity-60"
        >
          {pending ? t("marking") : t("markCalled")}
        </button>
      ) : null}
    </div>
  );
}
