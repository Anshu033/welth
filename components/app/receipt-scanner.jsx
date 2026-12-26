"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Camera, Check, CloudUpload, FilePlus, FileText, Loader2, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { createTransaction } from "@/actions/transaction";
import { defaultCategories } from "@/data/categories";
import { formatMoney, fromDateInput, toDateInput } from "@/lib/format";
import { cn } from "@/lib/utils";
import { readReceipt, RECEIPT_ACCEPT } from "./receipt-input";
import { EmptyState, Field, Pill } from "./primitives";
import { Modal } from "./modal";

const expenseCategories = defaultCategories.filter((c) => c.type === "EXPENSE");

function CameraModal({ open, onClose, onCapture, onUnavailable }) {
  const video = useRef(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!open) return;
    let stream;
    let cancelled = false;
    setReady(false);
    (async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
        if (cancelled) return stream.getTracks().forEach((t) => t.stop());
        video.current.srcObject = stream;
        setReady(true);
      } catch {
        if (!cancelled) onUnavailable();
      }
    })();
    return () => {
      cancelled = true;
      stream?.getTracks().forEach((t) => t.stop());
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const capture = () => {
    const canvas = document.createElement("canvas");
    canvas.width = video.current.videoWidth;
    canvas.height = video.current.videoHeight;
    canvas.getContext("2d").drawImage(video.current, 0, 0);
    canvas.toBlob((blob) => onCapture(new File([blob], "camera.jpg", { type: "image/jpeg" })), "image/jpeg", 0.9);
  };

  return (
    <Modal open={open} onClose={onClose} title="Photograph your receipt">
      <video ref={video} autoPlay playsInline muted className="mb-4 aspect-[3/4] max-h-[60vh] w-full rounded bg-black object-cover" />
      <Button className="w-full" onClick={capture} disabled={!ready}>
        <Camera className="h-4 w-4" />{ready ? "Capture" : "Starting camera…"}
      </Button>
    </Modal>
  );
}

export function ReceiptScannerView({ accounts }) {
  const router = useRouter();
  const fileInput = useRef(null);
  const cameraInput = useRef(null);
  const request = useRef(0);
  const [dragging, setDragging] = useState(false);
  const [camera, setCamera] = useState(false);
  const [preview, setPreview] = useState(null);
  const [status, setStatus] = useState("idle"); // idle | scanning | done | failed
  const [result, setResult] = useState(null);
  const [form, setForm] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => () => preview && URL.revokeObjectURL(preview.url), [preview]);

  const discard = () => {
    request.current++;
    setPreview(null);
    setStatus("idle");
    setResult(null);
    setForm(null);
  };

  const scan = async (file) => {
    if (!file) return;
    const id = ++request.current;
    setPreview({ url: URL.createObjectURL(file), pdf: file.type === "application/pdf", name: file.name });
    setStatus("scanning");
    setResult(null);
    setForm(null);
    const data = await readReceipt(file);
    if (id !== request.current) return; // discarded or replaced while scanning
    if (data.error) {
      setStatus("failed");
      setResult(data);
      toast.error(data.error);
      return;
    }
    setResult(data);
    setStatus("done");
    setForm({
      merchant: data.merchantName,
      amount: String(data.amount),
      date: data.date ?? toDateInput(new Date()),
      category: expenseCategories.some((c) => c.id === data.category) ? data.category : "other-expense",
      accountId: accounts.find((a) => a.isDefault)?.id ?? accounts[0]?.id,
      note: data.description,
    });
    toast.success("Receipt read. Check the details before saving.");
  };

  const openCamera = () => {
    // Phones have a good native camera picker; desktops get a live preview.
    if (window.matchMedia("(pointer: coarse)").matches || !navigator.mediaDevices?.getUserMedia) {
      cameraInput.current.click();
    } else {
      setCamera(true);
    }
  };

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const saved = await createTransaction({
        type: "EXPENSE",
        amount: Number(form.amount),
        date: fromDateInput(form.date),
        category: form.category,
        accountId: form.accountId,
        description: [form.merchant, form.note].filter(Boolean).join(" — "),
        isRecurring: false,
      });
      if (saved.success) {
        toast.success("Transaction saved");
        discard();
        router.push("/transactions");
        router.refresh();
      }
    } catch (error) {
      toast.error(error.message || "Couldn't save the transaction");
    } finally {
      setSaving(false);
    }
  };

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));
  const onPick = (e) => {
    scan(e.target.files?.[0]);
    e.target.value = "";
  };

  if (!accounts.length) {
    return (
      <div className="panel">
        <EmptyState title="Create an account first">
          <Link href="/dashboard" className="text-gold hover:underline">Go to the dashboard</Link> to add one, then scan receipts into it.
        </EmptyState>
      </div>
    );
  }

  return (
    <>
      <section
        onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
        onDragLeave={(e) => !e.currentTarget.contains(e.relatedTarget) && setDragging(false)}
        onDrop={(e) => { e.preventDefault(); setDragging(false); scan(e.dataTransfer.files?.[0]); }}
        className={cn("flex flex-col items-center gap-2 rounded-lg border-2 border-dashed bg-card p-8 text-center", dragging ? "border-primary bg-amber-soft/40" : "border-border")}
      >
        <span className="mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-amber-soft text-gold"><CloudUpload className="h-6 w-6" /></span>
        <h2 className="text-title-lg">Drop your receipt here or browse files</h2>
        <p className="max-w-md text-body-md text-muted-foreground">
          JPG, PNG, WebP, HEIC up to 10 MB, or PDF up to 4 MB. Welth AI extracts the merchant, date, total and category.
        </p>
        <div className="mt-2 flex flex-wrap justify-center gap-2">
          <Button onClick={() => fileInput.current.click()}><FilePlus className="h-4 w-4" />Choose Receipt File</Button>
          <Button variant="outline" onClick={openCamera}><Camera className="h-4 w-4" />Use Camera</Button>
        </div>
        <input ref={fileInput} type="file" className="hidden" accept={RECEIPT_ACCEPT} onChange={onPick} />
        <input ref={cameraInput} type="file" className="hidden" accept="image/*" capture="environment" onChange={onPick} />
      </section>

      <CameraModal
        open={camera}
        onClose={() => setCamera(false)}
        onCapture={(file) => { setCamera(false); scan(file); }}
        onUnavailable={() => { setCamera(false); toast.error("Camera unavailable. Choose a file instead."); }}
      />

      {preview && (
        <div className="grid gap-6 lg:grid-cols-12">
          <section className="panel flex flex-col gap-4 lg:col-span-5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-title-lg">Receipt Preview</h3>
              {status === "done" && <Pill tone="amber"><Sparkles className="h-3 w-3" />AI extracted</Pill>}
            </div>
            <div className="relative h-80 overflow-hidden rounded-md border border-border bg-shell">
              {preview.pdf ? (
                <div className="flex h-full flex-col items-center justify-center gap-2 text-muted-foreground">
                  <FileText className="h-12 w-12" />
                  <a href={preview.url} target="_blank" rel="noreferrer" className="max-w-full truncate px-4 text-gold hover:underline">{preview.name}</a>
                </div>
              ) : (
                // A local blob URL, so next/image adds nothing here.
                // eslint-disable-next-line @next/next/no-img-element
                <img src={preview.url} alt="Your receipt" className="h-full w-full object-contain" />
              )}
              {status === "scanning" && <div className="absolute inset-x-0 top-0 h-0.5 animate-sweep bg-primary" />}
              <div className="absolute inset-x-3 bottom-3 flex justify-between rounded border border-border bg-shell/95 px-4 py-1 font-mono text-mono-sm" role="status">
                <span className={status === "failed" ? "text-negative" : "text-gold"}>
                  {{ scanning: "SCANNING…", done: "SCAN COMPLETE", failed: "SCAN FAILED" }[status]}
                </span>
                {result?.lineItems > 0 && <span className="text-muted-foreground">{result.lineItems} line items</span>}
              </div>
            </div>
          </section>

          <section className="panel lg:col-span-7">
            <div className="mb-4 flex items-start justify-between gap-2 border-b border-border pb-4">
              <div>
                <h3 className="text-title-lg">Extracted Transaction Details</h3>
                <p className="text-body-sm text-muted-foreground">Review AI-extracted fields before saving.</p>
              </div>
              {form && <Pill tone="amber">Needs review</Pill>}
            </div>

            {status === "scanning" && (
              <EmptyState title="Reading your receipt…"><Loader2 className="mx-auto h-5 w-5 animate-spin" /></EmptyState>
            )}
            {status === "failed" && (
              <EmptyState title="Couldn't read this file">
                <p className="mb-3">{result.error}</p>
                <Button variant="outline" onClick={discard}>Try another</Button>
              </EmptyState>
            )}
            {form && (
              <form onSubmit={save} className="grid gap-4 sm:grid-cols-2">
                <Field label="Merchant"><input className="control" value={form.merchant} onChange={set("merchant")} /></Field>
                <Field label="Total amount"><input className="control font-mono" type="number" step="0.01" min="0.01" required value={form.amount} onChange={set("amount")} /></Field>
                <Field label="Date"><input className="control font-mono" type="date" required max={toDateInput(new Date())} value={form.date} onChange={set("date")} /></Field>
                <Field label="Category (AI suggested)">
                  <select className="control" value={form.category} onChange={set("category")}>
                    {expenseCategories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </Field>
                <Field label="Account">
                  <select className="control" value={form.accountId} onChange={set("accountId")}>
                    {accounts.map((a) => <option key={a.id} value={a.id}>{a.name} ({formatMoney(a.balance)})</option>)}
                  </select>
                </Field>
                <Field label="Note"><input className="control" value={form.note} onChange={set("note")} /></Field>
                {result?.tax != null && <p className="text-body-sm text-muted-foreground sm:col-span-2">Tax on receipt: {formatMoney(result.tax)} (included in the total)</p>}
                <div className="flex flex-wrap justify-end gap-2 border-t border-border pt-4 sm:col-span-2">
                  <Button type="button" variant="outline" onClick={discard}>Discard Scan</Button>
                  <Button type="submit" disabled={saving}>
                    {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}Save Transaction
                  </Button>
                </div>
              </form>
            )}
          </section>
        </div>
      )}
    </>
  );
}
