import { apiClient } from "./client";

export interface InvoiceRecord {
    id: number;
    request_id: number;
    resident_id: number;
    technician_id: number;
    base_amount: string | number;
    extra_items: { name: string; amount: number }[];
    extra_total: string | number;
    final_total: string | number;
    already_paid: string | number;
    balance_due: string | number;
    upi_id: string | null;
    transaction_ref: string | null;
    work_notes: string | null;
    payment_status: "pending" | "partial" | "paid";
    payment_method: string | null;
    paid_at: string | null;
    created_at: string;
}

export const invoicesApi = {
    async listAll(): Promise<InvoiceRecord[]> {
        const { data } = await apiClient.get<InvoiceRecord[]>("/bills");
        return data;
    },

    exportCsv(bills: InvoiceRecord[]): void {
        const headers = [
            "Invoice ID",
            "Request ID",
            "Status",
            "Method",
            "Base (INR)",
            "Extras (INR)",
            "Final Total (INR)",
            "Paid (INR)",
            "Balance Due (INR)",
            "UTR / Ref",
            "Created At",
        ];
        const rows = bills.map((b) => [
            b.id,
            b.request_id,
            b.payment_status.toUpperCase(),
            b.payment_method ?? "N/A",
            Number(b.base_amount).toFixed(2),
            Number(b.extra_total).toFixed(2),
            Number(b.final_total).toFixed(2),
            Number(b.already_paid).toFixed(2),
            Number(b.balance_due).toFixed(2),
            b.transaction_ref ?? "",
            new Date(b.created_at).toISOString(),
        ]);

        const csvContent = [headers, ...rows].map((r) => r.join(",")).join("\n");
        const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = `helpdesk-invoices-${new Date().toISOString().slice(0, 10)}.csv`;
        link.click();
        URL.revokeObjectURL(url);
    },
};