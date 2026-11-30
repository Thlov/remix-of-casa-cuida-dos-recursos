import type { ReactNode } from "react";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import { cn } from "@/lib/utils";

export function Panel({ className, children, ...rest }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cn("rounded-2xl border border-border bg-surface p-4", className)} {...rest}>
      {children}
    </div>
  );
}

export function Segmented<T extends string>({
  value,
  options,
  onChange,
  label,
  className,
}: {
  value: T;
  options: { value: T; label: ReactNode }[];
  onChange: (v: T) => void;
  label: string;
  className?: string;
}) {
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className={cn("grid gap-1 rounded-xl border border-border bg-background/60 p-1", className)}
      style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}
    >
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={value === o.value}
          onClick={() => onChange(o.value)}
          className={cn(
            "min-h-11 rounded-lg px-2 text-sm font-medium transition-colors",
            value === o.value
              ? "bg-surface-2 text-foreground shadow-sm"
              : "text-muted-foreground hover:text-foreground",
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function SectionTitle({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-2 mt-6 flex items-center justify-between px-1">
      <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
        {children}
      </h2>
      {action}
    </div>
  );
}

export function Sheet({
  open,
  onOpenChange,
  title,
  description,
  children,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  title: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent className="mx-auto max-h-[90dvh] max-w-[430px] border-border bg-surface">
        <DrawerHeader className="text-left">
          <DrawerTitle className="font-display text-lg">{title}</DrawerTitle>
          {description ? (
            <DrawerDescription className="text-muted-foreground">{description}</DrawerDescription>
          ) : (
            <DrawerDescription className="sr-only">{title}</DrawerDescription>
          )}
        </DrawerHeader>
        <div className="overflow-y-auto px-4 pb-safe">{children}</div>
      </DrawerContent>
    </Drawer>
  );
}

export function Btn({
  variant = "primary",
  className,
  type = "button",
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "ghost" | "outline" | "danger" | "ok";
}) {
  const v = {
    primary: "bg-brand text-primary-foreground hover:opacity-90",
    ghost: "bg-surface-2 text-foreground hover:bg-accent",
    outline: "border border-border text-foreground hover:bg-surface-2",
    danger: "bg-gas text-foreground hover:opacity-90",
    ok: "bg-ok text-primary-foreground hover:opacity-90",
  }[variant];
  return (
    <button
      type={type}
      className={cn(
        "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold transition-all active:scale-[.98] disabled:opacity-50",
        v,
        className,
      )}
      {...props}
    />
  );
}

export function LiveDot({ tone = "ok" }: { tone?: "ok" | "power" | "gas" | "brand" }) {
  const c = { ok: "bg-ok", power: "bg-power", gas: "bg-gas", brand: "bg-brand" }[tone];
  return (
    <span className="relative inline-flex size-2" aria-hidden>
      <span className={cn("absolute inset-0 rounded-full animate-nx-pulse", c)} />
      <span className={cn("relative size-2 rounded-full", c)} />
    </span>
  );
}

export function StatusChip({
  tone,
  children,
}: {
  tone: "ok" | "aqua" | "power" | "gas" | "muted";
  children: ReactNode;
}) {
  const c = {
    ok: "bg-ok/15 text-ok",
    aqua: "bg-aqua/15 text-aqua",
    power: "bg-power/15 text-power",
    gas: "bg-gas/15 text-gas",
    muted: "bg-surface-2 text-muted-foreground",
  }[tone];
  return (
    <span className={cn("shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold", c)}>
      {children}
    </span>
  );
}
