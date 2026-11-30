"use client";

/**
 * Custom next/image loader: Cloudinary does the resizing and format negotiation
 * (f_auto = AVIF/WebP where supported, q_auto = smart compression, c_limit = never upscale).
 */
export default function cloudinaryLoader({ src, width }: { src: string; width: number; quality?: number }) {
  const marker = "/image/upload/";
  const at = src.indexOf(marker);
  // Local files in /public are served as-is; the width query only satisfies next/image.
  if (at === -1) return `${src}?w=${width}`;
  const head = src.slice(0, at + marker.length);
  return `${head}f_auto,q_auto,c_limit,w_${width}/${src.slice(at + marker.length)}`;
}
