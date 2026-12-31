/**
 * Shared product presentation utilities for KD-XX Gallery showcase surfaces
 * (ProductCard, QuickViewModal, ProductGrid, ProductDetail, CampaignCurated)
 */

export function parseProductListField(field) {
  if (!field) return [];
  if (Array.isArray(field)) return field.map((v) => String(v || '').trim()).filter(Boolean);
  if (typeof field === 'string') {
    try {
      const parsed = JSON.parse(field);
      if (Array.isArray(parsed)) {
        return parsed.map((v) => String(v || '').trim()).filter(Boolean);
      }
    } catch {
      return field
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
    }
    return [field.trim()].filter(Boolean);
  }
  return [];
}

export function getProductImages(product) {
  if (!product) return ['/placeholder.jpg'];
  const list = [];

  if (Array.isArray(product.images)) {
    product.images.forEach((url) => {
      if (url && typeof url === 'string' && url.trim() && !list.includes(url.trim())) {
        list.push(url.trim());
      }
    });
  }

  [product.image, product.imageUrl].forEach((url) => {
    if (url && typeof url === 'string' && url.trim() && !list.includes(url.trim())) {
      list.unshift(url.trim());
    }
  });

  return list.length > 0 ? list : ['/placeholder.jpg'];
}

const LUXURY_COLOR_MAP = {
  black: '#111113',
  đen: '#111113',
  obsidian: '#0b0b0e',
  charcoal: '#2c2c30',
  white: '#f7f6f2',
  trắng: '#f7f6f2',
  ivory: '#f3efe6',
  cream: '#ede6d6',
  kem: '#ede6d6',
  beige: '#d6c7b2',
  sand: '#c9b99b',
  tan: '#b68f64',
  brown: '#5c3d28',
  nâu: '#5c3d28',
  grey: '#8a8a8e',
  gray: '#8a8a8e',
  xám: '#8a8a8e',
  silver: 'linear-gradient(135deg, #e5e7eb, #9ca3af)',
  bạc: 'linear-gradient(135deg, #e5e7eb, #9ca3af)',
  gold: 'linear-gradient(135deg, #e6c675, #a98234)',
  vàng: '#d4af37',
  navy: '#1b263b',
  blue: '#2a4d7a',
  xanh: '#2a4d7a',
  denim: '#46627f',
  olive: '#4f5d42',
  camo: 'linear-gradient(135deg, #4b553b 0%, #2e3424 50%, #726449 100%)',
  green: '#2d5a3c',
  red: '#8f1d24',
  đỏ: '#8f1d24',
  burgundy: '#5a1622',
  wine: '#5a1622',
  pink: '#d49aa8',
  hồng: '#d49aa8',
  purple: '#4b3366',
  tím: '#4b3366',
  orange: '#c65d28',
  yellow: '#d4a63a',
  multi: 'conic-gradient(#111 0deg 90deg, #b8afa2 90deg 180deg, #4f5d42 180deg 270deg, #f5f2eb 270deg 360deg)',
};

export function resolveColorSwatch(colorName = '') {
  const key = String(colorName).toLowerCase().trim();
  if (!key) return '#18181b';
  if (LUXURY_COLOR_MAP[key]) return LUXURY_COLOR_MAP[key];
  for (const [token, swatch] of Object.entries(LUXURY_COLOR_MAP)) {
    if (key.includes(token)) return swatch;
  }
  return '#3f3f46';
}

export function inferProductFit(product) {
  if (!product) return 'Tailored Streetwear Fit';
  const tagsStr = parseProductListField(product.tags).join(' ');
  const combined = `${product.name || ''} ${product.subCategory || ''} ${product.description || ''} ${tagsStr}`.toLowerCase();
  const cat = String(product.category || '').toLowerCase();

  if (product.isDigital) return 'Digital Support Item';
  if (cat === 'shoes' || /sneaker|shoe|boot|runner|loafer|giày/i.test(combined)) {
    return 'True to Size (EU Standard)';
  }
  if (cat === 'accessories' || /belt|bag|cap|hat|chain|sunglass|thắt lưng|túi|mũ/i.test(combined)) {
    return 'Structured Atelier Fit';
  }
  if (/oversized|boxy|relaxed|loose|rộng/i.test(combined)) {
    return 'Relaxed / Oversized Fit';
  }
  if (/skinny|slim|fitted|ôm/i.test(combined)) {
    return 'Slim / Sculpted Silhouette';
  }
  if (/jacket|coat|down|puffer|parka|hoodie|áo khoác/i.test(combined)) {
    return 'Structured Streetwear Fit';
  }
  return 'Regular Luxury Streetwear';
}

export function isNonDigitalProduct(product) {
  if (!product) return false;
  if (product.isDigital) return false;
  if (String(product.sku || '').toUpperCase() === 'KDXX-TIP-2K') return false;
  return true;
}
