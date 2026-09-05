"use client";

import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { CalendarIcon, Loader2 } from "lucide-react";
import { format } from "date-fns";
import { useRouter, useSearchParams } from "next/navigation";
import useFetch from "@/hooks/use-fetch";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";

import { Calendar } from "@/components/ui/calendar";
import { cn } from "@/lib/utils";

import {
  createTransaction,
  updateTransaction,
} from "@/actions/transaction";

import { transactionSchema } from "@/app/lib/schema";
import { ReceiptScanner } from "./recipt-scanner";

export function AddTransactionForm({
  accounts,
  categories,
  editMode = false,
  initialData = null,
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const editId = searchParams.get("edit");

  const {
    register,
    handleSubmit,
    formState: { errors },
    watch,
    setValue,
    getValues,
    reset,
  } = useForm({
    resolver: zodResolver(transactionSchema),

    defaultValues:
      editMode && initialData
        ? {
            type: initialData.type,
            amount: initialData.amount.toString(),
            description: initialData.description,
            accountId: initialData.accountId,
            category: initialData.category,
            date: new Date(initialData.date),
            isRecurring: initialData.isRecurring,

            ...(initialData.recurringInterval && {
              recurringInterval: initialData.recurringInterval,
            }),
          }
        : {
            type: "EXPENSE",
            amount: "",
            description: "",
            accountId: accounts.find((ac) => ac.isDefault)?.id,
            date: new Date(),
            isRecurring: false,
          },
  });

  const {
    loading: transactionLoading,
    fn: transactionFn,
    data: transactionResult,
  } = useFetch(editMode ? updateTransaction : createTransaction);

  const onSubmit = (data) => {
    const formData = {
      ...data,
      amount: parseFloat(data.amount),
    };

    if (editMode) {
      transactionFn(editId, formData);
    } else {
      transactionFn(formData);
    }
  };

  // Receipt Scanner
  const handleScanComplete = (scannedData) => {
    if (scannedData) {
      setValue("amount", scannedData.amount.toString());

      if (scannedData.date) {
        setValue("date", new Date(scannedData.date));
      }

      if (scannedData.description) {
        setValue("description", scannedData.description);
      }

      if (scannedData.category) {
        setValue("category", scannedData.category);
      }

      toast.success("Receipt scanned successfully");
    }
  };

  useEffect(() => {
    if (transactionResult?.success && !transactionLoading) {
      toast.success(
        editMode
          ? "Transaction updated successfully"
          : "Transaction created successfully"
      );

      reset();
      router.push(`/account/${transactionResult.data.accountId}`);
    }
  }, [transactionResult, transactionLoading, editMode]);

  const type = watch("type");
  const isRecurring = watch("isRecurring");
  const date = watch("date");
  const category = watch("category");
  const accountId = watch("accountId");
  const recurringInterval = watch("recurringInterval");

  const [dateOpen, setDateOpen] = useState(false);

  const filteredCategories = categories.filter(
    (category) => category.type === type
  );

  return (
    <div className="max-w-3xl mx-auto px-5 pb-12">
      {/* Heading */}
      <div className="flex justify-center md:justify-normal mb-8 pt-6">
        <h1 className="text-5xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
          {editMode ? "Edit Transaction" : "Add Transaction"}
        </h1>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">

        {/* Receipt Scanner */}
        {!editMode && (
          <ReceiptScanner onScanComplete={handleScanComplete} />
        )}

        {/* Type */}
        <div className="space-y-2">
          <label className="text-sm font-medium">Type</label>

          <Select
            items={[
              { value: "EXPENSE", label: "Expense" },
              { value: "INCOME", label: "Income" },
            ]}
            onValueChange={(value) => setValue("type", value)}
            value={type ?? ""}
          >
            <SelectTrigger>
              <SelectValue placeholder="Select type" />
            </SelectTrigger>

            <SelectContent>
              <SelectItem value="EXPENSE">Expense</SelectItem>
              <SelectItem value="INCOME">Income</SelectItem>
            </SelectContent>
          </Select>

          {errors.type && (
            <p className="text-sm text-red-500">
              {errors.type.message}
            </p>
          )}
        </div>

        {/* Amount and Account */}
        <div className="grid gap-6 md:grid-cols-2">

          {/* Amount */}
          <div className="space-y-2">
            <label className="text-sm font-medium">Amount</label>

            <Input
              type="number"
              step="0.01"
              placeholder="0.00"
              {...register("amount")}
            />

            {errors.amount && (
              <p className="text-sm text-red-500">
                {errors.amount.message}
              </p>
            )}
          </div>

          {/* Account */}
          <div className="space-y-2">
            <label className="text-sm font-medium">Account</label>

            <Select
              items={accounts.map((account) => ({
                value: account.id,
                label: `${account.name} ($${parseFloat(
                  account.balance
                ).toFixed(2)})`,
              }))}
              onValueChange={(value) =>
                setValue("accountId", value)
              }
              value={accountId ?? ""}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select account" />
              </SelectTrigger>

              <SelectContent>
                {accounts.map((account) => (
                  <SelectItem key={account.id} value={account.id}>
                    {account.name} ($
                    {parseFloat(account.balance).toFixed(2)})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {errors.accountId && (
              <p className="text-sm text-red-500">
                {errors.accountId.message}
              </p>
            )}
          </div>
        </div>

        {/* Category */}
        <div className="space-y-2">
          <label className="text-sm font-medium">Category</label>

          <Select
            items={filteredCategories.map((category) => ({
              value: category.id,
              label: category.name,
            }))}
            onValueChange={(value) => setValue("category", value)}
            value={category ?? ""}
          >
            <SelectTrigger>
              <SelectValue placeholder="Select category" />
            </SelectTrigger>

            <SelectContent>
              {filteredCategories.map((category) => (
                <SelectItem key={category.id} value={category.id}>
                  {category.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {errors.category && (
            <p className="text-sm text-red-500">
              {errors.category.message}
            </p>
          )}
        </div>

        {/* Date */}
        <div className="space-y-2">
          <label className="text-sm font-medium">Date</label>

          <Popover open={dateOpen} onOpenChange={setDateOpen}>
            <PopoverTrigger
              className={cn(
                "flex h-10 w-full items-center justify-between rounded-md border bg-background px-3 py-2 text-sm text-left font-normal",
                !date && "text-muted-foreground"
              )}
            >
              {date ? format(date, "PPP") : <span>Pick a date</span>}

              <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
            </PopoverTrigger>

            <PopoverContent
              side="bottom"
              align="start"
              sideOffset={4}
              className="w-[232px] rounded-md border bg-white p-0 text-black shadow-md"
            >
              <Calendar
                mode="single"
                selected={date}
                onSelect={(selectedDate) => {
                  if (selectedDate) {
                    setValue("date", selectedDate);
                    setDateOpen(false);
                  }
                }}
                disabled={(day) =>
                  day > new Date() ||
                  day < new Date("1900-01-01")
                }
                initialFocus
                className="w-[232px] bg-white p-3"
              />
            </PopoverContent>
          </Popover>

          {errors.date && (
            <p className="text-sm text-red-500">
              {errors.date.message}
            </p>
          )}
        </div>

        {/* Description */}
        <div className="space-y-2">
          <label className="text-sm font-medium">
            Description
          </label>

          <Input
            placeholder="Enter description"
            {...register("description")}
          />

          {errors.description && (
            <p className="text-sm text-red-500">
              {errors.description.message}
            </p>
          )}
        </div>

        {/* Recurring Toggle */}
        <div className="flex flex-row items-center justify-between rounded-lg border p-4">
          <div className="space-y-0.5">
            <label className="text-base font-medium">
              Recurring Transaction
            </label>

            <div className="text-sm text-muted-foreground">
              Set up a recurring schedule for this transaction
            </div>
          </div>

          <Switch
            checked={isRecurring}
            onCheckedChange={(checked) =>
              setValue("isRecurring", checked)
            }
          />
        </div>

        {/* Recurring Interval */}
        {isRecurring && (
          <div className="space-y-2">
            <label className="text-sm font-medium">
              Recurring Interval
            </label>

            <Select
              onValueChange={(value) =>
                setValue("recurringInterval", value)
              }
              value={recurringInterval ?? ""}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select interval" />
              </SelectTrigger>

              <SelectContent>
                <SelectItem value="DAILY">Daily</SelectItem>
                <SelectItem value="WEEKLY">Weekly</SelectItem>
                <SelectItem value="MONTHLY">Monthly</SelectItem>
                <SelectItem value="YEARLY">Yearly</SelectItem>
              </SelectContent>
            </Select>

            {errors.recurringInterval && (
              <p className="text-sm text-red-500">
                {errors.recurringInterval.message}
              </p>
            )}
          </div>
        )}

        {/* Actions */}
        <div className="flex gap-4">
          <Button
            type="button"
            variant="outline"
            className="w-full"
            onClick={() => router.back()}
          >
            Cancel
          </Button>

          <Button
            type="submit"
            className="w-full bg-black text-white hover:bg-black/90"
            disabled={transactionLoading}
          >
            {transactionLoading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                {editMode ? "Updating..." : "Creating..."}
              </>
            ) : editMode ? (
              "Update Transaction"
            ) : (
              "Create Transaction"
            )}
          </Button>
        </div>

      </form>
    </div>
  );
}