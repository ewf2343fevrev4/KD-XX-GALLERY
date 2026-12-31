import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Eye, Sparkles, Check } from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { useWishlist } from '../../context/WishlistContext';
import { formatProductPrice, getFixedUnitVND } from '../../utils/priceUtils';
import {
  getProductImages,
  parseProductListField,
  resolveColorSwatch,
  isNonDigitalProduct,
} from '../../utils/productHelpers';
import QuickViewModal from '../QuickViewModal/QuickViewModal';
import './ProductCard.css';

const ProductCard = ({ product, onQuickView }) => {
  const navigate = useNavigate();
  const { addToCart } = useCart();
  const { addToWishlist, removeFromWishlist, isInWishlist } = useWishlist();

  const [activeImgIdx, setActiveImgIdx] = useState(0);
  const [isHovered, setIsHovered] = useState(false);
  const [addedFlash, setAddedFlash] = useState(false);
  const [localQuickViewOpen, setLocalQuickViewOpen] = useState(false);

  const productId = product?._id || product?.id;
  const images = useMemo(() => getProductImages(product), [product]);
  const sizes = useMemo(() => parseProductListField(product?.sizes), [product?.sizes]);
  const colors = useMemo(() => parseProductListField(product?.colors), [product?.colors]);
  const hasMultipleImages = images.length > 1;
  const canTryOn = isNonDigitalProduct(product);

  const stock = typeof product?.stock === 'number' ? product.stock : 0;
  const isOutOfStock = stock <= 0 || product?.inStock === false;
  const isLowStock = !isOutOfStock && stock > 0 && stock <= 5;
  const isWishlisted = productId ? isInWishlist(productId) : false;

  if (!product) return null;

  // When hovering a multi-angle card, automatically reveal angle #2 unless user picked a specific dot
  const displayedIdx =
    activeImgIdx > 0 ? activeImgIdx : isHovered && hasMultipleImages ? 1 : 0;
  const primaryImage = images[0];
  const displayedImage = images[displayedIdx] || primaryImage;

  const handleCardClick = (e) => {
    if (e.target.closest('button')) return;
    if (productId) {
      navigate(`/products/${productId}`);
    }
  };

  const handleAddToCart = (e) => {
    e.stopPropagation();
    if (isOutOfStock) return;
    addToCart({
      ...product,
      id: productId,
      productId: productId,
      image: primaryImage,
    });
    setAddedFlash(true);
    setTimeout(() => setAddedFlash(false), 1400);
  };

  const handleWishlistToggle = (e) => {
    e.stopPropagation();
    const productData = {
      ...product,
      id: productId,
      image: primaryImage,
    };
    if (isWishlisted) removeFromWishlist(productData);
    else addToWishlist(productData);
  };

  const handleQuickViewClick = (e) => {
    e.stopPropagation();
    if (onQuickView) {
      onQuickView(product);
    } else {
      setLocalQuickViewOpen(true);
    }
  };

  const handleTryOnClick = (e) => {
    e.stopPropagation();
    navigate(productId ? `/fit-lab?product=${productId}` : '/fit-lab');
  };

  return (
    <>
      <div
        className={`product-card ${isOutOfStock ? 'is-soldout' : ''}`}
        onClick={handleCardClick}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => {
          setIsHovered(false);
          setActiveImgIdx(0);
        }}
      >
        <div className="product-image">
          <img
            src={displayedImage}
            alt={product.name}
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
            onError={(e) => {
              e.target.src = '/placeholder.jpg';
            }}
          />

          {/* Top-left refined luxury badges */}
          <div className="product-card-badges">
            {product.featured && (
              <span className="pc-badge pc-badge--featured">NỔI BẬT</span>
            )}
            {isOutOfStock ? (
              <span className="pc-badge pc-badge--soldout">HẾT HÀNG</span>
            ) : isLowStock ? (
              <span className="pc-badge pc-badge--low">CÒN {stock}</span>
            ) : null}
          </div>

          {/* Wishlist heart button */}
          <button
            type="button"
            className={`wishlist-btn ${isWishlisted ? 'active' : ''}`}
            onClick={handleWishlistToggle}
            title={isWishlisted ? 'Bỏ khỏi yêu thích' : 'Thêm vào yêu thích'}
            aria-label={isWishlisted ? 'Remove from Wishlist' : 'Add to Wishlist'}
          >
            <svg viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
              <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 
                2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09
                C13.09 3.81 14.76 3 16.5 3 
                19.58 3 22 5.42 22 8.5
                c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
            </svg>
          </button>

          {/* Compact mobile quick-view trigger */}
          <button
            type="button"
            className="pc-mobile-qv-btn"
            onClick={handleQuickViewClick}
            title="Xem nhanh sản phẩm"
            aria-label="Xem nhanh"
          >
            <Eye size={15} strokeWidth={1.8} />
          </button>

          {/* Desktop hover showcase tray: available sizes + Quick View + Try-On */}
          <div className="pc-hover-tray">
            {sizes.length > 0 && (
              <div className="pc-hover-sizes" aria-label="Kích cỡ có sẵn">
                {sizes.slice(0, 6).map((s) => (
                  <span key={s} className="pc-size-pill">
                    {s}
                  </span>
                ))}
                {sizes.length > 6 && (
                  <span className="pc-size-pill pc-size-pill--more">+{sizes.length - 6}</span>
                )}
              </div>
            )}
            <div className="pc-hover-actions">
              <button
                type="button"
                className="pc-tray-btn pc-tray-btn--qv"
                onClick={handleQuickViewClick}
              >
                <Eye size={13} strokeWidth={1.9} />
                <span>Xem nhanh</span>
              </button>
              {canTryOn && (
                <button
                  type="button"
                  className="pc-tray-btn pc-tray-btn--tryon"
                  onClick={handleTryOnClick}
                >
                  <Sparkles size={13} strokeWidth={1.9} />
                  <span>Try-On</span>
                </button>
              )}
            </div>
          </div>

          {/* Multi-angle progress bars (hover or click to switch angle) */}
          {hasMultipleImages && (
            <div className="pc-angle-bars" role="tablist" aria-label="Chuyển góc ảnh">
              {images.slice(0, 5).map((_, idx) => (
                <button
                  key={idx}
                  type="button"
                  className={`pc-angle-bar ${displayedIdx === idx ? 'is-active' : ''}`}
                  onMouseEnter={(e) => {
                    e.stopPropagation();
                    setActiveImgIdx(idx);
                  }}
                  onClick={(e) => {
                    e.stopPropagation();
                    setActiveImgIdx(idx);
                  }}
                  aria-label={`Góc ảnh ${idx + 1}`}
                />
              ))}
            </div>
          )}
        </div>

        <div className="product-info">
          <div className="pc-meta-top">
            <span className="pc-brand-label">{product.brand || 'KD-XX STUDIO'}</span>
            {hasMultipleImages && (
              <span className="pc-angles-count">{images.length} góc ảnh</span>
            )}
          </div>

          <h3 className="product-name">{product.name}</h3>

          <div className="pc-price-swatch-row">
            <p className="product-price">
              {getFixedUnitVND(product) > 0 ? formatProductPrice(product) : `$${product.price}`}
            </p>
            {colors.length > 0 && (
              <div className="pc-swatches" aria-label="Màu sắc có sẵn">
                {colors.slice(0, 4).map((color) => (
                  <span
                    key={color}
                    className="pc-swatch-dot"
                    title={color}
                    style={{ background: resolveColorSwatch(color) }}
                  />
                ))}
                {colors.length > 4 && (
                  <span className="pc-swatch-more">+{colors.length - 4}</span>
                )}
              </div>
            )}
          </div>

          <button
            type="button"
            className={`add-to-cart ${addedFlash ? 'is-added' : ''}`}
            onClick={handleAddToCart}
            disabled={isOutOfStock}
          >
            {addedFlash ? (
              <span className="pc-btn-inline">
                <Check size={14} /> Đã thêm
              </span>
            ) : isOutOfStock ? (
              'Tạm hết hàng'
            ) : (
              'Add to Cart'
            )}
          </button>
        </div>
      </div>

      {!onQuickView && (
        <QuickViewModal
          product={product}
          isOpen={localQuickViewOpen}
          onClose={() => setLocalQuickViewOpen(false)}
        />
      )}
    </>
  );
};

export default ProductCard;
