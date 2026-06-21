"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import clsx from "clsx";

export function ApiToken({ token }: { token: string }) {
  const [shown, setShown] = useState(false);
  const [copied, setCopied] = useState(false);
  const masked = token.slice(0, 8) + "•".repeat(20);

  const copy = async () => {
    await navigator.clipboard.writeText(token);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className="flex items-center gap-2">
      <code className="flex-1 rounded-[3px] border border-line bg-white px-3 py-2 font-mono text-xs text-dim break-all">
        {shown ? token : masked}
      </code>
      <button onClick={() => setShown((s) => !s)} className="rounded-[3px] border border-line-strong px-3 py-2 text-xs text-dim hover:text-ink">
        {shown ? "Hide" : "Reveal"}
      </button>
      <button onClick={copy} className="rounded-[3px] border border-line-strong px-3 py-2 text-xs text-dim hover:text-ink min-w-[64px]">
        {copied ? "Copied" : "Copy"}
      </button>
    </div>
  );
}

export function PushCommand({ token }: { token: string }) {
  const [origin, setOrigin] = useState("http://localhost:3000");
  const [copied, setCopied] = useState(false);
  useEffect(() => setOrigin(window.location.origin), []);

  const cmd = `tessera scan all . \\
  --push ${origin}/api/scans \\
  --token ${token}`;

  const copy = async () => {
    await navigator.clipboard.writeText(cmd.replace(/\\\n\s*/g, ""));
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className="relative">
      <pre className="overflow-x-auto rounded-[4px] border border-line bg-white p-4 font-mono text-xs leading-relaxed text-dim">
        <span className="text-faint select-none">$ </span>
        <span className="text-brand">tessera</span> scan all . \{"\n"}
        {"  "}--push <span className="text-ink">{origin}/api/scans</span> \{"\n"}
        {"  "}--token <span className="text-ink">{token.slice(0, 12)}…</span>
      </pre>
      <button
        onClick={copy}
        className="absolute right-3 top-3 rounded-[2px] border border-line bg-panel-2 px-2.5 py-1 text-[11px] text-dim hover:text-ink"
      >
        {copied ? "Copied" : "Copy"}
      </button>
    </div>
  );
}

type UploadState =
  | { status: "idle" }
  | { status: "busy" }
  | { status: "ok"; assets: number; target: string }
  | { status: "error"; message: string };

export function ScanUploader() {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [drag, setDrag] = useState(false);
  const [state, setState] = useState<UploadState>({ status: "idle" });

  const handleFile = async (file: File) => {
    setState({ status: "busy" });
    try {
      const text = await file.text();
      const json = JSON.parse(text);
      const res = await fetch("/api/scans", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(json),
      });
      const data = await res.json();
      if (!res.ok) {
        setState({
          status: "error",
          message: Array.isArray(data.errors) ? data.errors.join("; ") : data.error ?? "Upload failed",
        });
        return;
      }
      setState({ status: "ok", assets: data.assets, target: data.target });
      router.refresh();
    } catch (e) {
      setState({ status: "error", message: e instanceof Error ? e.message : "Invalid JSON file" });
    }
  };

  return (
    <div>
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDrag(true);
        }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDrag(false);
          const f = e.dataTransfer.files[0];
          if (f) handleFile(f);
        }}
        onClick={() => inputRef.current?.click()}
        className={clsx(
          "cursor-pointer rounded-[4px] border border-dashed p-8 text-center transition-colors lattice",
          drag ? "border-brand bg-[rgba(28,43,214,0.04)]" : "border-line-strong hover:border-ink",
        )}
      >
        <input
          ref={inputRef}
          type="file"
          accept="application/json,.json"
          className="hidden"
          onChange={(e) => e.target.files?.[0] && handleFile(e.target.files[0])}
        />
        <p className="font-display text-ink">
          {state.status === "busy" ? "Ingesting…" : "Drop a cbom.json here"}
        </p>
        <p className="text-xs text-dim mt-1">or click to browse · validated against the CBOM schema</p>
      </div>

      {state.status === "ok" && (
        <p className="mt-3 rounded-[3px] border border-[rgba(28,43,214,0.3)] bg-[rgba(28,43,214,0.06)] px-3 py-2 text-sm text-brand">
          Ingested {state.assets} assets from <span className="font-mono">{state.target}</span>.
        </p>
      )}
      {state.status === "error" && (
        <p className="mt-3 rounded-[3px] border border-[rgba(192,31,31,0.3)] bg-[rgba(192,31,31,0.06)] px-3 py-2 text-sm text-crit break-words">
          {state.message}
        </p>
      )}
    </div>
  );
}
