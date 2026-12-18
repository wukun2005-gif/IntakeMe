import type { ReactNode } from "react";
import type { ActionLevel, Gate, Track, Verify } from "../types";
import {
  ACTION_STYLES,
  STATUS_LABEL,
  STATUS_STYLES,
  TRACK_STYLES,
  VERIFY_STYLES,
} from "../rules";

export function cx(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(" ");
}

export function Card({
  children,
  className,
  pad = true,
  demo,
}: {
  children: ReactNode;
  className?: string;
  pad?: boolean;
  /** data-demo id targeted by the one-click demo director. */
  demo?: string;
}) {
  return (
    <div data-demo={demo} className={cx("card", pad && "card-pad", className)}>
      {children}
    </div>
  );
}

export function Chip({
  children,
  className,
  title,
}: {
  children: ReactNode;
  className?: string;
  title?: string;
}) {
  return (
    <span title={title} className={cx("chip ring-1 ring-inset", className ?? "bg-slate-100 text-slate-700 ring-slate-200")}>
      {children}
    </span>
  );
}

export function TrackChip({ track, short = false }: { track: Track; short?: boolean }) {
  return (
    <Chip
      className={TRACK_STYLES[track]}
      title={`Track ${track} — ${track === "T1" ? "Administrative registration" : track === "T2" ? "Clinical intake" : track === "T3" ? "Staged / visit-specific intake" : "Consent and compliance"}`}
    >
      {track}
      {!short && (
        <span className="font-medium opacity-80">
          {track === "T1" ? " Admin" : track === "T2" ? " Clinical" : track === "T3" ? " Staged" : " Consent"}
        </span>
      )}
    </Chip>
  );
}

export function VerifyChip({ verify, label = true }: { verify: Verify; label?: boolean }) {
  const names: Record<Verify, string> = {
    V0: "Patient-reported",
    V1: "Identity-matched",
    V2: "Payer-confirmed",
    V3: "Staff-confirmed",
    V4: "Clinician-confirmed",
  };
  return (
    <Chip className={VERIFY_STYLES[verify]} title={`${verify} — ${names[verify]}`}>
      {verify}
      {label && <span className="font-medium opacity-80">{names[verify]}</span>}
    </Chip>
  );
}

export function ActionChip({ level, label = false }: { level: ActionLevel; label?: boolean }) {
  const names: Record<ActionLevel, string> = {
    A1: "Capture & show",
    A2: "Check, stage & show",
    A3: "Write back & trigger",
  };
  return (
    <Chip className={ACTION_STYLES[level]}>
      {level}
      {label && <span className="font-medium opacity-80">{names[level]}</span>}
    </Chip>
  );
}

export function GateChip({ gate }: { gate: Gate }) {
  return (
    <Chip
      className={
        gate === "G0"
          ? "bg-emerald-50 text-emerald-700 ring-emerald-200"
          : "bg-rose-50 text-rose-700 ring-rose-200"
      }
      title={gate === "G0" ? "Gate open — consents present, language need met" : "Gate closed — all tracks capped at A1"}
    >
      {gate}
      <span className="font-medium opacity-80">{gate === "G0" ? " Open" : " Blocked"}</span>
    </Chip>
  );
}

export function StatusChip({ status }: { status: string }) {
  return (
    <Chip className={STATUS_STYLES[status] ?? "bg-slate-100 text-slate-700 ring-slate-200"}>
      {STATUS_LABEL[status] ?? status}
    </Chip>
  );
}

export function EligibilityChip({ status }: { status: string }) {
  const map: Record<string, { label: string; cls: string }> = {
    active: { label: "Active · V2", cls: "bg-emerald-50 text-emerald-700 ring-emerald-200" },
    inactive: { label: "Inactive · code 65", cls: "bg-rose-50 text-rose-700 ring-rose-200" },
    timeout: { label: "Timeout · no 271", cls: "bg-amber-50 text-amber-800 ring-amber-200" },
    not_found: { label: "Not found", cls: "bg-amber-50 text-amber-800 ring-amber-200" },
    self_pay: { label: "Self-pay", cls: "bg-slate-100 text-slate-700 ring-slate-200" },
  };
  const m = map[status] ?? { label: status, cls: "bg-slate-100 text-slate-700 ring-slate-200" };
  return <Chip className={m.cls}>{m.label}</Chip>;
}

export function PageHeader({
  eyebrow,
  title,
  subtitle,
  actions,
}: {
  eyebrow?: string;
  title: string;
  subtitle?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div className="max-w-3xl">
        {eyebrow && <div className="label mb-1.5">{eyebrow}</div>}
        <h1 className="text-[26px] font-semibold leading-tight tracking-[-0.02em] text-ink">{title}</h1>
        {subtitle && <p className="mt-1.5 text-[13.5px] leading-relaxed text-muted">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function StatCard({
  label,
  value,
  sub,
  badge,
  tone = "default",
}: {
  label: string;
  value: ReactNode;
  sub?: string;
  badge?: ReactNode;
  tone?: "default" | "good" | "warn" | "bad";
}) {
  const toneCls =
    tone === "good"
      ? "text-emerald-700"
      : tone === "warn"
        ? "text-amber-700"
        : tone === "bad"
          ? "text-rose-700"
          : "text-ink";
  return (
    <div className="card p-4">
      <div className="flex items-start justify-between gap-2">
        <div className="label">{label}</div>
        {badge}
      </div>
      <div className={cx("mt-2 text-[26px] font-semibold leading-none tracking-[-0.02em] tabular-nums", toneCls)}>
        {value}
      </div>
      {sub && <div className="mt-2 text-[12px] leading-snug text-muted">{sub}</div>}
    </div>
  );
}

export function Toggle({
  checked,
  onChange,
  disabled,
  label,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  disabled?: boolean;
  label?: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cx(
        "relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors outline-none focus-visible:ring-2 focus-visible:ring-brand-500/40",
        checked ? "bg-brand-600" : "bg-line-strong",
        disabled && "opacity-45"
      )}
    >
      <span
        className={cx(
          "inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow transition-transform",
          checked ? "translate-x-[18px]" : "translate-x-[3px]"
        )}
      />
    </button>
  );
}

export function Segmented<T extends string>({
  options,
  value,
  onChange,
  size = "md",
}: {
  options: { value: T; label: ReactNode }[];
  value: T;
  onChange: (v: T) => void;
  size?: "sm" | "md";
}) {
  return (
    <div className="inline-flex rounded-lg bg-soft p-0.5">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          onClick={() => onChange(o.value)}
          className={cx(
            "rounded-md font-semibold transition-colors",
            size === "sm" ? "px-2 py-1 text-[11px]" : "px-2.5 py-1.5 text-[12px]",
            value === o.value
              ? "bg-surface text-ink shadow-sm"
              : "text-muted hover:text-ink"
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function KV({ k, children }: { k: string; children: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-3 py-1.5 text-[12.5px]">
      <span className="shrink-0 text-muted">{k}</span>
      <span className="text-right font-medium text-ink">{children}</span>
    </div>
  );
}

export function Banner({
  tone = "info",
  children,
  icon,
}: {
  tone?: "info" | "warn" | "bad" | "good";
  children: ReactNode;
  icon?: ReactNode;
}) {
  const cls =
    tone === "bad"
      ? "border-rose-200 bg-rose-50 text-rose-900"
      : tone === "warn"
        ? "border-amber-200 bg-amber-50 text-amber-900"
        : tone === "good"
          ? "border-emerald-200 bg-emerald-50 text-emerald-900"
          : "border-brand-100 bg-brand-50 text-brand-900";
  return (
    <div className={cx("flex items-start gap-2.5 rounded-xl border px-3.5 py-3 text-[13px] leading-relaxed", cls)}>
      {icon && <span className="mt-0.5 shrink-0">{icon}</span>}
      <div className="min-w-0">{children}</div>
    </div>
  );
}

export function Modal({
  open,
  onClose,
  title,
  children,
  footer,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-brand-950/45 p-4" onClick={onClose}>
      <div
        className="w-full max-w-lg rounded-2xl border border-line bg-surface p-5 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-[16px] font-semibold text-ink">{title}</h3>
          <button className="btn-ghost btn-sm" onClick={onClose} aria-label="Close">
            ✕
          </button>
        </div>
        <div className="text-[13px] leading-relaxed text-muted">{children}</div>
        {footer && <div className="mt-4 flex justify-end gap-2">{footer}</div>}
      </div>
    </div>
  );
}
