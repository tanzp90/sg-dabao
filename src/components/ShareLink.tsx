"use client";

import { useState } from "react";
import { QRCodeSVG } from "qrcode.react";

export function ShareLink({ slug }: { slug: string }) {
  const [copied, setCopied] = useState(false);
  const [showQr, setShowQr] = useState(false);
  const url = typeof window !== "undefined" ? `${window.location.origin}/s/${slug}` : `/s/${slug}`;

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // Clipboard API can be unavailable (e.g. insecure context) — the link is still visible to copy manually.
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <code className="rounded-lg bg-neutral-100 px-3 py-1.5 text-sm font-medium tracking-wide text-neutral-700">
        {slug}
      </code>
      <button
        onClick={copyLink}
        className="rounded-lg border border-neutral-300 px-3 py-1.5 text-xs font-medium text-neutral-700 transition hover:bg-neutral-100"
      >
        {copied ? "Copied!" : "Copy link"}
      </button>
      <button
        onClick={() => setShowQr((v) => !v)}
        className="rounded-lg border border-neutral-300 px-3 py-1.5 text-xs font-medium text-neutral-700 transition hover:bg-neutral-100"
      >
        {showQr ? "Hide QR" : "Show QR"}
      </button>
      {showQr && (
        <div className="w-full pt-2">
          <div className="inline-block rounded-xl border border-neutral-200 bg-white p-3">
            <QRCodeSVG value={url} size={160} />
          </div>
        </div>
      )}
    </div>
  );
}
