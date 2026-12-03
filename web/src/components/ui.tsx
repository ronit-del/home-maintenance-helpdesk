import type { ReactNode } from "react";
import { AlertCircle, LoaderCircle, Search } from "lucide-react";

export function PageHeader({
    title,
    description,
    actions,
}: {
    title: string;
    description: string;
    actions?: ReactNode;
}) {
    return (
        <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
            <div className="max-w-2xl space-y-2">
                <h1 className="text-2xl font-semibold tracking-[-0.04em] text-ink sm:text-[1.7rem]">{title}</h1>
                <p className="text-[13px] leading-5 text-ink-muted">{description}</p>
            </div>
            {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
        </div>
    );
}

export function Panel({ children, className = "" }: { children: ReactNode; className?: string }) {
    return <section className={`panel min-w-0 ${className}`}>{children}</section>;
}

export function SearchField({
    value,
    onChange,
    placeholder,
    ariaLabel,
}: {
    value: string;
    onChange: (value: string) => void;
    placeholder: string;
    ariaLabel: string;
}) {
    return (
        <label className="relative block min-w-0 flex-1 sm:max-w-xs">
            <Search aria-hidden="true" size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-muted" />
            <input
                type="search"
                value={value}
                onChange={(event) => onChange(event.target.value)}
                placeholder={placeholder}
                aria-label={ariaLabel}
                className="field pl-10 !text-xs"
            />
        </label>
    );
}

export function LoadingState({ label }: { label: string }) {
    return (
        <div className="panel flex min-h-56 flex-col items-center justify-center gap-3 p-8 text-center">
            <LoaderCircle aria-hidden="true" className="animate-spin text-brand" size={25} />
            <p className="text-sm text-ink-muted">{label}</p>
        </div>
    );
}

export function EmptyState({ title, description }: { title: string; description: string }) {
    return (
        <div className="flex min-h-44 flex-col items-center justify-center gap-2 px-6 py-10 text-center">
            <div className="mb-1 grid size-11 place-items-center rounded-2xl border border-line bg-surface-raised text-ink-muted">
                <AlertCircle aria-hidden="true" size={19} />
            </div>
            <h3 className="text-sm font-semibold text-ink">{title}</h3>
            <p className="max-w-sm text-xs leading-5 text-ink-muted">{description}</p>
        </div>
    );
}
