import {
    Armchair,
    Bolt,
    Brush,
    Building2,
    Droplets,
    Fan,
    Hammer,
    Home,
    Layers3,
    Paintbrush,
    ShieldCheck,
    Sparkles,
    Trees,
    Truck,
    Wrench,
    type LucideIcon,
} from "lucide-react";

const iconMap: Record<string, LucideIcon> = {
    armchair: Armchair,
    bolt: Bolt,
    brush: Brush,
    building: Building2,
    building2: Building2,
    cleaning: Sparkles,
    droplets: Droplets,
    fan: Fan,
    hammer: Hammer,
    home: Home,
    layers: Layers3,
    paintbrush: Paintbrush,
    shield: ShieldCheck,
    sparkles: Sparkles,
    trees: Trees,
    truck: Truck,
    wrench: Wrench,
};

export function ServiceIcon({ name, className = "", size = 16 }: { name: string; className?: string; size?: number }) {
    const Icon = iconMap[name.toLowerCase()] ?? Layers3;
    return <Icon aria-hidden="true" className={className} size={size} strokeWidth={1.8} />;
}
