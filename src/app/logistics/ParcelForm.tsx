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
        <input ref={cameraInput} type="file" accept="image/*" capture="environment" className="hidden" onChange={onPhotoPicked} />
        <input ref={galleryInput} type="file" accept="image/*" className="hidden" onChange={onPhotoPicked} />

        {/* Photo + the required details, side by side on wider screens */}
        <div className="grid gap-6 p-5 sm:p-6 md:grid-cols-[15rem_minmax(0,1fr)]">
          <div data-error={!!err("photo")}>
            <span className="label">
              Photo <span className="text-red-500">*</span>
            </span>
            {preview ? (
              <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-slate-900">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={preview} alt="Parcel preview" className="h-52 w-full object-contain md:h-48" />
                <span className="badge absolute left-2.5 top-2.5 bg-emerald-500 text-white shadow">
                  <CheckCircle2 className="h-4 w-4" /> Added
                </span>
                <button
                  type="button"
                  onClick={openCamera}
                  className="btn absolute bottom-2.5 right-2.5 min-h-10 bg-white px-3.5 py-2 text-sm text-slate-800 shadow-md hover:bg-slate-50"
                >
                  <RefreshCw className="h-4 w-4" /> Retake
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={openCamera}
                disabled={preparing}
                className={`flex h-52 w-full flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed transition md:h-48 ${
                  err("photo")
                    ? "border-red-300 bg-red-50 text-red-600"
                    : "border-brand-200 bg-brand-50/50 text-brand-700 hover:border-brand-400 hover:bg-brand-50"
                }`}
              >
                {preparing ? (
                  <Loader2 className="h-10 w-10 animate-spin" />
                ) : (
                  <span className="grid h-14 w-14 place-items-center rounded-full bg-brand-600 text-white shadow-lg shadow-brand-500/30">
                    <Camera className="h-7 w-7" />
                  </span>
                )}
                <span className="font-bold">{preparing ? "Preparing photo…" : "Take photo"}</span>
              </button>
            )}
            {err("photo") && <p className="field-error">{err("photo")}</p>}
            <button
              type="button"
              onClick={() => galleryInput.current?.click()}
              className="mt-2 inline-flex items-center gap-1.5 rounded-lg px-1.5 py-1 text-sm font-semibold text-brand-700 hover:bg-brand-50"
            >
              <ImagePlus className="h-4 w-4" /> Upload from gallery
            </button>
          </div>

          <div className="space-y-5">
            <div className="grid gap-5 sm:grid-cols-[minmax(0,1fr)_10rem]">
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
                    className="grid w-11 shrink-0 place-items-center rounded-l-xl border border-r-0 border-slate-300 bg-slate-50 text-slate-600 hover:bg-slate-100"
                    aria-label="Decrease quantity"
                  >
                    <Minus className="h-4 w-4" />
                  </button>
                  <input
                    className={`${inputClass("quantity")} rounded-none px-1 text-center font-semibold`}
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
                    className="grid w-11 shrink-0 place-items-center rounded-r-xl border border-l-0 border-slate-300 bg-slate-50 text-slate-600 hover:bg-slate-100"
                    aria-label="Increase quantity"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
              </Field>
            </div>
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="From" required error={err("sender")}>
                <input
                  className={inputClass("sender")}
                  value={values.sender}
                  onChange={(e) => set("sender", e.target.value)}
                  placeholder="Sender or vendor, e.g. Amazon"
                  maxLength={200}
                />
              </Field>
              <Field label="For" required error={err("recipient")}>
                <input
                  className={inputClass("recipient")}
                  value={values.recipient}
                  onChange={(e) => set("recipient", e.target.value)}
                  placeholder="Person or team"
                  maxLength={200}
                />
              </Field>
            </div>
          </div>
        </div>

        {/* Optional details */}
        <div className="border-t border-slate-100 bg-slate-50/50 p-5 sm:p-6">
          <p className="mb-4 text-sm font-semibold uppercase tracking-wider text-slate-400">Optional</p>
          <div className="grid gap-5 sm:grid-cols-3">
            <Field label="Project / Mockup room" error={err("project")}>
              <input
                className="input"
                list="project-options"
                value={values.project}
                onChange={(e) => set("project", e.target.value)}
                placeholder={projects.length ? "Type or pick…" : "e.g. Mockup Room A"}
                maxLength={200}
              />
              <datalist id="project-options">
                {projects.map((p) => (
                  <option key={p} value={p} />
                ))}
              </datalist>
            </Field>
            <Field label="Courier" error={err("courier")}>
              <input
                className="input"
                value={values.courier}
                onChange={(e) => set("courier", e.target.value)}
                placeholder="e.g. Delhivery, by hand"
                maxLength={100}
              />
            </Field>
            <Field label="Tracking / AWB no." error={err("trackingNumber")}>
              <input
                className="input"
                value={values.trackingNumber}
                onChange={(e) => set("trackingNumber", e.target.value)}
                placeholder="If printed on it"
                maxLength={100}
              />
            </Field>
          </div>
          <div className="mt-5">
            <Field label="Notes" error={err("notes")}>
              <textarea
                className="input min-h-20 resize-y"
                value={values.notes}
                onChange={(e) => set("notes", e.target.value)}
                placeholder="Condition of the box, where it's kept…"
                maxLength={2000}
              />
            </Field>
          </div>
        </div>

        {/* Submit — sticks to the bottom of the screen on phones */}
        <div className="sticky-above-tabbar sticky bottom-0 z-10 rounded-b-2xl border-t border-slate-200 bg-white/95 p-4 backdrop-blur sm:static sm:p-5">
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
        {label} {required && <span className="text-red-500">*</span>}
      </span>
      {children}
      {error ? <span className="field-error">{error}</span> : hint ? <span className="hint block">{hint}</span> : null}
    </label>
  );
}
