"use client";

import { useTransition } from "react";
import { useTranslations } from "next-intl";
import { changeExpiryActionStatus } from "./actions";
import type { ExpiryActionStatus } from "@/lib/models/expiry-action";

export function ExpiryClaimStatusButton({
  actionId,
  currentStatus,
}: {
  actionId: string;
  currentStatus: ExpiryActionStatus;
}) {
  const t = useTranslations("shop");
  const [pending, startTransition] = useTransition();

  const nextStatus: Record<ExpiryActionStatus, ExpiryActionStatus | null> = {
    pending: "company_notified",
    company_notified: "approved",
    approved: "completed",
    rejected: null,
    completed: null,
  };

  const next = nextStatus[currentStatus];
  if (!next) return null;

  const nextLabel: Record<string, string> = {
    company_notified: t("markCompanyNotified"),
    approved: t("markApproved"),
    completed: t("markCompleted"),
  };

  return (
    <button
      type="button"
      disabled={pending}
      onClick={() => startTransition(async () => void (await changeExpiryActionStatus(actionId, next)))}
      className="rounded border border-line px-2 py-1 text-xs font-medium text-brand-700 hover:bg-brand-50 disabled:opacity-50"
    >
      {pending ? "…" : nextLabel[next]}
    </button>
  );
}
