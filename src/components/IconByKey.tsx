"use client";

import {
  Archive,
  Armchair,
  BedDouble,
  Bike,
  Briefcase,
  Building,
  Building2,
  Camera,
  Car,
  Castle,
  CookingPot,
  Cpu,
  Gamepad2,
  Gauge,
  Headphones,
  Home,
  Lamp,
  Laptop,
  LayoutGrid,
  Map as MapIcon,
  Monitor,
  Smartphone,
  Sofa,
  Store,
  Tag,
  Trees,
  Truck,
  Tv,
  Users,
  Utensils,
  Warehouse,
  Wrench,
} from "lucide-react";

const ICON_MAP: Record<string, React.ComponentType<{ className?: string; strokeWidth?: number }>> = {
  "layout-grid": LayoutGrid,
  smartphone: Smartphone,
  laptop: Laptop,
  cpu: Cpu,
  monitor: Monitor,
  headphones: Headphones,
  camera: Camera,
  "gamepad-2": Gamepad2,
  tv: Tv,
  sofa: Sofa,
  "bed-double": BedDouble,
  utensils: Utensils,
  armchair: Armchair,
  archive: Archive,
  briefcase: Briefcase,
  lamp: Lamp,
  trees: Trees,
  "cooking-pot": CookingPot,
  car: Car,
  bike: Bike,
  bicycle: Bike,
  gauge: Gauge,
  truck: Truck,
  wrench: Wrench,
  "building-2": Building2,
  building: Building,
  home: Home,
  castle: Castle,
  users: Users,
  map: MapIcon,
  store: Store,
  warehouse: Warehouse,
  tag: Tag,
};

export function IconByKey({
  iconKey,
  className = "w-4 h-4",
  strokeWidth = 2,
}: {
  iconKey?: string | null;
  className?: string;
  strokeWidth?: number;
}) {
  const Icon = (iconKey && ICON_MAP[iconKey]) || Tag;
  return <Icon className={className} strokeWidth={strokeWidth} />;
}
