export interface CategoryFormMeta {
  subTypeSpecKey?: string;
  subTypes: string[];
  brandPlaceholder: string;
  modelPlaceholder: string;
  primaryLabel: string;
  primaryPlaceholder: string;
  variantLabel: string;
  variantPlaceholder: string;
  serialLabel: string;
  hasScreen: boolean;
  hasBattery: boolean;
  photoHint: string;
  functionalCheckLabel: string;
  defaultPrice: number;
  noScreenSubTypes?: string[];
}

export const CATEGORY_FORM_META: Record<string, CategoryFormMeta> = {
  phones: {
    subTypes: ["Smartphone", "Tablet / iPad", "Feature Phone"],
    brandPlaceholder: "Apple, Samsung, OnePlus, Google...",
    modelPlaceholder: "e.g. iPhone 15 Pro, Galaxy S24 Ultra",
    primaryLabel: "Storage",
    primaryPlaceholder: "e.g. 128GB, 256GB, 512GB",
    variantLabel: "RAM / Color",
    variantPlaceholder: "e.g. 8GB, Natural Titanium (optional)",
    serialLabel: "Last 4 of IMEI / Serial (optional)",
    hasScreen: true,
    hasBattery: true,
    photoHint: "Front screen ON · Back & edges · Battery % screenshot",
    functionalCheckLabel: "All ports, speakers, cameras & buttons tested OK",
    defaultPrice: 35000,
  },
  laptops: {
    subTypes: ["Laptop / Ultrabook", "MacBook", "Gaming Laptop", "Chromebook"],
    brandPlaceholder: "Apple, Lenovo, Dell, HP, ASUS...",
    modelPlaceholder: "e.g. MacBook Air M2, ThinkPad X1 Carbon",
    primaryLabel: "Storage",
    primaryPlaceholder: "e.g. 256GB SSD, 512GB SSD, 1TB SSD",
    variantLabel: "RAM",
    variantPlaceholder: "e.g. 8GB, 16GB RAM (optional)",
    serialLabel: "Last 4 of Serial Number (optional)",
    hasScreen: true,
    hasBattery: true,
    photoHint: "Display ON · Keyboard & lid · Battery health / cycle screenshot",
    functionalCheckLabel: "All ports, trackpad, keyboard & speakers tested OK",
    defaultPrice: 52000,
  },
  pc: {
    subTypeSpecKey: "componentType",
    subTypes: [
      "Graphics Card (GPU)",
      "Monitor",
      "Processor (CPU)",
      "Motherboard / RAM",
      "SSD / PSU / Peripheral",
    ],
    brandPlaceholder: "ASUS, MSI, Gigabyte, Dell, LG...",
    modelPlaceholder: "e.g. Dual RTX 4070 OC, UltraSharp U2723QE",
    primaryLabel: "VRAM / Resolution / Key Spec",
    primaryPlaceholder: 'e.g. 12GB GDDR6X, 27" 4K IPS, 1TB NVMe',
    variantLabel: "Interface / Refresh Rate",
    variantPlaceholder: "e.g. PCIe 4.0, 144Hz, DDR5 (optional)",
    serialLabel: "Last 4 of Serial Number (optional)",
    hasScreen: false,
    hasBattery: false,
    photoHint: "Front/fans · Ports & IO · Benchmark or dead-pixel check photo",
    functionalCheckLabel: "All ports, connectors & fans tested OK",
    defaultPrice: 28000,
  },
  desktops: {
    subTypeSpecKey: "setupType",
    subTypes: [
      "Full Desktop / Tower",
      "All-in-One / Mini PC",
      "Keyboard",
      "Mouse",
      "Keyboard / Mouse",
      "Router / Networking",
      "Printer / Scanner",
      "Webcam",
      "UPS / Dock / Accessory",
    ],
    brandPlaceholder: "Keychron, Logitech, TP-Link, HP, Dell...",
    modelPlaceholder: "e.g. K2 Mechanical, MX Master 3S, Archer AX55",
    primaryLabel: "Key Spec / Type",
    primaryPlaceholder: "e.g. Wireless RGB, Hot-swap, Wi-Fi 6, 600VA",
    variantLabel: "Connectivity / Layout",
    variantPlaceholder: "e.g. USB-C / Bluetooth, 75% layout (optional)",
    serialLabel: "Last 4 of Serial Number (optional)",
    hasScreen: false,
    hasBattery: false,
    photoHint: "Top/front view · Keys/ports close-up · Model label photo",
    functionalCheckLabel: "All keys, switches, wireless links & ports tested OK",
    defaultPrice: 3500,
  },
  audio: {
    subTypeSpecKey: "deviceType",
    subTypes: [
      "Over-Ear Headphones",
      "Wireless Earbuds",
      "Smartwatch",
      "Bluetooth Speaker",
    ],
    brandPlaceholder: "Sony, Apple, Bose, JBL, Samsung...",
    modelPlaceholder: "e.g. WH-1000XM5, AirPods Pro 2, Watch Ultra 2",
    primaryLabel: "Color / Size / Variant",
    primaryPlaceholder: "e.g. Black, 49mm Titanium, Standard",
    variantLabel: "Edition / Strap",
    variantPlaceholder: "e.g. Alpine Loop, ANC (optional)",
    serialLabel: "Last 4 of Serial Number (optional)",
    hasScreen: true,
    hasBattery: true,
    photoHint: "Main unit · Cushions / case / strap · Pairing or battery screen",
    functionalCheckLabel: "Audio drivers, mic, buttons & charging tested OK",
    defaultPrice: 12000,
    noScreenSubTypes: ["Over-Ear Headphones", "Wireless Earbuds", "Bluetooth Speaker"],
  },
  cameras: {
    subTypeSpecKey: "kitType",
    subTypes: [
      "Mirrorless Body + Lens",
      "Mirrorless Body Only",
      "DSLR Kit",
      "Lens Only",
    ],
    brandPlaceholder: "Fujifilm, Sony, Canon, Nikon, Sigma...",
    modelPlaceholder: "e.g. X-T30 II + 15-45mm, EOS R10, A7 IV",
    primaryLabel: "Sensor / Focal Length",
    primaryPlaceholder: "e.g. 26.1MP APS-C, 50mm f/1.8",
    variantLabel: "Mount / Kit Detail",
    variantPlaceholder: "e.g. X-mount, E-mount (optional)",
    serialLabel: "Last 4 of Body / Lens Serial (optional)",
    hasScreen: true,
    hasBattery: false,
    photoHint: "Body & LCD · Lens glass / sensor · Shutter count screenshot",
    functionalCheckLabel: "Autofocus, shutter, dials, mounts & ports tested OK",
    defaultPrice: 48000,
    noScreenSubTypes: ["Lens Only"],
  },
  gaming: {
    subTypeSpecKey: "edition",
    subTypes: [
      "Disc Edition",
      "Digital Edition",
      "Handheld PC / OLED",
      "VR / Accessory",
    ],
    brandPlaceholder: "Sony, Valve, Microsoft, Nintendo...",
    modelPlaceholder: "e.g. PS5 Disc Edition, Steam Deck OLED",
    primaryLabel: "Storage / Edition",
    primaryPlaceholder: "e.g. 825GB Disc, 512GB OLED",
    variantLabel: "Region / Bundle",
    variantPlaceholder: "e.g. Indian Unit, 2 Controllers (optional)",
    serialLabel: "Last 4 of Console Serial (optional)",
    hasScreen: false,
    hasBattery: false,
    photoHint: "Console & controller · Factory seal / ports · Powered ON on TV",
    functionalCheckLabel: "Controllers (no drift), HDMI & ports tested OK",
    defaultPrice: 32000,
  },
  appliances: {
    subTypeSpecKey: "applianceType",
    subTypes: [
      "Smart TV / LED TV",
      "Refrigerator / Fridge",
      "Washing Machine",
      "Air Conditioner (AC)",
      "Microwave / Kitchen",
      "Air / Water Purifier",
      "Other Home Electronics",
    ],
    brandPlaceholder: "Samsung, LG, Sony, Voltas, Whirlpool...",
    modelPlaceholder: 'e.g. Crystal 4K 55", Double Door 260L, 1.5T Split',
    primaryLabel: "Size / Capacity",
    primaryPlaceholder: 'e.g. 55" 4K, 260L, 7kg Front Load, 1.5 Ton',
    variantLabel: "Color / Finish",
    variantPlaceholder: "e.g. Matte Black, Silver, White (optional)",
    serialLabel: "Last 4 of Model / Serial (optional)",
    hasScreen: true,
    hasBattery: false,
    photoHint: "Front view · Open interior/ports · Model & star-rating sticker",
    functionalCheckLabel: "Power, cooling/heating, remote & controls tested OK",
    defaultPrice: 18000,
    noScreenSubTypes: [
      "Refrigerator / Fridge",
      "Washing Machine",
      "Air Conditioner (AC)",
      "Microwave / Kitchen",
      "Air / Water Purifier",
      "Other Home Electronics",
    ],
  },
};

export function getCategoryFormMeta(category: string): CategoryFormMeta {
  return CATEGORY_FORM_META[category] || CATEGORY_FORM_META.phones;
}
