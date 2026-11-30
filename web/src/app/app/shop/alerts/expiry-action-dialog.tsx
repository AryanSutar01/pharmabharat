"use client";

import { useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import { Button, Field, Input, Select, Textarea } from "@/components/ui";
import { submitExpiryAction } from "./actions";
import type { ExpiryActionType } from "@/lib/models/expiry-action";

export function ExpiryActionButton({
  productName,
  batchNo,
  expiryDate,
  quantity,
  mrp,
  stockId,
  productId,
}: {
  productName: string;
  batchNo: string;
  expiryDate: string;
  quantity: number;
  mrp?: number;
  stockId?: string;
  productId?: string;
}) {
  const t = useTranslations("shop");
  const [open, setOpen] = useState(false);
  const [actionType, setActionType] = useState<ExpiryActionType>("return");
  const [targetCompany, setTargetCompany] = useState("");
  const [reason, setReason] = useState("");
  const [qty, setQty] = useState(String(quantity));
  const [pending, startTransition] = useTransition();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    startTransition(async () => {
      const res = await submitExpiryAction({
        productName,
        batchNo,
        expiryDate,
        quantity: Number(qty) || 1,
        mrp,
        actionType,
        targetCompany,
        reason,
        stockId,
        productId,
      });
      if (res?.ok) {
        setOpen(false);
      }
    });
  };

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="rounded border border-line px-2 py-1 text-xs text-brand-700 hover:bg-brand-50"
      >
        {t("manageNearExpiry")}
      </button>
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="w-full max-w-md rounded-xl bg-white p-5 shadow-xl space-y-4">
        <div>
          <h3 className="text-base font-semibold text-ink">{t("nearExpiryActionTitle")}</h3>
          <p className="text-xs text-muted">
            {productName} · {t("batch")} {batchNo}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <Field label={t("actionType")}>
            <Select
              name="actionType"
              value={actionType}
              onChange={(e) => setActionType(e.target.value as ExpiryActionType)}
            >
              <option value="return">{t("actionReturnCompany")}</option>
              <option value="replacement">{t("actionReplacement")}</option>
              <option value="transfer">{t("actionTransferStore")}</option>
            </Select>
          </Field>

          <Field label={t("actionTargetEntity")} hint={t("actionTargetHint")}>
            <Input
              value={targetCompany}
              onChange={(e) => setTargetCompany(e.target.value)}
              placeholder="e.g. Cipla / Sun Pharma / CFA Name"
              required
            />
          </Field>

          <Field label={t("actionQuantity")}>
            <Input
              type="number"
              min={1}
              value={qty}
              onChange={(e) => setQty(e.target.value)}
              required
            />
          </Field>

          <Field label={t("actionReasonNotes")}>
            <Textarea
              rows={2}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g. 60-day expiry loss mitigation request"
            />
          </Field>

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setOpen(false)}
              disabled={pending}
            >
              {t("cancel")}
            </Button>
            <Button type="submit" disabled={pending}>
              {pending ? t("saving") : t("submitClaim")}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
