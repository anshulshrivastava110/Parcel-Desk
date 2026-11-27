"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, Camera, CheckCircle2, ImagePlus, Loader2, Minus, Plus, RefreshCw, Send } from "lucide-react";
import { Modal } from "@/components/Modal";
import { compressImage } from "./compressImage";
import { CameraModal, canUseLiveCamera } from "./CameraModal";

type FieldErrors = Partial<Record<string, string[]>>;

const EMPTY = {
  itemName: "",
  quantity: "1",
  sender: "",
  recipient: "",
  courier: "",
  trackingNumber: "",
  project: "",
  notes: "",
};

export function ParcelForm({ projects }: { projects: string[] }) {
  const router = useRouter();
  const cameraInput = useRef<HTMLInputElement>(null);
  const galleryInput = useRef<HTMLInputElement>(null);

  const [photo, setPhoto] = useState<Blob | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [preparing, setPreparing] = useState(false);
  const [values, setValues] = useState(EMPTY);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [doneRef, setDoneRef] = useState<string | null>(null);
  const [cameraOpen, setCameraOpen] = useState(false);

  useEffect(() => () => {
    if (preview) URL.revokeObjectURL(preview);
  }, [preview]);

  // Live camera when available (HTTPS/localhost). Otherwise fall back to the
  // native picker, which on phones still opens the camera app via `capture`.
  function openCamera() {
    if (canUseLiveCamera()) setCameraOpen(true);
    else cameraInput.current?.click();
  }

  function applyPhoto(blob: Blob) {
    setPhoto(blob);
    setPreview(URL.createObjectURL(blob));
    setErrors((prev) => ({ ...prev, photo: undefined }));
  }

  async function onPhotoPicked(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setPreparing(true);
    applyPhoto(await compressImage(file));
    setPreparing(false);
  }

  function set<K extends keyof typeof EMPTY>(key: K, value: string) {
    setValues((v) => ({ ...v, [key]: value }));
    if (errors[key]) setErrors((prev) => ({ ...prev, [key]: undefined }));
  }

  function stepQuantity(delta: number) {
    const q = Math.max(1, (parseInt(values.quantity, 10) || 0) + delta);
    set("quantity", String(q));
  }

  function validate(): FieldErrors {
    const e: FieldErrors = {};
    if (!photo) e.photo = ["Please take a photo of the parcel"];
    if (!values.itemName.trim()) e.itemName = ["Please write what the item is"];
    if (!values.sender.trim()) e.sender = ["Please write where it came from"];
    if (!values.recipient.trim()) e.recipient = ["Please write who it is for"];
    const q = Number(values.quantity);
    if (!Number.isInteger(q) || q < 1) e.quantity = ["Enter a number, 1 or more"];
    return e;
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    const clientErrors = validate();
    if (Object.keys(clientErrors).length) {
      setErrors(clientErrors);
      setFormError("Please fill in the highlighted fields.");
      document.querySelector("[data-error='true']")?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }

    const body = new FormData();
    body.append("photo", photo!, "parcel.jpg");
    for (const [k, v] of Object.entries(values)) body.append(k, v);

    setSubmitting(true);
    try {
      const res = await fetch("/api/parcels", { method: "POST", body });
      const data = await res.json().catch(() => ({}));
      if (res.status === 401) {
        window.location.href = "/login?next=/logistics";
        return;
      }
      if (!res.ok) {
        setErrors(data.fieldErrors ?? {});
        setFormError(data.error ?? "Something went wrong. Please try again.");
        return;
      }
      setDoneRef(data.refCode);
      setValues(EMPTY);
      setPhoto(null);
      setPreview(null);
      setErrors({});
      router.refresh();
    } catch {
      setFormError("Can't reach the server. Check your connection and try again.");
    } finally {
      setSubmitting(false);
    }
  }

  const err = (k: string) => errors[k]?.[0];
  const inputClass = (k: string) => `input ${err(k) ? "input-error" : ""}`;

  return (
    <>
      <form onSubmit={onSubmit} noValidate className="card">
        {/* Step 1 — Photo */}
        <Section step={1} title="Parcel photo" subtitle="A clear photo of the parcel or its label.">
          <input ref={cameraInput} type="file" accept="image/*" capture="environment" className="hidden" onChange={onPhotoPicked} />
          <input ref={galleryInput} type="file" accept="image/*" className="hidden" onChange={onPhotoPicked} />

          <div data-error={!!err("photo")}>
            {preview ? (
              <div className="group relative overflow-hidden rounded-2xl border border-slate-200 bg-slate-900">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={preview} alt="Parcel preview" className="mx-auto max-h-[22rem] w-full object-contain" />
                <div className="absolute inset-x-0 bottom-0 flex flex-wrap items-center justify-between gap-2 bg-gradient-to-t from-slate-900/80 to-transparent p-3 pt-10">
                  <span className="badge bg-emerald-500 text-white">
                    <CheckCircle2 className="h-4 w-4" /> Photo added
                  </span>
                  <button type="button" onClick={openCamera} className="btn bg-white text-slate-800 shadow-md hover:bg-slate-50">
                    <RefreshCw className="h-5 w-5" /> Retake
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={openCamera}
                disabled={preparing}
                className={`flex w-full flex-col items-center justify-center gap-4 rounded-2xl border-2 border-dashed px-6 py-12 transition sm:py-16 ${
                  err("photo")
                    ? "border-red-300 bg-red-50 text-red-600"
                    : "border-brand-200 bg-gradient-to-b from-brand-50/80 to-white text-brand-700 hover:border-brand-400 hover:from-brand-50"
                }`}
              >
                {preparing ? (
                  <Loader2 className="h-12 w-12 animate-spin" />
                ) : (
                  <span className="grid h-20 w-20 place-items-center rounded-full bg-brand-600 text-white shadow-xl shadow-brand-500/30 ring-8 ring-brand-100">
                    <Camera className="h-9 w-9" />
                  </span>
                )}
                <span className="text-xl font-bold">{preparing ? "Preparing photo…" : "Tap to take photo"}</span>
                {!preparing && <span className="text-base text-slate-500">Opens your camera</span>}
              </button>
            )}

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
              {err("photo") ? <p className="field-error mt-0">{err("photo")}</p> : <span />}
              <button
                type="button"
                onClick={() => galleryInput.current?.click()}
                className="inline-flex items-center gap-2 rounded-lg px-2 py-1.5 text-[0.95rem] font-semibold text-brand-700 hover:bg-brand-50"
              >
                <ImagePlus className="h-5 w-5" /> Upload from gallery instead
              </button>
            </div>
          </div>
        </Section>

        {/* Step 2 — What & who */}
        <Section step={2} title="Parcel details" subtitle="What arrived, and who it's for.">
          <div className="grid gap-5 sm:grid-cols-[minmax(0,1fr)_11rem]">
            <Field label="What is the item?" required error={err("itemName")}>
              <input
                className={inputClass("itemName")}
                value={values.itemName}
                onChange={(e) => set("itemName", e.target.value)}
                placeholder="e.g. Sofa fabric samples, tiles"
                maxLength={200}
              />
            </Field>
            <Field label="Quantity" required error={err("quantity")}>
              <div className="flex">
                <button
                  type="button"
                  onClick={() => stepQuantity(-1)}
                  className="grid w-12 shrink-0 place-items-center rounded-l-xl border border-r-0 border-slate-300 bg-slate-50 text-slate-600 hover:bg-slate-100"
                  aria-label="Decrease quantity"
                >
                  <Minus className="h-5 w-5" />
                </button>
                <input
                  className={`${inputClass("quantity")} rounded-none text-center font-semibold`}
                  type="number"
                  inputMode="numeric"
                  min={1}
                  value={values.quantity}
                  onChange={(e) => set("quantity", e.target.value)}
                  aria-label="Quantity"
                />
                <button
                  type="button"
                  onClick={() => stepQuantity(1)}
                  className="grid w-12 shrink-0 place-items-center rounded-r-xl border border-l-0 border-slate-300 bg-slate-50 text-slate-600 hover:bg-slate-100"
                  aria-label="Increase quantity"
                >
                  <Plus className="h-5 w-5" />
                </button>
              </div>
            </Field>
          </div>
          <div className="mt-5 grid gap-5 sm:grid-cols-2">
            <Field label="From (sender / vendor)" required error={err("sender")}>
              <input
                className={inputClass("sender")}
                value={values.sender}
                onChange={(e) => set("sender", e.target.value)}
                placeholder="e.g. Asian Paints, Amazon"
                maxLength={200}
              />
            </Field>
            <Field label="For whom (receiver)" required error={err("recipient")}>
              <input
                className={inputClass("recipient")}
                value={values.recipient}
                onChange={(e) => set("recipient", e.target.value)}
                placeholder="Person or team name"
                maxLength={200}
              />
            </Field>
          </div>
        </Section>

        {/* Step 3 — Project & delivery */}
        <Section step={3} title="Project & delivery" subtitle="Optional, but helps the admin team find it later.">
          <Field label="Project / Mockup room" error={err("project")} hint={projects.length ? "Start typing to pick an existing project." : undefined}>
            <input
              className="input"
              list="project-options"
              value={values.project}
              onChange={(e) => set("project", e.target.value)}
              placeholder="e.g. Mockup Room A, Tower B Lobby"
              maxLength={200}
            />
            <datalist id="project-options">
              {projects.map((p) => (
                <option key={p} value={p} />
              ))}
            </datalist>
          </Field>
          <div className="mt-5 grid gap-5 sm:grid-cols-2">
            <Field label="Courier / Delivered by" error={err("courier")}>
              <input
                className="input"
                value={values.courier}
                onChange={(e) => set("courier", e.target.value)}
                placeholder="e.g. Delhivery, Blue Dart, by hand"
                maxLength={100}
              />
            </Field>
            <Field label="Tracking / AWB number" error={err("trackingNumber")}>
              <input
                className="input"
                value={values.trackingNumber}
                onChange={(e) => set("trackingNumber", e.target.value)}
                placeholder="If printed on the parcel"
                maxLength={100}
              />
            </Field>
          </div>
          <div className="mt-5">
            <Field label="Notes" error={err("notes")}>
              <textarea
                className="input min-h-28 resize-y"
                value={values.notes}
                onChange={(e) => set("notes", e.target.value)}
                placeholder="Condition of the box, where it's kept, anything else…"
                maxLength={2000}
              />
            </Field>
          </div>
        </Section>

        {/* Submit — sticks to the bottom of the screen on phones */}
        <div className="sticky-above-tabbar sticky bottom-0 z-10 rounded-b-2xl border-t border-slate-200 bg-white/95 p-4 backdrop-blur sm:static sm:bg-slate-50/80 sm:p-6">
          {formError && (
            <p role="alert" className="mb-3 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-[0.95rem] font-medium text-red-700">
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
              {formError}
            </p>
          )}
          <button type="submit" disabled={submitting || preparing} className="btn btn-primary btn-lg w-full">
            {submitting ? <Loader2 className="h-6 w-6 animate-spin" /> : <Send className="h-5 w-5" />}
            {submitting ? "Submitting…" : "Submit parcel"}
          </button>
        </div>
      </form>

      <CameraModal
        open={cameraOpen}
        onClose={() => setCameraOpen(false)}
        onCapture={(blob) => {
          applyPhoto(blob);
          setCameraOpen(false);
        }}
        onFallback={() => {
          setCameraOpen(false);
          galleryInput.current?.click();
        }}
      />

      <Modal open={!!doneRef} onClose={() => setDoneRef(null)} size="sm">
        <div className="flex flex-col items-center px-6 pb-8 pt-8 text-center sm:px-8">
          <span className="mb-5 grid h-20 w-20 place-items-center rounded-full bg-emerald-50 text-emerald-600 ring-8 ring-emerald-50/60">
            <CheckCircle2 className="h-11 w-11" />
          </span>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">Thank you for your submission!</h2>
          <p className="mt-2 text-lg text-slate-500">The parcel has been logged and sent to the admin dashboard.</p>
          <div className="mt-6 w-full rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-4 py-4">
            <div className="text-sm font-medium uppercase tracking-wider text-slate-400">Reference number</div>
            <div className="mt-1 font-mono text-2xl font-bold text-slate-900">{doneRef}</div>
          </div>
          <p className="mt-2 text-sm text-slate-400">Write this on the parcel if needed.</p>
          <button
            className="btn btn-primary btn-lg mt-7 w-full"
            onClick={() => {
              setDoneRef(null);
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
          >
            Log another parcel
          </button>
        </div>
      </Modal>
    </>
  );
}

function Section({
  step,
  title,
  subtitle,
  children,
}: {
  step: number;
  title: string;
  subtitle: string;
  children: React.ReactNode;
}) {
  return (
    <section className="border-b border-slate-100 p-5 sm:p-7">
      <div className="mb-5 flex items-start gap-3">
        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-brand-600 text-sm font-bold text-white">
          {step}
        </span>
        <div>
          <h2 className="text-xl font-bold tracking-tight text-slate-900">{title}</h2>
          <p className="text-[0.95rem] text-slate-500">{subtitle}</p>
        </div>
      </div>
      {children}
    </section>
  );
}

function Field({
  label,
  required,
  error,
  hint,
  children,
}: {
  label: string;
  required?: boolean;
  error?: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block min-w-0" data-error={!!error}>
      <span className="label">
        {label} {required ? <span className="text-red-500">*</span> : <span className="font-normal text-slate-400">(optional)</span>}
      </span>
      {children}
      {error ? <span className="field-error">{error}</span> : hint ? <span className="hint block">{hint}</span> : null}
    </label>
  );
}
