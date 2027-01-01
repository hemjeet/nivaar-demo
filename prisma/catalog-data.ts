import type { BulkCatalogImportPayload } from "../src/lib/catalogUtils";

const PHONE_COLORS = ["Black", "White", "Blue", "Green", "Gray", "Titanium", "Silver", "Gold", "Purple", "Red"];
const LAPTOP_COLORS = ["Space Gray", "Silver", "Midnight", "Starlight", "Black", "Graphite", "Platinum Gray", "Natural Silver"];

function phoneVariants(
  pairs: Array<[string, string]>,
  colors: string[] = PHONE_COLORS,
  specs?: Record<string, string>
) {
  return pairs.map(([storage, ram]) => ({
    label: ram ? `${storage} / ${ram} RAM` : storage,
    storage,
    ram: ram ? `${ram} RAM` : "",
    colors,
    specs,
  }));
}

function laptopVariants(
  pairs: Array<[string, string]>,
  colors: string[] = LAPTOP_COLORS,
  specs?: Record<string, string>
) {
  return pairs.map(([storage, ram]) => ({
    label: `${storage} / ${ram} RAM`,
    storage,
    ram: `${ram} RAM`,
    colors,
    specs,
  }));
}

export const INDIA_CATALOG_SEED: BulkCatalogImportPayload = {
  categories: [
    { id: "phones", label: "Smartphones & Tablets", shortLabel: "Phones", description: "Smartphones, tablets, iPads & feature phones", sortOrder: 1 },
    { id: "laptops", label: "Laptops & MacBooks", shortLabel: "Laptops", description: "Ultrabooks, MacBooks, gaming laptops & Chromebooks", sortOrder: 2 },
    { id: "pc", label: "PC Parts & Monitors", shortLabel: "PC Parts", description: "GPUs, monitors, CPUs, RAM, SSDs & PSUs", sortOrder: 3 },
    { id: "desktops", label: "PC / Desktops & Accessories", shortLabel: "Desktops", description: "Desktops, keyboards, mice, routers, printers, UPS & docks", sortOrder: 4 },
    { id: "audio", label: "Audio & Wearables", shortLabel: "Audio", description: "Headphones, earbuds, smartwatches & speakers", sortOrder: 5 },
    { id: "cameras", label: "Cameras & Lenses", shortLabel: "Cameras", description: "Mirrorless, DSLR, action cameras & lenses", sortOrder: 6 },
    { id: "gaming", label: "Gaming Consoles", shortLabel: "Gaming", description: "Consoles, handheld PCs, VR & controllers", sortOrder: 7 },
    { id: "appliances", label: "TV, Fridge & Appliances", shortLabel: "Appliances", description: "TVs, fridges, washing machines, ACs, microwaves & purifiers", sortOrder: 8 },
  ],

  deviceTypes: [
    // phones
    { categoryId: "phones", label: "Smartphone", hasScreen: true, hasBattery: true, sortOrder: 1 },
    { categoryId: "phones", label: "Tablet / iPad", hasScreen: true, hasBattery: true, sortOrder: 2 },
    { categoryId: "phones", label: "Feature Phone", hasScreen: true, hasBattery: true, sortOrder: 3 },
    // laptops
    { categoryId: "laptops", label: "Laptop / Ultrabook", hasScreen: true, hasBattery: true, sortOrder: 1 },
    { categoryId: "laptops", label: "MacBook", hasScreen: true, hasBattery: true, sortOrder: 2 },
    { categoryId: "laptops", label: "Gaming Laptop", hasScreen: true, hasBattery: true, sortOrder: 3 },
    { categoryId: "laptops", label: "Chromebook", hasScreen: true, hasBattery: true, sortOrder: 4 },
    // pc
    { categoryId: "pc", label: "Graphics Card (GPU)", specKey: "componentType", hasScreen: false, hasBattery: false, sortOrder: 1 },
    { categoryId: "pc", label: "Monitor", specKey: "componentType", hasScreen: false, hasBattery: false, sortOrder: 2 },
    { categoryId: "pc", label: "Processor (CPU)", specKey: "componentType", hasScreen: false, hasBattery: false, sortOrder: 3 },
    { categoryId: "pc", label: "Motherboard / RAM", specKey: "componentType", hasScreen: false, hasBattery: false, sortOrder: 4 },
    { categoryId: "pc", label: "SSD / PSU / Peripheral", specKey: "componentType", hasScreen: false, hasBattery: false, sortOrder: 5 },
    // desktops
    { categoryId: "desktops", label: "Full Desktop / Tower", specKey: "setupType", hasScreen: false, hasBattery: false, sortOrder: 1 },
    { categoryId: "desktops", label: "All-in-One / Mini PC", specKey: "setupType", hasScreen: false, hasBattery: false, sortOrder: 2 },
    { categoryId: "desktops", label: "Keyboard", specKey: "setupType", hasScreen: false, hasBattery: false, sortOrder: 3 },
    { categoryId: "desktops", label: "Mouse", specKey: "setupType", hasScreen: false, hasBattery: false, sortOrder: 4 },
    { categoryId: "desktops", label: "Keyboard / Mouse", specKey: "setupType", hasScreen: false, hasBattery: false, sortOrder: 5 },
    { categoryId: "desktops", label: "Router / Networking", specKey: "setupType", hasScreen: false, hasBattery: false, sortOrder: 6 },
    { categoryId: "desktops", label: "Printer / Scanner", specKey: "setupType", hasScreen: false, hasBattery: false, sortOrder: 7 },
    { categoryId: "desktops", label: "Webcam", specKey: "setupType", hasScreen: false, hasBattery: false, sortOrder: 8 },
    { categoryId: "desktops", label: "UPS / Dock / Accessory", specKey: "setupType", hasScreen: false, hasBattery: false, sortOrder: 9 },
    // audio
    { categoryId: "audio", label: "Over-Ear Headphones", specKey: "deviceType", hasScreen: false, hasBattery: true, sortOrder: 1 },
    { categoryId: "audio", label: "Wireless Earbuds", specKey: "deviceType", hasScreen: false, hasBattery: true, sortOrder: 2 },
    { categoryId: "audio", label: "Smartwatch", specKey: "deviceType", hasScreen: true, hasBattery: true, sortOrder: 3 },
    { categoryId: "audio", label: "Bluetooth Speaker", specKey: "deviceType", hasScreen: false, hasBattery: true, sortOrder: 4 },
    // cameras
    { categoryId: "cameras", label: "Mirrorless Body + Lens", specKey: "kitType", hasScreen: true, hasBattery: false, sortOrder: 1 },
    { categoryId: "cameras", label: "Mirrorless Body Only", specKey: "kitType", hasScreen: true, hasBattery: false, sortOrder: 2 },
    { categoryId: "cameras", label: "DSLR Kit", specKey: "kitType", hasScreen: true, hasBattery: false, sortOrder: 3 },
    { categoryId: "cameras", label: "Lens Only", specKey: "kitType", hasScreen: false, hasBattery: false, sortOrder: 4 },
    // gaming
    { categoryId: "gaming", label: "Disc Edition", specKey: "edition", hasScreen: false, hasBattery: false, sortOrder: 1 },
    { categoryId: "gaming", label: "Digital Edition", specKey: "edition", hasScreen: false, hasBattery: false, sortOrder: 2 },
    { categoryId: "gaming", label: "Handheld PC / OLED", specKey: "edition", hasScreen: false, hasBattery: false, sortOrder: 3 },
    { categoryId: "gaming", label: "VR / Accessory", specKey: "edition", hasScreen: false, hasBattery: false, sortOrder: 4 },
    // appliances
    { categoryId: "appliances", label: "Smart TV / LED TV", specKey: "applianceType", hasScreen: true, hasBattery: false, sortOrder: 1 },
    { categoryId: "appliances", label: "Refrigerator / Fridge", specKey: "applianceType", hasScreen: false, hasBattery: false, sortOrder: 2 },
    { categoryId: "appliances", label: "Washing Machine", specKey: "applianceType", hasScreen: false, hasBattery: false, sortOrder: 3 },
    { categoryId: "appliances", label: "Air Conditioner (AC)", specKey: "applianceType", hasScreen: false, hasBattery: false, sortOrder: 4 },
    { categoryId: "appliances", label: "Microwave / Kitchen", specKey: "applianceType", hasScreen: false, hasBattery: false, sortOrder: 5 },
    { categoryId: "appliances", label: "Air / Water Purifier", specKey: "applianceType", hasScreen: false, hasBattery: false, sortOrder: 6 },
    { categoryId: "appliances", label: "Other Home Electronics", specKey: "applianceType", hasScreen: false, hasBattery: false, sortOrder: 7 },
  ],

  brandsByDeviceType: [
    {
      categoryId: "phones",
      deviceType: "Smartphone",
      brands: [
        "Apple", "Samsung", "OnePlus", "Google", "Xiaomi", "Redmi", "POCO", "realme", "vivo", "iQOO",
        "OPPO", "Motorola", "Nothing", { name: "CMF by Nothing", isRegional: true },
        "Infinix", "TECNO", { name: "Lava", isRegional: true }, { name: "Micromax", isRegional: true },
        { name: "itel", isRegional: true }, { name: "Karbonn", isRegional: true },
        "Nokia", "HMD", "Honor", "ASUS", "Sony", "Lenovo", "HTC", "Nubia", "Meizu",
      ],
    },
    {
      categoryId: "phones",
      deviceType: "Tablet / iPad",
      brands: ["Apple", "Samsung", "OnePlus", "Xiaomi", "Redmi", "Lenovo", "realme", "Honor", "Microsoft", "Amazon", { name: "Lava", isRegional: true }],
    },
    {
      categoryId: "phones",
      deviceType: "Feature Phone",
      brands: ["Nokia", "Samsung", { name: "Jio", isRegional: true }, { name: "Lava", isRegional: true }, { name: "Micromax", isRegional: true }, { name: "itel", isRegional: true }, { name: "Karbonn", isRegional: true }],
    },
    {
      categoryId: "laptops",
      deviceType: "Laptop / Ultrabook",
      brands: ["Apple", "Dell", "HP", "Lenovo", "ASUS", "Acer", "Samsung", "LG", "Microsoft", "MSI", "Honor", "Xiaomi", "Redmi", "Infinix", { name: "Avita", isRegional: true }, { name: "Zebronics", isRegional: true }, "VAIO", "Fujitsu", { name: "Jio", isRegional: true }],
    },
    {
      categoryId: "laptops",
      deviceType: "MacBook",
      brands: ["Apple"],
    },
    {
      categoryId: "laptops",
      deviceType: "Gaming Laptop",
      brands: ["ASUS", "Lenovo", "HP", "Dell", "Acer", "MSI", "Razer", "Gigabyte", "Alienware", "Colorful"],
    },
    {
      categoryId: "laptops",
      deviceType: "Chromebook",
      brands: ["HP", "Lenovo", "Acer", "ASUS", "Samsung", "Dell"],
    },
    {
      categoryId: "pc",
      deviceType: "Graphics Card (GPU)",
      brands: ["ASUS", "MSI", "Gigabyte", "ZOTAC", "Sapphire", "ASRock", "GALAX", "Inno3D", "Colorful", "PNY", "NVIDIA", "AMD", "PowerColor"],
    },
    {
      categoryId: "pc",
      deviceType: "Monitor",
      brands: ["Dell", "LG", "Samsung", "BenQ", "Acer", "ASUS", "MSI", "Gigabyte", "ViewSonic", "HP", "Lenovo", "AOC", { name: "Zebronics", isRegional: true }],
    },
    {
      categoryId: "pc",
      deviceType: "Processor (CPU)",
      brands: ["AMD", "Intel"],
    },
    {
      categoryId: "pc",
      deviceType: "Motherboard / RAM",
      brands: ["ASUS", "MSI", "Gigabyte", "ASRock", "Corsair", "G.Skill", "Kingston", "Crucial", "TeamGroup", "Adata", "Biostar"],
    },
    {
      categoryId: "pc",
      deviceType: "SSD / PSU / Peripheral",
      brands: ["Samsung", "Western Digital", "Crucial", "Kingston", "Seagate", "Corsair", "Cooler Master", "DeepCool", "NZXT", "Seasonic", "Thermaltake", { name: "Ant Esports", isRegional: true }, { name: "Circle", isRegional: true }, "Adata"],
    },
    {
      categoryId: "desktops",
      deviceType: "Full Desktop / Tower",
      brands: ["Custom Build", "Dell", "HP", "Lenovo", "ASUS", "Acer", "Apple", "MSI", { name: "Ant Esports", isRegional: true }],
    },
    {
      categoryId: "desktops",
      deviceType: "All-in-One / Mini PC",
      brands: ["Apple", "Dell", "HP", "Lenovo", "ASUS", "Intel", "Beelink", "Minisforum", "Acer"],
    },
    {
      categoryId: "desktops",
      deviceType: "Keyboard",
      brands: ["Keychron", "Logitech", "Razer", "HyperX", "Corsair", "SteelSeries", "Royal Kludge", "Epomaker", "Redragon", "Apple", "NuPhy", "Akko", { name: "Cosmic Byte", isRegional: true }, { name: "Ant Esports", isRegional: true }, { name: "Zebronics", isRegional: true }, { name: "Portronics", isRegional: true }],
    },
    {
      categoryId: "desktops",
      deviceType: "Mouse",
      brands: ["Logitech", "Razer", "SteelSeries", "HyperX", "Corsair", "Apple", "Pulsar", "Glorious", "Cooler Master", { name: "Cosmic Byte", isRegional: true }, { name: "Ant Esports", isRegional: true }, { name: "Zebronics", isRegional: true }, { name: "Portronics", isRegional: true }],
    },
    {
      categoryId: "desktops",
      deviceType: "Keyboard / Mouse",
      brands: ["Logitech", "Dell", "HP", "Lenovo", "Apple", "Microsoft", { name: "Zebronics", isRegional: true }, { name: "Portronics", isRegional: true }, { name: "Cosmic Byte", isRegional: true }, { name: "Ant Esports", isRegional: true }],
    },
    {
      categoryId: "desktops",
      deviceType: "Router / Networking",
      brands: ["TP-Link", "D-Link", "Netgear", "ASUS", "Mercusys", "Tenda", "Ubiquiti", "Linksys", { name: "Jio", isRegional: true }],
    },
    {
      categoryId: "desktops",
      deviceType: "Printer / Scanner",
      brands: ["HP", "Epson", "Canon", "Brother", "Pantum"],
    },
    {
      categoryId: "desktops",
      deviceType: "Webcam",
      brands: ["Logitech", "Elgato", "Razer", "Insta360", "Anker", "Lenovo", { name: "Zebronics", isRegional: true }],
    },
    {
      categoryId: "desktops",
      deviceType: "UPS / Dock / Accessory",
      brands: ["APC", { name: "Microtek", isRegional: true }, { name: "Luminous", isRegional: true }, "CyberPower", "Anker", "UGREEN", "Belkin", "Satechi", "CalDigit", "Elgato", { name: "Portronics", isRegional: true }, { name: "Ambrane", isRegional: true }],
    },
    {
      categoryId: "audio",
      deviceType: "Over-Ear Headphones",
      brands: ["Sony", "Bose", "Sennheiser", "Apple", "Audio-Technica", "Beyerdynamic", "JBL", "Marshall", "Beats", "Anker Soundcore", "Skullcandy", "AKG", "Edifier", { name: "boAt", isRegional: true }, { name: "Noise", isRegional: true }, { name: "Zebronics", isRegional: true }],
    },
    {
      categoryId: "audio",
      deviceType: "Wireless Earbuds",
      brands: ["Apple", "Sony", "Samsung", "OnePlus", "Bose", "Sennheiser", "Nothing", { name: "CMF by Nothing", isRegional: true }, "Google", "Jabra", "JBL", "realme", "OPPO", "Xiaomi", "Redmi", "Anker Soundcore", { name: "boAt", isRegional: true }, { name: "Noise", isRegional: true }, { name: "Boult Audio", isRegional: true }, { name: "Mivi", isRegional: true }, { name: "pTron", isRegional: true }, { name: "Crossbeats", isRegional: true }],
    },
    {
      categoryId: "audio",
      deviceType: "Smartwatch",
      brands: ["Apple", "Samsung", "Garmin", "Google", "OnePlus", "Amazfit", "Fitbit", { name: "CMF by Nothing", isRegional: true }, { name: "Noise", isRegional: true }, { name: "Fire-Boltt", isRegional: true }, { name: "boAt", isRegional: true }, { name: "Fastrack", isRegional: true }, { name: "Titan", isRegional: true }, { name: "Crossbeats", isRegional: true }],
    },
    {
      categoryId: "audio",
      deviceType: "Bluetooth Speaker",
      brands: ["JBL", "Marshall", "Sony", "Bose", "Harman Kardon", "Ultimate Ears", "Tribit", "Anker Soundcore", "Apple", "Sonos", { name: "boAt", isRegional: true }, { name: "Mivi", isRegional: true }, { name: "Zebronics", isRegional: true }, { name: "Portronics", isRegional: true }],
    },
    {
      categoryId: "cameras",
      deviceType: "Mirrorless Body + Lens",
      brands: ["Sony", "Canon", "Nikon", "Fujifilm", "Panasonic", "OM System", "Leica"],
    },
    {
      categoryId: "cameras",
      deviceType: "Mirrorless Body Only",
      brands: ["Sony", "Canon", "Nikon", "Fujifilm", "Panasonic", "OM System", "Leica", "Hasselblad"],
    },
    {
      categoryId: "cameras",
      deviceType: "DSLR Kit",
      brands: ["Canon", "Nikon", "Pentax"],
    },
    {
      categoryId: "cameras",
      deviceType: "Lens Only",
      brands: ["Sony", "Canon", "Nikon", "Fujifilm", "Sigma", "Tamron", "Tokina", "Samyang", "Viltrox", "Panasonic"],
    },
    {
      categoryId: "gaming",
      deviceType: "Disc Edition",
      brands: ["Sony", "Microsoft"],
    },
    {
      categoryId: "gaming",
      deviceType: "Digital Edition",
      brands: ["Sony", "Microsoft"],
    },
    {
      categoryId: "gaming",
      deviceType: "Handheld PC / OLED",
      brands: ["Valve", "Nintendo", "ASUS", "Lenovo", "MSI"],
    },
    {
      categoryId: "gaming",
      deviceType: "VR / Accessory",
      brands: ["Meta", "Sony", "Logitech", "Thrustmaster", "Razer", "8BitDo", "PowerA", { name: "Cosmic Byte", isRegional: true }, { name: "Ant Esports", isRegional: true }],
    },
    {
      categoryId: "appliances",
      deviceType: "Smart TV / LED TV",
      brands: ["Samsung", "LG", "Sony", "TCL", "Hisense", "Xiaomi", "OnePlus", { name: "Vu", isRegional: true }, "Toshiba", "Philips", "Panasonic", "Acer", { name: "Thomson", isRegional: true }, { name: "Kodak", isRegional: true }, "iFFALCON", "realme"],
    },
    {
      categoryId: "appliances",
      deviceType: "Refrigerator / Fridge",
      brands: ["Samsung", "LG", "Whirlpool", { name: "Godrej", isRegional: true }, "Haier", "Bosch", "Panasonic", "Hitachi", "Liebherr", "Siemens", { name: "Voltas", isRegional: true }],
    },
    {
      categoryId: "appliances",
      deviceType: "Washing Machine",
      brands: ["LG", "Samsung", { name: "IFB", isRegional: true }, "Bosch", "Whirlpool", "Haier", { name: "Godrej", isRegional: true }, "Panasonic", "Siemens", { name: "Voltas", isRegional: true }],
    },
    {
      categoryId: "appliances",
      deviceType: "Air Conditioner (AC)",
      brands: ["Daikin", { name: "Voltas", isRegional: true }, { name: "Blue Star", isRegional: true }, "LG", "Samsung", "Hitachi", "Carrier", "O General", { name: "Lloyd", isRegional: true }, "Panasonic", "Whirlpool", { name: "Godrej", isRegional: true }],
    },
    {
      categoryId: "appliances",
      deviceType: "Microwave / Kitchen",
      brands: ["Samsung", "LG", { name: "IFB", isRegional: true }, "Whirlpool", "Panasonic", "Bosch", "Philips", { name: "Bajaj", isRegional: true }, { name: "Prestige", isRegional: true }, "Morphy Richards", "Faber", "Elica"],
    },
    {
      categoryId: "appliances",
      deviceType: "Air / Water Purifier",
      brands: ["Dyson", "Philips", "Coway", "Xiaomi", "Honeywell", "Sharp", { name: "Kent", isRegional: true }, { name: "Aquaguard", isRegional: true }, { name: "Eureka Forbes", isRegional: true }, "Pureit", "Livpure"],
    },
    {
      categoryId: "appliances",
      deviceType: "Other Home Electronics",
      brands: ["Dyson", "Philips", { name: "Havells", isRegional: true }, { name: "Crompton", isRegional: true }, { name: "Bajaj", isRegional: true }, "LG", "Samsung", "Xiaomi", "Ecovacs", "Roborock", { name: "Atomberg", isRegional: true }],
    },
  ],

  models: [
    // --- SMARTPHONES ---
    {
      categoryId: "phones", deviceType: "Smartphone", brand: "Apple", model: "iPhone 16 Pro Max",
      defaultSpecs: { screenSize: '6.9" Super Retina XDR', simType: "Indian Unit (Dual/eSIM)" },
      variants: phoneVariants([["256GB", "8GB"], ["512GB", "8GB"], ["1TB", "8GB"]], ["Black Titanium", "White Titanium", "Natural Titanium", "Desert Titanium"]),
    },
    {
      categoryId: "phones", deviceType: "Smartphone", brand: "Apple", model: "iPhone 16 Pro",
      defaultSpecs: { screenSize: '6.3" Super Retina XDR', simType: "Indian Unit (Dual/eSIM)" },
      variants: phoneVariants([["128GB", "8GB"], ["256GB", "8GB"], ["512GB", "8GB"], ["1TB", "8GB"]], ["Black Titanium", "White Titanium", "Natural Titanium", "Desert Titanium"]),
    },
    {
      categoryId: "phones", deviceType: "Smartphone", brand: "Apple", model: "iPhone 16",
      defaultSpecs: { screenSize: '6.1" Super Retina XDR', simType: "Indian Unit (Dual/eSIM)" },
      variants: phoneVariants([["128GB", "8GB"], ["256GB", "8GB"], ["512GB", "8GB"]], ["Black", "White", "Pink", "Teal", "Ultramarine"]),
    },
    {
      categoryId: "phones", deviceType: "Smartphone", brand: "Apple", model: "iPhone 15 Pro Max",
      defaultSpecs: { screenSize: '6.7" Super Retina XDR', simType: "Indian Unit (Dual/eSIM)" },
      variants: phoneVariants([["256GB", "8GB"], ["512GB", "8GB"], ["1TB", "8GB"]], ["Black Titanium", "White Titanium", "Blue Titanium", "Natural Titanium"]),
    },
    {
      categoryId: "phones", deviceType: "Smartphone", brand: "Apple", model: "iPhone 15 Pro",
      defaultSpecs: { screenSize: '6.1" Super Retina XDR', simType: "Indian Unit (Dual/eSIM)" },
      variants: phoneVariants([["128GB", "8GB"], ["256GB", "8GB"], ["512GB", "8GB"], ["1TB", "8GB"]], ["Black Titanium", "White Titanium", "Blue Titanium", "Natural Titanium"]),
    },
    {
      categoryId: "phones", deviceType: "Smartphone", brand: "Apple", model: "iPhone 15",
      defaultSpecs: { screenSize: '6.1" Super Retina XDR', simType: "Indian Unit (Dual/eSIM)" },
      variants: phoneVariants([["128GB", "6GB"], ["256GB", "6GB"], ["512GB", "6GB"]], ["Black", "Blue", "Green", "Yellow", "Pink"]),
    },
    {
      categoryId: "phones", deviceType: "Smartphone", brand: "Apple", model: "iPhone 14 Pro",
      defaultSpecs: { screenSize: '6.1" Super Retina XDR', simType: "Indian Unit (Dual/eSIM)" },
      variants: phoneVariants([["128GB", "6GB"], ["256GB", "6GB"], ["512GB", "6GB"]], ["Space Black", "Silver", "Gold", "Deep Purple"]),
    },
    {
      categoryId: "phones", deviceType: "Smartphone", brand: "Apple", model: "iPhone 14",
      defaultSpecs: { screenSize: '6.1" Super Retina XDR', simType: "Indian Unit (Dual/eSIM)" },
      variants: phoneVariants([["128GB", "6GB"], ["256GB", "6GB"], ["512GB", "6GB"]], ["Midnight", "Starlight", "Blue", "Purple", "Red", "Yellow"]),
    },
    {
      categoryId: "phones", deviceType: "Smartphone", brand: "Apple", model: "iPhone 13",
      defaultSpecs: { screenSize: '6.1" Super Retina XDR', simType: "Indian Unit (Dual/eSIM)" },
      variants: phoneVariants([["128GB", "4GB"], ["256GB", "4GB"], ["512GB", "4GB"]], ["Midnight", "Starlight", "Blue", "Pink", "Green", "Red"]),
    },
    {
      categoryId: "phones", deviceType: "Smartphone", brand: "Samsung", model: "Galaxy S25 Ultra",
      defaultSpecs: { screenSize: '6.9" Dynamic AMOLED 2X', simType: "Indian Unit (Dual/eSIM)" },
      variants: phoneVariants([["256GB", "12GB"], ["512GB", "12GB"], ["1TB", "12GB"]], ["Titanium Black", "Titanium Gray", "Titanium Silverblue", "Titanium Whitesilver"]),
    },
    {
      categoryId: "phones", deviceType: "Smartphone", brand: "Samsung", model: "Galaxy S24 Ultra",
      defaultSpecs: { screenSize: '6.8" Dynamic AMOLED 2X', simType: "Indian Unit (Dual/eSIM)" },
      variants: phoneVariants([["256GB", "12GB"], ["512GB", "12GB"], ["1TB", "12GB"]], ["Titanium Gray", "Titanium Black", "Titanium Violet", "Titanium Yellow"]),
    },
    {
      categoryId: "phones", deviceType: "Smartphone", brand: "Samsung", model: "Galaxy S24",
      defaultSpecs: { screenSize: '6.2" Dynamic AMOLED 2X', simType: "Indian Unit (Dual/eSIM)" },
      variants: phoneVariants([["128GB", "8GB"], ["256GB", "8GB"]], ["Onyx Black", "Marble Gray", "Cobalt Violet", "Amber Yellow"]),
    },
    {
      categoryId: "phones", deviceType: "Smartphone", brand: "Samsung", model: "Galaxy S23 Ultra",
      defaultSpecs: { screenSize: '6.8" Dynamic AMOLED 2X', simType: "Indian Unit (Dual/eSIM)" },
      variants: phoneVariants([["256GB", "12GB"], ["512GB", "12GB"], ["1TB", "12GB"]], ["Phantom Black", "Green", "Cream", "Lavender"]),
    },
    {
      categoryId: "phones", deviceType: "Smartphone", brand: "Samsung", model: "Galaxy S23",
      defaultSpecs: { screenSize: '6.1" Dynamic AMOLED 2X', simType: "Indian Unit (Dual/eSIM)" },
      variants: phoneVariants([["128GB", "8GB"], ["256GB", "8GB"]], ["Phantom Black", "Cream", "Green", "Lavender"]),
    },
    {
      categoryId: "phones", deviceType: "Smartphone", brand: "Samsung", model: "Galaxy A55 5G",
      defaultSpecs: { screenSize: '6.6" Super AMOLED', simType: "Indian Unit (Dual/eSIM)" },
      variants: phoneVariants([["128GB", "8GB"], ["256GB", "8GB"], ["256GB", "12GB"]], ["Awesome Iceblue", "Awesome Navy"]),
    },
    {
      categoryId: "phones", deviceType: "Smartphone", brand: "Samsung", model: "Galaxy Z Fold 6",
      defaultSpecs: { screenSize: '7.6" Foldable AMOLED', simType: "Indian Unit (Dual/eSIM)" },
      variants: phoneVariants([["256GB", "12GB"], ["512GB", "12GB"], ["1TB", "12GB"]], ["Silver Shadow", "Pink", "Navy"]),
    },
    {
      categoryId: "phones", deviceType: "Smartphone", brand: "OnePlus", model: "OnePlus 13",
      defaultSpecs: { screenSize: '6.82" ProXDR AMOLED', simType: "Indian Unit (Dual/eSIM)" },
      variants: phoneVariants([["256GB", "12GB"], ["512GB", "16GB"], ["1TB", "24GB"]], ["Black Eclipse", "Midnight Ocean", "Arctic Dawn"]),
    },
    {
      categoryId: "phones", deviceType: "Smartphone", brand: "OnePlus", model: "OnePlus 12",
      defaultSpecs: { screenSize: '6.82" ProXDR AMOLED', simType: "Indian Unit (Dual/eSIM)" },
      variants: phoneVariants([["256GB", "12GB"], ["512GB", "16GB"]], ["Flowy Emerald", "Silky Black"]),
    },
    {
      categoryId: "phones", deviceType: "Smartphone", brand: "OnePlus", model: "OnePlus 12R",
      defaultSpecs: { screenSize: '6.78" AMOLED', simType: "Indian Unit (Dual/eSIM)" },
      variants: phoneVariants([["128GB", "8GB"], ["256GB", "16GB"]], ["Cool Blue", "Iron Gray", "Sunset Dune"]),
    },
    {
      categoryId: "phones", deviceType: "Smartphone", brand: "OnePlus", model: "OnePlus Nord 4",
      defaultSpecs: { screenSize: '6.74" AMOLED', simType: "Indian Unit (Dual/eSIM)" },
      variants: phoneVariants([["128GB", "8GB"], ["256GB", "8GB"], ["256GB", "12GB"]], ["Obsidian Midnight", "Mercurial Silver", "Oasis Green"]),
    },
    {
      categoryId: "phones", deviceType: "Smartphone", brand: "Google", model: "Pixel 9 Pro",
      defaultSpecs: { screenSize: '6.3" Super Actua OLED', simType: "Indian Unit (Dual/eSIM)" },
      variants: phoneVariants([["256GB", "16GB"]], ["Obsidian", "Porcelain", "Hazel", "Rose Quartz"]),
    },
    {
      categoryId: "phones", deviceType: "Smartphone", brand: "Google", model: "Pixel 8",
      defaultSpecs: { screenSize: '6.2" Actua OLED', simType: "Indian Unit (Dual/eSIM)" },
      variants: phoneVariants([["128GB", "8GB"], ["256GB", "8GB"]], ["Obsidian", "Hazel", "Rose", "Mint"]),
    },
    {
      categoryId: "phones", deviceType: "Smartphone", brand: "Google", model: "Pixel 7a",
      defaultSpecs: { screenSize: '6.1" OLED', simType: "Indian Unit (Dual/eSIM)" },
      variants: phoneVariants([["128GB", "8GB"]], ["Charcoal", "Snow", "Sea"]),
    },
    {
      categoryId: "phones", deviceType: "Smartphone", brand: "Nothing", model: "Phone (2)",
      defaultSpecs: { screenSize: '6.7" LTPO OLED', simType: "Indian Unit (Dual/eSIM)" },
      variants: phoneVariants([["128GB", "8GB"], ["256GB", "12GB"], ["512GB", "12GB"]], ["Dark Grey", "White"]),
    },
    {
      categoryId: "phones", deviceType: "Smartphone", brand: "Nothing", model: "Phone (2a)",
      defaultSpecs: { screenSize: '6.7" AMOLED', simType: "Indian Unit (Dual/eSIM)" },
      variants: phoneVariants([["128GB", "8GB"], ["256GB", "8GB"], ["256GB", "12GB"]], ["Black", "Milk", "Blue"]),
    },
    {
      categoryId: "phones", deviceType: "Smartphone", brand: "CMF by Nothing", isRegional: true, model: "Phone 1",
      defaultSpecs: { screenSize: '6.67" Super AMOLED', simType: "Indian Unit (Dual/eSIM)" },
      variants: phoneVariants([["128GB", "6GB"], ["128GB", "8GB"]], ["Black", "Orange", "Light Green", "Blue"]),
    },
    {
      categoryId: "phones", deviceType: "Smartphone", brand: "Xiaomi", model: "Xiaomi 14",
      defaultSpecs: { screenSize: '6.36" LTPO OLED', simType: "Indian Unit (Dual/eSIM)" },
      variants: phoneVariants([["512GB", "12GB"]], ["Jade Green", "Matte Black", "Classic White"]),
    },
    {
      categoryId: "phones", deviceType: "Smartphone", brand: "Redmi", model: "Note 13 Pro 5G",
      defaultSpecs: { screenSize: '6.67" AMOLED', simType: "Indian Unit (Dual/eSIM)" },
      variants: phoneVariants([["128GB", "8GB"], ["256GB", "8GB"], ["256GB", "12GB"]], ["Midnight Black", "Arctic White", "Coral Purple"]),
    },
    {
      categoryId: "phones", deviceType: "Smartphone", brand: "POCO", model: "F6 5G",
      defaultSpecs: { screenSize: '6.67" AMOLED', simType: "Indian Unit (Dual/eSIM)" },
      variants: phoneVariants([["256GB", "8GB"], ["256GB", "12GB"], ["512GB", "12GB"]], ["Black", "Titanium"]),
    },
    {
      categoryId: "phones", deviceType: "Smartphone", brand: "realme", model: "GT 6T",
      defaultSpecs: { screenSize: '6.78" LTPO AMOLED', simType: "Indian Unit (Dual/eSIM)" },
      variants: phoneVariants([["128GB", "8GB"], ["256GB", "8GB"], ["256GB", "12GB"], ["512GB", "12GB"]], ["Fluid Silver", "Razor Green", "Miracle Purple"]),
    },
    {
      categoryId: "phones", deviceType: "Smartphone", brand: "vivo", model: "X100 Pro",
      defaultSpecs: { screenSize: '6.78" AMOLED', simType: "Indian Unit (Dual/eSIM)" },
      variants: phoneVariants([["512GB", "16GB"]], ["Asteroid Black"]),
    },
    {
      categoryId: "phones", deviceType: "Smartphone", brand: "iQOO", model: "Neo 9 Pro",
      defaultSpecs: { screenSize: '6.78" LTPO AMOLED', simType: "Indian Unit (Dual/eSIM)" },
      variants: phoneVariants([["128GB", "8GB"], ["256GB", "8GB"], ["256GB", "12GB"]], ["Fiery Red", "Conqueror Black"]),
    },
    {
      categoryId: "phones", deviceType: "Smartphone", brand: "Motorola", model: "Edge 50 Pro",
      defaultSpecs: { screenSize: '6.7" pOLED', simType: "Indian Unit (Dual/eSIM)" },
      variants: phoneVariants([["256GB", "8GB"], ["256GB", "12GB"]], ["Black Beauty", "Luxe Lavender", "Moonlight Pearl"]),
    },
    {
      categoryId: "phones", deviceType: "Smartphone", brand: "Lava", isRegional: true, model: "Agni 3 5G",
      defaultSpecs: { screenSize: '6.78" AMOLED', simType: "Indian Unit (Dual/eSIM)" },
      variants: phoneVariants([["128GB", "8GB"], ["256GB", "8GB"]], ["Heather Glass", "Pristine Glass"]),
    },
    {
      categoryId: "phones", deviceType: "Smartphone", brand: "Lava", isRegional: true, model: "Blaze 3 5G",
      defaultSpecs: { screenSize: '6.56" LCD', simType: "Indian Unit (Dual/eSIM)" },
      variants: phoneVariants([["128GB", "6GB"]], ["Glass Blue", "Glass Gold"]),
    },

    // --- TABLETS ---
    {
      categoryId: "phones", deviceType: "Tablet / iPad", brand: "Apple", model: 'iPad Air 11" M2',
      defaultSpecs: { screenSize: '11" Liquid Retina', simType: "Wi-Fi Only (Indian Unit)" },
      variants: phoneVariants([["128GB", "8GB"], ["256GB", "8GB"], ["512GB", "8GB"]], ["Space Gray", "Starlight", "Blue", "Purple"]),
    },
    {
      categoryId: "phones", deviceType: "Tablet / iPad", brand: "Apple", model: 'iPad Pro 11" M4',
      defaultSpecs: { screenSize: '11" Ultra Retina XDR', simType: "Wi-Fi Only (Indian Unit)" },
      variants: phoneVariants([["256GB", "8GB"], ["512GB", "8GB"], ["1TB", "16GB"]], ["Space Black", "Silver"]),
    },
    {
      categoryId: "phones", deviceType: "Tablet / iPad", brand: "Apple", model: "iPad 10th Gen",
      defaultSpecs: { screenSize: '10.9" Liquid Retina', simType: "Wi-Fi Only (Indian Unit)" },
      variants: phoneVariants([["64GB", "4GB"], ["256GB", "4GB"]], ["Silver", "Blue", "Pink", "Yellow"]),
    },
    {
      categoryId: "phones", deviceType: "Tablet / iPad", brand: "Samsung", model: "Galaxy Tab S9",
      defaultSpecs: { screenSize: '11" Dynamic AMOLED 2X', simType: "Wi-Fi Only (Indian Unit)" },
      variants: phoneVariants([["128GB", "8GB"], ["256GB", "12GB"]], ["Graphite", "Beige"]),
    },
    {
      categoryId: "phones", deviceType: "Tablet / iPad", brand: "OnePlus", model: "OnePlus Pad 2",
      defaultSpecs: { screenSize: '12.1" LCD', simType: "Wi-Fi Only (Indian Unit)" },
      variants: phoneVariants([["128GB", "8GB"], ["256GB", "12GB"]], ["Nimbus Gray"]),
    },
    {
      categoryId: "phones", deviceType: "Tablet / iPad", brand: "Xiaomi", model: "Xiaomi Pad 6",
      defaultSpecs: { screenSize: '11" IPS LCD', simType: "Wi-Fi Only (Indian Unit)" },
      variants: phoneVariants([["128GB", "6GB"], ["256GB", "8GB"]], ["Graphite Grey", "Mist Blue"]),
    },

    // --- LAPTOPS & MACBOOKS ---
    {
      categoryId: "laptops", deviceType: "MacBook", brand: "Apple", model: 'MacBook Air 13" M3',
      defaultSpecs: { processor: "Apple M3", screenSize: '13.6" Liquid Retina', chargerIncluded: "Original adapter included" },
      variants: laptopVariants([["256GB SSD", "8GB"], ["256GB SSD", "16GB"], ["512GB SSD", "16GB"], ["512GB SSD", "24GB"]], ["Midnight", "Starlight", "Space Gray", "Silver"]),
    },
    {
      categoryId: "laptops", deviceType: "MacBook", brand: "Apple", model: 'MacBook Air 13" M2',
      defaultSpecs: { processor: "Apple M2", screenSize: '13.6" Liquid Retina', chargerIncluded: "Original adapter included" },
      variants: laptopVariants([["256GB SSD", "8GB"], ["512GB SSD", "8GB"], ["256GB SSD", "16GB"], ["512GB SSD", "16GB"]], ["Midnight", "Starlight", "Space Gray", "Silver"]),
    },
    {
      categoryId: "laptops", deviceType: "MacBook", brand: "Apple", model: 'MacBook Air 13" M1',
      defaultSpecs: { processor: "Apple M1", screenSize: '13.3" Retina', chargerIncluded: "Original adapter included" },
      variants: laptopVariants([["256GB SSD", "8GB"], ["512GB SSD", "8GB"], ["256GB SSD", "16GB"]], ["Space Gray", "Silver", "Gold"]),
    },
    {
      categoryId: "laptops", deviceType: "MacBook", brand: "Apple", model: 'MacBook Pro 14" M3 Pro',
      defaultSpecs: { processor: "Apple M3 Pro", screenSize: '14.2" Liquid Retina XDR', chargerIncluded: "Original adapter included" },
      variants: laptopVariants([["512GB SSD", "18GB"], ["1TB SSD", "18GB"], ["1TB SSD", "36GB"]], ["Space Black", "Silver"]),
    },
    {
      categoryId: "laptops", deviceType: "Laptop / Ultrabook", brand: "Lenovo", model: "ThinkPad X1 Carbon Gen 11",
      defaultSpecs: { processor: "Intel Core i7 13th Gen", screenSize: '14" WUXGA IPS' },
      variants: laptopVariants([["512GB SSD", "16GB"], ["1TB SSD", "16GB"], ["1TB SSD", "32GB"]], ["Deep Black"]),
    },
    {
      categoryId: "laptops", deviceType: "Laptop / Ultrabook", brand: "Dell", model: "XPS 13 (9340)",
      defaultSpecs: { processor: "Intel Core Ultra 7", screenSize: '13.4" FHD+ / OLED' },
      variants: laptopVariants([["512GB SSD", "16GB"], ["1TB SSD", "16GB"], ["1TB SSD", "32GB"]], ["Platinum", "Graphite"]),
    },
    {
      categoryId: "laptops", deviceType: "Laptop / Ultrabook", brand: "HP", model: "Pavilion 15",
      defaultSpecs: { screenSize: '15.6" FHD IPS' },
      variants: laptopVariants([["512GB SSD", "8GB"], ["512GB SSD", "16GB"], ["1TB SSD", "16GB"]], ["Natural Silver", "Fog Blue"]),
    },
    {
      categoryId: "laptops", deviceType: "Laptop / Ultrabook", brand: "ASUS", model: "Zenbook 14 OLED",
      defaultSpecs: { screenSize: '14" 2.8K OLED' },
      variants: laptopVariants([["512GB SSD", "16GB"], ["1TB SSD", "16GB"]], ["Ponder Blue", "Foggy Silver"]),
    },
    {
      categoryId: "laptops", deviceType: "Laptop / Ultrabook", brand: "Acer", model: "Swift Go 14",
      defaultSpecs: { screenSize: '14" 2.8K OLED' },
      variants: laptopVariants([["512GB SSD", "16GB"], ["1TB SSD", "16GB"]], ["Pure Silver"]),
    },
    {
      categoryId: "laptops", deviceType: "Gaming Laptop", brand: "ASUS", model: "ROG Zephyrus G14",
      defaultSpecs: { screenSize: '14" 3K OLED 120Hz' },
      variants: laptopVariants([["1TB SSD", "16GB"], ["1TB SSD", "32GB"]], ["Eclipse Gray", "Platinum White"]),
    },
    {
      categoryId: "laptops", deviceType: "Gaming Laptop", brand: "Lenovo", model: "Legion 5 Pro",
      defaultSpecs: { screenSize: '16" WQXGA 165Hz' },
      variants: laptopVariants([["512GB SSD", "16GB"], ["1TB SSD", "16GB"], ["1TB SSD", "32GB"]], ["Onyx Grey", "Stingray White"]),
    },
    {
      categoryId: "laptops", deviceType: "Gaming Laptop", brand: "HP", model: "Victus 15",
      defaultSpecs: { screenSize: '15.6" FHD 144Hz' },
      variants: laptopVariants([["512GB SSD", "8GB"], ["512GB SSD", "16GB"]], ["Mica Silver", "Performance Blue"]),
    },

    // --- PC PARTS & MONITORS ---
    {
      categoryId: "pc", deviceType: "Graphics Card (GPU)", brand: "ASUS", model: "Dual RTX 4070 OC",
      defaultSpecs: { componentType: "Graphics Card (GPU)", keyOutput: "12GB GDDR6X" },
      variants: [{ label: "12GB GDDR6X", storage: "12GB GDDR6X", ram: "", colors: ["Black", "White"] }],
    },
    {
      categoryId: "pc", deviceType: "Graphics Card (GPU)", brand: "MSI", model: "RTX 4060 Ventus 2X",
      defaultSpecs: { componentType: "Graphics Card (GPU)", keyOutput: "8GB GDDR6" },
      variants: [{ label: "8GB GDDR6", storage: "8GB GDDR6", ram: "", colors: ["Black", "White"] }],
    },
    {
      categoryId: "pc", deviceType: "Graphics Card (GPU)", brand: "Gigabyte", model: "RTX 3060 Gaming OC",
      defaultSpecs: { componentType: "Graphics Card (GPU)", keyOutput: "12GB GDDR6" },
      variants: [{ label: "12GB GDDR6", storage: "12GB GDDR6", ram: "", colors: ["Black"] }],
    },
    {
      categoryId: "pc", deviceType: "Monitor", brand: "Dell", model: "UltraSharp U2723QE",
      defaultSpecs: { componentType: "Monitor", keyOutput: '27" 4K IPS Black' },
      variants: [{ label: '27" 4K IPS', storage: '27" 4K IPS', ram: "", colors: ["Platinum Silver"] }],
    },
    {
      categoryId: "pc", deviceType: "Monitor", brand: "LG", model: "UltraGear 27GP850",
      defaultSpecs: { componentType: "Monitor", keyOutput: '27" QHD 165Hz Nano IPS' },
      variants: [{ label: '27" QHD 165Hz', storage: '27" QHD 165Hz', ram: "", colors: ["Black"] }],
    },
    {
      categoryId: "pc", deviceType: "Monitor", brand: "BenQ", model: "PD2705U",
      defaultSpecs: { componentType: "Monitor", keyOutput: '27" 4K IPS USB-C' },
      variants: [{ label: '27" 4K IPS', storage: '27" 4K IPS', ram: "", colors: ["Dark Gray"] }],
    },
    {
      categoryId: "pc", deviceType: "Processor (CPU)", brand: "AMD", model: "Ryzen 5 5600X",
      defaultSpecs: { componentType: "Processor (CPU)", keyOutput: "6-Core / 12-Thread AM4" },
      variants: [{ label: "AM4 Boxed", storage: "6-Core AM4", ram: "", colors: [] }],
    },
    {
      categoryId: "pc", deviceType: "Processor (CPU)", brand: "AMD", model: "Ryzen 7 7800X3D",
      defaultSpecs: { componentType: "Processor (CPU)", keyOutput: "8-Core / 16-Thread AM5" },
      variants: [{ label: "AM5 Boxed", storage: "8-Core AM5", ram: "", colors: [] }],
    },
    {
      categoryId: "pc", deviceType: "Processor (CPU)", brand: "Intel", model: "Core i5-13400F",
      defaultSpecs: { componentType: "Processor (CPU)", keyOutput: "10-Core LGA1700" },
      variants: [{ label: "LGA1700 Boxed", storage: "10-Core LGA1700", ram: "", colors: [] }],
    },

    // --- DESKTOPS & ACCESSORIES ---
    {
      categoryId: "desktops", deviceType: "Keyboard", brand: "Keychron", model: "K2 V2 Wireless Mechanical",
      defaultSpecs: { setupType: "Keyboard", keySpecs: "75% Hot-Swap Wireless" },
      variants: [
        { label: "Gateron Red / RGB", storage: "75% Wireless RGB (Red Switch)", ram: "", colors: ["Dark Gray", "Black"] },
        { label: "Gateron Brown / RGB", storage: "75% Wireless RGB (Brown Switch)", ram: "", colors: ["Dark Gray", "Black"] },
        { label: "Gateron Blue / White Backlight", storage: "75% Wireless (Blue Switch)", ram: "", colors: ["Dark Gray"] },
      ],
    },
    {
      categoryId: "desktops", deviceType: "Keyboard", brand: "Royal Kludge", model: "RK84 Wireless",
      defaultSpecs: { setupType: "Keyboard", keySpecs: "75% Tri-mode Hot-Swap" },
      variants: [{ label: "Tri-mode RGB", storage: "75% Tri-mode RGB", ram: "", colors: ["White", "Black"] }],
    },
    {
      categoryId: "desktops", deviceType: "Keyboard", brand: "Cosmic Byte", isRegional: true, model: "CB-GK-16 Firefly",
      defaultSpecs: { setupType: "Keyboard", keySpecs: "TKL Wired Mechanical RGB" },
      variants: [{ label: "Outemu Blue / Red", storage: "TKL Mechanical RGB", ram: "", colors: ["Black", "White"] }],
    },
    {
      categoryId: "desktops", deviceType: "Mouse", brand: "Logitech", model: "MX Master 3S",
      defaultSpecs: { setupType: "Mouse", keySpecs: "8000 DPI Wireless USB-C" },
      variants: [{ label: "Standard", storage: "Wireless 8000 DPI", ram: "", colors: ["Graphite", "Pale Gray", "Black"] }],
    },
    {
      categoryId: "desktops", deviceType: "Mouse", brand: "Logitech", model: "G Pro X Superlight 2",
      defaultSpecs: { setupType: "Mouse", keySpecs: "60g Wireless Esports" },
      variants: [{ label: "Standard", storage: "Wireless 60g", ram: "", colors: ["Black", "White", "Magenta"] }],
    },
    {
      categoryId: "desktops", deviceType: "Mouse", brand: "Razer", model: "DeathAdder V3 Pro",
      defaultSpecs: { setupType: "Mouse", keySpecs: "63g Wireless Esports" },
      variants: [{ label: "Standard", storage: "Wireless 63g", ram: "", colors: ["Black", "White"] }],
    },
    {
      categoryId: "desktops", deviceType: "Router / Networking", brand: "TP-Link", model: "Archer AX55",
      defaultSpecs: { setupType: "Router / Networking", keySpecs: "AX3000 Dual-Band Wi-Fi 6" },
      variants: [{ label: "AX3000 Wi-Fi 6", storage: "AX3000 Wi-Fi 6", ram: "", colors: ["Black"] }],
    },
    {
      categoryId: "desktops", deviceType: "Printer / Scanner", brand: "Epson", model: "EcoTank L3250",
      defaultSpecs: { setupType: "Printer / Scanner", keySpecs: "All-in-One Wi-Fi Ink Tank" },
      variants: [{ label: "Wi-Fi All-in-One", storage: "Ink Tank Wi-Fi", ram: "", colors: ["Black"] }],
    },
    {
      categoryId: "desktops", deviceType: "All-in-One / Mini PC", brand: "Apple", model: "Mac mini M4",
      defaultSpecs: { setupType: "All-in-One / Mini PC", keySpecs: "Apple M4 10-Core" },
      variants: laptopVariants([["256GB SSD", "16GB"], ["512GB SSD", "16GB"], ["512GB SSD", "24GB"]], ["Silver"]),
    },

    // --- AUDIO & WEARABLES ---
    {
      categoryId: "audio", deviceType: "Over-Ear Headphones", brand: "Sony", model: "WH-1000XM5",
      defaultSpecs: { deviceType: "Over-Ear Headphones", fitSize: "Over-Ear ANC" },
      variants: [{ label: "Standard", storage: "Over-Ear ANC", ram: "", colors: ["Black", "Platinum Silver", "Midnight Blue", "Smoky Pink"] }],
    },
    {
      categoryId: "audio", deviceType: "Over-Ear Headphones", brand: "Bose", model: "QuietComfort Ultra",
      defaultSpecs: { deviceType: "Over-Ear Headphones", fitSize: "Over-Ear ANC" },
      variants: [{ label: "Standard", storage: "Over-Ear ANC", ram: "", colors: ["Black", "White Smoke", "Sandstone"] }],
    },
    {
      categoryId: "audio", deviceType: "Over-Ear Headphones", brand: "Sennheiser", model: "Momentum 4 Wireless",
      defaultSpecs: { deviceType: "Over-Ear Headphones", fitSize: "Over-Ear ANC" },
      variants: [{ label: "Standard", storage: "Over-Ear ANC", ram: "", colors: ["Black", "White", "Denim"] }],
    },
    {
      categoryId: "audio", deviceType: "Over-Ear Headphones", brand: "boAt", isRegional: true, model: "Rockerz 550",
      defaultSpecs: { deviceType: "Over-Ear Headphones", fitSize: "Over-Ear Wireless" },
      variants: [{ label: "Standard", storage: "Over-Ear Wireless", ram: "", colors: ["Black", "Red", "Blue"] }],
    },
    {
      categoryId: "audio", deviceType: "Wireless Earbuds", brand: "Apple", model: "AirPods Pro (2nd Gen, USB-C)",
      defaultSpecs: { deviceType: "Wireless Earbuds", fitSize: "In-Ear ANC" },
      variants: [{ label: "USB-C MagSafe", storage: "USB-C MagSafe Case", ram: "", colors: ["White"] }],
    },
    {
      categoryId: "audio", deviceType: "Wireless Earbuds", brand: "Samsung", model: "Galaxy Buds 3 Pro",
      defaultSpecs: { deviceType: "Wireless Earbuds", fitSize: "In-Ear ANC" },
      variants: [{ label: "Standard", storage: "In-Ear ANC", ram: "", colors: ["Silver", "White"] }],
    },
    {
      categoryId: "audio", deviceType: "Wireless Earbuds", brand: "OnePlus", model: "Buds Pro 3",
      defaultSpecs: { deviceType: "Wireless Earbuds", fitSize: "In-Ear ANC" },
      variants: [{ label: "Standard", storage: "In-Ear ANC", ram: "", colors: ["Midnight Opus", "Lunar Radiance"] }],
    },
    {
      categoryId: "audio", deviceType: "Wireless Earbuds", brand: "Noise", isRegional: true, model: "Buds VS104",
      defaultSpecs: { deviceType: "Wireless Earbuds", fitSize: "In-Ear Wireless" },
      variants: [{ label: "Standard", storage: "Wireless Earbuds", ram: "", colors: ["Charcoal Black", "Mint Green", "Snow White"] }],
    },
    {
      categoryId: "audio", deviceType: "Smartwatch", brand: "Apple", model: "Watch Ultra 2",
      defaultSpecs: { deviceType: "Smartwatch", fitSize: "49mm Titanium" },
      variants: [{ label: "49mm GPS + Cellular", storage: "49mm GPS + Cellular", ram: "", colors: ["Natural Titanium", "Black Titanium"] }],
    },
    {
      categoryId: "audio", deviceType: "Smartwatch", brand: "Apple", model: "Watch Series 10",
      defaultSpecs: { deviceType: "Smartwatch" },
      variants: [
        { label: "42mm GPS", storage: "42mm GPS", ram: "", colors: ["Jet Black", "Rose Gold", "Silver"] },
        { label: "46mm GPS", storage: "46mm GPS", ram: "", colors: ["Jet Black", "Rose Gold", "Silver"] },
        { label: "46mm GPS + Cellular", storage: "46mm GPS + Cellular", ram: "", colors: ["Jet Black", "Titanium"] },
      ],
    },
    {
      categoryId: "audio", deviceType: "Smartwatch", brand: "Samsung", model: "Galaxy Watch 7",
      defaultSpecs: { deviceType: "Smartwatch" },
      variants: [
        { label: "40mm Bluetooth", storage: "40mm Bluetooth", ram: "", colors: ["Green", "Cream"] },
        { label: "44mm Bluetooth", storage: "44mm Bluetooth", ram: "", colors: ["Green", "Silver"] },
      ],
    },
    {
      categoryId: "audio", deviceType: "Bluetooth Speaker", brand: "JBL", model: "Flip 6",
      defaultSpecs: { deviceType: "Bluetooth Speaker" },
      variants: [{ label: "Standard", storage: "Portable IP67", ram: "", colors: ["Black", "Blue", "Red", "Squad", "Teal"] }],
    },
    {
      categoryId: "audio", deviceType: "Bluetooth Speaker", brand: "Marshall", model: "Emberton II",
      defaultSpecs: { deviceType: "Bluetooth Speaker" },
      variants: [{ label: "Standard", storage: "Portable Stereo", ram: "", colors: ["Black & Brass", "Cream"] }],
    },

    // --- CAMERAS & LENSES ---
    {
      categoryId: "cameras", deviceType: "Mirrorless Body + Lens", brand: "Fujifilm", model: "X-T30 II + 15-45mm Kit",
      defaultSpecs: { kitType: "Mirrorless Body + Lens", mountIncluded: "Fuji X-mount" },
      variants: [{ label: "26.1MP APS-C Kit", storage: "26.1MP APS-C", ram: "", colors: ["Silver", "Black"] }],
    },
    {
      categoryId: "cameras", deviceType: "Mirrorless Body + Lens", brand: "Sony", model: "Alpha A6400 + 16-50mm",
      defaultSpecs: { kitType: "Mirrorless Body + Lens", mountIncluded: "Sony E-mount" },
      variants: [{ label: "24.2MP APS-C Kit", storage: "24.2MP APS-C", ram: "", colors: ["Black"] }],
    },
    {
      categoryId: "cameras", deviceType: "Mirrorless Body Only", brand: "Sony", model: "Alpha A7 IV",
      defaultSpecs: { kitType: "Mirrorless Body Only", mountIncluded: "Sony E-mount" },
      variants: [{ label: "33MP Full-Frame Body", storage: "33MP Full-Frame", ram: "", colors: ["Black"] }],
    },
    {
      categoryId: "cameras", deviceType: "Mirrorless Body + Lens", brand: "Canon", model: "EOS R10 + 18-45mm",
      defaultSpecs: { kitType: "Mirrorless Body + Lens", mountIncluded: "Canon RF-mount" },
      variants: [{ label: "24.2MP APS-C Kit", storage: "24.2MP APS-C", ram: "", colors: ["Black"] }],
    },
    {
      categoryId: "cameras", deviceType: "Lens Only", brand: "Sigma", model: "30mm f/1.4 DC DN",
      defaultSpecs: { kitType: "Lens Only" },
      variants: [
        { label: "Sony E-mount", storage: "30mm f/1.4 E-mount", ram: "", colors: ["Black"] },
        { label: "Fuji X-mount", storage: "30mm f/1.4 X-mount", ram: "", colors: ["Black"] },
        { label: "Canon RF-mount", storage: "30mm f/1.4 RF-mount", ram: "", colors: ["Black"] },
      ],
    },

    // --- GAMING ---
    {
      categoryId: "gaming", deviceType: "Disc Edition", brand: "Sony", model: "PlayStation 5 (Slim)",
      defaultSpecs: { edition: "Disc Edition" },
      variants: [{ label: "1TB SSD Disc", storage: "1TB SSD", ram: "", colors: ["White"] }],
    },
    {
      categoryId: "gaming", deviceType: "Disc Edition", brand: "Sony", model: "PlayStation 5",
      defaultSpecs: { edition: "Disc Edition" },
      variants: [{ label: "825GB SSD Disc", storage: "825GB SSD", ram: "", colors: ["White"] }],
    },
    {
      categoryId: "gaming", deviceType: "Digital Edition", brand: "Sony", model: "PlayStation 5 Digital",
      defaultSpecs: { edition: "Digital Edition" },
      variants: [{ label: "1TB SSD Digital", storage: "1TB SSD", ram: "", colors: ["White"] }],
    },
    {
      categoryId: "gaming", deviceType: "Disc Edition", brand: "Microsoft", model: "Xbox Series X",
      defaultSpecs: { edition: "Disc Edition" },
      variants: [{ label: "1TB SSD", storage: "1TB SSD", ram: "", colors: ["Carbon Black"] }],
    },
    {
      categoryId: "gaming", deviceType: "Digital Edition", brand: "Microsoft", model: "Xbox Series S",
      defaultSpecs: { edition: "Digital Edition" },
      variants: [
        { label: "512GB SSD", storage: "512GB SSD", ram: "", colors: ["Robot White"] },
        { label: "1TB SSD", storage: "1TB SSD", ram: "", colors: ["Carbon Black", "Robot White"] },
      ],
    },
    {
      categoryId: "gaming", deviceType: "Handheld PC / OLED", brand: "Valve", model: "Steam Deck OLED",
      defaultSpecs: { edition: "Handheld PC / OLED" },
      variants: [
        { label: "512GB NVMe", storage: "512GB NVMe OLED", ram: "16GB RAM", colors: ["Black"] },
        { label: "1TB NVMe", storage: "1TB NVMe OLED", ram: "16GB RAM", colors: ["Black"] },
      ],
    },
    {
      categoryId: "gaming", deviceType: "Handheld PC / OLED", brand: "Nintendo", model: "Switch OLED",
      defaultSpecs: { edition: "Handheld PC / OLED" },
      variants: [{ label: "64GB OLED", storage: "64GB OLED", ram: "", colors: ["White", "Neon Red/Blue"] }],
    },
    {
      categoryId: "gaming", deviceType: "Handheld PC / OLED", brand: "ASUS", model: "ROG Ally",
      defaultSpecs: { edition: "Handheld PC / OLED" },
      variants: [{ label: "512GB Z1 Extreme", storage: "512GB SSD (Z1 Extreme)", ram: "16GB RAM", colors: ["White"] }],
    },
    {
      categoryId: "gaming", deviceType: "VR / Accessory", brand: "Meta", model: "Quest 3",
      defaultSpecs: { edition: "VR / Accessory" },
      variants: [
        { label: "128GB", storage: "128GB", ram: "", colors: ["White"] },
        { label: "512GB", storage: "512GB", ram: "", colors: ["White"] },
      ],
    },

    // --- APPLIANCES & HOME ELECTRONICS ---
    {
      categoryId: "appliances", deviceType: "Smart TV / LED TV", brand: "Samsung", model: "Crystal 4K UHD",
      defaultSpecs: { applianceType: "Smart TV / LED TV" },
      variants: [
        { label: '43" 4K', storage: '43" 4K LED', ram: "", colors: ["Titan Gray", "Black"] },
        { label: '55" 4K', storage: '55" 4K LED', ram: "", colors: ["Titan Gray", "Black"] },
        { label: '65" 4K', storage: '65" 4K LED', ram: "", colors: ["Titan Gray", "Black"] },
      ],
    },
    {
      categoryId: "appliances", deviceType: "Smart TV / LED TV", brand: "LG", model: "C3 OLED Evo",
      defaultSpecs: { applianceType: "Smart TV / LED TV" },
      variants: [
        { label: '48" 4K OLED', storage: '48" 4K OLED', ram: "", colors: ["Dark Titan Silver"] },
        { label: '55" 4K OLED', storage: '55" 4K OLED', ram: "", colors: ["Dark Titan Silver"] },
      ],
    },
    {
      categoryId: "appliances", deviceType: "Refrigerator / Fridge", brand: "LG", model: "Smart Inverter Double Door",
      defaultSpecs: { applianceType: "Refrigerator / Fridge" },
      variants: [
        { label: "260L 3 Star", storage: "260L Double Door", ram: "", colors: ["Shiny Steel", "Dazzle Steel"] },
        { label: "322L 3 Star", storage: "322L Double Door", ram: "", colors: ["Shiny Steel", "Ebony Black"] },
      ],
    },
    {
      categoryId: "appliances", deviceType: "Washing Machine", brand: "IFB", isRegional: true, model: "Senator Front Load",
      defaultSpecs: { applianceType: "Washing Machine" },
      variants: [
        { label: "7kg Front Load", storage: "7kg Front Load", ram: "", colors: ["Silver", "White"] },
        { label: "8kg Front Load", storage: "8kg Front Load", ram: "", colors: ["Silver", "Oxide Gray"] },
      ],
    },
    {
      categoryId: "appliances", deviceType: "Air Conditioner (AC)", brand: "Voltas", isRegional: true, model: "Inverter Split AC",
      defaultSpecs: { applianceType: "Air Conditioner (AC)" },
      variants: [
        { label: "1.5 Ton 3 Star", storage: "1.5 Ton 3 Star", ram: "", colors: ["White"] },
        { label: "1.5 Ton 5 Star", storage: "1.5 Ton 5 Star", ram: "", colors: ["White"] },
      ],
    },
    {
      categoryId: "appliances", deviceType: "Air / Water Purifier", brand: "Kent", isRegional: true, model: "Grand Plus RO+UV",
      defaultSpecs: { applianceType: "Air / Water Purifier" },
      variants: [{ label: "9L RO+UV+UF", storage: "9L RO+UV+UF", ram: "", colors: ["White"] }],
    },
    {
      categoryId: "appliances", deviceType: "Air / Water Purifier", brand: "Dyson", model: "Purifier Cool Gen1",
      defaultSpecs: { applianceType: "Air / Water Purifier" },
      variants: [{ label: "HEPA TP10", storage: "HEPA H13 Tower", ram: "", colors: ["White/Silver"] }],
    },
  ],
};
