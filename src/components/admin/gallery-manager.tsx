"use client";

import Image from "next/image";
import { useId, useOptimistic, useRef, useState, useTransition, type DragEvent } from "react";
import { ArrowLeft, ArrowRight, CircleCheck, ImagePlus, LoaderCircle, Trash, TriangleAlert } from "lucide-react";
import { ACCEPTED_IMAGE_TYPES, uploadToCloudinary } from "@/lib/cloudinary/upload-client";
import {
  createGalleryUploadSignature,
  deleteGalleryImage,
  registerGalleryImages,
  reorderGalleryImages,
  updateGalleryImage,
} from "@/lib/admin/actions/gallery";
import { discardUploadedAssets } from "@/lib/admin/actions/images";
import { GALLERY_BATCH, GALLERY_MAX, GALLERY_MIN } from "@/config/gallery";
import type { GalleryImage } from "@/types/catalog";
import { FormMessage } from "./form-message";

type Notice = { type: "error" | "success"; text: string } | null;

export function GalleryManager({ images }: { images: GalleryImage[] }) {
  const [items, setItems] = useOptimistic(images);
  const [pending, startTransition] = useTransition();
  const [uploading, setUploading] = useState<{ done: number; total: number } | null>(null);
  const [notice, setNotice] = useState<Notice>(null);
  const [dragId, setDragId] = useState<string | null>(null);
  const [dropActive, setDropActive] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const labelListId = useId();

  const report = (result: { ok: boolean; error?: string; message?: string }) => {
    if (!result.ok) setNotice({ type: "error", text: result.error ?? "Something went wrong." });
    else if (result.message) setNotice({ type: "success", text: result.message });
  };

  const count = items.length;
  const remaining = GALLERY_MAX - count;
  const missing = Math.max(0, GALLERY_MIN - count);
  const labels = [...new Set(items.map((i) => i.label).filter(Boolean))];

  async function uploadFiles(fileList: FileList | File[]) {
    const files = Array.from(fileList);
    if (files.length === 0) return;
    setNotice(null);

    if (files.length > GALLERY_BATCH) {
      setNotice({ type: "error", text: `Upload up to ${GALLERY_BATCH} photos at a time.` });
      return;
    }
    if (files.length > remaining) {
      setNotice({
        type: "error",
        text: remaining > 0
          ? `The gallery can hold ${GALLERY_MAX} photos. You can add ${remaining} more.`
          : `The gallery is full (${GALLERY_MAX} photos). Remove one to add another.`,
      });
      return;
    }
    const tooBig = files.find((f) => f.size > 10 * 1024 * 1024);
    if (tooBig) {
      setNotice({ type: "error", text: `"${tooBig.name}" is larger than 10 MB.` });
      return;
    }
    const wrongType = files.find((f) => !ACCEPTED_IMAGE_TYPES.includes(f.type));
    if (wrongType) {
      setNotice({ type: "error", text: `"${wrongType.name}" is not a JPG, PNG, WebP or AVIF image.` });
      return;
    }

    const uploaded: (string | undefined)[] = new Array(files.length).fill(undefined);
    setUploading({ done: 0, total: files.length });

    try {
      const signed = await createGalleryUploadSignature();
      if (!signed.ok || !signed.data) throw new Error(signed.ok ? "Could not start the upload." : signed.error);
      const signature = signed.data;

      const queue = files.map((file, index) => ({ file, index }));
      const worker = async () => {
        while (queue.length) {
          const { file, index } = queue.shift()!;
          try {
            uploaded[index] = (await uploadToCloudinary(signature, file)).publicId;
          } catch (error) {
            queue.length = 0;
            throw new Error(`Upload failed for "${file.name}": ${error instanceof Error ? error.message : "unknown error"}`);
          }
          setUploading((u) => (u ? { ...u, done: u.done + 1 } : u));
        }
      };
      const settled = await Promise.allSettled([worker(), worker(), worker()]);
      const failure = settled.find((r): r is PromiseRejectedResult => r.status === "rejected");
      if (failure) throw failure.reason;

      const result = await registerGalleryImages(uploaded as string[]);
      if (!result.ok) throw new Error(result.error);
      report(result);
    } catch (error) {
      const done = uploaded.filter((id): id is string => Boolean(id));
      if (done.length) await discardUploadedAssets(done);
      setNotice({ type: "error", text: error instanceof Error ? error.message : "Upload failed." });
    } finally {
      setUploading(null);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  function persistOrder(next: GalleryImage[]) {
    startTransition(async () => {
      setItems(next);
      report(await reorderGalleryImages(next.map((i) => i.id)));
    });
  }

  function move(index: number, delta: number) {
    const target = index + delta;
    if (target < 0 || target >= items.length) return;
    const next = [...items];
    [next[index], next[target]] = [next[target], next[index]];
    persistOrder(next);
  }

  function onDropOnCard(targetId: string) {
    if (!dragId || dragId === targetId) return;
    const next = [...items];
    const from = next.findIndex((i) => i.id === dragId);
    const to = next.findIndex((i) => i.id === targetId);
    const [item] = next.splice(from, 1);
    next.splice(to, 0, item);
    setDragId(null);
    persistOrder(next);
  }

  function remove(image: GalleryImage) {
    if (!confirm("Remove this photo from the gallery? The file will be permanently deleted.")) return;
    startTransition(async () => {
      setItems(items.filter((i) => i.id !== image.id));
      report(await deleteGalleryImage(image.id));
    });
  }

  function saveDetails(image: GalleryImage, title: string, label: string) {
    if (title.trim() === image.title && label.trim() === image.label) return;
    startTransition(async () => report(await updateGalleryImage(image.id, title, label)));
  }

  const onZoneDrop = (e: DragEvent) => {
    e.preventDefault();
    setDropActive(false);
    if (e.dataTransfer.files?.length) void uploadFiles(e.dataTransfer.files);
  };

  const busy = pending || uploading !== null;
  const ready = count >= GALLERY_MIN;

  return (
    <div className="space-y-5">
      {/* Progress toward the minimum needed for a balanced masonry layout */}
      <div
        className={`rounded-lg border p-4 ${ready ? "border-success/30 bg-success/5" : "border-brass/40 bg-brass/5"}`}
        role="status"
      >
        <div className="flex items-start gap-3">
          {ready ? (
            <CircleCheck className="mt-0.5 size-5 shrink-0 text-success" aria-hidden />
          ) : (
            <TriangleAlert className="mt-0.5 size-5 shrink-0 text-brass" aria-hidden />
          )}
          <div className="min-w-0 flex-1 text-sm">
            <p className="font-medium">
              {count} of {GALLERY_MIN} photos{ready ? ": your gallery has enough for a balanced layout" : " needed for a balanced layout"}
            </p>
            <p className="mt-0.5 text-stone">
              {ready
                ? `You can add up to ${remaining} more (maximum ${GALLERY_MAX}). Only your photos are shown on the gallery page.`
                : `Add ${missing} more photo${missing === 1 ? "" : "s"}. Until then, the public gallery tops up with product and workshop photos so it never looks sparse.`}
            </p>
            <div
              className="mt-3 h-2 overflow-hidden rounded-full bg-ink/10"
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={GALLERY_MIN}
              aria-valuenow={Math.min(count, GALLERY_MIN)}
              aria-label="Photos toward the minimum"
            >
              <div
                className={`h-full rounded-full transition-all ${ready ? "bg-success" : "bg-brass"}`}
                style={{ width: `${Math.min(100, (count / GALLERY_MIN) * 100)}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {notice && <FormMessage type={notice.type}>{notice.text}</FormMessage>}

      <div
        onDragOver={(e) => {
          if (e.dataTransfer.types.includes("Files")) {
            e.preventDefault();
            setDropActive(true);
          }
        }}
        onDragLeave={() => setDropActive(false)}
        onDrop={onZoneDrop}
        className={`flex flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed px-4 py-8 text-center transition-colors ${
          dropActive ? "border-moss bg-moss/5" : "border-ink/15 bg-ivory/50"
        }`}
      >
        {uploading ? (
          <p className="flex items-center gap-2 text-sm" role="status">
            <LoaderCircle className="size-4 animate-spin" aria-hidden />
            Uploading {uploading.done} of {uploading.total}…
          </p>
        ) : (
          <>
            <ImagePlus className="size-7 text-stone" aria-hidden />
            <p className="text-sm">
              Drag photos here or{" "}
              <button
                type="button"
                onClick={() => inputRef.current?.click()}
                className="font-medium text-moss underline disabled:opacity-50"
                disabled={busy || remaining <= 0}
              >
                browse
              </button>
            </p>
            <p className="text-xs text-stone">
              JPG, PNG, WebP or AVIF · up to 10 MB each · up to {GALLERY_BATCH} at a time · mix portrait and landscape for the best look
            </p>
          </>
        )}
        <input
          ref={inputRef}
          type="file"
          accept={ACCEPTED_IMAGE_TYPES.join(",")}
          multiple
          className="sr-only"
          aria-label="Upload gallery photos"
          onChange={(e) => e.target.files && uploadFiles(e.target.files)}
          disabled={busy || remaining <= 0}
        />
      </div>

      {items.length > 0 ? (
        <>
          <p className="text-xs text-stone">
            Drag to reorder, or use the arrows. Photos appear on the gallery page in this order. The caption shows on hover;
            photos with the same filter label are grouped under one filter button.
            {pending && <LoaderCircle className="ml-2 inline size-3 animate-spin" aria-label="Saving" />}
          </p>
          <datalist id={labelListId}>
            {labels.map((l) => (
              <option key={l} value={l} />
            ))}
          </datalist>
          <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-5">
            {items.map((image, index) => (
              <li
                key={image.id}
                draggable={!busy}
                onDragStart={(e) => {
                  setDragId(image.id);
                  e.dataTransfer.effectAllowed = "move";
                }}
                onDragOver={(e) => {
                  if (dragId) e.preventDefault();
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  onDropOnCard(image.id);
                }}
                onDragEnd={() => setDragId(null)}
                className={`overflow-hidden rounded-lg border border-ink/10 bg-white ${dragId === image.id ? "opacity-50" : ""}`}
              >
                <div className="relative aspect-square cursor-grab bg-parchment active:cursor-grabbing">
                  <Image
                    src={image.url}
                    alt={image.title || `Gallery photo ${index + 1}`}
                    fill
                    sizes="200px"
                    className="object-cover"
                    draggable={false}
                  />
                  <span className="absolute top-2 left-2 rounded bg-ink/70 px-1.5 py-0.5 text-xs text-ivory">{index + 1}</span>
                </div>
                <GalleryCardFields
                  image={image}
                  index={index}
                  last={index === items.length - 1}
                  busy={busy}
                  labelListId={labelListId}
                  onMove={move}
                  onRemove={() => remove(image)}
                  onSave={saveDetails}
                />
              </li>
            ))}
          </ul>
        </>
      ) : (
        <p className="text-sm text-stone">
          No photos yet. Upload at least {GALLERY_MIN} (a mix of portrait and landscape works best) for a full masonry gallery.
        </p>
      )}
    </div>
  );
}

function GalleryCardFields({
  image,
  index,
  last,
  busy,
  labelListId,
  onMove,
  onRemove,
  onSave,
}: {
  image: GalleryImage;
  index: number;
  last: boolean;
  busy: boolean;
  labelListId: string;
  onMove: (index: number, delta: number) => void;
  onRemove: () => void;
  onSave: (image: GalleryImage, title: string, label: string) => void;
}) {
  const [title, setTitle] = useState(image.title);
  const [label, setLabel] = useState(image.label);
  const commit = () => onSave(image, title, label);

  return (
    <div className="space-y-2 p-2">
      <label className="sr-only" htmlFor={`title-${image.id}`}>Caption for photo {index + 1}</label>
      <input
        id={`title-${image.id}`}
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        onBlur={commit}
        placeholder="Caption (optional)"
        maxLength={120}
        className="field-input px-2 py-1 text-xs"
      />
      <label className="sr-only" htmlFor={`label-${image.id}`}>Filter label for photo {index + 1}</label>
      <input
        id={`label-${image.id}`}
        value={label}
        onChange={(e) => setLabel(e.target.value)}
        onBlur={commit}
        list={labelListId}
        placeholder="Filter label, e.g. Mounts"
        maxLength={40}
        className="field-input px-2 py-1 text-xs"
      />
      <div className="flex items-center justify-between gap-1">
        <div className="flex">
          <IconButton label="Move earlier" onClick={() => onMove(index, -1)} disabled={busy || index === 0}>
            <ArrowLeft className="size-4" />
          </IconButton>
          <IconButton label="Move later" onClick={() => onMove(index, 1)} disabled={busy || last}>
            <ArrowRight className="size-4" />
          </IconButton>
        </div>
        <IconButton label="Remove photo" onClick={onRemove} disabled={busy} danger>
          <Trash className="size-4" />
        </IconButton>
      </div>
    </div>
  );
}

function IconButton({
  label,
  onClick,
  disabled,
  danger,
  children,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  danger?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      title={label}
      aria-label={label}
      className={`inline-flex size-8 cursor-pointer items-center justify-center rounded-md disabled:cursor-not-allowed disabled:opacity-30 ${
        danger ? "text-danger hover:bg-danger/10" : "text-charcoal hover:bg-ink/5"
      }`}
    >
      {children}
    </button>
  );
}
