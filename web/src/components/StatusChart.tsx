import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

export interface StatusChartItem {
    name: string;
    count: number;
    fill: string;
}

export function StatusChart({ data }: { data: StatusChartItem[] }) {
    return (
        <div className="h-[245px] w-full">
            <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data} margin={{ top: 8, right: 8, left: -20, bottom: 4 }}>
                    <CartesianGrid stroke="#28332d" strokeDasharray="3 5" vertical={false} />
                    <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: "#9aa79e", fontSize: 10 }} />
                    <YAxis allowDecimals={false} axisLine={false} tickLine={false} tick={{ fill: "#728078", fontSize: 10 }} />
                    <Tooltip
                        cursor={{ fill: "#ffffff08" }}
                        contentStyle={{ background: "#171f1b", border: "1px solid #28332d", borderRadius: 12, color: "#edf4ee", fontSize: 12 }}
                        labelStyle={{ color: "#9aa79e" }}
                    />
                    <Bar dataKey="count" name="Requests" radius={[6, 6, 0, 0]} maxBarSize={38}>
                        {data.map((item) => <Cell key={item.name} fill={item.fill} />)}
                    </Bar>
                </BarChart>
            </ResponsiveContainer>
        </div>
    );
}
