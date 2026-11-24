import Link from "next/link";
import { buttonClasses } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center px-4 py-24 text-center">
      <p className="eyebrow">404</p>
      <h1 className="mt-3 text-4xl sm:text-5xl">This page could not be found</h1>
      <p className="mt-4 max-w-md text-stone">
        The piece or page you are looking for may have been sold, moved or never existed.
      </p>
      <div className="mt-8 flex gap-3">
        <Link href="/products" className={buttonClasses()}>Browse the collection</Link>
        <Link href="/" className={buttonClasses({ variant: "outline" })}>Home</Link>
      </div>
    </main>
  );
}
