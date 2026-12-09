import * as Icons from "lucide-react";

const iconMap: Record<string, Icons.LucideIcon> = {
    armchair: Icons.Armchair,
    bolt: Icons.Bolt,
    brush: Icons.Brush,
    building: Icons.Building2,
    building2: Icons.Building2,
    cleaning: Icons.Sparkles,
    droplets: Icons.Droplets,
    fan: Icons.Fan,
    hammer: Icons.Hammer,
    home: Icons.Home,
    layers: Icons.Layers3,
    paintbrush: Icons.Paintbrush,
    shield: Icons.ShieldCheck,
    sparkles: Icons.Sparkles,
    trees: Icons.Trees,
    truck: Icons.Truck,
    wrench: Icons.Wrench,
};

export function ServiceIcon({
    name,
    className = "",
    size = 16,
}: {
    name: string;
    className?: string;
    size?: number;
}) {
    const Icon = iconMap[name.toLowerCase()] ?? Icons.Layers3;
    return (
        <Icon
            aria-hidden="true"
            className={className}
            size={size}
            strokeWidth={1.8}
        />
    );
}
