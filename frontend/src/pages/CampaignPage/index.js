import React, { useEffect, useState, useCallback, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Header from '../../components/Header';
import Footer from '../../components/Footer';
import { getAllProducts, getCampaignMedia } from '../../services/api';
import VirtualStoreSection from './VirtualStoreSection';
import CampaignVideoSection from './CampaignVideoSection';
import CampaignCuratedProductsSection from './CampaignCuratedProductsSection';
import EditorialShowcaseSection from './EditorialShowcaseSection';
import './CampaignPage.css';

const CAMPAIGN_MEDIA_CACHE_KEY = 'kdxx_campaign_media_cache_v1';

const readCachedCampaignMedia = () => {
  try {
    const raw = localStorage.getItem(CAMPAIGN_MEDIA_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch {
    return null;
  }
};

const scrollToTargetElement = (el) => {
  if (!el) return;
  const elementPosition = el.getBoundingClientRect().top;
  const offsetPosition = elementPosition + window.pageYOffset - 150;
  window.scrollTo({
    top: offsetPosition,
    behavior: 'smooth',
  });
};

const scrollToProductsSection = () => {
  let attempts = 0;
  const maxAttempts = 60; // Wait up to ~3s for HomePage & ProductGrid to finish loading

  const timer = setInterval(() => {
    attempts += 1;
    const productsSection = document.getElementById('products-section');
    const errorContainer = document.querySelector('#new-arrivals .error-container');

    if (productsSection) {
      clearInterval(timer);
      setTimeout(() => {
        scrollToTargetElement(productsSection);
      }, 60);
    } else if (errorContainer || attempts >= maxAttempts) {
      clearInterval(timer);
      const fallbackSection = document.getElementById('new-arrivals');
      if (fallbackSection) {
        scrollToTargetElement(fallbackSection);
      }
    }
  }, 50);
};

const CampaignPage = ({
  onSearch,
  products = [],
  selectedCategory = 'home',
  onCategoryChange,
  selectedTag = null,
  onSelectTag,
}) => {
  const navigate = useNavigate();
  const [localProducts, setLocalProducts] = useState(products);
  const [campaignMedia, setCampaignMedia] = useState(() => readCachedCampaignMedia());
  const [mediaResolved, setMediaResolved] = useState(() => Boolean(readCachedCampaignMedia()?.hero?.mediaUrl));
  const [heroLoaded, setHeroLoaded] = useState(false);
  const heroImgRef = useRef(null);

  useEffect(() => {
    document.title = 'KD-XX GALLERY STUDIO | Streetwear & Luxury Fashion';
  }, []);

  useEffect(() => {
    let active = true;
    // Fetch campaign media (hero, video & showcase ads)
    getCampaignMedia()
      .then((res) => {
        if (!active) return;
        const data = res?.data?.data || res?.data;
        if (res?.success && data) {
          try {
            localStorage.setItem(CAMPAIGN_MEDIA_CACHE_KEY, JSON.stringify(data));
          } catch {
            // Ignore storage quota errors
          }

          const nextType = data?.hero?.mediaType || 'image';
          const nextUrl = data?.hero?.mediaUrl;

          // Preload new hero image before swapping so there is zero flash or abrupt jump
          if (nextType !== 'video' && nextUrl) {
            const preloadImg = new Image();
            preloadImg.onload = () => {
              if (!active) return;
              setCampaignMedia(data);
              setMediaResolved(true);
            };
            preloadImg.onerror = () => {
              if (!active) return;
              setCampaignMedia(data);
              setMediaResolved(true);
            };
            preloadImg.src = nextUrl;
          } else {
            setCampaignMedia(data);
            setMediaResolved(true);
          }
        } else {
          setMediaResolved(true);
        }
      })
      .catch((err) => {
        console.warn('Failed to load campaign media:', err);
        if (active) setMediaResolved(true);
      });

    return () => {
      active = false;
    };
  }, []);

  const heroMediaType = campaignMedia?.hero?.mediaType || 'image';
  const heroMediaUrl = mediaResolved
    ? (campaignMedia?.hero?.mediaUrl || (heroMediaType === 'video' ? '/campaign-hero.mp4' : '/campaign-hero.jpg'))
    : null;

  useEffect(() => {
    if (heroImgRef.current && heroImgRef.current.complete && heroImgRef.current.naturalWidth > 0) {
      setHeroLoaded(true);
    }
  }, [heroMediaUrl]);

  useEffect(() => {
    if (products && products.length > 0) {
      setLocalProducts(products);
    } else {
      getAllProducts()
        .then((res) => {
          if (res?.success && Array.isArray(res.data)) {
            setLocalProducts(res.data);
          }
        })
        .catch(() => {});
    }
  }, [products]);

  const handleSearch = (query) => {
    if (onSearch) {
      onSearch(query);
    }
  };

  const handleCategoryChange = (category) => {
    if (onCategoryChange) {
      onCategoryChange(category);
    }

    navigate('/home');

    if (category && category !== 'home') {
      scrollToProductsSection();
    } else {
      setTimeout(() => {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }, 50);
    }
  };

  const handleCtaClick = (e) => {
    e.preventDefault();
    if (onCategoryChange) {
      onCategoryChange('all');
    }
    navigate('/home');
    scrollToProductsSection();
  };

  // Handler used by the 3D Virtual Boutique after camera zoom + fade completes
  const handleStoreCategoryNavigate = useCallback(
    (category) => {
      if (onCategoryChange) {
        onCategoryChange(category);
      }
      navigate('/home');
      scrollToProductsSection();
    },
    [navigate, onCategoryChange]
  );

  // Handler used by the 3D Virtual Boutique Mix & Match center table to transition directly to Fit Lab
  const handleNavigateMixAndMatch = useCallback(() => {
    navigate('/fit-lab');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [navigate]);

  return (
    <div className="campaign-page">
      {/* Reuse existing Header */}
      <Header
        onSearch={handleSearch}
        products={localProducts}
        onCategoryChange={handleCategoryChange}
        selectedCategory={selectedCategory}
        selectedTag={selectedTag}
        onSelectTag={onSelectTag}
      />

      {/* ── 1. Campaign Hero (Dynamic Image or Video from Admin) ── */}
      <section className="campaign-hero">
        {heroMediaUrl && (
          heroMediaType === 'video' ? (
            <video
              src={heroMediaUrl}
              autoPlay
              loop
              muted
              playsInline
              onLoadedData={() => setHeroLoaded(true)}
              className={`campaign-hero__image campaign-hero__video${heroLoaded ? ' is-loaded' : ''}`}
            />
          ) : (
            <img
              ref={heroImgRef}
              src={heroMediaUrl}
              alt="KD-XX Gallery — Beyond The Ordinary campaign"
              className={`campaign-hero__image${heroLoaded ? ' is-loaded' : ''}`}
              loading="eager"
              fetchPriority="high"
              onLoad={() => setHeroLoaded(true)}
              onError={(e) => {
                if (!e.currentTarget.src.endsWith('/campaign-hero.jpg')) {
                  e.currentTarget.src = '/campaign-hero.jpg';
                }
                setHeroLoaded(true);
              }}
            />
          )
        )}

        <div className="campaign-hero__overlay" />

        <div className="campaign-hero__content">
          <p className="campaign-hero__eyebrow">
            {campaignMedia?.hero?.eyebrow || 'MADE TRẦN ĐỨC MINH'}
          </p>
          <h1 className="campaign-hero__headline">
            {campaignMedia?.hero?.headline || 'Beyond The Ordinary'}
          </h1>
          <p className="campaign-hero__subtext">
            {campaignMedia?.hero?.subtext || 'A New Expression of Luxury Streetwear.'}
          </p>
          <Link
            to={campaignMedia?.hero?.ctaLink || '/home'}
            className="campaign-hero__cta"
            onClick={handleCtaClick}
          >
            {campaignMedia?.hero?.ctaText || 'Discover New Arrivals'}
          </Link>
        </div>

        {/* Subtle scroll indicator */}
        <div className="campaign-hero__scroll">
          <div className="campaign-hero__scroll-line" />
        </div>
      </section>

      {/* ── 2. Interactive 3D Fashion Boutique Section ── */}
      <VirtualStoreSection 
        products={localProducts}
        onSelectCategory={handleStoreCategoryNavigate}
        onNavigateMixAndMatch={handleNavigateMixAndMatch}
      />

      {/* ── 3. Cinematic Video Section (AMIRI Winter Capsule Inspired) ── */}
      <CampaignVideoSection videoData={campaignMedia?.video} />

      {/* ── 4. Curated 4-Column AMIRI Showcase (Best Sellers & Highlights) ── */}
      <CampaignCuratedProductsSection />

      {/* ── 5. Editorial Showcase: Couple Outfit & Outfit with Homie ── */}
      <EditorialShowcaseSection 
        showcaseLeft={campaignMedia?.showcaseLeft}
        showcaseRight={campaignMedia?.showcaseRight}
      />

      <Footer />
    </div>
  );
};

export default CampaignPage;
