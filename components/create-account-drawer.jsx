"use client";

import { cloneElement, useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Field } from "@/components/app/primitives";
import { Modal } from "@/components/app/modal";
import { createAccount } from "@/actions/dashboard";
import { accountSchema } from "@/app/lib/schema";

const CreateAccountDrawer = ({ children }) => {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const { register, handleSubmit, formState: { errors, isSubmitting }, setValue, watch, reset } = useForm({
    resolver: zodResolver(accountSchema),
    defaultValues: { name: "", type: "CURRENT", balance: "", isDefault: false },
  });

  const onSubmit = async (data) => {
    try {
      await createAccount(data);
      toast.success("Account created");
      reset();
      setOpen(false);
      router.refresh();
    } catch (error) {
      toast.error(error.message || "Failed to create account");
    }
  };

  return (
    <>
      {cloneElement(children, { onClick: () => setOpen(true) })}
      <Modal open={open} onClose={() => setOpen(false)} title="Create new account">
        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
          <Field label="Account name" error={errors.name?.message}>
            <input className="control" placeholder="e.g. Main Checking" {...register("name")} />
          </Field>
          <Field label="Account type" error={errors.type?.message}>
            <select className="control" {...register("type")}>
              <option value="CURRENT">Current</option>
              <option value="SAVINGS">Savings</option>
            </select>
          </Field>
          <Field label="Initial balance" error={errors.balance?.message}>
            <input className="control font-mono" type="number" step="0.01" placeholder="0.00" {...register("balance")} />
          </Field>
          <div className="flex items-center justify-between gap-4 rounded border border-border p-3">
            <div>
              <p className="text-label-lg">Set as default</p>
              <p className="text-body-sm text-muted-foreground">Used for your budget and new transactions.</p>
            </div>
            <Switch checked={watch("isDefault")} onCheckedChange={(v) => setValue("isDefault", v)} aria-label="Set as default account" />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
              Create account
            </Button>
          </div>
        </form>
      </Modal>
    </>
  );
};

export default CreateAccountDrawer;
