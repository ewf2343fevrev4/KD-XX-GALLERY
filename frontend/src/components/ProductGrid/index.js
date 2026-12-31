import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  SlidersHorizontal,
  LayoutGrid,
  Grid3x3,
  Eye,
  Sparkles,
  ArrowRight,
  Layers,
} from 'lucide-react';
import ProductCard from '../ProductCard';
import QuickViewModal from '../QuickViewModal/QuickViewModal';
import { getAllProducts } from '../../services/api';
import { formatProductPrice, getFixedUnitVND } from '../../utils/priceUtils';
import {
  getProductImages,
  parseProductListField,
  isNonDigitalProduct,
} from '../../utils/productHelpers';
import useIsMobile from '../../hooks/useIsMobile';
import './ProductGrid.css';

const MOBILE_QUICK_CATEGORIES = [
  { key: 'all', label: 'Tất cả' },
  { key: 'men', label: 'Men' },
  { key: 'women', label: 'Women' },
  { key: 'shoes', label: 'Shoes' },
  { key: 'accessories', label: 'Accessories' },
];

const SORT_OPTIONS = [
  { value: 'featured', label: 'Nổi bật nhất' },
  { value: 'newest', label: 'Mới nhất' },
  { value: 'price-asc', label: 'Giá: Thấp → Cao' },
  { value: 'price-desc', label: 'Giá: Cao → Thấp' },
  { value: 'name-asc', label: 'Tên: A → Z' },
];

const getComparablePriceVND = (p) => {
  const fixed = getFixedUnitVND(p);
  if (fixed > 0) return fixed;
  const raw = Number(p?.price) || 0;
  return raw >= 100000 ? raw : raw * 25400;
};

const ProductGrid = ({
  searchQuery,
  selectedCategory = 'home',
  onCategoryChange,
  selectedTag = null,
  onClearTag,
  selectedBrand = null,
  onClearBrand,
  onProductsLoad,
}) => {
  const navigate = useNavigate();
  const isMobile = useIsMobile();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Store toolbar state
  const [sortBy, setSortBy] = useState('featured');
  const [onlyFeatured, setOnlyFeatured] = useState(false);
  const [onlyInStock, setOnlyInStock] = useState(false);
  const [onlyMultiAngle, setOnlyMultiAngle] = useState(false);
  const [gridDensity, setGridDensity] = useState('spacious'); // 'spacious' (3-col large) | 'compact' (4-col wide)
  const [quickViewProduct, setQuickViewProduct] = useState(null);

  // Fetch products từ MongoDB một lần khi component mount
  useEffect(() => {
    let isMounted = true;
    const fetchProducts = async () => {
      try {
        setLoading(true);
        setError(null);

        const response = await getAllProducts();

        if (isMounted) {
          if (response.success && Array.isArray(response.data)) {
            setProducts(response.data);
            if (onProductsLoad) {
              onProductsLoad(response.data);
            }
          } else {
            setProducts([]);
            setError(response.error || 'No products found in database.');
          }
        }
      } catch (error) {
        console.error('Error fetching products:', error);
        if (isMounted) {
          setProducts([]);
          setError('Failed to load products. Please check your connection.');
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    fetchProducts();

    return () => {
      isMounted = false;
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Pick a signature Spotlight Drop item when browsing full catalog
  const spotlightProduct = useMemo(() => {
    if (selectedBrand || selectedTag || searchQuery?.trim()) return null;
    if (selectedCategory && selectedCategory !== 'all' && selectedCategory !== 'home') {
      return null;
    }
    const candidates = products.filter(isNonDigitalProduct);
    if (candidates.length === 0) return null;

    // Prefer featured product with multiple photos, else any featured, else multi-angle
    return (
      candidates.find((p) => p.featured && getProductImages(p).length > 1) ||
      candidates.find((p) => p.featured) ||
      candidates.find((p) => getProductImages(p).length > 1) ||
      candidates[0]
    );
  }, [products, selectedBrand, selectedTag, searchQuery, selectedCategory]);

  // Filter + sort products
  const filteredProducts = useMemo(() => {
    let result = products;

    // 1. Brand filter
    if (selectedBrand) {
      const brandName = (
        typeof selectedBrand === 'string' ? selectedBrand : selectedBrand.name || ''
      )
        .toLowerCase()
        .trim();
      const brandId = (typeof selectedBrand === 'object' ? selectedBrand.id || '' : '')
        .toLowerCase()
        .trim();
      const aliases = (
        typeof selectedBrand === 'object' && Array.isArray(selectedBrand.aliases)
          ? selectedBrand.aliases
          : []
      ).map((a) => a.toLowerCase().trim());

      result = result.filter((product) => {
        const pBrand = (product.brand || '').toLowerCase().trim();
        const pName = (product.name || '').toLowerCase().trim();

        if (pBrand) {
          if (pBrand === brandName) return true;
          if (brandName && (pBrand.includes(brandName) || brandName.includes(pBrand))) return true;
          if (brandId && pBrand.replace(/\s+/g, '-').includes(brandId)) return true;
          for (const alias of aliases) {
            if (pBrand.includes(alias) || alias.includes(pBrand)) return true;
          }
        }

        if (brandName && pName.includes(brandName)) return true;
        for (const alias of aliases) {
          if (pName.includes(alias)) return true;
        }
        return false;
      });
    }

    // 2. Category filter
    let catFiltered = result;
    if (selectedCategory && selectedCategory !== 'all' && selectedCategory !== 'home') {
      const targetCat = selectedCategory.toLowerCase().trim();
      catFiltered = result.filter((product) => {
        const prodCat = (product.category || '').toLowerCase().trim();
        if (prodCat === targetCat) return true;

        if (targetCat === 'shoes') {
          if (
            prodCat === 'shoe' ||
            prodCat.includes('shoe') ||
            prodCat.includes('sneaker') ||
            prodCat.includes('boot')
          ) {
            return true;
          }
          if (
            Array.isArray(product.tags) &&
            product.tags.some((t) => {
              const tagLower = (t || '').toLowerCase().trim();
              return (
                tagLower === 'shoes' ||
                tagLower === 'shoe' ||
                tagLower.includes('shoe') ||
                tagLower.includes('sneaker') ||
                tagLower.includes('boot')
              );
            })
          ) {
            return true;
          }
          if (typeof product.tags === 'string') {
            const tagsLower = product.tags.toLowerCase();
            return (
              tagsLower.includes('shoe') ||
              tagsLower.includes('sneaker') ||
              tagsLower.includes('boot')
            );
          }
        }
        return false;
      });
    }

    // 2.5 Tag filter
    if (selectedTag) {
      const targetTag = selectedTag.toLowerCase().trim();
      const matchTag = (product) => {
        if (
          Array.isArray(product.tags) &&
          product.tags.some((t) => {
            const tLower = (t || '').toLowerCase().trim();
            return (
              tLower === targetTag ||
              tLower.includes(targetTag) ||
              targetTag.includes(tLower)
            );
          })
        ) {
          return true;
        }
        if (
          typeof product.tags === 'string' &&
          product.tags.toLowerCase().includes(targetTag)
        ) {
          return true;
        }
        const pName = (product.name || '').toLowerCase();
        const pDesc = (product.description || '').toLowerCase();
        const pCat = (product.category || '').toLowerCase();
        return (
          pName.includes(targetTag) ||
          pDesc.includes(targetTag) ||
          pCat.includes(targetTag)
        );
      };

      const tagInCat = catFiltered.filter(matchTag);
      if (tagInCat.length > 0) {
        result = tagInCat;
      } else {
        const globalTagMatches = result.filter(matchTag);
        result = globalTagMatches.length > 0 ? globalTagMatches : [];
      }
    } else {
      result = catFiltered;
    }

    // 3. Search query filter
    if (searchQuery?.trim()) {
      const q = searchQuery.toLowerCase().trim();
      result = result.filter(
        (product) =>
          (product.name?.toLowerCase() || '').includes(q) ||
          (product.category?.toLowerCase() || '').includes(q) ||
          (product.description?.toLowerCase() || '').includes(q) ||
          (product.brand?.toLowerCase() || '').includes(q)
      );
    }

    // 4. Quick toolbar toggles
    if (onlyFeatured) {
      result = result.filter((p) => Boolean(p.featured));
    }
    if (onlyInStock) {
      result = result.filter((p) => (typeof p.stock === 'number' ? p.stock > 0 : p.inStock !== false));
    }
    if (onlyMultiAngle) {
      result = result.filter((p) => getProductImages(p).length > 1);
    }

    // 5. Sort
    const sorted = [...result];
    switch (sortBy) {
      case 'price-asc':
        sorted.sort((a, b) => getComparablePriceVND(a) - getComparablePriceVND(b));
        break;
      case 'price-desc':
        sorted.sort((a, b) => getComparablePriceVND(b) - getComparablePriceVND(a));
        break;
      case 'name-asc':
        sorted.sort((a, b) => String(a.name || '').localeCompare(String(b.name || '')));
        break;
      case 'newest':
        sorted.sort(
          (a, b) =>
            new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()
        );
        break;
      case 'featured':
      default:
        sorted.sort((a, b) => {
          const scoreA = (a.featured ? 4 : 0) + (getProductImages(a).length > 1 ? 2 : 0) + (isNonDigitalProduct(a) ? 1 : 0);
          const scoreB = (b.featured ? 4 : 0) + (getProductImages(b).length > 1 ? 2 : 0) + (isNonDigitalProduct(b) ? 1 : 0);
          return scoreB - scoreA;
        });
        break;
    }

    return sorted;
  }, [
    searchQuery,
    selectedCategory,
    selectedTag,
    selectedBrand,
    products,
    sortBy,
    onlyFeatured,
    onlyInStock,
    onlyMultiAngle,
  ]);

  const hasToolbarFilter = onlyFeatured || onlyInStock || onlyMultiAngle;

  if (loading) {
    return (
      <div className="loading-container">
        <div className="loading-spinner">Loading Products...</div>
      </div>
    );
  }

  if (error && error.includes('connection')) {
    return (
      <div className="error-container">
        <p className="error-message">{error}</p>
        <button className="retry-button" onClick={() => window.location.reload()}>
          Retry
        </button>
      </div>
    );
  }

  const spotlightImages = spotlightProduct ? getProductImages(spotlightProduct) : [];
  const spotlightSizes = spotlightProduct ? parseProductListField(spotlightProduct.sizes) : [];

  return (
    <div id="products-section" className="product-container">
      {/* Mobile-Only Quick Category Filter Pills */}
      {isMobile && onCategoryChange && (
        <div className="mobile-category-strip" role="tablist" aria-label="Lọc nhanh danh mục">
          {MOBILE_QUICK_CATEGORIES.map((cat) => {
            const isActive =
              cat.key === 'all'
                ? !selectedCategory || selectedCategory === 'all' || selectedCategory === 'home'
                : selectedCategory === cat.key;
            return (
              <button
                key={cat.key}
                type="button"
                role="tab"
                aria-selected={isActive}
                className={`mobile-category-chip ${isActive ? 'is-active' : ''}`}
                onClick={() => onCategoryChange(cat.key)}
              >
                {cat.label}
              </button>
            );
          })}
        </div>
      )}

      {/* Active Brand Filter Banner OR Dynamic Section Title */}
      {selectedBrand ? (
        <div className="brand-active-filter-banner fade-in">
          <div className="brand-active-filter-badge">
            <span className="brand-active-label">BỘ SƯU TẬP THƯƠNG HIỆU</span>
            <h2 className="section-title brand-active-title">
              {typeof selectedBrand === 'string' ? selectedBrand : selectedBrand.name}
            </h2>
            <div className="brand-active-meta">
              <span className="brand-count-tag">{filteredProducts.length} SẢN PHẨM</span>
              <button
                type="button"
                className="brand-clear-filter-btn"
                onClick={onClearBrand}
                title="Xóa bộ lọc để xem tất cả sản phẩm"
              >
                <span className="clear-icon">✕</span> XÓA LỌC / HIỂN THỊ TẤT CẢ
              </button>
            </div>
          </div>
        </div>
      ) : (
        <>
          {!selectedTag && selectedCategory === 'men' && <h2 className="section-title">MEN</h2>}
          {!selectedTag && selectedCategory === 'women' && <h2 className="section-title">WOMEN</h2>}
          {!selectedTag && selectedCategory === 'accessories' && (
            <h2 className="section-title">ACCESSORIES</h2>
          )}
          {!selectedTag && selectedCategory === 'shoes' && <h2 className="section-title">SHOES</h2>}
          {!selectedTag &&
            (selectedCategory === 'all' || selectedCategory === 'home') &&
            !searchQuery && <h2 className="section-title">NEW ARRIVALS</h2>}
        </>
      )}

      {/* Editorial Featured Drop Spotlight Card */}
      {spotlightProduct && (
        <div className="store-spotlight-wrap fade-in">
          <div className="store-spotlight-card">
            <div
              className="store-spotlight-media"
              onClick={() => navigate(`/products/${spotlightProduct._id || spotlightProduct.id}`)}
            >
              <img
                src={spotlightImages[0]}
                alt={spotlightProduct.name}
                className="store-spotlight-img"
                referrerPolicy="no-referrer"
                onError={(e) => {
                  e.currentTarget.src = '/placeholder.jpg';
                }}
              />
              {spotlightImages.length > 1 && (
                <div className="store-spotlight-subthumbs">
                  {spotlightImages.slice(1, 3).map((imgUrl, idx) => (
                    <img
                      key={idx}
                      src={imgUrl}
                      alt=""
                      className="store-spotlight-subthumb"
                      referrerPolicy="no-referrer"
                    />
                  ))}
                </div>
              )}
              <span className="store-spotlight-tag">SPOTLIGHT DROP</span>
            </div>

            <div className="store-spotlight-body">
              <span className="store-spotlight-eyebrow">
                {spotlightProduct.brand || 'KD-XX STUDIO'} · SIGNATURE PIECE
              </span>
              <h3 className="store-spotlight-title">{spotlightProduct.name}</h3>
              <p className="store-spotlight-price">{formatProductPrice(spotlightProduct)}</p>
              {spotlightProduct.description && (
                <p className="store-spotlight-desc">{spotlightProduct.description}</p>
              )}

              {spotlightSizes.length > 0 && (
                <div className="store-spotlight-sizes">
                  <span className="store-spotlight-sizes-label">SIZE HIỆN CÓ:</span>
                  <div className="store-spotlight-sizes-list">
                    {spotlightSizes.slice(0, 6).map((s) => (
                      <span key={s} className="store-spotlight-size-chip">
                        {s}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <div className="store-spotlight-actions">
                <button
                  type="button"
                  className="store-spotlight-btn store-spotlight-btn--primary"
                  onClick={() =>
                    navigate(`/products/${spotlightProduct._id || spotlightProduct.id}`)
                  }
                >
                  <span>KHÁM PHÁ CHI TIẾT</span>
                  <ArrowRight size={15} />
                </button>
                <button
                  type="button"
                  className="store-spotlight-btn store-spotlight-btn--secondary"
                  onClick={() => setQuickViewProduct(spotlightProduct)}
                >
                  <Eye size={14} />
                  <span>XEM NHANH</span>
                </button>
                <button
                  type="button"
                  className="store-spotlight-btn store-spotlight-btn--ghost"
                  onClick={() =>
                    navigate(`/fit-lab?product=${spotlightProduct._id || spotlightProduct.id}`)
                  }
                >
                  <Sparkles size={14} />
                  <span>THỬ ĐỒ AI</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Search results info */}
      {searchQuery && (
        <div className="search-results-info fade-in">
          <p>
            {filteredProducts.length > 0
              ? `Found ${filteredProducts.length} result(s) for "${searchQuery}"`
              : `No results found for "${searchQuery}"`}
          </p>
        </div>
      )}

      {/* Tag active filter banner */}
      {selectedTag && !selectedBrand && (
        <div className="tag-active-filter-banner fade-in">
          <div className="tag-active-filter-badge">
            <span className="tag-filter-pill-label">BỘ LỌC PHÂN LOẠI</span>
            <h3 className="tag-filter-heading">#{selectedTag}</h3>
            <p className="tag-filter-count">
              Tìm thấy {filteredProducts.length} sản phẩm phù hợp
            </p>
            <button
              onClick={onClearTag}
              className="tag-clear-filter-button"
              type="button"
              title="Xóa bộ lọc tag"
            >
              ✕ XÓA LỌC NHÃN (HIỂN THỊ TẤT CẢ)
            </button>
          </div>
        </div>
      )}

      {/* Editorial Store Toolbar: count, quick filters, sort, grid density */}
      {products.length > 0 && (
        <div className="store-toolbar">
          <div className="store-toolbar-left">
            <span className="store-toolbar-count">
              <strong>{filteredProducts.length}</strong> SẢN PHẨM
            </span>

            <div className="store-toolbar-pills" role="group" aria-label="Bộ lọc nhanh">
              <button
                type="button"
                className={`store-filter-pill ${onlyFeatured ? 'is-active' : ''}`}
                onClick={() => setOnlyFeatured((v) => !v)}
              >
                <Sparkles size={12} />
                <span>Nổi bật</span>
              </button>
              <button
                type="button"
                className={`store-filter-pill ${onlyInStock ? 'is-active' : ''}`}
                onClick={() => setOnlyInStock((v) => !v)}
              >
                <span>Còn hàng</span>
              </button>
              <button
                type="button"
                className={`store-filter-pill ${onlyMultiAngle ? 'is-active' : ''}`}
                onClick={() => setOnlyMultiAngle((v) => !v)}
              >
                <Layers size={12} />
                <span>Nhiều góc ảnh</span>
              </button>
              {hasToolbarFilter && (
                <button
                  type="button"
                  className="store-filter-reset"
                  onClick={() => {
                    setOnlyFeatured(false);
                    setOnlyInStock(false);
                    setOnlyMultiAngle(false);
                  }}
                >
                  Đặt lại
                </button>
              )}
            </div>
          </div>

          <div className="store-toolbar-right">
            <label className="store-sort-wrap">
              <SlidersHorizontal size={13} strokeWidth={1.8} />
              <span className="store-sort-label">Sắp xếp:</span>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="store-sort-select"
                aria-label="Sắp xếp sản phẩm"
              >
                {SORT_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </label>

            {!isMobile && (
              <div className="store-density-toggle" role="group" aria-label="Mật độ lưới">
                <button
                  type="button"
                  className={`store-density-btn ${gridDensity === 'spacious' ? 'is-active' : ''}`}
                  onClick={() => setGridDensity('spacious')}
                  title="Xem ảnh lớn (3 cột)"
                  aria-label="3 cột lớn"
                >
                  <LayoutGrid size={15} />
                </button>
                <button
                  type="button"
                  className={`store-density-btn ${gridDensity === 'compact' ? 'is-active' : ''}`}
                  onClick={() => setGridDensity('compact')}
                  title="Xem nhiều món hơn (4 cột)"
                  aria-label="4 cột rộng"
                >
                  <Grid3x3 size={15} />
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Product grid */}
      {filteredProducts.length > 0 ? (
        <div
          className={`product-grid ${
            !isMobile && gridDensity === 'compact' ? 'product-grid--compact' : ''
          }`}
        >
          {filteredProducts.map((product, index) => (
            <div
              key={product._id || `product-${index}`}
              className="product-item"
              style={{ animationDelay: `${Math.min(index * 0.08, 0.6)}s` }}
            >
              <ProductCard product={product} onQuickView={setQuickViewProduct} />
            </div>
          ))}
        </div>
      ) : hasToolbarFilter ? (
        <div className="no-products fade-in">
          <h3>KHÔNG CÓ SẢN PHẨM KHỚP BỘ LỌC</h3>
          <p>Thử tắt bớt bộ lọc nhanh để xem toàn bộ bộ sưu tập.</p>
          <button
            type="button"
            className="retry-button tag-reset-btn"
            onClick={() => {
              setOnlyFeatured(false);
              setOnlyInStock(false);
              setOnlyMultiAngle(false);
            }}
          >
            ĐẶT LẠI BỘ LỌC
          </button>
        </div>
      ) : selectedTag ? (
        <div className="no-products fade-in tag-empty-state">
          <div className="tag-empty-icon">🏷️</div>
          <h3>CHƯA CÓ SẢN PHẨM VỚI NHÃN NÀY</h3>
          <p>
            Hiện chưa có sản phẩm nào được gắn tag <strong>#{selectedTag}</strong>.
          </p>
          <button
            type="button"
            className="retry-button tag-reset-btn"
            onClick={onClearTag}
          >
            XEM TẤT CẢ SẢN PHẨM
          </button>
        </div>
      ) : selectedBrand ? (
        <div className="no-products fade-in brand-empty-state">
          <div className="brand-empty-icon">✧</div>
          <h3>CHƯA CÓ SẢN PHẨM</h3>
          <p>
            Hiện chưa có sản phẩm nào thuộc thương hiệu{' '}
            <strong>
              {typeof selectedBrand === 'string' ? selectedBrand : selectedBrand.name}
            </strong>
            .
          </p>
          <button
            type="button"
            className="retry-button brand-reset-btn"
            onClick={onClearBrand}
          >
            XEM TẤT CẢ SẢN PHẨM
          </button>
        </div>
      ) : !searchQuery ? (
        <div className="no-products fade-in">
          <h3>No products available yet</h3>
          <p>Products added from admin panel will appear here automatically.</p>
        </div>
      ) : null}

      {/* Shared QuickViewModal for Store Grid & Spotlight */}
      <QuickViewModal
        product={quickViewProduct}
        isOpen={Boolean(quickViewProduct)}
        onClose={() => setQuickViewProduct(null)}
      />
    </div>
  );
};

export default ProductGrid;
