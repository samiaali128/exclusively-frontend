"use client";

/**
 * Custom next/image loader: Cloudinary does the resizing and format negotiation
 * (f_auto = AVIF/WebP where supported, q_auto = smart compression, c_limit = never upscale).
 */
export default function cloudinaryLoader({ src, width }: { src: string; width: number; quality?: number }) {
  const marker = "/image/upload/";
  const at = src.indexOf(marker);
  if (at === -1) return src;
  const head = src.slice(0, at + marker.length);
  return `${head}f_auto,q_auto,c_limit,w_${width}/${src.slice(at + marker.length)}`;
}
