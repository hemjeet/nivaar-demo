import type { BulkCatalogImportPayload, BulkCatalogModelInput } from "../src/lib/catalogUtils";

const STD_COLORS = ["Black", "White", "Blue", "Silver", "Gray", "Green"];
const DARK_COLORS = ["Black", "Gray", "Silver"];
const LAP_COLORS = ["Silver", "Space Gray", "Black", "Midnight", "Graphite"];

function pv(
  pairs: Array<[string, string]>,
  colors: string[] = STD_COLORS,
  specs?: Record<string, string>
) {
  return pairs.map(([storage, ram]) => ({
    label: ram ? `${storage} / ${ram} RAM` : storage,
    storage,
    ram: ram ? `${ram} RAM` : "",
    colors,
    ...(specs ? { specs } : {}),
  }));
}

function lv(
  pairs: Array<[string, string]>,
  colors: string[] = LAP_COLORS,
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

const IN_SIM = { simType: "Indian Unit (Dual/eSIM)" };

export const EXPANDED_CORE_CATALOG: BulkCatalogImportPayload = {
  models: [
    // =========================================================================
    // PHONES — SMARTPHONES (2018–2026 India market)
    // =========================================================================
    // Apple iPhones (missing older/SE/16e generations)
    m("phones", "Smartphone", "Apple", "iPhone 16e", pv([["128GB", "8GB"], ["256GB", "8GB"], ["512GB", "8GB"]], ["Black", "White"]), { screenSize: '6.1" OLED', ...IN_SIM }),
    m("phones", "Smartphone", "Apple", "iPhone 16 Plus", pv([["128GB", "8GB"], ["256GB", "8GB"], ["512GB", "8GB"]], ["Black", "White", "Pink", "Teal", "Ultramarine"]), { screenSize: '6.7" Super Retina XDR', ...IN_SIM }),
    m("phones", "Smartphone", "Apple", "iPhone 15 Plus", pv([["128GB", "6GB"], ["256GB", "6GB"], ["512GB", "6GB"]], ["Black", "Blue", "Green", "Yellow", "Pink"]), { screenSize: '6.7" Super Retina XDR', ...IN_SIM }),
    m("phones", "Smartphone", "Apple", "iPhone 14 Plus", pv([["128GB", "6GB"], ["256GB", "6GB"], ["512GB", "6GB"]], ["Midnight", "Starlight", "Blue", "Purple", "Red", "Yellow"]), { screenSize: '6.7" Super Retina XDR', ...IN_SIM }),
    m("phones", "Smartphone", "Apple", "iPhone 14 Pro Max", pv([["128GB", "6GB"], ["256GB", "6GB"], ["512GB", "6GB"], ["1TB", "6GB"]], ["Space Black", "Silver", "Gold", "Deep Purple"]), { screenSize: '6.7" ProMotion OLED', ...IN_SIM }),
    m("phones", "Smartphone", "Apple", "iPhone 13 Pro Max", pv([["128GB", "6GB"], ["256GB", "6GB"], ["512GB", "6GB"], ["1TB", "6GB"]], ["Graphite", "Gold", "Silver", "Sierra Blue", "Alpine Green"]), { screenSize: '6.7" ProMotion OLED', ...IN_SIM }),
    m("phones", "Smartphone", "Apple", "iPhone 13 Pro", pv([["128GB", "6GB"], ["256GB", "6GB"], ["512GB", "6GB"], ["1TB", "6GB"]], ["Graphite", "Gold", "Silver", "Sierra Blue", "Alpine Green"]), { screenSize: '6.1" ProMotion OLED', ...IN_SIM }),
    m("phones", "Smartphone", "Apple", "iPhone 13 mini", pv([["128GB", "4GB"], ["256GB", "4GB"], ["512GB", "4GB"]], ["Midnight", "Starlight", "Blue", "Pink", "Green", "Red"]), { screenSize: '5.4" Super Retina XDR', ...IN_SIM }),
    m("phones", "Smartphone", "Apple", "iPhone 12 Pro Max", pv([["128GB", "6GB"], ["256GB", "6GB"], ["512GB", "6GB"]], ["Graphite", "Silver", "Gold", "Pacific Blue"]), { screenSize: '6.7" OLED', ...IN_SIM }),
    m("phones", "Smartphone", "Apple", "iPhone 12 Pro", pv([["128GB", "6GB"], ["256GB", "6GB"], ["512GB", "6GB"]], ["Graphite", "Silver", "Gold", "Pacific Blue"]), { screenSize: '6.1" OLED', ...IN_SIM }),
    m("phones", "Smartphone", "Apple", "iPhone 12", pv([["64GB", "4GB"], ["128GB", "4GB"], ["256GB", "4GB"]], ["Black", "White", "Red", "Green", "Blue", "Purple"]), { screenSize: '6.1" OLED', ...IN_SIM }),
    m("phones", "Smartphone", "Apple", "iPhone 12 mini", pv([["64GB", "4GB"], ["128GB", "4GB"], ["256GB", "4GB"]], ["Black", "White", "Red", "Green", "Blue", "Purple"]), { screenSize: '5.4" OLED', ...IN_SIM }),
    m("phones", "Smartphone", "Apple", "iPhone 11 Pro Max", pv([["64GB", "4GB"], ["256GB", "4GB"], ["512GB", "4GB"]], ["Space Gray", "Silver", "Gold", "Midnight Green"]), { screenSize: '6.5" OLED', ...IN_SIM }),
    m("phones", "Smartphone", "Apple", "iPhone 11 Pro", pv([["64GB", "4GB"], ["256GB", "4GB"], ["512GB", "4GB"]], ["Space Gray", "Silver", "Gold", "Midnight Green"]), { screenSize: '5.8" OLED', ...IN_SIM }),
    m("phones", "Smartphone", "Apple", "iPhone 11", pv([["64GB", "4GB"], ["128GB", "4GB"], ["256GB", "4GB"]], ["Black", "Green", "Yellow", "Purple", "Red", "White"]), { screenSize: '6.1" Liquid Retina', ...IN_SIM }),
    m("phones", "Smartphone", "Apple", "iPhone SE (3rd Gen)", pv([["64GB", "4GB"], ["128GB", "4GB"], ["256GB", "4GB"]], ["Midnight", "Starlight", "Red"]), { screenSize: '4.7" LCD', ...IN_SIM }),
    m("phones", "Smartphone", "Apple", "iPhone SE (2nd Gen)", pv([["64GB", "3GB"], ["128GB", "3GB"], ["256GB", "3GB"]], ["Black", "White", "Red"]), { screenSize: '4.7" LCD', ...IN_SIM }),
    m("phones", "Smartphone", "Apple", "iPhone XR", pv([["64GB", "3GB"], ["128GB", "3GB"], ["256GB", "3GB"]], ["Black", "White", "Blue", "Yellow", "Coral", "Red"]), { screenSize: '6.1" Liquid Retina', ...IN_SIM }),

    // Samsung Galaxy S / Z / A / M / F / FE
    m("phones", "Smartphone", "Samsung", "Galaxy S25+", pv([["256GB", "12GB"], ["512GB", "12GB"]], ["Navy", "Icyblue", "Mint", "Silver Shadow"]), IN_SIM),
    m("phones", "Smartphone", "Samsung", "Galaxy S25", pv([["128GB", "12GB"], ["256GB", "12GB"], ["512GB", "12GB"]], ["Navy", "Icyblue", "Mint", "Silver Shadow"]), IN_SIM),
    m("phones", "Smartphone", "Samsung", "Galaxy S24+", pv([["256GB", "12GB"], ["512GB", "12GB"]], ["Onyx Black", "Marble Gray", "Cobalt Violet", "Amber Yellow"]), IN_SIM),
    m("phones", "Smartphone", "Samsung", "Galaxy S24 FE", pv([["128GB", "8GB"], ["256GB", "8GB"]], ["Blue", "Graphite", "Mint"]), IN_SIM),
    m("phones", "Smartphone", "Samsung", "Galaxy S23+", pv([["256GB", "8GB"], ["512GB", "8GB"]], ["Phantom Black", "Cream", "Green", "Lavender"]), IN_SIM),
    m("phones", "Smartphone", "Samsung", "Galaxy S23 FE", pv([["128GB", "8GB"], ["256GB", "8GB"]], ["Mint", "Graphite", "Purple"]), IN_SIM),
    m("phones", "Smartphone", "Samsung", "Galaxy S22 Ultra", pv([["256GB", "12GB"], ["512GB", "12GB"]], ["Phantom Black", "Burgundy", "Green", "White"]), IN_SIM),
    m("phones", "Smartphone", "Samsung", "Galaxy S22", pv([["128GB", "8GB"], ["256GB", "8GB"]], ["Phantom Black", "White", "Green", "Pink Gold"]), IN_SIM),
    m("phones", "Smartphone", "Samsung", "Galaxy S21 FE 5G", pv([["128GB", "8GB"], ["256GB", "8GB"]], ["Graphite", "Lavender", "Olive", "Navy"]), IN_SIM),
    m("phones", "Smartphone", "Samsung", "Galaxy S21 Ultra 5G", pv([["256GB", "12GB"], ["512GB", "16GB"]], ["Phantom Black", "Phantom Silver"]), IN_SIM),
    m("phones", "Smartphone", "Samsung", "Galaxy S20 FE 5G", pv([["128GB", "8GB"]], ["Cloud Navy", "Cloud Mint", "Cloud Lavender"]), IN_SIM),
    m("phones", "Smartphone", "Samsung", "Galaxy Z Flip 6", pv([["256GB", "12GB"], ["512GB", "12GB"]], ["Blue", "Mint", "Silver Shadow", "Yellow"]), IN_SIM),
    m("phones", "Smartphone", "Samsung", "Galaxy Z Fold 5", pv([["256GB", "12GB"], ["512GB", "12GB"], ["1TB", "12GB"]], ["Icy Blue", "Phantom Black", "Cream"]), IN_SIM),
    m("phones", "Smartphone", "Samsung", "Galaxy Z Flip 5", pv([["256GB", "8GB"], ["512GB", "8GB"]], ["Mint", "Graphite", "Cream", "Lavender"]), IN_SIM),
    m("phones", "Smartphone", "Samsung", "Galaxy Z Fold 4", pv([["256GB", "12GB"], ["512GB", "12GB"]], ["Graygreen", "Phantom Black", "Beige"]), IN_SIM),
    m("phones", "Smartphone", "Samsung", "Galaxy Z Flip 4", pv([["128GB", "8GB"], ["256GB", "8GB"]], ["Graphite", "Bora Purple", "Pink Gold", "Blue"]), IN_SIM),
    m("phones", "Smartphone", "Samsung", "Galaxy A54 5G", pv([["128GB", "8GB"], ["256GB", "8GB"]], ["Awesome Graphite", "Awesome Lime", "Awesome Violet"]), IN_SIM),
    m("phones", "Smartphone", "Samsung", "Galaxy A35 5G", pv([["128GB", "8GB"], ["256GB", "8GB"]], ["Awesome Iceblue", "Awesome Navy", "Awesome Lilac"]), IN_SIM),
    m("phones", "Smartphone", "Samsung", "Galaxy A34 5G", pv([["128GB", "8GB"], ["256GB", "8GB"]], ["Awesome Graphite", "Awesome Lime", "Awesome Silver"]), IN_SIM),
    m("phones", "Smartphone", "Samsung", "Galaxy A25 5G", pv([["128GB", "8GB"], ["256GB", "8GB"]], ["Blue Black", "Yellow", "Blue"]), IN_SIM),
    m("phones", "Smartphone", "Samsung", "Galaxy A15 5G", pv([["128GB", "6GB"], ["128GB", "8GB"], ["256GB", "8GB"]], ["Blue Black", "Blue", "Light Blue"]), IN_SIM),
    m("phones", "Smartphone", "Samsung", "Galaxy M55 5G", pv([["128GB", "8GB"], ["256GB", "8GB"], ["256GB", "12GB"]], ["Light Green", "Denim Black"]), IN_SIM),
    m("phones", "Smartphone", "Samsung", "Galaxy M35 5G", pv([["128GB", "6GB"], ["128GB", "8GB"], ["256GB", "8GB"]], ["Moonlight Blue", "Daybreak Blue", "Thunder Grey"]), IN_SIM),
    m("phones", "Smartphone", "Samsung", "Galaxy M34 5G", pv([["128GB", "6GB"], ["128GB", "8GB"]], ["Midnight Blue", "Prism Silver", "Waterfall Blue"]), IN_SIM),
    m("phones", "Smartphone", "Samsung", "Galaxy F55 5G", pv([["128GB", "8GB"], ["256GB", "8GB"], ["256GB", "12GB"]], ["Apricot Crush", "Raisin Black"]), IN_SIM),
    m("phones", "Smartphone", "Samsung", "Galaxy F15 5G", pv([["128GB", "4GB"], ["128GB", "6GB"]], ["Ash Black", "Groovy Violet", "Jazzy Green"]), IN_SIM),

    // OnePlus
    m("phones", "Smartphone", "OnePlus", "OnePlus 12R", pv([["128GB", "8GB"], ["256GB", "8GB"], ["256GB", "16GB"]], ["Iron Gray", "Cool Blue", "Sunset Dune"]), IN_SIM),
    m("phones", "Smartphone", "OnePlus", "OnePlus 12", pv([["256GB", "12GB"], ["512GB", "16GB"]], ["Flowy Emerald", "Silky Black"]), IN_SIM),
    m("phones", "Smartphone", "OnePlus", "OnePlus 11", pv([["128GB", "8GB"], ["256GB", "16GB"]], ["Titan Black", "Eternal Green"]), IN_SIM),
    m("phones", "Smartphone", "OnePlus", "OnePlus 11R", pv([["128GB", "8GB"], ["256GB", "16GB"]], ["Galactic Silver", "Sonic Black", "Solar Red"]), IN_SIM),
    m("phones", "Smartphone", "OnePlus", "OnePlus 10 Pro", pv([["128GB", "8GB"], ["256GB", "12GB"]], ["Volcanic Black", "Emerald Forest"]), IN_SIM),
    m("phones", "Smartphone", "OnePlus", "OnePlus 10R", pv([["128GB", "8GB"], ["256GB", "12GB"]], ["Sierra Black", "Forest Green"]), IN_SIM),
    m("phones", "Smartphone", "OnePlus", "OnePlus 9 Pro", pv([["128GB", "8GB"], ["256GB", "12GB"]], ["Morning Mist", "Pine Green", "Stellar Black"]), IN_SIM),
    m("phones", "Smartphone", "OnePlus", "OnePlus 9R", pv([["128GB", "8GB"], ["256GB", "12GB"]], ["Carbon Black", "Lake Blue"]), IN_SIM),
    m("phones", "Smartphone", "OnePlus", "OnePlus 8T", pv([["128GB", "8GB"], ["256GB", "12GB"]], ["Aquamarine Green", "Lunar Silver"]), IN_SIM),
    m("phones", "Smartphone", "OnePlus", "OnePlus Open", pv([["512GB", "16GB"]], ["Emerald Dusk", "Voyager Black"]), IN_SIM),
    m("phones", "Smartphone", "OnePlus", "OnePlus Nord 3 5G", pv([["128GB", "8GB"], ["256GB", "16GB"]], ["Misty Green", "Tempest Gray"]), IN_SIM),
    m("phones", "Smartphone", "OnePlus", "OnePlus Nord CE 4 5G", pv([["128GB", "8GB"], ["256GB", "8GB"]], ["Dark Chrome", "Celadon Marble"]), IN_SIM),
    m("phones", "Smartphone", "OnePlus", "OnePlus Nord CE 4 Lite 5G", pv([["128GB", "8GB"], ["256GB", "8GB"]], ["Super Silver", "Mega Blue", "Ultra Orange"]), IN_SIM),
    m("phones", "Smartphone", "OnePlus", "OnePlus Nord CE 3 Lite 5G", pv([["128GB", "8GB"], ["256GB", "8GB"]], ["Pastel Lime", "Chromatic Gray"]), IN_SIM),

    // Xiaomi / Redmi / POCO
    m("phones", "Smartphone", "Xiaomi", "Xiaomi 14 Civi", pv([["256GB", "8GB"], ["512GB", "12GB"]], ["Cruise Blue", "Matcha Green", "Shadow Black"]), IN_SIM),
    m("phones", "Smartphone", "Xiaomi", "Xiaomi 13 Pro", pv([["256GB", "12GB"]], ["Ceramic Black", "Ceramic White"]), IN_SIM),
    m("phones", "Smartphone", "Xiaomi", "Xiaomi 12 Pro", pv([["256GB", "8GB"], ["256GB", "12GB"]], ["Couture Blue", "Noir Black", "Opera Mauve"]), IN_SIM),
    m("phones", "Smartphone", "Xiaomi", "Xiaomi 11T Pro", pv([["128GB", "8GB"], ["256GB", "8GB"], ["256GB", "12GB"]], ["Meteorite Gray", "Moonlight White", "Celestial Magic"]), IN_SIM),
    m("phones", "Smartphone", "Xiaomi", "Xiaomi 11i HyperCharge", pv([["128GB", "6GB"], ["128GB", "8GB"]], ["Stealth Black", "Camo Green", "Purple Mist"]), IN_SIM),
    m("phones", "Smartphone", "Redmi", "Redmi Note 14 Pro+ 5G", pv([["128GB", "8GB"], ["256GB", "8GB"], ["512GB", "12GB"]], ["Titan Black", "Spectre Blue", "Phantom Purple"]), IN_SIM),
    m("phones", "Smartphone", "Redmi", "Redmi Note 14 Pro 5G", pv([["128GB", "8GB"], ["256GB", "8GB"]], ["Titan Black", "Ivy Green", "Phantom Purple"]), IN_SIM),
    m("phones", "Smartphone", "Redmi", "Redmi Note 14 5G", pv([["128GB", "6GB"], ["128GB", "8GB"], ["256GB", "8GB"]], ["Titan Black", "Mystique White", "Phantom Purple"]), IN_SIM),
    m("phones", "Smartphone", "Redmi", "Redmi Note 13 Pro+ 5G", pv([["256GB", "8GB"], ["256GB", "12GB"], ["512GB", "12GB"]], ["Fusion Black", "Fusion White", "Fusion Purple"]), IN_SIM),
    m("phones", "Smartphone", "Redmi", "Redmi Note 13 5G", pv([["128GB", "6GB"], ["256GB", "8GB"], ["256GB", "12GB"]], ["Graphite Black", "Arctic White", "Prism Gold"]), IN_SIM),
    m("phones", "Smartphone", "Redmi", "Redmi Note 12 Pro 5G", pv([["128GB", "6GB"], ["128GB", "8GB"], ["256GB", "8GB"]], ["Onyx Black", "Stardust Purple", "Glacier Blue"]), IN_SIM),
    m("phones", "Smartphone", "Redmi", "Redmi Note 11 Pro+ 5G", pv([["128GB", "6GB"], ["128GB", "8GB"], ["256GB", "8GB"]], ["Stealth Black", "Mirage Blue", "Phantom White"]), IN_SIM),
    m("phones", "Smartphone", "Redmi", "Redmi Note 10 Pro Max", pv([["128GB", "6GB"], ["128GB", "8GB"]], ["Dark Night", "Glacial Blue", "Vintage Bronze"]), IN_SIM),
    m("phones", "Smartphone", "Redmi", "Redmi 13 5G", pv([["128GB", "6GB"], ["128GB", "8GB"]], ["Black Diamond", "Hawaiian Blue", "Orchid Pink"]), IN_SIM),
    m("phones", "Smartphone", "Redmi", "Redmi 12 5G", pv([["128GB", "4GB"], ["128GB", "6GB"], ["256GB", "8GB"]], ["Jade Black", "Moonstone Silver", "Pastel Blue"]), IN_SIM),
    m("phones", "Smartphone", "POCO", "POCO F6 5G", pv([["256GB", "8GB"], ["256GB", "12GB"], ["512GB", "12GB"]], ["Black", "Titanium"]), IN_SIM),
    m("phones", "Smartphone", "POCO", "POCO F5 5G", pv([["256GB", "8GB"], ["256GB", "12GB"]], ["Carbon Black", "Snowstorm White", "Electric Blue"]), IN_SIM),
    m("phones", "Smartphone", "POCO", "POCO X6 Pro 5G", pv([["256GB", "8GB"], ["512GB", "12GB"]], ["Spectre Black", "Racing Grey", "POCO Yellow"]), IN_SIM),
    m("phones", "Smartphone", "POCO", "POCO X6 5G", pv([["256GB", "8GB"], ["256GB", "12GB"], ["512GB", "12GB"]], ["Mirror Black", "Snowstorm White"]), IN_SIM),
    m("phones", "Smartphone", "POCO", "POCO M6 Pro 5G", pv([["128GB", "4GB"], ["128GB", "6GB"], ["256GB", "8GB"]], ["Power Black", "Forest Green"]), IN_SIM),

    // Google Pixel
    m("phones", "Smartphone", "Google", "Pixel 9", pv([["256GB", "12GB"]], ["Obsidian", "Porcelain", "Wintergreen", "Peony"]), IN_SIM),
    m("phones", "Smartphone", "Google", "Pixel 9 Pro XL", pv([["256GB", "16GB"], ["512GB", "16GB"]], ["Obsidian", "Porcelain", "Hazel"]), IN_SIM),
    m("phones", "Smartphone", "Google", "Pixel 8 Pro", pv([["128GB", "12GB"], ["256GB", "12GB"]], ["Obsidian", "Bay", "Porcelain"]), IN_SIM),
    m("phones", "Smartphone", "Google", "Pixel 8a", pv([["128GB", "8GB"], ["256GB", "8GB"]], ["Obsidian", "Porcelain", "Bay", "Aloe"]), IN_SIM),
    m("phones", "Smartphone", "Google", "Pixel 7 Pro", pv([["128GB", "12GB"]], ["Obsidian", "Snow", "Hazel"]), IN_SIM),
    m("phones", "Smartphone", "Google", "Pixel 7", pv([["128GB", "8GB"]], ["Obsidian", "Snow", "Lemongrass"]), IN_SIM),
    m("phones", "Smartphone", "Google", "Pixel 6a", pv([["128GB", "6GB"]], ["Charcoal", "Chalk"]), IN_SIM),

    // Nothing & CMF
    m("phones", "Smartphone", "Nothing", "Phone (2a) Plus", pv([["256GB", "8GB"], ["256GB", "12GB"]], ["Grey", "Black"]), IN_SIM),
    m("phones", "Smartphone", "Nothing", "Phone (1)", pv([["128GB", "8GB"], ["256GB", "8GB"], ["256GB", "12GB"]], ["Black", "White"]), IN_SIM),

    // realme / vivo / iQOO / OPPO / Motorola
    m("phones", "Smartphone", "realme", "realme GT 6 5G", pv([["256GB", "8GB"], ["256GB", "12GB"], ["512GB", "16GB"]], ["Fluid Silver", "Razor Green"]), IN_SIM),
    m("phones", "Smartphone", "realme", "realme GT 6T 5G", pv([["128GB", "8GB"], ["256GB", "8GB"], ["256GB", "12GB"], ["512GB", "12GB"]], ["Fluid Silver", "Razor Green", "Miracle Purple"]), IN_SIM),
    m("phones", "Smartphone", "realme", "realme 13 Pro+ 5G", pv([["256GB", "8GB"], ["256GB", "12GB"], ["512GB", "12GB"]], ["Monet Gold", "Emerald Green"]), IN_SIM),
    m("phones", "Smartphone", "realme", "realme 12 Pro+ 5G", pv([["128GB", "8GB"], ["256GB", "8GB"], ["256GB", "12GB"]], ["Submarine Blue", "Navigator Beige", "Explorer Red"]), IN_SIM),
    m("phones", "Smartphone", "realme", "realme Narzo 70 Pro 5G", pv([["128GB", "8GB"], ["256GB", "8GB"]], ["Glass Green", "Glass Gold"]), IN_SIM),
    m("phones", "Smartphone", "realme", "realme P1 5G", pv([["128GB", "6GB"], ["128GB", "8GB"], ["256GB", "8GB"]], ["Peacock Green", "Phoenix Red"]), IN_SIM),
    m("phones", "Smartphone", "vivo", "vivo X200 Pro", pv([["512GB", "16GB"]], ["Titanium Grey", "Cosmos Black"]), IN_SIM),
    m("phones", "Smartphone", "vivo", "vivo X200", pv([["256GB", "12GB"], ["512GB", "16GB"]], ["Natural Green", "Cosmos Black"]), IN_SIM),
    m("phones", "Smartphone", "vivo", "vivo X100 Pro", pv([["512GB", "16GB"]], ["Asteroid Black"]), IN_SIM),
    m("phones", "Smartphone", "vivo", "vivo V40 Pro", pv([["256GB", "8GB"], ["512GB", "12GB"]], ["Ganges Blue", "Titanium Grey"]), IN_SIM),
    m("phones", "Smartphone", "vivo", "vivo V40", pv([["128GB", "8GB"], ["256GB", "8GB"], ["512GB", "12GB"]], ["Lotus Purple", "Ganges Blue", "Titanium Grey"]), IN_SIM),
    m("phones", "Smartphone", "vivo", "vivo V30 Pro", pv([["256GB", "8GB"], ["512GB", "12GB"]], ["Andaman Blue", "Classic Black"]), IN_SIM),
    m("phones", "Smartphone", "vivo", "vivo T3 Pro 5G", pv([["128GB", "8GB"], ["256GB", "8GB"]], ["Emerald Green", "Sandstone Orange"]), IN_SIM),
    m("phones", "Smartphone", "vivo", "vivo T3 5G", pv([["128GB", "8GB"], ["256GB", "8GB"]], ["Cosmic Blue", "Crystal Flake"]), IN_SIM),
    m("phones", "Smartphone", "iQOO", "iQOO 13 5G", pv([["256GB", "12GB"], ["512GB", "16GB"]], ["Legend", "Nardo Grey"]), IN_SIM),
    m("phones", "Smartphone", "iQOO", "iQOO 12 5G", pv([["256GB", "12GB"], ["512GB", "16GB"]], ["Alpha", "Legend"]), IN_SIM),
    m("phones", "Smartphone", "iQOO", "iQOO Neo 9 Pro", pv([["128GB", "8GB"], ["256GB", "8GB"], ["256GB", "12GB"]], ["Fiery Red", "Conqueror Black"]), IN_SIM),
    m("phones", "Smartphone", "iQOO", "iQOO Z9s Pro 5G", pv([["128GB", "8GB"], ["256GB", "8GB"], ["256GB", "12GB"]], ["Flamboyant Orange", "Luxe Marble"]), IN_SIM),
    m("phones", "Smartphone", "iQOO", "iQOO Z9 5G", pv([["128GB", "8GB"], ["256GB", "8GB"]], ["Brushed Green", "Graphene Blue"]), IN_SIM),
    m("phones", "Smartphone", "OPPO", "Find X8 Pro", pv([["512GB", "16GB"]], ["Space Black", "Pearl White"]), IN_SIM),
    m("phones", "Smartphone", "OPPO", "Reno 12 Pro 5G", pv([["256GB", "12GB"], ["512GB", "12GB"]], ["Sunset Gold", "Space Brown"]), IN_SIM),
    m("phones", "Smartphone", "OPPO", "Reno 11 Pro 5G", pv([["256GB", "12GB"]], ["Pearl White", "Rock Grey"]), IN_SIM),
    m("phones", "Smartphone", "OPPO", "F27 Pro+ 5G", pv([["128GB", "8GB"], ["256GB", "8GB"]], ["Dusk Pink", "Midnight Navy"]), IN_SIM),
    m("phones", "Smartphone", "Motorola", "Edge 50 Ultra", pv([["512GB", "12GB"]], ["Peach Fuzz", "Forest Grey", "Nordic Wood"]), IN_SIM),
    m("phones", "Smartphone", "Motorola", "Edge 50 Pro", pv([["256GB", "8GB"], ["256GB", "12GB"]], ["Black Beauty", "Luxe Lavender", "Moonlight Pearl"]), IN_SIM),
    m("phones", "Smartphone", "Motorola", "Edge 50 Fusion", pv([["128GB", "8GB"], ["256GB", "12GB"]], ["Marshmallow Blue", "Hot Pink", "Forest Blue"]), IN_SIM),
    m("phones", "Smartphone", "Motorola", "Edge 40 Neo", pv([["128GB", "8GB"], ["256GB", "12GB"]], ["Black Beauty", "Caneel Bay", "Soothing Sea"]), IN_SIM),
    m("phones", "Smartphone", "Motorola", "Moto G85 5G", pv([["128GB", "8GB"], ["256GB", "12GB"]], ["Cobalt Blue", "Olive Green", "Urban Grey"]), IN_SIM),
    m("phones", "Smartphone", "Motorola", "Moto G64 5G", pv([["128GB", "8GB"], ["256GB", "12GB"]], ["Mint Green", "Pearl Blue", "Ice Lilac"]), IN_SIM),
    m("phones", "Smartphone", "Motorola", "Razr 50 Ultra", pv([["512GB", "12GB"]], ["Midnight Blue", "Spring Green", "Peach Fuzz"]), IN_SIM),

    // Indian & Regional brands
    m("phones", "Smartphone", "Lava", "Agni 3 5G", pv([["128GB", "8GB"], ["256GB", "8GB"]], ["Heather Glass", "Pristine Glass"]), IN_SIM, true),
    m("phones", "Smartphone", "Lava", "Blaze Curve 5G", pv([["128GB", "8GB"], ["256GB", "8GB"]], ["Iron Glass", "Viridian Glass"]), IN_SIM, true),
    m("phones", "Smartphone", "Lava", "Storm 5G", pv([["128GB", "8GB"]], ["Gale Green", "Thunder Black"]), IN_SIM, true),
    m("phones", "Smartphone", "Infinix", "GT 20 Pro 5G", pv([["256GB", "8GB"], ["256GB", "12GB"]], ["Mecha Blue", "Mecha Orange", "Mecha Silver"]), IN_SIM),
    m("phones", "Smartphone", "Infinix", "Note 40 Pro 5G", pv([["256GB", "8GB"]], ["Vintage Green", "Titan Gold"]), IN_SIM),
    m("phones", "Smartphone", "TECNO", "Camon 30 Premier 5G", pv([["512GB", "12GB"]], ["Alps Snowy Silver", "Hawaii Lava Black"]), IN_SIM),
    m("phones", "Smartphone", "Honor", "Honor 200 5G", pv([["256GB", "8GB"], ["512GB", "12GB"]], ["Black", "Moonlight White"]), IN_SIM),
    m("phones", "Smartphone", "ASUS", "ROG Phone 8", pv([["256GB", "12GB"]], ["Phantom Black", "Rebel Grey"]), IN_SIM),

    // Tablets / iPads
    m("phones", "Tablet / iPad", "Apple", "iPad Pro 13-inch (M4)", pv([["256GB", "8GB"], ["512GB", "8GB"], ["1TB", "16GB"]], ["Space Black", "Silver"])),
    m("phones", "Tablet / iPad", "Apple", "iPad Air 11-inch (M2)", pv([["128GB", "8GB"], ["256GB", "8GB"], ["512GB", "8GB"]], ["Space Gray", "Starlight", "Blue", "Purple"])),
    m("phones", "Tablet / iPad", "Apple", "iPad Air (5th Gen M1)", pv([["64GB", "8GB"], ["256GB", "8GB"]], ["Space Gray", "Starlight", "Pink", "Purple", "Blue"])),
    m("phones", "Tablet / iPad", "Apple", "iPad mini (6th Gen)", pv([["64GB", "4GB"], ["256GB", "4GB"]], ["Space Gray", "Pink", "Purple", "Starlight"])),
    m("phones", "Tablet / iPad", "Apple", "iPad (9th Gen)", pv([["64GB", "3GB"], ["256GB", "3GB"]], ["Space Gray", "Silver"])),
    m("phones", "Tablet / iPad", "Samsung", "Galaxy Tab S9 Ultra", pv([["256GB", "12GB"], ["512GB", "12GB"]], ["Graphite", "Beige"])),
    m("phones", "Tablet / iPad", "Samsung", "Galaxy Tab S9 FE", pv([["128GB", "6GB"], ["256GB", "8GB"]], ["Gray", "Mint", "Silver", "Lavender"])),
    m("phones", "Tablet / iPad", "Samsung", "Galaxy Tab S8", pv([["128GB", "8GB"], ["256GB", "8GB"]], ["Graphite", "Silver", "Pink Gold"])),
    m("phones", "Tablet / iPad", "Samsung", "Galaxy Tab A9+", pv([["64GB", "4GB"], ["128GB", "8GB"]], ["Graphite", "Silver", "Navy"])),
    m("phones", "Tablet / iPad", "OnePlus", "OnePlus Pad", pv([["128GB", "8GB"], ["256GB", "12GB"]], ["Halo Green"])),
    m("phones", "Tablet / iPad", "Xiaomi", "Xiaomi Pad 7", pv([["128GB", "8GB"], ["256GB", "12GB"]], ["Graphite Grey", "Mirage Purple", "Sage Green"])),
    m("phones", "Tablet / iPad", "Redmi", "Redmi Pad Pro 5G", pv([["128GB", "8GB"], ["256GB", "8GB"]], ["Graphite Grey", "Quick Silver"])),
    m("phones", "Tablet / iPad", "Lenovo", "Tab P12", pv([["128GB", "8GB"], ["256GB", "8GB"]], ["Storm Grey"])),

    // Feature Phones
    m("phones", "Feature Phone", "Jio", "JioBharat B1 4G", sv(["4G Keypad"], ["Black"]), undefined, true),
    m("phones", "Feature Phone", "Jio", "JioPhone Prima 2", sv(["4G Keypad"], ["Luxe Blue"]), undefined, true),
    m("phones", "Feature Phone", "Nokia", "Nokia 2660 Flip 4G", sv(["4G Flip"], ["Black", "Red", "Blue"])),
    m("phones", "Feature Phone", "Nokia", "Nokia 105 Classic", sv(["2G Dual SIM"], ["Black", "Blue", "Charcoal"])),

    // =========================================================================
    // LAPTOPS & MACBOOKS
    // =========================================================================
    m("laptops", "MacBook", "Apple", "MacBook Air 15-inch M3", lv([["256GB SSD", "8GB"], ["256GB SSD", "16GB"], ["512GB SSD", "16GB"]], ["Midnight", "Starlight", "Space Gray", "Silver"])),
    m("laptops", "MacBook", "Apple", "MacBook Air 13-inch M4", lv([["256GB SSD", "16GB"], ["512GB SSD", "16GB"], ["512GB SSD", "24GB"]], ["Sky Blue", "Midnight", "Starlight", "Silver"])),
    m("laptops", "MacBook", "Apple", "MacBook Pro 14-inch M3", lv([["512GB SSD", "8GB"], ["512GB SSD", "16GB"], ["1TB SSD", "16GB"]], ["Space Gray", "Silver"])),
    m("laptops", "MacBook", "Apple", "MacBook Pro 16-inch M3 Pro", lv([["512GB SSD", "18GB"], ["512GB SSD", "36GB"], ["1TB SSD", "36GB"]], ["Space Black", "Silver"])),
    m("laptops", "MacBook", "Apple", "MacBook Pro 14-inch M4 Pro", lv([["512GB SSD", "24GB"], ["1TB SSD", "24GB"]], ["Space Black", "Silver"])),
    m("laptops", "MacBook", "Apple", "MacBook Pro 14-inch M1 Pro", lv([["512GB SSD", "16GB"], ["1TB SSD", "16GB"]], ["Space Gray", "Silver"])),
    m("laptops", "MacBook", "Apple", "MacBook Pro 13-inch M2", lv([["256GB SSD", "8GB"], ["512GB SSD", "8GB"], ["512GB SSD", "16GB"]], ["Space Gray", "Silver"])),

    // Ultrabooks / Productivity Laptops
    m("laptops", "Laptop / Ultrabook", "Dell", "Inspiron 14 5440", lv([["512GB SSD", "8GB"], ["512GB SSD", "16GB"], ["1TB SSD", "16GB"]], ["Ice Blue", "Platinum Silver"])),
    m("laptops", "Laptop / Ultrabook", "Dell", "Inspiron 15 3520", lv([["512GB SSD", "8GB"], ["512GB SSD", "16GB"]], ["Carbon Black", "Platinum Silver"])),
    m("laptops", "Laptop / Ultrabook", "Dell", "Latitude 5420", lv([["256GB SSD", "8GB"], ["512GB SSD", "16GB"]], ["Gray"])),
    m("laptops", "Laptop / Ultrabook", "Dell", "Latitude 7430", lv([["512GB SSD", "16GB"], ["1TB SSD", "16GB"]], ["Gray"])),
    m("laptops", "Laptop / Ultrabook", "Dell", "XPS 15 9530", lv([["512GB SSD", "16GB"], ["1TB SSD", "32GB"]], ["Platinum Silver"])),
    m("laptops", "Laptop / Ultrabook", "HP", "Pavilion Aero 13", lv([["512GB SSD", "16GB"], ["1TB SSD", "16GB"]], ["Natural Silver", "Pale Rose Gold"])),
    m("laptops", "Laptop / Ultrabook", "HP", "Envy x360 14", lv([["512GB SSD", "16GB"], ["1TB SSD", "16GB"]], ["Atmospheric Blue", "Meteor Silver"])),
    m("laptops", "Laptop / Ultrabook", "HP", "Spectre x360 14", lv([["1TB SSD", "16GB"], ["1TB SSD", "32GB"]], ["Nightfall Black", "Slate Blue"])),
    m("laptops", "Laptop / Ultrabook", "HP", "EliteBook 840 G8", lv([["256GB SSD", "8GB"], ["512GB SSD", "16GB"]], ["Silver"])),
    m("laptops", "Laptop / Ultrabook", "Lenovo", "ThinkPad T14 Gen 3", lv([["512GB SSD", "16GB"], ["1TB SSD", "16GB"]], ["Thunder Black"])),
    m("laptops", "Laptop / Ultrabook", "Lenovo", "ThinkPad E14 Gen 5", lv([["512GB SSD", "8GB"], ["512GB SSD", "16GB"]], ["Graphite Black"])),
    m("laptops", "Laptop / Ultrabook", "Lenovo", "IdeaPad Slim 5", lv([["512GB SSD", "16GB"], ["1TB SSD", "16GB"]], ["Cloud Grey", "Abyss Blue"])),
    m("laptops", "Laptop / Ultrabook", "Lenovo", "IdeaPad Slim 3", lv([["512GB SSD", "8GB"], ["512GB SSD", "16GB"]], ["Arctic Grey"])),
    m("laptops", "Laptop / Ultrabook", "Lenovo", "Yoga Slim 7i", lv([["512GB SSD", "16GB"], ["1TB SSD", "16GB"]], ["Luna Grey"])),
    m("laptops", "Laptop / Ultrabook", "ASUS", "Vivobook 15 OLED", lv([["512GB SSD", "8GB"], ["512GB SSD", "16GB"]], ["Indie Black", "Cool Silver"])),
    m("laptops", "Laptop / Ultrabook", "ASUS", "Vivobook S 14 OLED", lv([["512GB SSD", "16GB"], ["1TB SSD", "16GB"]], ["Neutral Black", "Mist Blue"])),
    m("laptops", "Laptop / Ultrabook", "ASUS", "Zenbook 14 OLED", lv([["512GB SSD", "16GB"], ["1TB SSD", "16GB"]], ["Ponder Blue", "Foggy Silver"])),
    m("laptops", "Laptop / Ultrabook", "Acer", "Aspire 5", lv([["512GB SSD", "8GB"], ["512GB SSD", "16GB"]], ["Steel Gray"])),
    m("laptops", "Laptop / Ultrabook", "Acer", "Swift Go 14 OLED", lv([["512GB SSD", "16GB"], ["1TB SSD", "16GB"]], ["Pure Silver"])),
    m("laptops", "Laptop / Ultrabook", "Samsung", "Galaxy Book 4 Pro", lv([["512GB SSD", "16GB"], ["1TB SSD", "16GB"]], ["Moonstone Gray", "Platinum Silver"])),
    m("laptops", "Laptop / Ultrabook", "Samsung", "Galaxy Book 3 360", lv([["512GB SSD", "16GB"]], ["Graphite"])),
    m("laptops", "Laptop / Ultrabook", "Microsoft", "Surface Laptop 5", lv([["256GB SSD", "8GB"], ["512GB SSD", "16GB"]], ["Platinum", "Matte Black"])),
    m("laptops", "Laptop / Ultrabook", "Microsoft", "Surface Pro 9", lv([["256GB SSD", "8GB"], ["256GB SSD", "16GB"], ["512GB SSD", "16GB"]], ["Platinum", "Graphite", "Sapphire"])),
    m("laptops", "Laptop / Ultrabook", "LG", "LG Gram 16", lv([["512GB SSD", "16GB"], ["1TB SSD", "16GB"]], ["Obsidian Black"])),
    m("laptops", "Laptop / Ultrabook", "MSI", "Modern 14", lv([["512GB SSD", "8GB"], ["512GB SSD", "16GB"]], ["Classic Black", "Urban Silver"])),

    // Gaming Laptops
    m("laptops", "Gaming Laptop", "ASUS", "ROG Strix G16", lv([["1TB SSD", "16GB"], ["1TB SSD", "32GB"]], ["Eclipse Gray", "Volt Green"])),
    m("laptops", "Gaming Laptop", "ASUS", "TUF Gaming A15", lv([["512GB SSD", "16GB"], ["1TB SSD", "16GB"]], ["Graphite Black", "Mecha Gray"])),
    m("laptops", "Gaming Laptop", "ASUS", "TUF Gaming F15", lv([["512GB SSD", "8GB"], ["512GB SSD", "16GB"], ["1TB SSD", "16GB"]], ["Graphite Black", "Mecha Gray"])),
    m("laptops", "Gaming Laptop", "Lenovo", "LOQ 15", lv([["512GB SSD", "12GB"], ["512GB SSD", "16GB"], ["512GB SSD", "24GB"]], ["Luna Grey"])),
    m("laptops", "Gaming Laptop", "Lenovo", "Legion Pro 5", lv([["1TB SSD", "16GB"], ["1TB SSD", "32GB"]], ["Onyx Grey"])),
    m("laptops", "Gaming Laptop", "HP", "Omen 16", lv([["512GB SSD", "16GB"], ["1TB SSD", "16GB"]], ["Shadow Black"])),
    m("laptops", "Gaming Laptop", "HP", "Victus 15", lv([["512GB SSD", "8GB"], ["512GB SSD", "16GB"]], ["Mica Silver", "Performance Blue"])),
    m("laptops", "Gaming Laptop", "Acer", "Predator Helios Neo 16", lv([["512GB SSD", "16GB"], ["1TB SSD", "16GB"]], ["Abyssal Black"])),
    m("laptops", "Gaming Laptop", "Acer", "Nitro V 15", lv([["512GB SSD", "8GB"], ["512GB SSD", "16GB"]], ["Obsidian Black"])),
    m("laptops", "Gaming Laptop", "Dell", "Dell G15 5530", lv([["512GB SSD", "16GB"], ["1TB SSD", "16GB"]], ["Dark Shadow Gray"])),
    m("laptops", "Gaming Laptop", "MSI", "Cyborg 15", lv([["512GB SSD", "16GB"]], ["Translucent Black"])),
    m("laptops", "Gaming Laptop", "MSI", "Katana 15", lv([["512GB SSD", "16GB"], ["1TB SSD", "16GB"]], ["Black"])),

    // Chromebooks
    m("laptops", "Chromebook", "HP", "Chromebook x360 14a", lv([["64GB eMMC", "4GB"], ["128GB", "4GB"]], ["Ceramic White", "Mineral Silver"])),
    m("laptops", "Chromebook", "ASUS", "Chromebook CX1400", lv([["64GB eMMC", "4GB"], ["128GB", "8GB"]], ["Transparent Silver"])),
    m("laptops", "Chromebook", "Lenovo", "IdeaPad Duet 3 Chromebook", lv([["128GB eMMC", "4GB"], ["128GB eMMC", "8GB"]], ["Storm Grey"])),

    // =========================================================================
    // PC PARTS & MONITORS
    // =========================================================================
    // GPUs
    m("pc", "Graphics Card (GPU)", "NVIDIA", "GeForce RTX 4090", sv(["24GB GDDR6X"], ["Black", "White"])),
    m("pc", "Graphics Card (GPU)", "NVIDIA", "GeForce RTX 4080 Super", sv(["16GB GDDR6X"], ["Black", "White"])),
    m("pc", "Graphics Card (GPU)", "NVIDIA", "GeForce RTX 4070 Ti Super", sv(["16GB GDDR6X"], ["Black", "White"])),
    m("pc", "Graphics Card (GPU)", "NVIDIA", "GeForce RTX 4060 Ti", sv(["8GB GDDR6", "16GB GDDR6"], ["Black", "White"])),
    m("pc", "Graphics Card (GPU)", "NVIDIA", "GeForce RTX 3080", sv(["10GB GDDR6X", "12GB GDDR6X"], ["Black"])),
    m("pc", "Graphics Card (GPU)", "NVIDIA", "GeForce RTX 3070", sv(["8GB GDDR6"], ["Black", "White"])),
    m("pc", "Graphics Card (GPU)", "NVIDIA", "GeForce RTX 3060 Ti", sv(["8GB GDDR6"], ["Black"])),
    m("pc", "Graphics Card (GPU)", "NVIDIA", "GeForce RTX 3060", sv(["12GB GDDR6"], ["Black", "White"])),
    m("pc", "Graphics Card (GPU)", "NVIDIA", "GeForce GTX 1660 Super", sv(["6GB GDDR6"], ["Black"])),
    m("pc", "Graphics Card (GPU)", "NVIDIA", "GeForce GTX 1650", sv(["4GB GDDR6"], ["Black"])),
    m("pc", "Graphics Card (GPU)", "AMD", "Radeon RX 7900 XTX", sv(["24GB GDDR6"], ["Black"])),
    m("pc", "Graphics Card (GPU)", "AMD", "Radeon RX 7800 XT", sv(["16GB GDDR6"], ["Black", "White"])),
    m("pc", "Graphics Card (GPU)", "AMD", "Radeon RX 7700 XT", sv(["12GB GDDR6"], ["Black"])),
    m("pc", "Graphics Card (GPU)", "AMD", "Radeon RX 6700 XT", sv(["12GB GDDR6"], ["Black"])),
    m("pc", "Graphics Card (GPU)", "AMD", "Radeon RX 6600", sv(["8GB GDDR6"], ["Black"])),
    m("pc", "Graphics Card (GPU)", "Intel", "Arc A750", sv(["8GB GDDR6"], ["Black"])),

    // Monitors
    m("pc", "Monitor", "LG", "UltraGear 27GN800", sv(['27" QHD 144Hz IPS'], ["Black"])),
    m("pc", "Monitor", "LG", "UltraWide 29WQ600", sv(['29" WFHD 100Hz IPS'], ["White", "Black"])),
    m("pc", "Monitor", "Dell", "UltraSharp U2723QE", sv(['27" 4K IPS Black'], ["Platinum Silver"])),
    m("pc", "Monitor", "Dell", "S2722DC", sv(['27" QHD USB-C IPS'], ["Platinum Silver"])),
    m("pc", "Monitor", "Samsung", "Odyssey G5", sv(['27" QHD 165Hz Curved', '32" QHD 165Hz Curved'], ["Black"])),
    m("pc", "Monitor", "Samsung", "Smart Monitor M7", sv(['32" 4K VA', '43" 4K VA'], ["Black", "White"])),
    m("pc", "Monitor", "BenQ", "PD2705U", sv(['27" 4K IPS USB-C'], ["Dark Gray"])),
    m("pc", "Monitor", "BenQ", "Mobiuz EX2510S", sv(['24.5" FHD 165Hz IPS'], ["Dark Gray"])),
    m("pc", "Monitor", "BenQ", "Zowie XL2546K", sv(['24.5" FHD 240Hz TN'], ["Dark Gray"])),
    m("pc", "Monitor", "Gigabyte", "M27Q", sv(['27" QHD 170Hz IPS'], ["Black"])),
    m("pc", "Monitor", "Acer", "Nitro VG271U", sv(['27" QHD 180Hz IPS'], ["Black"])),
    m("pc", "Monitor", "ASUS", "ProArt PA278QV", sv(['27" QHD 75Hz IPS'], ["Black"])),

    // CPUs
    m("pc", "Processor (CPU)", "AMD", "Ryzen 7 7800X3D", sv(["8-Core AM5"], [])),
    m("pc", "Processor (CPU)", "AMD", "Ryzen 5 7600X", sv(["6-Core AM5"], [])),
    m("pc", "Processor (CPU)", "AMD", "Ryzen 5 7600", sv(["6-Core AM5"], [])),
    m("pc", "Processor (CPU)", "AMD", "Ryzen 7 5800X3D", sv(["8-Core AM4"], [])),
    m("pc", "Processor (CPU)", "AMD", "Ryzen 7 5700X", sv(["8-Core AM4"], [])),
    m("pc", "Processor (CPU)", "AMD", "Ryzen 5 5600X", sv(["6-Core AM4"], [])),
    m("pc", "Processor (CPU)", "AMD", "Ryzen 5 3600", sv(["6-Core AM4"], [])),
    m("pc", "Processor (CPU)", "Intel", "Core i9-14900K", sv(["24-Core LGA1700"], [])),
    m("pc", "Processor (CPU)", "Intel", "Core i7-14700K", sv(["20-Core LGA1700"], [])),
    m("pc", "Processor (CPU)", "Intel", "Core i5-14600K", sv(["14-Core LGA1700"], [])),
    m("pc", "Processor (CPU)", "Intel", "Core i5-13400F", sv(["10-Core LGA1700"], [])),
    m("pc", "Processor (CPU)", "Intel", "Core i5-12400F", sv(["6-Core LGA1700"], [])),

    // Motherboards / RAM
    m("pc", "Motherboard / RAM", "ASUS", "TUF Gaming B650-Plus WiFi", sv(["ATX AM5 DDR5"], ["Black"])),
    m("pc", "Motherboard / RAM", "MSI", "MAG B650 Tomahawk WiFi", sv(["ATX AM5 DDR5"], ["Black"])),
    m("pc", "Motherboard / RAM", "MSI", "B550M Pro-VDH WiFi", sv(["mATX AM4 DDR4"], ["Black"])),
    m("pc", "Motherboard / RAM", "Gigabyte", "B650M Gaming X AX", sv(["mATX AM5 DDR5"], ["Black"])),
    m("pc", "Motherboard / RAM", "Corsair", "Vengeance LPX DDR4", sv(["8GB 3200MHz", "16GB (2x8GB) 3200MHz", "32GB (2x16GB) 3200MHz"], ["Black", "White"])),
    m("pc", "Motherboard / RAM", "Corsair", "Vengeance DDR5", sv(["16GB 5600MHz", "32GB (2x16GB) 6000MHz"], ["Black", "Gray"])),
    m("pc", "Motherboard / RAM", "G.Skill", "Ripjaws S5 DDR5", sv(["32GB (2x16GB) 6000MHz"], ["Matte Black", "Matte White"])),

    // SSD / PSU / Peripheral
    m("pc", "SSD / PSU / Peripheral", "Samsung", "990 Pro NVMe SSD", sv(["1TB PCIe 4.0", "2TB PCIe 4.0"], ["Black"])),
    m("pc", "SSD / PSU / Peripheral", "Samsung", "980 Pro NVMe SSD", sv(["500GB PCIe 4.0", "1TB PCIe 4.0", "2TB PCIe 4.0"], ["Black"])),
    m("pc", "SSD / PSU / Peripheral", "Western Digital", "WD Black SN850X", sv(["1TB PCIe 4.0", "2TB PCIe 4.0"], ["Black"])),
    m("pc", "SSD / PSU / Peripheral", "Crucial", "P3 Plus NVMe SSD", sv(["500GB PCIe 4.0", "1TB PCIe 4.0", "2TB PCIe 4.0"], ["Black"])),
    m("pc", "SSD / PSU / Peripheral", "Corsair", "RM750e / RM850e PSU", sv(["750W 80+ Gold", "850W 80+ Gold"], ["Black"])),
    m("pc", "SSD / PSU / Peripheral", "Cooler Master", "MWE Bronze V2 PSU", sv(["550W 80+ Bronze", "650W 80+ Bronze"], ["Black"])),
    m("pc", "SSD / PSU / Peripheral", "DeepCool", "AK400 Air Cooler", sv(["Single Tower 120mm"], DARK_COLORS)),
  ],
};
