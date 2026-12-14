import { LogIn, LogOut, MapPin, Menu, ShieldCheck, ShoppingBag, User, X } from 'lucide-react';
import { useState } from 'react';
import type { ActiveNav, AuthUser, SiteConfig } from '../types/store';
import { sanitizeAssetUrl, sanitizeHexColor } from '../utils/storeLogic';

interface NavbarProps {
  activeNav: ActiveNav;
  cartCount: number;
  siteConfig: SiteConfig;
  authUser: AuthUser | null;
  onNavigate: (nav: ActiveNav) => void;
  onOpenTrackOrder: () => void;
  onOpenAccount: () => void;
  onOpenStoreLocation: () => void;
  onOpenCart: () => void;
  onOpenAuth: () => void;
  onOpenAdminPanel: () => void;
  onLogout: () => void;
}

export function Navbar({
  activeNav,
  cartCount,
  siteConfig,
  authUser,
  onNavigate,
  onOpenTrackOrder,
  onOpenAccount,
  onOpenStoreLocation,
  onOpenCart,
  onOpenAuth,
  onOpenAdminPanel,
  onLogout,
}: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const accent = sanitizeHexColor(siteConfig.primaryColor, '#e85d04');
  const logoImg = sanitizeAssetUrl(siteConfig.logoImageUrl, '');

  const navLinkStyle = (isActive: boolean) =>
    isActive ? { color: accent } : undefined;

  const navLinkClass = (isActive: boolean) =>
    `text-[13px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
      isActive ? '' : 'text-white hover:opacity-80'
    }`;

  const renderBrandLogo = () => (
    <button
      type="button"
      onClick={() => onNavigate('home')}
      aria-label="Storefront home"
      className="flex items-center gap-1.5 cursor-pointer shrink-0"
    >
      {logoImg ? (
        <img
          src={logoImg}
          alt={`${siteConfig.logoPrimary}${siteConfig.logoAccent}`}
          className="h-7 w-auto max-w-[140px] object-contain"
        />
      ) : (
        <span className="text-[15px] font-bold tracking-tight">
          <span className="text-white">{siteConfig.logoPrimary}</span>
          <span style={{ color: accent }}>{siteConfig.logoAccent}</span>
        </span>
      )}
    </button>
  );

  return (
    <header className="sticky top-0 z-40 w-full bg-[#000000] text-white">
      <div className="max-w-[1250px] mx-auto px-4 xl:px-0 h-[49px] flex items-center justify-between gap-4">
        {/* Left Navigation + Brand Logo */}
        <div className="hidden md:flex items-center gap-6">
          {renderBrandLogo()}
          <nav aria-label="Main navigation" className="flex items-center gap-6">
            <button
              type="button"
              onClick={() => onNavigate('home')}
              style={navLinkStyle(activeNav === 'home')}
              className={navLinkClass(activeNav === 'home')}
            >
              Home
            </button>
            <button
              type="button"
              onClick={() => onNavigate('shop')}
              style={navLinkStyle(activeNav === 'shop')}
              className={navLinkClass(activeNav === 'shop')}
            >
              Shop
            </button>
            <button
              type="button"
              onClick={() => onNavigate('eid')}
              style={navLinkStyle(activeNav === 'eid')}
              className={navLinkClass(activeNav === 'eid')}
            >
              Eid Collection
            </button>
            <button
              type="button"
              onClick={() => onNavigate('best-selling')}
              style={navLinkStyle(activeNav === 'best-selling')}
              className={navLinkClass(activeNav === 'best-selling')}
            >
              Best Selling
            </button>
            <button
              type="button"
              onClick={onOpenTrackOrder}
              className={navLinkClass(false)}
            >
              TRACK ORDER
            </button>
            <button
              type="button"
              onClick={onOpenAccount}
              className={navLinkClass(false)}
            >
              MY ACCOUNT
            </button>
          </nav>
        </div>

        {/* Mobile Menu Trigger + Brand */}
        <div className="flex md:hidden items-center gap-2.5 min-w-0">
          <button
            type="button"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            onClick={() => setMobileOpen((prev) => !prev)}
            className="p-1.5 text-white cursor-pointer"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
          {renderBrandLogo()}
        </div>

        {/* Right Action Buttons */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenStoreLocation}
            style={{ backgroundColor: accent }}
            className="hidden sm:flex text-white text-[12px] font-semibold px-3 py-1.5 rounded-[4px] items-center gap-1.5 uppercase tracking-wide cursor-pointer hover:opacity-90 transition-opacity"
          >
            <MapPin className="w-3.5 h-3.5 shrink-0" />
            <span>{siteConfig.storeLocationButtonText}</span>
          </button>

          {!authUser ? (
            <button
              type="button"
              onClick={onOpenAuth}
              className="border border-white/30 hover:border-white text-white text-[12px] font-semibold px-3 py-1.5 rounded-[4px] flex items-center gap-1.5 uppercase tracking-wide cursor-pointer transition-colors"
            >
              <LogIn className="w-3.5 h-3.5 shrink-0" />
              <span>Login</span>
            </button>
          ) : authUser.role === 'admin' ? (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={onOpenAdminPanel}
                className="bg-white text-black hover:bg-gray-100 text-[11.5px] font-bold px-2.5 py-1.5 rounded-[4px] flex items-center gap-1 uppercase cursor-pointer"
              >
                <ShieldCheck className="w-3.5 h-3.5" style={{ color: accent }} />
                <span>Admin Panel</span>
              </button>
              <button
                type="button"
                onClick={onLogout}
                aria-label="Logout"
                className="p-1.5 text-gray-300 hover:text-white cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={onOpenAccount}
                className="border border-white/30 hover:border-white text-white text-[12px] font-semibold px-2.5 py-1.5 rounded-[4px] flex items-center gap-1.5 cursor-pointer max-w-[130px] truncate"
              >
                <User className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{authUser.name}</span>
              </button>
              <button
                type="button"
                onClick={onLogout}
                aria-label="Logout"
                className="p-1.5 text-gray-300 hover:text-white cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={onOpenCart}
            aria-label={`Shopping cart (${cartCount} items)`}
            className="relative p-1.5 text-white hover:opacity-80 cursor-pointer transition-opacity"
          >
            <ShoppingBag className="w-[18px] h-[18px]" />
            {cartCount > 0 && (
              <span
                data-testid="cart-badge"
                style={{ backgroundColor: accent }}
                className="absolute -top-0.5 -right-1 text-white text-[10px] font-bold min-w-[16px] h-[16px] px-1 rounded-full flex items-center justify-center leading-none"
              >
                {cartCount}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="md:hidden bg-[#0b0b0b] border-t border-white/15 px-4 py-3 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={() => {
              onNavigate('home');
              setMobileOpen(false);
            }}
            style={navLinkStyle(activeNav === 'home')}
            className={`text-left py-1 ${navLinkClass(activeNav === 'home')}`}
          >
            Home
          </button>
          <button
            type="button"
            onClick={() => {
              onNavigate('shop');
              setMobileOpen(false);
            }}
            style={navLinkStyle(activeNav === 'shop')}
            className={`text-left py-1 ${navLinkClass(activeNav === 'shop')}`}
          >
            Shop
          </button>
          <button
            type="button"
            onClick={() => {
              onNavigate('eid');
              setMobileOpen(false);
            }}
            style={navLinkStyle(activeNav === 'eid')}
            className={`text-left py-1 ${navLinkClass(activeNav === 'eid')}`}
          >
            Eid Collection
          </button>
          <button
            type="button"
            onClick={() => {
              onNavigate('best-selling');
              setMobileOpen(false);
            }}
            style={navLinkStyle(activeNav === 'best-selling')}
            className={`text-left py-1 ${navLinkClass(activeNav === 'best-selling')}`}
          >
            Best Selling
          </button>
          <button
            type="button"
            onClick={() => {
              onOpenTrackOrder();
              setMobileOpen(false);
            }}
            className={`text-left py-1 ${navLinkClass(false)}`}
          >
            TRACK ORDER
          </button>
          <button
            type="button"
            onClick={() => {
              onOpenAccount();
              setMobileOpen(false);
            }}
            className={`text-left py-1 ${navLinkClass(false)}`}
          >
            MY ACCOUNT
          </button>
          <button
            type="button"
            onClick={() => {
              onOpenStoreLocation();
              setMobileOpen(false);
            }}
            className={`text-left py-1 ${navLinkClass(false)}`}
          >
            {siteConfig.storeLocationButtonText}
          </button>
        </div>
      )}
    </header>
  );
}
