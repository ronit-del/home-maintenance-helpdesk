import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { UserPlus } from "lucide-react";
import { useState, type FormEvent } from "react";
import { errorMessage, usersApi } from "../../api";
import { useAuth } from "../../lib/auth";
import { formatAddress, type Role } from "../../lib/types";

const roleFilters: ("all" | Role)[] = ["all", "resident", "technician", "manager"];

export function Users() {
    const { user: currentUser } = useAuth();
    const queryClient = useQueryClient();

    const [roleFilter, setRoleFilter] = useState<"all" | Role>("all");
    const [citySearch, setCitySearch] = useState("");

    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [phone, setPhone] = useState("");
    const [password, setPassword] = useState("");

    const [flatNumber, setFlatNumber] = useState("");
    const [buildingNumber, setBuildingNumber] = useState("");
    const [areaLocality, setAreaLocality] = useState("");
    const [landmark, setLandmark] = useState("");
    const [city, setCity] = useState("");
    const [stateName, setStateName] = useState("");
    const [postalCode, setPostalCode] = useState("");
    const [country, setCountry] = useState("India");

    const [createError, setCreateError] = useState("");
    const [actionError, setActionError] = useState("");

    const { data: users = [], isLoading } = useQuery({
        queryKey: ["users"],
        queryFn: () => usersApi.list(),
    });

    const invalidateUsers = () => {
        setActionError("");
        queryClient.invalidateQueries({ queryKey: ["users"] });
    };

    const createTechMutation = useMutation({
        mutationFn: () =>
            usersApi.createTechnician({
                name: name.trim(),
                email: email.trim(),
                phone: phone.trim() || undefined,
                password,
                address: {
                    label: "Work Base",
                    flat_number: flatNumber.trim() || undefined,
                    building_number: buildingNumber.trim() || undefined,
                    area_locality: areaLocality.trim(),
                    landmark: landmark.trim() || undefined,
                    city: city.trim(),
                    state: stateName.trim(),
                    postal_code: postalCode.trim(),
                    country: country.trim() || "India",
                },
            }),
        onSuccess: () => {
            setName("");
            setEmail("");
            setPhone("");
            setPassword("");
            setFlatNumber("");
            setBuildingNumber("");
            setAreaLocality("");
            setLandmark("");
            setCity("");
            setStateName("");
            setPostalCode("");
            setCreateError("");
            invalidateUsers();
        },
        onError: (err) => setCreateError(errorMessage(err)),
    });

    const roleMutation = useMutation({
        mutationFn: ({ userId, role }: { userId: number; role: Role }) =>
            usersApi.updateRole(userId, role),
        onSuccess: invalidateUsers,
        onError: (err) => setActionError(errorMessage(err)),
    });

    const handleCreateTech = (e: FormEvent) => {
        e.preventDefault();
        if (
            !name.trim() ||
            !email.trim() ||
            password.length < 8 ||
            !areaLocality.trim() ||
            !city.trim() ||
            !stateName.trim() ||
            !postalCode.trim()
        ) {
            return;
        }
        createTechMutation.mutate();
    };

    const filteredUsers = users.filter((u) => {
        const matchesRole = roleFilter === "all" || u.role === roleFilter;
        const matchesCity =
            !citySearch.trim() || u.address?.city?.toLowerCase().includes(citySearch.trim().toLowerCase());
        return matchesRole && matchesCity;
    });

    const inputStyle = {
        padding: "10px 12px",
        borderRadius: "var(--radius-input)",
        border: "1px solid var(--color-border)",
        fontSize: "14px",
    };

    return (
        <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
            <div>
                <h1 style={{ fontSize: "24px", fontWeight: 700 }}>Users & Technicians</h1>
                <p style={{ color: "var(--color-muted)", fontSize: "14px" }}>
                    Register city-based technicians and manage user roles across locations
                </p>
            </div>

            {/* Add Technician Card */}
            <form
                onSubmit={handleCreateTech}
                style={{
                    backgroundColor: "var(--color-card)",
                    borderRadius: "var(--radius-card)",
                    border: "1px solid var(--color-border)",
                    padding: "20px",
                    display: "flex",
                    flexDirection: "column",
                    gap: "16px",
                }}
            >
                <div style={{ fontWeight: 700, fontSize: "16px" }}>Register New Technician</div>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))", gap: "12px" }}>
                    <label style={{ display: "flex", flexDirection: "column", gap: "6px", fontSize: "13px", fontWeight: 600 }}>
                        Full Name *
                        <input type="text" required minLength={2} placeholder="Rajesh Patel" value={name} onChange={(e) => setName(e.target.value)} style={inputStyle} />
                    </label>

                    <label style={{ display: "flex", flexDirection: "column", gap: "6px", fontSize: "13px", fontWeight: 600 }}>
                        Email *
                        <input type="email" required placeholder="rajesh.tech@example.com" value={email} onChange={(e) => setEmail(e.target.value)} style={inputStyle} />
                    </label>

                    <label style={{ display: "flex", flexDirection: "column", gap: "6px", fontSize: "13px", fontWeight: 600 }}>
                        Phone
                        <input type="tel" placeholder="+91 98765 43210" value={phone} onChange={(e) => setPhone(e.target.value)} style={inputStyle} />
                    </label>

                    <label style={{ display: "flex", flexDirection: "column", gap: "6px", fontSize: "13px", fontWeight: 600 }}>
                        Password (min 8 chars) *
                        <input type="password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} style={inputStyle} />
                    </label>

                    <label style={{ display: "flex", flexDirection: "column", gap: "6px", fontSize: "13px", fontWeight: 600 }}>
                        Flat / Office No.
                        <input type="text" placeholder="e.g. 102" value={flatNumber} onChange={(e) => setFlatNumber(e.target.value)} style={inputStyle} />
                    </label>

                    <label style={{ display: "flex", flexDirection: "column", gap: "6px", fontSize: "13px", fontWeight: 600 }}>
                        Building / Society
                        <input type="text" placeholder="e.g. Ratnakar Nine" value={buildingNumber} onChange={(e) => setBuildingNumber(e.target.value)} style={inputStyle} />
                    </label>

                    <label style={{ display: "flex", flexDirection: "column", gap: "6px", fontSize: "13px", fontWeight: 600 }}>
                        Area / Locality *
                        <input type="text" required placeholder="e.g. Paldi" value={areaLocality} onChange={(e) => setAreaLocality(e.target.value)} style={inputStyle} />
                    </label>

                    <label style={{ display: "flex", flexDirection: "column", gap: "6px", fontSize: "13px", fontWeight: 600 }}>
                        Landmark
                        <input type="text" placeholder="e.g. Near Paldi Cross Roads" value={landmark} onChange={(e) => setLandmark(e.target.value)} style={inputStyle} />
                    </label>

                    <label style={{ display: "flex", flexDirection: "column", gap: "6px", fontSize: "13px", fontWeight: 600 }}>
                        City *
                        <input type="text" required placeholder="e.g. Ahmedabad" value={city} onChange={(e) => setCity(e.target.value)} style={inputStyle} />
                    </label>

                    <label style={{ display: "flex", flexDirection: "column", gap: "6px", fontSize: "13px", fontWeight: 600 }}>
                        State *
                        <input type="text" required placeholder="e.g. Gujarat" value={stateName} onChange={(e) => setStateName(e.target.value)} style={inputStyle} />
                    </label>

                    <label style={{ display: "flex", flexDirection: "column", gap: "6px", fontSize: "13px", fontWeight: 600 }}>
                        Postal / Zip Code *
                        <input type="text" required placeholder="e.g. 380007" value={postalCode} onChange={(e) => setPostalCode(e.target.value)} style={inputStyle} />
                    </label>

                    <label style={{ display: "flex", flexDirection: "column", gap: "6px", fontSize: "13px", fontWeight: 600 }}>
                        Country
                        <input type="text" value={country} onChange={(e) => setCountry(e.target.value)} style={inputStyle} />
                    </label>
                </div>

                <div>
                    <button
                        type="submit"
                        disabled={createTechMutation.isPending}
                        style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: "6px",
                            padding: "10px 18px",
                            borderRadius: "var(--radius-button)",
                            border: "none",
                            backgroundColor: "var(--color-primary)",
                            color: "var(--color-onPrimary)",
                            fontWeight: 600,
                            fontSize: "14px",
                            cursor: "pointer",
                            opacity: createTechMutation.isPending ? 0.7 : 1,
                        }}
                    >
                        <UserPlus size={16} />
                        {createTechMutation.isPending ? "Creating..." : "Create Technician"}
                    </button>
                </div>
                {createError && <div style={{ color: "var(--color-danger)", fontSize: "13px" }}>{createError}</div>}
            </form>

            {/* Filters */}
            <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", gap: "12px" }}>
                <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
                    {roleFilters.map((r) => {
                        const active = roleFilter === r;
                        return (
                            <button
                                key={r}
                                onClick={() => setRoleFilter(r)}
                                style={{
                                    padding: "7px 14px",
                                    borderRadius: "999px",
                                    border: "1px solid",
                                    borderColor: active ? "var(--color-primary)" : "var(--color-border)",
                                    backgroundColor: active ? "var(--color-primary)" : "var(--color-card)",
                                    color: active ? "var(--color-onPrimary)" : "var(--color-text)",
                                    fontSize: "13px",
                                    fontWeight: 600,
                                    textTransform: "capitalize",
                                    cursor: "pointer",
                                }}
                            >
                                {r === "all" ? `All (${users.length})` : `${r}s`}
                            </button>
                        );
                    })}
                </div>

                <input
                    type="text"
                    placeholder="Filter by city (e.g. Ahmedabad)..."
                    value={citySearch}
                    onChange={(e) => setCitySearch(e.target.value)}
                    style={{ ...inputStyle, width: "260px" }}
                />
            </div>

            {actionError && <div style={{ color: "var(--color-danger)", fontSize: "13px" }}>{actionError}</div>}

            {/* Users Table */}
            <div
                style={{
                    backgroundColor: "var(--color-card)",
                    borderRadius: "var(--radius-card)",
                    border: "1px solid var(--color-border)",
                    padding: "20px",
                }}
            >
                {isLoading ? (
                    <div>Loading users...</div>
                ) : (
                    <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "14px", textAlign: "left" }}>
                        <thead>
                            <tr style={{ borderBottom: "1px solid var(--color-border)", color: "var(--color-muted)" }}>
                                <th style={{ padding: "10px 8px" }}>Name</th>
                                <th style={{ padding: "10px 8px" }}>Contact</th>
                                <th style={{ padding: "10px 8px" }}>Role</th>
                                <th style={{ padding: "10px 8px" }}>Address / Base</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filteredUsers.map((u) => {
                                const isSelf = u.id === currentUser?.id;
                                const locationText = formatAddress(u.address);
                                return (
                                    <tr key={u.id} style={{ borderBottom: "1px solid var(--color-border)" }}>
                                        <td style={{ padding: "12px 8px", fontWeight: 600 }}>
                                            {u.name} {isSelf && <span style={{ color: "var(--color-muted)", fontWeight: 400 }}>(You)</span>}
                                        </td>
                                        <td style={{ padding: "12px 8px", color: "var(--color-muted)" }}>
                                            <div>{u.email}</div>
                                            {u.phone && <div style={{ fontSize: "12px" }}>{u.phone}</div>}
                                        </td>
                                        <td style={{ padding: "12px 8px" }}>
                                            <select
                                                disabled={isSelf || roleMutation.isPending}
                                                value={u.role}
                                                onChange={(e) => roleMutation.mutate({ userId: u.id, role: e.target.value as Role })}
                                                style={{
                                                    padding: "6px 10px",
                                                    borderRadius: "var(--radius-input)",
                                                    border: "1px solid var(--color-border)",
                                                    backgroundColor: "var(--color-card)",
                                                    color: "var(--color-text)",
                                                    fontSize: "13px",
                                                    textTransform: "capitalize",
                                                }}
                                            >
                                                <option value="resident">Resident</option>
                                                <option value="technician">Technician</option>
                                                <option value="manager">Manager</option>
                                            </select>
                                        </td>
                                        <td style={{ padding: "12px 8px", color: "var(--color-muted)", maxWidth: "340px" }}>
                                            {locationText || "Not set"}
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                )}
            </div>
        </div>
    );
}