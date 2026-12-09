import { useMutation, useQueryClient } from "@tanstack/react-query";
import * as Icons from "lucide-react";
import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { catalogApi, errorMessage } from "../../api";
import { Panel, PageHeader } from "../../components/ui";
import type { Category } from "../../lib/types";
import { ServiceIcon } from "./ServiceIcon";
import { availableServiceIcons } from "./serviceIconOptions";

export function CategoryForm() {
    const navigate = useNavigate();
    const queryClient = useQueryClient();
    const [name, setName] = useState("");
    const [description, setDescription] = useState("");
    const [icon, setIcon] = useState("wrench");
    const [isActive, setIsActive] = useState(true);

    const createMutation = useMutation({
        mutationFn: () => catalogApi.createCategory({
            name: name.trim(),
            description: description.trim() || undefined,
            icon,
            is_active: isActive,
        }),
        onSuccess: (category) => {
            queryClient.setQueryData<Category[]>(["catalog", "categories"], (categories) => [
                ...(categories ?? []).filter((item) => item.id !== category.id),
                category,
            ].sort((a, b) => a.sort_order - b.sort_order || a.id - b.id));
            queryClient.invalidateQueries({ queryKey: ["catalog"] });
            navigate(`/services/${category.id}`);
        },
    });

    const handleSubmit = (event: FormEvent) => {
        event.preventDefault();
        if (name.trim().length >= 2) createMutation.mutate();
    };

    return (
        <div className="space-y-7">
            <PageHeader
                title="Create a category"
                description="Start with a clear name and icon. You can add services and their extras next."
                actions={
                    <Link to="/services" className="btn-secondary no-underline">
                        <Icons.ArrowLeft size={15} /> Back to services
                    </Link>
                }
            />

            <div className="max-w-full">
                <Panel className="overflow-hidden">
                    {/* <div className="border-b border-line px-5 py-5 sm:px-7">
                        <span className="eyebrow">Category details</span>
                        <h2 className="mt-2 text-base font-semibold text-ink">What do you offer?</h2>
                        <p className="mt-1 text-xs text-ink-muted">Keep category names easy to recognize for your customers.</p>
                    </div> */}
                    <form onSubmit={handleSubmit} className="space-y-5 p-5 sm:p-7">
                        <fieldset className="space-y-2.5">
                            <legend className="field-label mb-2">Category icon</legend>
                            <div className="flex flex-wrap gap-2">
                                {availableServiceIcons.map((iconName) => {
                                    const selected = icon === iconName;
                                    return (
                                        <button
                                            key={iconName}
                                            type="button"
                                            aria-label={`${iconName} icon`}
                                            aria-pressed={selected}
                                            onClick={() => setIcon(iconName)}
                                            className={`group relative grid size-11 place-items-center rounded-xl border transition ${selected
                                                ? "border-brand/45 bg-brand/10 text-brand ring-2 ring-brand/10"
                                                : "border-line bg-canvas text-ink-muted hover:border-brand/25 hover:text-ink"
                                                }`}
                                        >
                                            <ServiceIcon name={iconName} size={14} />
                                            <span className="sr-only">{iconName}</span>
                                            {selected &&
                                                <span className="absolute right-1.5 top-1.5 text-brand">
                                                    <Icons.Check size={11} />
                                                </span>
                                            }
                                        </button>
                                    );
                                })}
                            </div>
                            <p className="text-[10px] capitalize text-ink-muted">Selected: {icon}</p>
                        </fieldset>
                        <label className="field-label">Category name *
                            <input
                                autoFocus
                                className="field !h-11 text-xs"
                                required
                                minLength={2}
                                maxLength={100}
                                value={name}
                                onChange={(event) => setName(event.target.value)}
                                placeholder="e.g. Plumbing & repairs"
                            />
                        </label>
                        <label className="field-label">Description
                            <textarea
                                className="field min-h-28 resize-y leading-6"
                                rows={4}
                                maxLength={1000}
                                value={description}
                                onChange={(event) => setDescription(event.target.value)}
                                placeholder="A short overview of the work included in this category."
                            />
                            <span className="text-right text-[9px] font-normal text-ink-muted">{description.length}/1000</span>
                        </label>
                        <div className="flex items-center justify-between gap-4 rounded-xl border border-line bg-canvas p-4">
                            <div>
                                <p className="text-xs font-semibold text-ink">Category status</p>
                                <p className="mt-1 text-[10px] text-ink-muted">{isActive ? "Visible and available in the service catalog" : "Hidden from the active service catalog"}</p>
                            </div>
                            <button
                                type="button"
                                role="switch"
                                aria-checked={isActive}
                                aria-label="Category active"
                                onClick={() => setIsActive((active) => !active)}
                                className={`relative h-6 w-11 shrink-0 rounded-full transition ${isActive ? "bg-brand" : "bg-line"}`}
                            >
                                <span className={`absolute top-1 size-4 rounded-full bg-white transition ${isActive ? "left-6" : "left-1"}`} />
                            </button>
                        </div>

                        {createMutation.error && <p role="alert" className="rounded-xl border border-negative/20 bg-negative/[.06] px-4 py-3 text-xs leading-5 text-negative">{errorMessage(createMutation.error)}</p>}
                        <div className="flex flex-col-reverse gap-2 border-t border-line pt-5 sm:flex-row sm:justify-end">
                            <Link to="/services" className="btn-secondary no-underline"><Icons.X size={15} /> Cancel</Link>
                            <button type="submit" className="btn-primary" disabled={createMutation.isPending || name.trim().length < 2}>
                                <Icons.Plus size={15} /> {createMutation.isPending ? "Creating category…" : "Create category"}
                            </button>
                        </div>
                    </form>
                </Panel>
            </div>
        </div>
    );
}
