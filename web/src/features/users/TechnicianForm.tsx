import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import * as Icons from "lucide-react";
import { useState, type FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { errorMessage, usersApi, type TechnicianUpdate } from "../../api";
import { EmptyState, LoadingState, PageHeader, Panel } from "../../components/ui";
import type { AddressInput } from "../../lib/types";

function readForm(form: HTMLFormElement) {
    const data = new FormData(form);
    const optional = (key: string) => String(data.get(key) ?? "").trim() || null;
    return {
        name: String(data.get("name") ?? "").trim(),
        email: String(data.get("email") ?? "").trim(),
        phone: optional("phone"),
        password: String(data.get("password") ?? ""),
        is_active: String(data.get("is_active")) === "true",
        address: {
            label: "Work Base",
            flat_number: optional("flat_number"),
            building_number: optional("building_number"),
            area_locality: String(data.get("area_locality") ?? "").trim(),
            landmark: optional("landmark"),
            city: String(data.get("city") ?? "").trim(),
            state: String(data.get("state") ?? "").trim(),
            country: String(data.get("country") ?? "").trim() || "India",
            postal_code: String(data.get("postal_code") ?? "").trim(),
        },
    };
}

export function TechnicianForm() {
    const { userId } = useParams<{ userId: string }>();
    const isEditing = userId !== undefined;
    const navigate = useNavigate();
    const queryClient = useQueryClient();
    const [formError, setFormError] = useState("");

    const usersQuery = useQuery({
        queryKey: ["users"],
        queryFn: () => usersApi.list(),
        enabled: isEditing,
    });
    const technician = usersQuery.data?.find((user) => user.id === Number(userId));

    const createMutation = useMutation({
        mutationFn: (payload: {
            name: string;
            email: string;
            phone: string | null;
            password: string;
            address: AddressInput;
        }) => usersApi.createTechnician(payload),
        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: ["users"] });
            navigate("/users", { replace: true });
        },
        onError: (error) => setFormError(errorMessage(error)),
    });
    const updateMutation = useMutation({
        mutationFn: (payload: TechnicianUpdate) =>
            usersApi.updateTechnician(Number(userId), payload),
        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: ["users"] });
            navigate("/users", { replace: true });
        },
        onError: (error) => setFormError(errorMessage(error)),
    });

    if (isEditing && usersQuery.isLoading) {
        return <LoadingState label="Loading technician details…" />;
    }
    if (isEditing && usersQuery.isError) {
        return (
            <div role="alert" className="panel border-negative/30 p-6 text-sm text-negative">
                Couldn’t load the technician. Please try again.
            </div>
        );
    }
    if (isEditing && (!technician || technician.role !== "technician")) {
        return (
            <Panel>
                <EmptyState
                    title="Technician not found"
                    description="This technician may have been removed or changed to another role."
                />
            </Panel>
        );
    }

    const isPending = createMutation.isPending || updateMutation.isPending;
    const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        setFormError("");
        const values = readForm(event.currentTarget);
        if (values.password && values.password.length < 8) {
            setFormError("Password must be at least 8 characters.");
            return;
        }
        if (isEditing && !values.password) {
            updateMutation.mutate({ ...values, password: undefined });
            return;
        }
        if (isEditing) {
            updateMutation.mutate(values);
        } else {
            createMutation.mutate({
                name: values.name,
                email: values.email,
                phone: values.phone,
                password: values.password,
                address: values.address,
            });
        }
    };

    return (
        <div className="space-y-7">
            <PageHeader
                title={isEditing ? "Edit technician" : "Add technician"}
                description={
                    isEditing
                        ? "Update account details, work base, or access status."
                        : "Create a technician account and add their operating base."
                }
                actions={
                    <Link to="/users" className="btn-secondary no-underline">
                        <Icons.ArrowLeft size={15} /> Back to people
                    </Link>
                }
            />
            <Panel className="overflow-hidden">
                <div className="flex items-start gap-3 border-b border-line px-5 py-5 sm:px-6">
                    <span className="grid size-9 place-items-center rounded-xl bg-brand/10 text-brand">
                        {isEditing ? <Icons.Save size={17} /> : <Icons.UserPlus size={17} />}
                    </span>
                    <div>
                        <p className="eyebrow">Technician account</p>
                        <h2 className="mt-2 text-base font-semibold text-ink">
                            {isEditing ? technician?.name : "Register a technician"}
                        </h2>
                        <p className="mt-1 text-xs text-ink-muted">
                            {isEditing
                                ? "Leave the password blank to keep it unchanged."
                                : "Add login details and their operating base location."}
                        </p>
                    </div>
                </div>
                <form key={technician?.id ?? "new-technician"} onSubmit={handleSubmit} className="space-y-6 p-5 sm:p-6">
                    <section>
                        <h3 className="mb-3 text-[10px] font-bold uppercase tracking-[.13em] text-ink-muted">
                            Personal & account
                        </h3>
                        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                            <label className="field-label">
                                Full name *
                                <input className="field" name="name" required minLength={2}
                                    defaultValue={technician?.name ?? ""} placeholder="Rajesh Patel" />
                            </label>
                            <label className="field-label">
                                Work email *
                                <input className="field" name="email" type="email" required autoComplete="email"
                                    defaultValue={technician?.email ?? ""} placeholder="rajesh.tech@example.com" />
                            </label>
                            <label className="field-label">
                                Phone number
                                <input className="field" name="phone" type="tel" autoComplete="tel"
                                    defaultValue={technician?.phone ?? ""} placeholder="+91 98765 43210" />
                            </label>
                            <label className="field-label">
                                {isEditing ? "New password" : "Temporary password *"}
                                <input className="field" name="password" type="password"
                                    required={!isEditing} minLength={8} autoComplete="new-password" />
                            </label>
                            {isEditing && (
                                <label className="field-label">
                                    Account status
                                    <select className="field" name="is_active" defaultValue={String(technician?.is_active ?? true)}>
                                        <option value="true">Active</option>
                                        <option value="false">Inactive</option>
                                    </select>
                                </label>
                            )}
                        </div>
                    </section>
                    <section>
                        <h3 className="mb-3 text-[10px] font-bold uppercase tracking-[.13em] text-ink-muted">
                            Technician base
                        </h3>
                        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                            <label className="field-label">
                                Flat / office number
                                <input className="field" name="flat_number"
                                    defaultValue={technician?.address?.flat_number ?? ""} placeholder="e.g. 102" />
                            </label>
                            <label className="field-label">
                                Building / society
                                <input className="field" name="building_number"
                                    defaultValue={technician?.address?.building_number ?? ""} placeholder="e.g. Ratnakar Nine" />
                            </label>
                            <label className="field-label">
                                Area / locality *
                                <input className="field" name="area_locality" required
                                    defaultValue={technician?.address?.area_locality ?? ""} placeholder="e.g. Paldi" />
                            </label>
                            <label className="field-label">
                                Landmark
                                <input className="field" name="landmark"
                                    defaultValue={technician?.address?.landmark ?? ""} placeholder="Nearby landmark" />
                            </label>
                            <label className="field-label">
                                City *
                                <input className="field" name="city" required
                                    defaultValue={technician?.address?.city ?? ""} placeholder="Ahmedabad" />
                            </label>
                            <label className="field-label">
                                State *
                                <input className="field" name="state" required
                                    defaultValue={technician?.address?.state ?? ""} placeholder="Gujarat" />
                            </label>
                            <label className="field-label">
                                Postal code *
                                <input className="field" name="postal_code" required
                                    defaultValue={technician?.address?.postal_code ?? ""} placeholder="380007" />
                            </label>
                            <label className="field-label">
                                Country
                                <input className="field" name="country"
                                    defaultValue={technician?.address?.country ?? "India"} />
                            </label>
                        </div>
                    </section>
                    {formError && (
                        <p role="alert" className="rounded-xl border border-negative/20 bg-negative/[.06] px-4 py-3 text-xs text-negative">
                            {formError}
                        </p>
                    )}
                    <div className="flex flex-col-reverse gap-2 border-t border-line pt-4 sm:flex-row sm:justify-end">
                        <Link to="/users" className="btn-secondary justify-center no-underline">
                            Cancel
                        </Link>
                        <button type="submit" className="btn-primary" disabled={isPending}>
                            {isEditing ? <Icons.Save size={15} /> : <Icons.UserPlus size={15} />}
                            {isPending
                                ? isEditing ? "Saving changes…" : "Creating account…"
                                : isEditing ? "Save changes" : "Create technician"}
                        </button>
                    </div>
                </form>
            </Panel>
        </div>
    );
}
