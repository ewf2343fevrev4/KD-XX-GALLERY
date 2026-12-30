import React, { useMemo } from 'react';
import { motion } from 'framer-motion';
import { ArrowUpRight } from 'lucide-react';
import coupleOutfitImg from '../../assets/couple-outfit.jpg';
import homieOutfitImg from '../../assets/homie-outfit.jpg';
import './MobileFlagshipDirectory.css';

const EASE_EDITORIAL = [0.22, 1, 0.36, 1];

function pickHeroImage(products, predicate, fallback) {
  if (!Array.isArray(products) || products.length === 0) return fallback;
  const candidates = products.filter(
    (p) =>
      p &&
      !p.isDigital &&
      p.sku !== 'KDXX-TIP-2K' &&
      (p.images?.[0] || p.image || p.imageUrl) &&
      predicate(p)
  );
  if (candidates.length === 0) return fallback;
  // Prefer featured or higher-priced iconic flagship piece
  const sorted = [...candidates].sort((a, b) => {
    const featDiff = (b.featured ? 1 : 0) - (a.featured ? 1 : 0);
    if (featDiff !== 0) return featDiff;
    return Number(b.price || 0) - Number(a.price || 0);
  });
  const chosen = sorted[0];
  return chosen.images?.[0] || chosen.image || chosen.imageUrl || fallback;
}

function countCategory(products, predicate) {
  if (!Array.isArray(products)) return 0;
  return products.filter((p) => p && !p.isDigital && p.sku !== 'KDXX-TIP-2K' && predicate(p)).length;
}

/**
 * MobileFlagshipDirectory
 * Editorial high-fashion mobile directory (AMIRI / Saint Laurent / SSENSE inspired).
 * Strictly rendered on mobile (<= 768px) in place of the 37MB WebGL 3D boutique,
 * with a refined opt-in link to launch the full 3D showroom on demand.
 */
export default function MobileFlagshipDirectory({
  products = [],
  onSelectCategory,
  onNavigateMixAndMatch,
  onLaunch3D,
}) {
  const salons = useMemo(() => {
    const isMen = (p) => (p.category || '').toLowerCase() === 'men';
    const isWomen = (p) => (p.category || '').toLowerCase() === 'women';
    const isShoes = (p) => {
      const cat = (p.category || '').toLowerCase();
      if (cat === 'shoes' || cat.includes('shoe') || cat.includes('sneaker')) return true;
      return Array.isArray(p.tags) && p.tags.some((t) => /shoe|sneaker|boot/i.test(String(t)));
    };
    const isAccessories = (p) => (p.category || '').toLowerCase() === 'accessories';

    return [
      {
        key: 'men',
        index: '01',
        title: "Men's",
        subtitle: 'Ready-to-Wear',
        count: countCategory(products, isMen),
        image: pickHeroImage(products, isMen, homieOutfitImg),
        onClick: () => onSelectCategory && onSelectCategory('men'),
      },
      {
        key: 'women',
        index: '02',
        title: "Women's",
        subtitle: 'Collection',
        count: countCategory(products, isWomen),
        image: pickHeroImage(products, isWomen, coupleOutfitImg),
        onClick: () => onSelectCategory && onSelectCategory('women'),
      },
      {
        key: 'shoes',
        index: '03',
        title: 'Footwear',
        subtitle: 'Sneakers Archive',
        count: countCategory(products, isShoes),
        image: pickHeroImage(products, isShoes, '/placeholder.jpg'),
        onClick: () => onSelectCategory && onSelectCategory('shoes'),
      },
      {
        key: 'accessories',
        index: '04',
        title: 'Accessories',
        subtitle: 'Leather & Eyewear',
        count: countCategory(products, isAccessories),
        image: pickHeroImage(products, isAccessories, '/placeholder.jpg'),
        onClick: () => onSelectCategory && onSelectCategory('accessories'),
      },
    ];
  }, [products, onSelectCategory]);

  const handleEnterFitLab = () => {
    if (onNavigateMixAndMatch) {
      onNavigateMixAndMatch();
    } else if (onSelectCategory) {
      onSelectCategory('all');
    }
  };

  return (
    <section
      className="kdxx-editorial-directory"
      id="campaign-virtual-store"
      aria-label="KD-XX Flagship Directory"
    >
      {/* ── Architectural Editorial Masthead ── */}
      <motion.header
        className="kdxx-ed-dir__header"
        initial={{ opacity: 0, y: 14 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.4 }}
        transition={{ duration: 0.55, ease: EASE_EDITORIAL }}
      >
        <div className="kdxx-ed-dir__meta-row">
          <span>KD-XX® MAISON</span>
          <span>SALON INDEX — 05</span>
        </div>

        <h2 className="kdxx-ed-dir__heading">
          The Flagship <em>Directory</em>
        </h2>

        <p className="kdxx-ed-dir__lead">
          CURATED READY-TO-WEAR, ARCHIVE FOOTWEAR &amp; VIRTUAL ATELIER
        </p>
      </motion.header>

      {/* ── 2x2 Architectural Lookbook Grid (Zero-Radius Hairline Museum Plates) ── */}
      <div className="kdxx-ed-dir__grid">
        {salons.map((salon, idx) => (
          <motion.button
            key={salon.key}
            type="button"
            className="kdxx-ed-salon"
            onClick={salon.onClick}
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.18 }}
            transition={{ duration: 0.5, delay: idx * 0.06, ease: EASE_EDITORIAL }}
            whileTap={{ scale: 0.985 }}
          >
            <div className="kdxx-ed-salon__top">
              <span className="kdxx-ed-salon__num">{salon.index}</span>
              <ArrowUpRight size={15} strokeWidth={1.35} className="kdxx-ed-salon__arrow" />
            </div>

            <div className="kdxx-ed-salon__media">
              <img
                src={salon.image}
                alt={salon.title}
                className="kdxx-ed-salon__img"
                loading="lazy"
                decoding="async"
                referrerPolicy="no-referrer"
                onError={(e) => {
                  e.currentTarget.src = '/placeholder.jpg';
                }}
              />
            </div>

            <div className="kdxx-ed-salon__plate">
              <span className="kdxx-ed-salon__title">{salon.title}</span>
              <span className="kdxx-ed-salon__sub">
                {salon.subtitle}
                {salon.count > 0 ? ` · ${String(salon.count).padStart(2, '0')}` : ''}
              </span>
            </div>
          </motion.button>
        ))}
      </div>

      {/* ── Salon 05: Full-Bleed Editorial Feature (Fit Lab Atelier) ── */}
      <motion.button
        type="button"
        className="kdxx-ed-atelier"
        onClick={handleEnterFitLab}
        initial={{ opacity: 0, y: 16 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.25 }}
        transition={{ duration: 0.55, ease: EASE_EDITORIAL }}
        whileTap={{ scale: 0.988 }}
      >
        <img
          src={coupleOutfitImg}
          alt="KD-XX Fit Lab Atelier"
          className="kdxx-ed-atelier__bg"
          loading="lazy"
          decoding="async"
        />
        <div className="kdxx-ed-atelier__scrim" />

        <div className="kdxx-ed-atelier__inner">
          <div className="kdxx-ed-atelier__top">
            <span className="kdxx-ed-atelier__eyebrow">05 · PRIVATE ATELIER</span>
            <ArrowUpRight size={17} strokeWidth={1.25} className="kdxx-ed-atelier__arrow" />
          </div>

          <div className="kdxx-ed-atelier__body">
            <h3 className="kdxx-ed-atelier__title">
              Fit Lab <em>Atelier</em>
            </h3>
            <p className="kdxx-ed-atelier__desc">
              2D MIX &amp; MATCH STUDIO · AI VIRTUAL FITTING ROOM
            </p>
            <span className="kdxx-ed-atelier__cta">
              <span>ENTER STUDIO</span>
              <span className="kdxx-ed-atelier__rule" />
            </span>
          </div>
        </div>
      </motion.button>

      {/* ── Understated Architectural 3D Showroom Opt-In Bar ── */}
      {onLaunch3D && (
        <div className="kdxx-ed-3d-bar">
          <button
            type="button"
            className="kdxx-ed-3d-trigger"
            onClick={onLaunch3D}
          >
            <span className="kdxx-ed-3d-trigger__left">
              <span className="kdxx-ed-3d-trigger__label">3D INTERACTIVE SHOWROOM</span>
              <span className="kdxx-ed-3d-trigger__note">Full WebGL · High-Spec Device (37MB)</span>
            </span>
            <span className="kdxx-ed-3d-trigger__right">
              <span>LAUNCH</span>
              <ArrowUpRight size={14} strokeWidth={1.4} />
            </span>
          </button>
        </div>
      )}
    </section>
  );
}
