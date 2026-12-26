"use client";

import { useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Camera, Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Field } from "@/components/app/primitives";
import { readReceipt, RECEIPT_ACCEPT } from "@/components/app/receipt-input";
import { createTransaction, updateTransaction } from "@/actions/transaction";
import { transactionSchema } from "@/app/lib/schema";
import { formatMoney, fromDateInput, toDateInput } from "@/lib/format";

export function AddTransactionForm({ accounts, categories, editMode = false, initialData = null }) {
  const router = useRouter();
  const fileInput = useRef(null);
  const [scanning, setScanning] = useState(false);

  const { register, handleSubmit, formState: { errors, isSubmitting }, watch, setValue } = useForm({
    resolver: zodResolver(transactionSchema),
    defaultValues:
      editMode && initialData
        ? {
            type: initialData.type,
            amount: initialData.amount.toString(),
            description: initialData.description ?? "",
            accountId: initialData.accountId,
            category: initialData.category,
            date: new Date(initialData.date),
            isRecurring: initialData.isRecurring,
            recurringInterval: initialData.recurringInterval ?? undefined,
          }
        : {
            type: "EXPENSE",
            amount: "",
            description: "",
            accountId: accounts.find((a) => a.isDefault)?.id ?? accounts[0]?.id,
            category: "",
            date: fromDateInput(toDateInput(new Date())),
            isRecurring: false,
          },
  });

  const type = watch("type");
  const date = watch("date");
  const isRecurring = watch("isRecurring");

  const onSubmit = async (data) => {
    const payload = { ...data, amount: parseFloat(data.amount) };
    try {
      const result = editMode
        ? await updateTransaction(initialData.id, payload)
        : await createTransaction(payload);
      toast.success(editMode ? "Transaction updated" : "Transaction created");
      router.push(`/account/${result.data.accountId}`);
      router.refresh();
    } catch (error) {
      toast.error(error.message || "Couldn't save the transaction");
    }
  };

  const onScan = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setScanning(true);
    const data = await readReceipt(file);
    setScanning(false);
    if (data.error) return toast.error(data.error);
    setValue("type", "EXPENSE");
    setValue("amount", String(data.amount));
    if (data.date) setValue("date", fromDateInput(data.date));
    setValue("description", [data.merchantName, data.description].filter(Boolean).join(" — "));
    if (categories.some((c) => c.id === data.category)) setValue("category", data.category);
    toast.success("Receipt read. Check the details before saving.");
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="panel grid gap-4 sm:grid-cols-2">
      {!editMode && (
        <div className="sm:col-span-2">
          <input ref={fileInput} type="file" className="hidden" accept={RECEIPT_ACCEPT} onChange={onScan} />
          <Button type="button" variant="secondary" className="w-full" disabled={scanning} onClick={() => fileInput.current.click()}>
            {scanning ? <Loader2 className="h-4 w-4 animate-spin" /> : <Camera className="h-4 w-4" />}
            {scanning ? "Scanning receipt…" : "Scan Receipt with AI"}
          </Button>
        </div>
      )}

      <Field label="Type" error={errors.type?.message}>
        <select className="control" {...register("type", { onChange: () => setValue("category", "") })}>
          <option value="EXPENSE">Expense</option>
          <option value="INCOME">Income</option>
        </select>
      </Field>

      <Field label="Category" error={errors.category?.message}>
        {/* Controlled: the options change with the type and after a scan. */}
        <select className="control" value={watch("category")} onChange={(e) => setValue("category", e.target.value, { shouldValidate: true })}>
          <option value="">Select category</option>
          {categories.filter((c) => c.type === type).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </Field>

      <Field label="Amount" error={errors.amount?.message}>
        <input className="control font-mono" type="number" step="0.01" min="0.01" placeholder="0.00" {...register("amount")} />
      </Field>

      <Field label="Account" error={errors.accountId?.message}>
        <select className="control" {...register("accountId")}>
          {accounts.map((a) => <option key={a.id} value={a.id}>{a.name} ({formatMoney(a.balance)})</option>)}
        </select>
      </Field>

      <Field label="Date" error={errors.date?.message} className="sm:col-span-2">
        <input
          className="control font-mono"
          type="date"
          min="1900-01-01"
          max={toDateInput(new Date())}
          value={date ? toDateInput(date) : ""}
          onChange={(e) => setValue("date", e.target.value ? fromDateInput(e.target.value) : undefined, { shouldValidate: true })}
        />
      </Field>

      <Field label="Description" error={errors.description?.message} className="sm:col-span-2">
        <input className="control" placeholder="Merchant or note" {...register("description")} />
      </Field>

      <div className="flex items-center justify-between gap-4 rounded border border-border p-4 sm:col-span-2">
        <div>
          <p className="text-label-lg">Recurring transaction</p>
          <p className="text-body-sm text-muted-foreground">Repeat this automatically on a schedule.</p>
        </div>
        <Switch checked={isRecurring} onCheckedChange={(v) => setValue("isRecurring", v)} aria-label="Recurring transaction" />
      </div>

      {isRecurring && (
        <Field label="Repeats" error={errors.recurringInterval?.message} className="sm:col-span-2">
          <select className="control" {...register("recurringInterval", { setValueAs: (v) => v || undefined })}>
            <option value="">Select interval</option>
            <option value="DAILY">Daily</option>
            <option value="WEEKLY">Weekly</option>
            <option value="MONTHLY">Monthly</option>
            <option value="YEARLY">Yearly</option>
          </select>
        </Field>
      )}

      <div className="flex justify-end gap-2 border-t border-border pt-4 sm:col-span-2">
        <Button type="button" variant="outline" onClick={() => router.back()}>Cancel</Button>
        <Button type="submit" disabled={isSubmitting || scanning}>
          {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
          {editMode ? "Update Transaction" : "Create Transaction"}
        </Button>
      </div>
    </form>
  );
}
