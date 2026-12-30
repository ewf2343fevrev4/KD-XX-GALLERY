import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Compass, ShoppingBag, Sparkles, Store, Menu } from 'lucide-react';
import { useCart } from '../../context/CartContext';
import useIsMobile from '../../hooks/useIsMobile';
import './MobileBottomNav.css';

/**
 * Sleek native-app-like bottom tab bar rendered ONLY on mobile viewports (<= 768px).
 * Never renders on desktop or /admin routes.
 */
export default function MobileBottomNav({ onCategoryChange }) {
  const isMobile = useIsMobile();
  const location = useLocation();
  const navigate = useNavigate();
  const { getTotalItems, toggleCart, isOpen: isCartOpen } = useCart();

  if (!isMobile) return null;
  if (location.pathname.startsWith('/admin')) return null;

  const totalItems = getTotalItems();
  const isExplore = location.pathname === '/' || location.pathname === '/campaign';
  const isShop = location.pathname === '/home' || location.pathname === '/store' || location.pathname.startsWith('/product');
  const isFitLab = location.pathname.startsWith('/fit-lab');

  const handleGoExplore = () => {
    if (isExplore) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      navigate('/');
      window.scrollTo({ top: 0, behavior: 'instant' });
    }
  };

  const handleGoShop = () => {
    if (onCategoryChange) {
      onCategoryChange('all');
    }
    if (location.pathname === '/home' || location.pathname === '/store') {
      const target = document.getElementById('products-section') || document.getElementById('new-arrivals');
      if (target) {
        const y = target.getBoundingClientRect().top + window.pageYOffset - 84;
        window.scrollTo({ top: Math.max(0, y), behavior: 'smooth' });
      } else {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    } else {
      navigate('/home');
      window.scrollTo({ top: 0, behavior: 'instant' });
    }
  };

  const handleGoFitLab = () => {
    if (isFitLab) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      navigate('/fit-lab');
      window.scrollTo({ top: 0, behavior: 'instant' });
    }
  };

  const handleOpenMenu = () => {
    window.dispatchEvent(new CustomEvent('kdxx:open-mobile-menu'));
  };

  return (
    <nav className="kdxx-mobile-bottom-nav" aria-label="Điều hướng di động">
      <button
        type="button"
        className={`kdxx-mob-tab ${isExplore ? 'is-active' : ''}`}
        onClick={handleGoExplore}
      >
        <Compass size={20} strokeWidth={isExplore ? 2.2 : 1.7} />
        <span>Khám phá</span>
      </button>

      <button
        type="button"
        className={`kdxx-mob-tab ${isShop ? 'is-active' : ''}`}
        onClick={handleGoShop}
      >
        <Store size={20} strokeWidth={isShop ? 2.2 : 1.7} />
        <span>Cửa hàng</span>
      </button>

      <button
        type="button"
        className={`kdxx-mob-tab ${isFitLab ? 'is-active' : ''}`}
        onClick={handleGoFitLab}
      >
        <Sparkles size={20} strokeWidth={isFitLab ? 2.2 : 1.7} />
        <span>Fit Lab</span>
      </button>

      <button
        type="button"
        className={`kdxx-mob-tab ${isCartOpen ? 'is-active' : ''}`}
        onClick={toggleCart}
      >
        <span className="kdxx-mob-tab-icon-wrap">
          <ShoppingBag size={20} strokeWidth={isCartOpen ? 2.2 : 1.7} />
          {totalItems > 0 && (
            <span className="kdxx-mob-tab-badge">
              {totalItems > 99 ? '99+' : totalItems}
            </span>
          )}
        </span>
        <span>Giỏ hàng</span>
      </button>

      <button
        type="button"
        className="kdxx-mob-tab"
        onClick={handleOpenMenu}
      >
        <Menu size={20} strokeWidth={1.8} />
        <span>Danh mục</span>
      </button>
    </nav>
  );
}
