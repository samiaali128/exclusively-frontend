"use client";

import Image from "next/image";
import { useOptimistic, useRef, useState, useTransition, type DragEvent } from "react";
import { ArrowLeft, ArrowRight, ImagePlus, LoaderCircle, Star, Trash } from "lucide-react";
import { ACCEPTED_IMAGE_TYPES, uploadToCloudinary } from "@/lib/cloudinary/upload-client";
import { MAX_UPLOAD_BYTES } from "@/lib/cloudinary/shared";
import {
  createProductUploadSignature,
  deleteProductImage,
  discardUploadedAssets,
  registerProductImages,
  reorderProductImages,
  setPrimaryImage,
  updateImageAlt,
} from "@/lib/admin/actions/images";
import type { ProductImage } from "@/types/catalog";
import { FormMessage } from "./form-message";

const MAX_PER_BATCH = 20;

type Notice = { type: "error" | "success"; text: string } | null;

export function ImageManager({
  productId,
  productName,
  images,
}: {
  productId: string;
  productName: string;
  images: ProductImage[];
}) {
  const [optimisticImages, setOptimisticImages] = useOptimistic(images);
  const [pending, startTransition] = useTransition();
  const [uploading, setUploading] = useState<{ done: number; total: number } | null>(null);
  const [notice, setNotice] = useState<Notice>(null);
  const [dragId, setDragId] = useState<string | null>(null);
  const [dropActive, setDropActive] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const report = (result: { ok: boolean; error?: string; message?: string }) => {
    if (!result.ok) setNotice({ type: "error", text: result.error ?? "Something went wrong." });
    else if (result.message) setNotice({ type: "success", text: result.message });
  };

  async function uploadFiles(fileList: FileList | File[]) {
    const files = Array.from(fileList);
    if (files.length === 0) return;
    setNotice(null);

    if (files.length > MAX_PER_BATCH) {
      setNotice({ type: "error", text: `Upload up to ${MAX_PER_BATCH} images at a time.` });
      return;
    }
    const invalid = files.find((f) => !ACCEPTED_IMAGE_TYPES.includes(f.type) || f.size > MAX_UPLOAD_BYTES);
    if (invalid) {
      setNotice({
        type: "error",
        text: `"${invalid.name}" is not supported. Use JPG, PNG, WebP or AVIF files under 10 MB.`,
      });
      return;
    }

    const uploaded: (string | undefined)[] = new Array(files.length).fill(undefined);
    setUploading({ done: 0, total: files.length });

    try {
      const signed = await createProductUploadSignature(productId);
      if (!signed.ok || !signed.data) throw new Error(signed.ok ? "Could not start the upload." : signed.error);
      const signature = signed.data;

      // Upload a few at a time to stay responsive on slow connections.
      const queue = files.map((file, index) => ({ file, index }));
      const worker = async () => {
        while (queue.length) {
          const { file, index } = queue.shift()!;
          try {
            uploaded[index] = (await uploadToCloudinary(signature, file)).publicId;
          } catch (error) {
            queue.length = 0; // stop the other workers
            throw new Error(`Upload failed for "${file.name}": ${error instanceof Error ? error.message : "unknown error"}`);
          }
          setUploading((u) => (u ? { ...u, done: u.done + 1 } : u));
        }
      };
      const settled = await Promise.allSettled([worker(), worker(), worker()]);
      const failure = settled.find((r): r is PromiseRejectedResult => r.status === "rejected");
      if (failure) throw failure.reason;

      // Registered in the order the files were selected. The server verifies each asset with Cloudinary.
      const result = await registerProductImages(productId, uploaded as string[]);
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

  function persistOrder(next: ProductImage[]) {
    startTransition(async () => {
      setOptimisticImages(next);
      const result = await reorderProductImages(productId, next.map((img) => img.id));
      report(result);
    });
  }

  function move(index: number, delta: number) {
    const target = index + delta;
    if (target < 0 || target >= optimisticImages.length) return;
    const next = [...optimisticImages];
    [next[index], next[target]] = [next[target], next[index]];
    persistOrder(next);
  }

  function onDropOnCard(targetId: string) {
    if (!dragId || dragId === targetId) return;
    const next = [...optimisticImages];
    const from = next.findIndex((i) => i.id === dragId);
    const to = next.findIndex((i) => i.id === targetId);
    const [item] = next.splice(from, 1);
    next.splice(to, 0, item);
    setDragId(null);
    persistOrder(next);
  }

  function makePrimary(id: string) {
    startTransition(async () => {
      setOptimisticImages(optimisticImages.map((img) => ({ ...img, isPrimary: img.id === id })));
      report(await setPrimaryImage(id));
    });
  }

  function remove(image: ProductImage) {
    if (!confirm("Remove this image? The file will be permanently deleted.")) return;
    startTransition(async () => {
      setOptimisticImages(optimisticImages.filter((img) => img.id !== image.id));
      report(await deleteProductImage(image.id));
    });
  }

  function saveAlt(image: ProductImage, value: string) {
    if (value.trim() === image.altText.trim()) return;
    startTransition(async () => report(await updateImageAlt(image.id, value)));
  }

  const onZoneDrop = (e: DragEvent) => {
    e.preventDefault();
    setDropActive(false);
    if (e.dataTransfer.files?.length) void uploadFiles(e.dataTransfer.files);
  };

  const busy = pending || uploading !== null;

  return (
    <div className="space-y-5">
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
              Drag images here or{" "}
              <button type="button" onClick={() => inputRef.current?.click()} className="font-medium text-moss underline" disabled={busy}>
                browse
              </button>
            </p>
            <p className="text-xs text-stone">JPG, PNG, WebP or AVIF · up to 10 MB each · select several at once</p>
          </>
        )}
        <input
          ref={inputRef}
          type="file"
          accept={ACCEPTED_IMAGE_TYPES.join(",")}
          multiple
          className="sr-only"
          aria-label="Upload product images"
          onChange={(e) => e.target.files && uploadFiles(e.target.files)}
          disabled={busy}
        />
      </div>

      {optimisticImages.length > 0 ? (
        <>
          <p className="text-xs text-stone">
            Drag to reorder, or use the arrows. The primary image is used on product cards, the top of the gallery and social sharing.
            {pending && <LoaderCircle className="ml-2 inline size-3 animate-spin" aria-label="Saving" />}
          </p>
          <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-6">
            {optimisticImages.map((image, index) => (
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
                className={`overflow-hidden rounded-lg border bg-white ${
                  image.isPrimary ? "border-brass ring-2 ring-brass/40" : "border-ink/10"
                } ${dragId === image.id ? "opacity-50" : ""}`}
              >
                <div className="relative aspect-square cursor-grab bg-parchment active:cursor-grabbing">
                  <Image src={image.url} alt={image.alt} fill sizes="200px" className="object-cover" draggable={false} />
                  <span className="absolute top-2 left-2 rounded bg-ink/70 px-1.5 py-0.5 text-xs text-ivory">{index + 1}</span>
                  {image.isPrimary && (
                    <span className="absolute top-2 right-2 inline-flex items-center gap-1 rounded bg-brass px-1.5 py-0.5 text-xs font-medium text-white">
                      <Star className="size-3 fill-current" aria-hidden /> Primary
                    </span>
                  )}
                </div>
                <div className="space-y-2 p-2">
                  <label className="sr-only" htmlFor={`alt-${image.id}`}>Alt text for image {index + 1}</label>
                  <input
                    id={`alt-${image.id}`}
                    defaultValue={image.altText}
                    placeholder={`Alt text (default: ${productName})`}
                    maxLength={200}
                    onBlur={(e) => saveAlt(image, e.target.value)}
                    className="field-input px-2 py-1 text-xs"
                  />
                  <div className="flex items-center justify-between gap-1">
                    <div className="flex">
                      <IconButton label="Move earlier" onClick={() => move(index, -1)} disabled={busy || index === 0}>
                        <ArrowLeft className="size-4" />
                      </IconButton>
                      <IconButton label="Move later" onClick={() => move(index, 1)} disabled={busy || index === optimisticImages.length - 1}>
                        <ArrowRight className="size-4" />
                      </IconButton>
                    </div>
                    <div className="flex">
                      {!image.isPrimary && (
                        <IconButton label="Set as primary image" onClick={() => makePrimary(image.id)} disabled={busy}>
                          <Star className="size-4" />
                        </IconButton>
                      )}
                      <IconButton label="Remove image" onClick={() => remove(image)} disabled={busy} danger>
                        <Trash className="size-4" />
                      </IconButton>
                    </div>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <p className="text-sm text-stone">No images yet. We recommend 5–6 or more photos from different angles.</p>
      )}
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
