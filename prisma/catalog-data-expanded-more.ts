import type { BulkCatalogImportPayload, BulkCatalogModelInput } from "../src/lib/catalogUtils";

function sv(
  labels: string[],
  colors: string[] = ["Black"],
  specs?: Record<string, string>
) {
  return labels.map((label) => ({
    label,
    storage: label,
    ram: "",
    colors,
    ...(specs ? { specs } : {}),
  }));
}

function lv(
  pairs: Array<[string, string]>,
  colors: string[] = ["Silver"],
  specs?: Record<string, string>
) {
  return pairs.map(([storage, ram]) => ({
    label: `${storage} / ${ram} RAM`,
    storage,
    ram: `${ram} RAM`,
    colors,
    ...(specs ? { specs } : {}),
  }));
}

const m = (
  categoryId: string,
  deviceType: string,
  brand: string,
  model: string,
  variants: BulkCatalogModelInput["variants"],
  defaultSpecs?: Record<string, string>,
  isRegional?: boolean
): BulkCatalogModelInput => ({
  categoryId,
  deviceType,
  brand,
  model,
  variants,
  ...(defaultSpecs ? { defaultSpecs } : {}),
  ...(isRegional ? { isRegional: true } : {}),
});

export const EXPANDED_MORE_CATALOG: BulkCatalogImportPayload = {
  models: [
    // =========================================================================
    // DESKTOPS & ACCESSORIES
    // =========================================================================
    m("desktops", "All-in-One / Mini PC", "Apple", "Mac mini M2", lv([["256GB SSD", "8GB"], ["512GB SSD", "8GB"], ["512GB SSD", "16GB"]], ["Silver"])),
    m("desktops", "All-in-One / Mini PC", "Apple", "Mac Studio M2 Max", lv([["512GB SSD", "32GB"], ["1TB SSD", "32GB"]], ["Silver"])),
    m("desktops", "All-in-One / Mini PC", "Apple", "iMac 24-inch M3", lv([["256GB SSD", "8GB"], ["512GB SSD", "8GB"], ["512GB SSD", "16GB"]], ["Blue", "Green", "Pink", "Silver", "Yellow", "Orange", "Purple"])),
    m("desktops", "Full Desktop / Tower", "Dell", "OptiPlex 7010 SFF", lv([["256GB SSD", "8GB"], ["512GB SSD", "16GB"]], ["Black"])),
    m("desktops", "Full Desktop / Tower", "HP", "ProDesk 400 G9", lv([["512GB SSD", "8GB"], ["512GB SSD", "16GB"]], ["Black"])),
    m("desktops", "Full Desktop / Tower", "Lenovo", "ThinkCentre M70s", lv([["512GB SSD", "8GB"], ["512GB SSD", "16GB"]], ["Black"])),

    // Keyboards
    m("desktops", "Keyboard", "Keychron", "Keychron K8 Pro", sv(["TKL Wireless Red Switch", "TKL Wireless Brown Switch"], ["Black", "Gray"])),
    m("desktops", "Keyboard", "Keychron", "Keychron Q1 Pro", sv(["75% Aluminum Wireless"], ["Carbon Black", "Shell White", "Silver Grey"])),
    m("desktops", "Keyboard", "Keychron", "Keychron V1 Max", sv(["75% Gasket Wireless"], ["Carbon Black"])),
    m("desktops", "Keyboard", "Royal Kludge", "RK61", sv(["60% Tri-mode RGB"], ["Black", "White"])),
    m("desktops", "Keyboard", "Royal Kludge", "RK84", sv(["75% Tri-mode RGB"], ["Black", "White"])),
    m("desktops", "Keyboard", "Logitech", "MX Keys S", sv(["Full-size Wireless"], ["Graphite", "Pale Gray"])),
    m("desktops", "Keyboard", "Logitech", "MX Keys Mini", sv(["Minimal Wireless"], ["Graphite", "Pale Gray", "Rose"])),
    m("desktops", "Keyboard", "Logitech", "G Pro X TKL", sv(["TKL Lightspeed Wireless"], ["Black", "White", "Magenta"])),
    m("desktops", "Keyboard", "Razer", "Huntsman Mini", sv(["60% Optical Switch"], ["Black", "Mercury White"])),
    m("desktops", "Keyboard", "Razer", "BlackWidow V4 75%", sv(["75% Hot-swap RGB"], ["Black", "White"])),
    m("desktops", "Keyboard", "Redragon", "Fizz K617", sv(["60% Wired RGB"], ["White/Grey", "Black"]), undefined),
    m("desktops", "Keyboard", "Cosmic Byte", "CB-GK-16 Firefly", sv(["TKL Mechanical RGB"], ["Black"]), undefined, true),
    m("desktops", "Keyboard", "Kreo", "Kreo Hive", sv(["75% Mechanical RGB"], ["Black", "White"]), undefined, true),
    m("desktops", "Keyboard", "Ant Esports", "MK1300 Mini", sv(["60% Wired RGB"], ["Black", "White"]), undefined, true),

    // Mice
    m("desktops", "Mouse", "Logitech", "G502 Hero / X", sv(["Wired HERO 25K", "Lightspeed Wireless"], ["Black", "White"])),
    m("desktops", "Mouse", "Logitech", "G304 Lightspeed", sv(["Wireless HERO 12K"], ["Black", "White", "Blue", "Lilac"])),
    m("desktops", "Mouse", "Logitech", "MX Anywhere 3S", sv(["Compact Wireless"], ["Graphite", "Pale Gray", "Rose"])),
    m("desktops", "Mouse", "Logitech", "MX Vertical", sv(["Ergonomic Wireless"], ["Graphite"])),
    m("desktops", "Mouse", "Razer", "DeathAdder V3 Pro", sv(["Wireless 63g"], ["Black", "White"])),
    m("desktops", "Mouse", "Razer", "Orochi V2", sv(["Compact Wireless"], ["Black", "White"])),
    m("desktops", "Mouse", "Razer", "Viper Mini", sv(["Wired Ultralight"], ["Black"])),
    m("desktops", "Mouse", "HyperX", "Pulsefire Haste 2", sv(["Wired 53g", "Wireless 61g"], ["Black", "White"])),
    m("desktops", "Mouse", "Kreo", "Kreo Chimera", sv(["Wireless Gaming"], ["Black", "White"]), undefined, true),

    // Routers / Printers / Webcams / UPS
    m("desktops", "Router / Networking", "TP-Link", "Deco X20 Mesh", sv(["1-Pack AX1800", "2-Pack AX1800", "3-Pack AX1800"], ["White"])),
    m("desktops", "Router / Networking", "TP-Link", "Archer C6 AC1200", sv(["AC1200 Dual-Band"], ["Black"])),
    m("desktops", "Router / Networking", "ASUS", "RT-AX55", sv(["AX1800 Wi-Fi 6"], ["Black"])),
    m("desktops", "Router / Networking", "Netgear", "Nighthawk RAX20", sv(["AX1800 Wi-Fi 6"], ["Black"])),
    m("desktops", "Printer / Scanner", "HP", "Smart Tank 585", sv(["Wi-Fi Ink Tank AIO"], ["Black"])),
    m("desktops", "Printer / Scanner", "Canon", "Pixma G3000", sv(["Wi-Fi Ink Tank AIO"], ["Black"])),
    m("desktops", "Printer / Scanner", "Brother", "HL-L2321D", sv(["Mono Duplex Laser"], ["Black"])),
    m("desktops", "Webcam", "Logitech", "C920 HD Pro", sv(["1080p 30fps"], ["Black"])),
    m("desktops", "Webcam", "Logitech", "C922 Pro Stream", sv(["1080p 30fps / 720p 60fps"], ["Black"])),
    m("desktops", "Webcam", "Logitech", "Brio 4K", sv(["4K HDR USB-C"], ["Black"])),
    m("desktops", "UPS / Dock / Accessory", "APC", "Back-UPS BX600C-IN", sv(["600VA / 360W"], ["Black"])),
    m("desktops", "UPS / Dock / Accessory", "APC", "Back-UPS BX1100C-IN", sv(["1100VA / 660W"], ["Black"])),
    m("desktops", "UPS / Dock / Accessory", "Elgato", "Stream Deck MK.2", sv(["15 LCD Keys"], ["Black", "White"])),

    // =========================================================================
    // AUDIO & WEARABLES
    // =========================================================================
    // Over-Ear Headphones
    m("audio", "Over-Ear Headphones", "Sony", "WH-1000XM4", sv(["Over-Ear ANC"], ["Black", "Platinum Silver", "Midnight Blue"])),
    m("audio", "Over-Ear Headphones", "Sony", "WH-1000XM3", sv(["Over-Ear ANC"], ["Black", "Silver"])),
    m("audio", "Over-Ear Headphones", "Sony", "WH-CH720N", sv(["Over-Ear ANC"], ["Black", "Blue", "White"])),
    m("audio", "Over-Ear Headphones", "Sony", "ULT Wear", sv(["Over-Ear Bass ANC"], ["Black", "Off White", "Forest Gray"])),
    m("audio", "Over-Ear Headphones", "Bose", "QuietComfort 45", sv(["Over-Ear ANC"], ["Black", "White Smoke"])),
    m("audio", "Over-Ear Headphones", "Bose", "Noise Cancelling Headphones 700", sv(["Over-Ear ANC"], ["Black", "Luxe Silver"])),
    m("audio", "Over-Ear Headphones", "Apple", "AirPods Max", sv(["Lightning", "USB-C"], ["Midnight", "Starlight", "Blue", "Purple", "Orange", "Space Gray", "Silver"])),
    m("audio", "Over-Ear Headphones", "Sennheiser", "HD 560S", sv(["Open-Back Studio Wired"], ["Black"])),
    m("audio", "Over-Ear Headphones", "Sennheiser", "Accentum Plus", sv(["Over-Ear ANC"], ["Black", "White"])),
    m("audio", "Over-Ear Headphones", "Audio-Technica", "ATH-M50x", sv(["Studio Wired", "Bluetooth M50xBT2"], ["Black", "White"])),
    m("audio", "Over-Ear Headphones", "Marshall", "Major IV", sv(["On-Ear Wireless 80h"], ["Black", "Brown"])),
    m("audio", "Over-Ear Headphones", "JBL", "Tune 770NC", sv(["Over-Ear ANC"], ["Black", "Blue", "White"])),
    m("audio", "Over-Ear Headphones", "Soundcore", "Space Q45", sv(["Over-Ear ANC"], ["Black", "Blue", "White"])),
    m("audio", "Over-Ear Headphones", "boAt", "Rockerz 550", sv(["Over-Ear Wireless"], ["Black", "Red", "Army Green"]), undefined, true),

    // Wireless Earbuds
    m("audio", "Wireless Earbuds", "Apple", "AirPods (3rd Gen)", sv(["Lightning Case", "MagSafe Case"], ["White"])),
    m("audio", "Wireless Earbuds", "Apple", "AirPods 4", sv(["Standard", "Active Noise Cancellation"], ["White"])),
    m("audio", "Wireless Earbuds", "Apple", "AirPods Pro (1st Gen)", sv(["MagSafe Case"], ["White"])),
    m("audio", "Wireless Earbuds", "Sony", "WF-1000XM4", sv(["In-Ear ANC"], ["Black", "Silver"])),
    m("audio", "Wireless Earbuds", "Sony", "LinkBuds S", sv(["In-Ear ANC"], ["Black", "White", "Earth Blue"])),
    m("audio", "Wireless Earbuds", "Samsung", "Galaxy Buds 3 Pro", sv(["In-Ear ANC"], ["Silver", "White"])),
    m("audio", "Wireless Earbuds", "Samsung", "Galaxy Buds 2 Pro", sv(["In-Ear ANC"], ["Graphite", "White", "Bora Purple"])),
    m("audio", "Wireless Earbuds", "Samsung", "Galaxy Buds FE", sv(["In-Ear ANC"], ["Graphite", "White"])),
    m("audio", "Wireless Earbuds", "OnePlus", "Buds Pro 2", sv(["In-Ear ANC"], ["Obsidian Black", "Arbor Green"])),
    m("audio", "Wireless Earbuds", "OnePlus", "Buds 3", sv(["In-Ear ANC"], ["Metallic Gray", "Splendid Blue"])),
    m("audio", "Wireless Earbuds", "Nothing", "Ear (2024)", sv(["In-Ear ANC"], ["Black", "White"])),
    m("audio", "Wireless Earbuds", "Nothing", "Ear (a)", sv(["In-Ear ANC"], ["Black", "White", "Yellow"])),
    m("audio", "Wireless Earbuds", "CMF by Nothing", "Buds Pro 2", sv(["In-Ear ANC"], ["Dark Grey", "Light Grey", "Orange", "Blue"]), undefined, true),
    m("audio", "Wireless Earbuds", "realme", "Buds Air 6 Pro", sv(["In-Ear ANC"], ["Titanium Twilight", "Silver Blue"])),
    m("audio", "Wireless Earbuds", "boAt", "Airdopes 141", sv(["Wireless Earbuds"], ["Bold Black", "Pure White", "Cider Cyan"]), undefined, true),
    m("audio", "Wireless Earbuds", "Noise", "Buds VS104", sv(["Wireless Earbuds"], ["Charcoal Black", "Mint Green", "Snow White"]), undefined, true),

    // Smartwatches
    m("audio", "Smartwatch", "Apple", "Apple Watch Series 9", sv(["41mm GPS", "45mm GPS", "45mm GPS + Cellular"], ["Midnight", "Starlight", "Silver", "Pink", "Red"])),
    m("audio", "Smartwatch", "Apple", "Apple Watch Series 8", sv(["41mm GPS", "45mm GPS", "45mm GPS + Cellular"], ["Midnight", "Starlight", "Silver", "Red"])),
    m("audio", "Smartwatch", "Apple", "Apple Watch Series 7", sv(["41mm GPS", "45mm GPS"], ["Midnight", "Starlight", "Green", "Blue", "Red"])),
    m("audio", "Smartwatch", "Apple", "Apple Watch SE (2nd Gen)", sv(["40mm GPS", "44mm GPS", "44mm GPS + Cellular"], ["Midnight", "Starlight", "Silver"])),
    m("audio", "Smartwatch", "Apple", "Apple Watch Ultra (1st Gen)", sv(["49mm GPS + Cellular"], ["Titanium"])),
    m("audio", "Smartwatch", "Samsung", "Galaxy Watch 7", sv(["40mm Bluetooth", "44mm Bluetooth", "44mm LTE"], ["Green", "Cream", "Silver"])),
    m("audio", "Smartwatch", "Samsung", "Galaxy Watch Ultra", sv(["47mm LTE"], ["Titanium Gray", "Titanium Silver", "Titanium White"])),
    m("audio", "Smartwatch", "Samsung", "Galaxy Watch 5 Pro", sv(["45mm Bluetooth", "45mm LTE"], ["Black Titanium", "Gray Titanium"])),
    m("audio", "Smartwatch", "Samsung", "Galaxy Watch 4 Classic", sv(["42mm Bluetooth", "46mm Bluetooth", "46mm LTE"], ["Black", "Silver"])),
    m("audio", "Smartwatch", "OnePlus", "OnePlus Watch 2", sv(["46mm Wear OS"], ["Black Steel", "Radiant Steel"])),
    m("audio", "Smartwatch", "Garmin", "Forerunner 265", sv(["42mm 265S", "46mm 265"], ["Black", "White", "Aqua"])),
    m("audio", "Smartwatch", "Garmin", "Fenix 7", sv(["47mm Solar", "51mm 7X Solar"], ["Slate Gray", "Black"])),
    m("audio", "Smartwatch", "Amazfit", "GTR 4", sv(["46mm AMOLED"], ["Superspeed Black", "Vintage Brown"])),
    m("audio", "Smartwatch", "CMF by Nothing", "Watch Pro 2", sv(["44mm Bezel Interchangeable"], ["Dark Grey", "Ash Grey", "Orange", "Blue"]), undefined, true),
    m("audio", "Smartwatch", "Noise", "ColorFit Pro 5 Max", sv(["AMOLED Calling"], ["Jet Black", "Space Blue"]), undefined, true),
    m("audio", "Smartwatch", "Fire-Boltt", "Invincible Plus", sv(["AMOLED Calling"], ["Black", "Silver", "Rose Gold"]), undefined, true),

    // Bluetooth Speakers
    m("audio", "Bluetooth Speaker", "JBL", "Charge 5", sv(["Portable IP67 40W"], ["Black", "Blue", "Red", "Teal", "Gray"])),
    m("audio", "Bluetooth Speaker", "JBL", "Flip 5", sv(["Portable IPX7 20W"], ["Black", "Blue", "Red", "Teal", "White"])),
    m("audio", "Bluetooth Speaker", "JBL", "Xtreme 4", sv(["Portable Party IP67"], ["Black", "Blue", "Squad"])),
    m("audio", "Bluetooth Speaker", "JBL", "Go 4", sv(["Ultra-Portable IP67"], ["Black", "Blue", "Red", "Purple", "Squad"])),
    m("audio", "Bluetooth Speaker", "Marshall", "Acton III", sv(["Home Bluetooth Speaker"], ["Black", "Cream", "Brown"])),
    m("audio", "Bluetooth Speaker", "Marshall", "Stanmore III", sv(["Home Bluetooth Speaker"], ["Black", "Cream", "Brown"])),
    m("audio", "Bluetooth Speaker", "Bose", "SoundLink Flex", sv(["Portable IP67"], ["Black", "White Smoke", "Stone Blue"])),
    m("audio", "Bluetooth Speaker", "Sony", "SRS-XB100", sv(["Compact Portable"], ["Black", "Light Gray", "Blue", "Orange"])),
    m("audio", "Bluetooth Speaker", "boAt", "Stone 1200", sv(["14W RGB Portable"], ["Black", "Blue", "Red"]), undefined, true),

    // =========================================================================
    // CAMERAS & LENSES
    // =========================================================================
    m("cameras", "Mirrorless Body + Lens", "Sony", "Alpha A6400", sv(["16-50mm Kit", "18-135mm Kit"], ["Black"])),
    m("cameras", "Mirrorless Body + Lens", "Sony", "Alpha ZV-E10", sv(["16-50mm Kit"], ["Black", "White"])),
    m("cameras", "Mirrorless Body + Lens", "Sony", "Alpha A6700", sv(["16-50mm Kit", "18-135mm Kit"], ["Black"])),
    m("cameras", "Mirrorless Body Only", "Sony", "Alpha A7 III", sv(["24.2MP Full-Frame Body"], ["Black"])),
    m("cameras", "Mirrorless Body Only", "Sony", "Alpha A7C II", sv(["33MP Compact Full-Frame"], ["Black", "Silver"])),
    m("cameras", "Mirrorless Body Only", "Sony", "FX30", sv(["Super35 Cinema Body"], ["Black"])),
    m("cameras", "Mirrorless Body + Lens", "Canon", "EOS R10", sv(["18-45mm Kit", "18-150mm Kit"], ["Black"])),
    m("cameras", "Mirrorless Body + Lens", "Canon", "EOS M50 Mark II", sv(["15-45mm Kit"], ["Black", "White"])),
    m("cameras", "Mirrorless Body Only", "Canon", "EOS R6 Mark II", sv(["24.2MP Full-Frame Body"], ["Black"])),
    m("cameras", "Mirrorless Body Only", "Canon", "EOS R8", sv(["24.2MP Full-Frame Body"], ["Black"])),
    m("cameras", "Mirrorless Body + Lens", "Fujifilm", "X-S20", sv(["15-45mm Kit", "18-55mm Kit"], ["Black"])),
    m("cameras", "Mirrorless Body + Lens", "Fujifilm", "X-T5", sv(["40MP Body + Kit"], ["Black", "Silver"])),
    m("cameras", "Mirrorless Body Only", "Fujifilm", "X100VI", sv(["40MP Fixed 23mm f/2"], ["Black", "Silver"])),
    m("cameras", "Mirrorless Body + Lens", "Nikon", "Z30", sv(["16-50mm Kit"], ["Black"])),
    m("cameras", "Mirrorless Body + Lens", "Nikon", "Z50", sv(["16-50mm Kit"], ["Black"])),
    m("cameras", "Mirrorless Body Only", "Nikon", "Z6 II", sv(["24.5MP Full-Frame Body"], ["Black"])),
    m("cameras", "Mirrorless Body Only", "Panasonic", "Lumix S5 II", sv(["24.2MP Full-Frame Body"], ["Black"])),
    m("cameras", "DSLR Kit", "Canon", "EOS 1500D", sv(["18-55mm Kit"], ["Black"])),
    m("cameras", "DSLR Kit", "Nikon", "D5600", sv(["18-55mm Kit", "18-140mm Kit"], ["Black"])),
    m("cameras", "Lens Only", "Sony", "FE 50mm f/1.8", sv(["Sony E-mount"], ["Black"])),
    m("cameras", "Lens Only", "Sony", "FE 85mm f/1.8", sv(["Sony E-mount"], ["Black"])),
    m("cameras", "Lens Only", "Sigma", "18-50mm f/2.8 DC DN", sv(["Sony E-mount", "Fuji X-mount", "Canon RF-mount"], ["Black"])),
    m("cameras", "Lens Only", "Sigma", "56mm f/1.4 DC DN", sv(["Sony E-mount", "Fuji X-mount"], ["Black"])),
    m("cameras", "Lens Only", "Tamron", "28-75mm f/2.8 G2", sv(["Sony E-mount", "Nikon Z-mount"], ["Black"])),
    m("cameras", "Lens Only", "Canon", "RF 50mm f/1.8 STM", sv(["Canon RF-mount"], ["Black"])),
    m("cameras", "Lens Only", "Nikon", "NIKKOR Z 40mm f/2", sv(["Nikon Z-mount"], ["Black"])),

    // =========================================================================
    // GAMING CONSOLES
    // =========================================================================
    m("gaming", "Disc Edition", "Sony", "PlayStation 5 Pro", sv(["2TB SSD"], ["White"])),
    m("gaming", "Disc Edition", "Sony", "PlayStation 4 Pro", sv(["1TB HDD"], ["Jet Black"])),
    m("gaming", "Disc Edition", "Sony", "PlayStation 4 Slim", sv(["500GB HDD", "1TB HDD"], ["Jet Black"])),
    m("gaming", "Digital Edition", "Sony", "PlayStation 5 Digital Edition", sv(["825GB SSD"], ["White"])),
    m("gaming", "Handheld PC / OLED", "Sony", "PlayStation Portal", sv(["8\" Remote Player"], ["White", "Midnight Black"])),
    m("gaming", "Handheld PC / OLED", "Steam", "Steam Deck LCD", sv(["64GB eMMC", "256GB NVMe", "512GB NVMe"], ["Black"])),
    m("gaming", "Handheld PC / OLED", "ASUS", "ROG Ally X", sv(["1TB SSD / 24GB RAM"], ["Black"])),
    m("gaming", "Handheld PC / OLED", "Lenovo", "Legion Go", sv(["512GB SSD", "1TB SSD"], ["Shadow Black"])),
    m("gaming", "Handheld PC / OLED", "Nintendo", "Switch Lite", sv(["32GB Handheld"], ["Turquoise", "Coral", "Yellow", "Gray", "Blue"])),
    m("gaming", "VR / Accessory", "Meta", "Quest 3S", sv(["128GB", "256GB"], ["White"])),
    m("gaming", "VR / Accessory", "Meta", "Quest 2", sv(["128GB", "256GB"], ["White"])),
    m("gaming", "VR / Accessory", "Sony", "PlayStation VR2", sv(["Standard Headset"], ["White"])),
    m("gaming", "VR / Accessory", "Logitech", "G29 Driving Force", sv(["Wheel + Pedals (PS/PC)"], ["Black"])),

    // =========================================================================
    // TV, FRIDGE & APPLIANCES
    // =========================================================================
    m("appliances", "Smart TV / LED TV", "Sony", "Bravia X82L 4K Google TV", sv(['55" 4K LED', '65" 4K LED'], ["Black"])),
    m("appliances", "Smart TV / LED TV", "Sony", "Bravia X74K 4K Google TV", sv(['43" 4K LED', '50" 4K LED', '55" 4K LED'], ["Black"])),
    m("appliances", "Smart TV / LED TV", "Samsung", "The Frame QLED 4K", sv(['43" 4K QLED', '55" 4K QLED', '65" 4K QLED'], ["Black", "Teak", "White"])),
    m("appliances", "Smart TV / LED TV", "LG", "C3 OLED 4K", sv(['42" 4K OLED', '48" 4K OLED', '55" 4K OLED', '65" 4K OLED'], ["Silver/Black"])),
    m("appliances", "Smart TV / LED TV", "Xiaomi", "Smart TV X Series 4K", sv(['43" 4K LED', '50" 4K LED', '55" 4K LED'], ["Black"])),
    m("appliances", "Smart TV / LED TV", "TCL", "C645 QLED 4K", sv(['43" 4K QLED', '55" 4K QLED', '65" 4K QLED'], ["Black"])),
    m("appliances", "Smart TV / LED TV", "Vu", "GloLED 4K", sv(['43" 4K LED', '50" 4K LED', '55" 4K LED', '65" 4K LED'], ["Grey"]), undefined, true),
    m("appliances", "Smart TV / LED TV", "Hisense", "U6K Mini-LED / QLED", sv(['55" 4K QLED', '65" 4K QLED'], ["Black"])),

    m("appliances", "Refrigerator / Fridge", "Samsung", "Convertible Inverter Double Door", sv(["236L 3 Star", "301L 3 Star", "324L 3 Star"], ["Elegant Inox", "Silver", "Black Matt"])),
    m("appliances", "Refrigerator / Fridge", "Whirlpool", "Intellifresh Double Door", sv(["265L 2 Star", "308L 3 Star"], ["Steel Onyx", "Alpha Steel"])),
    m("appliances", "Refrigerator / Fridge", "Haier", "Bottom Mounted Refrigerator", sv(["325L 3 Star", "445L 2 Star"], ["Inox Steel", "Dazzle Steel"])),
    m("appliances", "Refrigerator / Fridge", "Godrej", "Eon Frost Free Double Door", sv(["272L 3 Star", "311L 3 Star"], ["Steel Rush", "Fossil Steel"]), undefined, true),

    m("appliances", "Washing Machine", "Samsung", "EcoBubble Front Load", sv(["6.5kg Front Load", "7kg Front Load", "8kg Front Load"], ["Inox", "White"])),
    m("appliances", "Washing Machine", "IFB", "Senator / Diva Front Load", sv(["6kg Front Load", "7kg Front Load", "8kg Front Load"], ["Silver", "White", "Mocha"]), undefined, true),
    m("appliances", "Washing Machine", "Bosch", "Serie 6 Front Load", sv(["7kg Front Load", "8kg Front Load", "9kg Front Load"], ["Silver Inox", "White"])),
    m("appliances", "Washing Machine", "LG", "TurboDrum Top Load", sv(["6.5kg Top Load", "7kg Top Load", "8kg Top Load"], ["Middle Free Silver", "Dark Gray"])),

    m("appliances", "Air Conditioner (AC)", "Voltas", "Split Inverter AC", sv(["1.5 Ton 3 Star", "1.5 Ton 5 Star", "2 Ton 3 Star"], ["White"]), undefined, true),
    m("appliances", "Air Conditioner (AC)", "Blue Star", "Split Inverter AC", sv(["1.5 Ton 3 Star", "1.5 Ton 5 Star"], ["White"]), undefined, true),
    m("appliances", "Air Conditioner (AC)", "LG", "Dual Inverter Split AC", sv(["1 Ton 5 Star", "1.5 Ton 3 Star", "1.5 Ton 5 Star"], ["White"])),
    m("appliances", "Air Conditioner (AC)", "Hitachi", "Xpandable+ Inverter AC", sv(["1.5 Ton 3 Star", "1.5 Ton 5 Star"], ["White"])),
    m("appliances", "Air Conditioner (AC)", "Carrier", "Flexicool Inverter AC", sv(["1.5 Ton 3 Star", "1.5 Ton 5 Star"], ["White"])),

    m("appliances", "Microwave / Kitchen", "IFB", "30L Convection Microwave", sv(["30L Convection"], ["Black"]), undefined, true),
    m("appliances", "Microwave / Kitchen", "LG", "Charcoal Convection Microwave", sv(["28L Convection", "32L Convection"], ["Black"])),
    m("appliances", "Microwave / Kitchen", "Samsung", "28L SlimFry Convection", sv(["28L Convection"], ["Black"])),
    m("appliances", "Microwave / Kitchen", "Panasonic", "27L Convection Microwave", sv(["27L Convection"], ["Black"])),

    m("appliances", "Air / Water Purifier", "Aquaguard", "Aura RO+UV+UF", sv(["7L RO+UV+UF"], ["Black/Copper"]), undefined, true),
    m("appliances", "Air / Water Purifier", "Pureit", "Eco Water Saver RO+UV", sv(["10L RO+UV"], ["Black/White"]), undefined, true),
    m("appliances", "Air / Water Purifier", "Livpure", "Glo Star RO+UV", sv(["7L RO+UV"], ["Black"]), undefined, true),
    m("appliances", "Air / Water Purifier", "Philips", "AC1215/20 Air Purifier", sv(["HEPA 63 m²"], ["White"])),
    m("appliances", "Air / Water Purifier", "Xiaomi", "Smart Air Purifier 4", sv(["HEPA 48 m²", "4 Lite 43 m²"], ["White"])),
    m("appliances", "Air / Water Purifier", "Coway", "Airmega Aim / 150", sv(["HEPA 33 m²", "HEPA 50 m²"], ["White", "Sage Green"])),
  ],
};
