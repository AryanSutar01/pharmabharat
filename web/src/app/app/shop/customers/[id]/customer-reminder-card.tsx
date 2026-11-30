"use client";

import { useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import { Alert, Badge, Button, Card, CardHeader, buttonClass } from "@/components/ui";
import { recordCustomerCallAction, recordCustomerWhatsAppAction, sendCustomerEmailReminderAction } from "../actions";

export type CustomerReminderProps = {
  customerId: string;
  customerName: string;
  phone?: string;
  email?: string;
  reference?: string;
  medicines?: string;
  reminderDate?: string | null;
  shopName: string;
  shopPhone?: string;
  reminderLogs?: Array<{
    channel: "whatsapp" | "email" | "call";
    sentAt: Date | string;
    status: string;
    note?: string;
  }>;
};

export function CustomerReminderCard({
  customerId,
  customerName,
  phone,
  email,
  reference,
  medicines,
  reminderDate,
  shopName,
  shopPhone,
  reminderLogs = [],
}: CustomerReminderProps) {
  const t = useTranslations("shop");
  const [emailStatus, setEmailStatus] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const cleanPhone = phone?.replace(/\D/g, "");
  const formattedPhone = cleanPhone && cleanPhone.length === 10 ? `91${cleanPhone}` : cleanPhone;

  const reminderMessage = [
    `Namaste ${customerName},`,
    `This is a friendly refill reminder from ${shopName}.`,
    medicines ? `Medicines: ${medicines}` : null,
    reference ? `Doctor / Ref: ${reference}` : null,
    reminderDate ? `Scheduled Refill Date: ${new Date(reminderDate).toLocaleDateString("en-IN")}` : null,
    shopPhone ? `Store Contact: ${shopPhone}` : null,
    `\n(Important Notice: This is an administrative refill reminder only, not medical advice. Please strictly follow your physician's guidance.)`,
  ]
    .filter(Boolean)
    .join("\n");

  const waUrl = formattedPhone ? `https://wa.me/${formattedPhone}?text=${encodeURIComponent(reminderMessage)}` : null;

  const handleWhatsAppClick = () => {
    startTransition(async () => {
      await recordCustomerWhatsAppAction(customerId);
    });
  };

  const handleEmailClick = () => {
    setEmailStatus(null);
    startTransition(async () => {
      const res = await sendCustomerEmailReminderAction(customerId);
      if (res?.ok) {
        setEmailStatus("success");
      } else {
        setEmailStatus(res?.error ?? "failed");
      }
    });
  };

  const handleCallClick = () => {
    startTransition(async () => {
      await recordCustomerCallAction(customerId);
    });
  };

  return (
    <Card className="p-4 sm:p-5">
      <CardHeader
        title={t("reminderSectionTitle")}
        description={t("reminderSectionHint")}
      />

      {emailStatus === "success" ? (
        <div className="mb-3">
          <Alert tone="success" title={t("reminderEmailSent")} />
        </div>
      ) : null}
      {emailStatus && emailStatus !== "success" ? (
        <div className="mb-3">
          <Alert tone="danger" title={t("reminderEmailFailed")} />
        </div>
      ) : null}

      <div className="mb-4 rounded-lg border border-line bg-canvas p-3 text-sm space-y-1.5">
        <p>
          <span className="font-medium text-muted">{t("customerReference")}:</span>{" "}
          <span className="font-semibold">{reference || "—"}</span>
        </p>
        <p>
          <span className="font-medium text-muted">{t("customerMedicines")}:</span>{" "}
          <span>{medicines || "—"}</span>
        </p>
        <p>
          <span className="font-medium text-muted">{t("customerReminderDate")}:</span>{" "}
          <span className="font-semibold text-brand-700">
            {reminderDate ? new Date(reminderDate).toLocaleDateString("en-IN") : "—"}
          </span>
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {waUrl ? (
          <a
            href={waUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={handleWhatsAppClick}
            className={buttonClass("primary", "inline-flex items-center gap-1.5 text-sm bg-emerald-600 hover:bg-emerald-700")}
          >
            <span>💬</span> {t("sendWhatsAppReminder")}
          </a>
        ) : null}

        {email ? (
          <Button
            type="button"
            variant="secondary"
            onClick={handleEmailClick}
            disabled={isPending}
            className="text-sm"
          >
            <span>✉️</span> {isPending ? t("sendingReminder") : t("sendEmailReminder")}
          </Button>
        ) : null}

        {phone ? (
          <a
            href={`tel:${phone}`}
            onClick={handleCallClick}
            className={buttonClass("secondary", "inline-flex items-center gap-1 text-sm")}
          >
            <span>📞</span> {t("call")}
          </a>
        ) : null}
      </div>

      <p className="mt-3 text-xs text-muted italic">
        {t("reminderDisclaimer")}
      </p>

      {reminderLogs.length > 0 ? (
        <div className="mt-4 border-t border-line pt-3">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted mb-2">
            {t("reminderHistory")}
          </p>
          <ul className="space-y-1.5 text-xs">
            {reminderLogs.slice(-4).reverse().map((log, idx) => (
              <li key={idx} className="flex items-center justify-between text-muted">
                <span className="capitalize">
                  <Badge tone={log.channel === "whatsapp" ? "success" : log.channel === "email" ? "info" : "neutral"}>
                    {log.channel}
                  </Badge>
                  {" "}{log.note || log.status}
                </span>
                <span className="tabular-nums">
                  {new Date(log.sentAt).toLocaleDateString("en-IN", { dateStyle: "short", timeStyle: "short" })}
                </span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </Card>
  );
}
