import React, { useState, useEffect, useMemo, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  ChevronLeft,
  ChevronRight,
  ShoppingBag,
  Sparkles,
  ArrowUpRight,
  Check,
  ZoomIn,
  Heart,
  ShieldCheck,
} from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { useWishlist } from '../../context/WishlistContext';
import { formatProductPrice } from '../../utils/priceUtils';
import {
  getProductImages,
  parseProductListField,
  resolveColorSwatch,
  inferProductFit,
  isNonDigitalProduct,
} from '../../utils/productHelpers';
import './QuickViewModal.css';

export default function QuickViewModal({ product, isOpen, onClose }) {
  const navigate = useNavigate();
  const { addToCart } = useCart();
  const { addToWishlist, removeFromWishlist, isInWishlist } = useWishlist();

  const [imgIndex, setImgIndex] = useState(0);
  const [selectedSize, setSelectedSize] = useState('');
  const [selectedColor, setSelectedColor] = useState('');
  const [sizeError, setSizeError] = useState('');
  const [addedFeedback, setAddedFeedback] = useState(false);

  // Interactive 2.2x hover zoom state on desktop
  const [zoomActive, setZoomActive] = useState(false);
  const [zoomOrigin, setZoomOrigin] = useState({ x: 50, y: 50 });
  const stageRef = useRef(null);

  const productId = product?._id || product?.id;
  const images = useMemo(() => getProductImages(product), [product]);
  const sizes = useMemo(() => parseProductListField(product?.sizes), [product]);
  const colors = useMemo(() => parseProductListField(product?.colors), [product]);
  const stock = typeof product?.stock === 'number' ? product.stock : 0;
  const isOutOfStock = stock <= 0 || product?.inStock === false;
  const isWishlisted = productId ? isInWishlist(productId) : false;
  const canTryOn = isNonDigitalProduct(product);

  // Reset modal selections whenever product opens
  useEffect(() => {
    if (isOpen && product) {
      setImgIndex(0);
      setSelectedColor(colors[0] || '');
      setSelectedSize(sizes.length === 1 ? sizes[0] : '');
      setSizeError('');
      setAddedFeedback(false);
      setZoomActive(false);
    }
  }, [isOpen, productId]); // eslint-disable-line react-hooks/exhaustive-deps

  // Escape key & scroll lock
  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose?.();
      if (e.key === 'ArrowRight' && images.length > 1) {
        setImgIndex((prev) => (prev + 1) % images.length);
      }
      if (e.key === 'ArrowLeft' && images.length > 1) {
        setImgIndex((prev) => (prev - 1 + images.length) % images.length);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, images.length, onClose]);

  if (typeof document === 'undefined') return null;

  const handleStageMouseMove = (e) => {
    if (!stageRef.current) return;
    const rect = stageRef.current.getBoundingClientRect();
    const x = Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100));
    const y = Math.max(0, Math.min(100, ((e.clientY - rect.top) / rect.height) * 100));
    setZoomOrigin({ x, y });
  };

  const handleAddToCart = () => {
    if (isOutOfStock) return;
    if (sizes.length > 0 && !selectedSize) {
      setSizeError('Vui lòng chọn kích cỡ trước khi thêm vào giỏ');
      return;
    }
    addToCart({
      ...product,
      id: productId,
      productId,
      image: images[0],
      size: selectedSize || undefined,
      color: selectedColor || undefined,
    });
    setSizeError('');
    setAddedFeedback(true);
    setTimeout(() => setAddedFeedback(false), 1800);
  };

  const handleToggleWishlist = () => {
    const payload = { ...product, id: productId, image: images[0] };
    if (isWishlisted) removeFromWishlist(payload);
    else addToWishlist(payload);
  };

  const handleGoDetail = () => {
    onClose?.();
    if (productId) navigate(`/products/${productId}`);
  };

  const handleGoTryOn = () => {
    onClose?.();
    navigate(productId ? `/fit-lab?product=${productId}` : '/fit-lab');
  };

  return createPortal(
    <AnimatePresence>
      {isOpen && product && (
        <motion.div
          className="qv-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22 }}
          onClick={onClose}
          role="dialog"
          aria-modal="true"
          aria-label={`Xem nhanh ${product.name}`}
        >
          <motion.div
            className="qv-modal"
            initial={{ opacity: 0, y: 24, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 18, scale: 0.97 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              className="qv-close-btn"
              onClick={onClose}
              aria-label="Đóng xem nhanh"
            >
              <X size={20} strokeWidth={1.75} />
            </button>

            {/* Left: High-detail multi-angle gallery with 2.2x hover magnifier */}
            <div className="qv-gallery-col">
              <div
                ref={stageRef}
                className={`qv-stage ${zoomActive ? 'is-zoomed' : ''}`}
                onMouseEnter={() => setZoomActive(true)}
                onMouseLeave={() => setZoomActive(false)}
                onMouseMove={handleStageMouseMove}
              >
                <div className="qv-stage-badges">
                  <span className="qv-badge-brand">{product.brand || 'KD-XX'}</span>
                  {product.featured && <span className="qv-badge-featured">NỔI BẬT</span>}
                </div>

                <img
                  src={images[imgIndex] || images[0]}
                  alt={product.name}
                  className="qv-main-img"
                  referrerPolicy="no-referrer"
                  style={
                    zoomActive
                      ? {
                          transformOrigin: `${zoomOrigin.x}% ${zoomOrigin.y}%`,
                          transform: 'scale(2.2)',
                        }
                      : undefined
                  }
                  onError={(e) => {
                    e.currentTarget.src = '/placeholder.jpg';
                  }}
                />

                <div className="qv-zoom-pill">
                  <ZoomIn size={12} strokeWidth={1.8} />
                  <span>{zoomActive ? 'Đang soi 2.2×' : 'Di chuột để soi chi tiết'}</span>
                </div>

                {images.length > 1 && (
                  <>
                    <button
                      type="button"
                      className="qv-nav-arrow qv-nav-arrow--prev"
                      onClick={(e) => {
                        e.stopPropagation();
                        setImgIndex((prev) => (prev - 1 + images.length) % images.length);
                      }}
                      aria-label="Ảnh trước"
                    >
                      <ChevronLeft size={18} />
                    </button>
                    <button
                      type="button"
                      className="qv-nav-arrow qv-nav-arrow--next"
                      onClick={(e) => {
                        e.stopPropagation();
                        setImgIndex((prev) => (prev + 1) % images.length);
                      }}
                      aria-label="Ảnh tiếp theo"
                    >
                      <ChevronRight size={18} />
                    </button>
                    <span className="qv-counter">
                      {imgIndex + 1} / {images.length}
                    </span>
                  </>
                )}
              </div>

              {images.length > 1 && (
                <div className="qv-thumbs">
                  {images.map((url, idx) => (
                    <button
                      key={`${url}-${idx}`}
                      type="button"
                      className={`qv-thumb-btn ${idx === imgIndex ? 'is-active' : ''}`}
                      onClick={() => setImgIndex(idx)}
                      aria-label={`Góc ảnh ${idx + 1}`}
                    >
                      <img
                        src={url}
                        alt=""
                        referrerPolicy="no-referrer"
                        onError={(e) => {
                          e.currentTarget.src = '/placeholder.jpg';
                        }}
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Right: Editorial specs & quick purchase actions */}
            <div className="qv-info-col">
              <div className="qv-header">
                <span className="qv-eyebrow">
                  {product.brand || 'KD-XX STUDIO'} · {(product.category || 'COLLECTION').toUpperCase()}
                </span>
                <h2 className="qv-title">{product.name}</h2>
                <div className="qv-price-row">
                  <span className="qv-price">{formatProductPrice(product)}</span>
                  <span className={`qv-stock-tag ${isOutOfStock ? 'is-out' : stock <= 5 ? 'is-low' : ''}`}>
                    {isOutOfStock
                      ? 'Hết hàng'
                      : stock <= 5
                        ? `Chỉ còn ${stock}`
                        : `Còn hàng (${stock})`}
                  </span>
                </div>
              </div>

              {product.description && (
                <p className="qv-desc">{product.description}</p>
              )}

              {/* Quick Dossier Pills */}
              <div className="qv-dossier-strip">
                <div className="qv-dossier-item">
                  <span className="qv-dossier-label">FORM DÁNG</span>
                  <span className="qv-dossier-val">{inferProductFit(product)}</span>
                </div>
                <div className="qv-dossier-item">
                  <span className="qv-dossier-label">GÓC ẢNH</span>
                  <span className="qv-dossier-val">{images.length} góc HD</span>
                </div>
              </div>

              {/* Color selector */}
              {colors.length > 0 && (
                <div className="qv-field">
                  <div className="qv-field-head">
                    <span className="qv-field-label">MÀU SẮC</span>
                    <span className="qv-field-selected">{selectedColor}</span>
                  </div>
                  <div className="qv-colors">
                    {colors.map((c) => {
                      const active = selectedColor === c;
                      return (
                        <button
                          key={c}
                          type="button"
                          className={`qv-color-chip ${active ? 'is-active' : ''}`}
                          onClick={() => setSelectedColor(c)}
                        >
                          <span
                            className="qv-color-dot"
                            style={{ background: resolveColorSwatch(c) }}
                          />
                          <span>{c}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Size selector */}
              {sizes.length > 0 && (
                <div className="qv-field">
                  <div className="qv-field-head">
                    <span className="qv-field-label">KÍCH CỠ</span>
                    <span className="qv-field-selected">{selectedSize || 'Chọn size'}</span>
                  </div>
                  <div className="qv-sizes">
                    {sizes.map((s) => (
                      <button
                        key={s}
                        type="button"
                        disabled={isOutOfStock}
                        className={`qv-size-btn ${selectedSize === s ? 'is-active' : ''}`}
                        onClick={() => {
                          setSelectedSize(s);
                          setSizeError('');
                        }}
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                  {sizeError && <p className="qv-error">{sizeError}</p>}
                </div>
              )}

              {/* Primary & Secondary CTAs */}
              <div className="qv-actions">
                <div className="qv-actions-row">
                  <button
                    type="button"
                    className={`qv-btn-primary ${addedFeedback ? 'is-success' : ''}`}
                    disabled={isOutOfStock}
                    onClick={handleAddToCart}
                  >
                    {addedFeedback ? (
                      <>
                        <Check size={17} />
                        <span>ĐÃ THÊM VÀO GIỎ</span>
                      </>
                    ) : isOutOfStock ? (
                      <span>TẠM HẾT HÀNG</span>
                    ) : (
                      <>
                        <ShoppingBag size={16} />
                        <span>THÊM VÀO GIỎ HÀNG</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    className={`qv-btn-wish ${isWishlisted ? 'is-active' : ''}`}
                    onClick={handleToggleWishlist}
                    aria-label="Yêu thích"
                  >
                    <Heart size={18} fill={isWishlisted ? 'currentColor' : 'none'} />
                  </button>
                </div>

                {canTryOn && (
                  <button type="button" className="qv-btn-tryon" onClick={handleGoTryOn}>
                    <Sparkles size={15} />
                    <span>THỬ SẢN PHẨM NÀY BẰNG AI (FIT LAB)</span>
                  </button>
                )}

                <button type="button" className="qv-btn-detail-link" onClick={handleGoDetail}>
                  <span>XEM HỒ SƠ CHI TIẾT & ĐÁNH GIÁ</span>
                  <ArrowUpRight size={15} />
                </button>
              </div>

              <div className="qv-trust-line">
                <ShieldCheck size={14} strokeWidth={1.6} />
                <span>Chính hãng 100% · Kiểm tra hàng & đổi trả trong 14 ngày</span>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}
