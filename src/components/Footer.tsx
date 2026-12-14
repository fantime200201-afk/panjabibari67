import type { InfoModalTopic, SiteConfig } from '../types/store';
import {
  sanitizeAssetUrl,
  sanitizeExternalUrl,
  sanitizeHexColor,
} from '../utils/storeLogic';

interface FooterProps {
  siteConfig: SiteConfig;
  onNavigateShop: () => void;
  onNavigateEid: () => void;
  onOpenTrackOrder: () => void;
  onOpenInfo: (topic: InfoModalTopic) => void;
}

export function Footer({
  siteConfig,
  onNavigateShop,
  onNavigateEid,
  onOpenTrackOrder,
  onOpenInfo,
}: FooterProps) {
  const accent = sanitizeHexColor(siteConfig.primaryColor, '#e85d04');
  const logoImg = sanitizeAssetUrl(siteConfig.logoImageUrl, '');

  return (
    <footer className="w-full bg-[#000000] text-white">
      <div className="max-w-[1250px] mx-auto px-4 xl:px-0 py-14 grid grid-cols-1 md:grid-cols-12 gap-8">
        {/* Brand Column */}
        <div className="md:col-span-5">
          <div className="mb-3">
            {logoImg ? (
              <img
                src={logoImg}
                alt={`${siteConfig.logoPrimary}${siteConfig.logoAccent}`}
                className="h-8 w-auto max-w-[180px] object-contain"
              />
            ) : (
              <div className="text-[15px] font-bold inline-block">
                <span className="text-white">{siteConfig.logoPrimary}</span>
                <span className="text-[#ef4444]">{siteConfig.logoAccent}</span>
              </div>
            )}
          </div>
          <p className="text-[#d1d5db] text-[12px] leading-[1.6] max-w-[360px] mb-5">
            {siteConfig.footerTagline}
          </p>
          <div className="flex items-center gap-2.5">
            <a
              href={sanitizeExternalUrl(siteConfig.facebookUrl)}
              target="_blank"
              rel="noreferrer"
              aria-label="Facebook"
              className="w-8 h-8 rounded-full border border-white/25 bg-[#0f0f0f] flex items-center justify-center text-white hover:opacity-80 transition-opacity"
            >
              <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 fill-current" aria-hidden="true">
                <path d="M13.5 22v-8h2.7l.4-3h-3.1V9.1c0-.9.3-1.5 1.6-1.5h1.6V4.9c-.3 0-1.3-.1-2.4-.1-2.4 0-4 1.4-4 4.1V11H7.6v3h2.7v8h3.2z" />
              </svg>
            </a>
            <a
              href={sanitizeExternalUrl(siteConfig.instagramUrl)}
              target="_blank"
              rel="noreferrer"
              aria-label="Instagram"
              className="w-8 h-8 rounded-full border border-white/25 bg-[#0f0f0f] flex items-center justify-center text-white hover:opacity-80 transition-opacity"
            >
              <svg
                viewBox="0 0 24 24"
                className="w-3.5 h-3.5 stroke-current fill-none"
                strokeWidth="2"
                aria-hidden="true"
              >
                <rect x="3" y="3" width="18" height="18" rx="5" />
                <circle cx="12" cy="12" r="4" />
                <circle cx="17.5" cy="6.5" r="0.8" fill="currentColor" />
              </svg>
            </a>
          </div>
        </div>

        {/* ABOUT */}
        <div className="md:col-span-2">
          <h3 className="text-white text-[15px] font-bold uppercase tracking-wide mb-3">
            ABOUT
          </h3>
          <ul className="space-y-2 text-[12px] text-[#e5e7eb]">
            <li>
              <button
                type="button"
                onClick={() => onOpenInfo('about')}
                style={{ '--hover-accent': accent } as React.CSSProperties}
                className="hover:text-[#e85d04] cursor-pointer transition-colors"
              >
                About Us
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => onOpenInfo('privacy')}
                className="hover:text-[#e85d04] cursor-pointer transition-colors"
              >
                Privacy Policy
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => onOpenInfo('refund')}
                className="hover:text-[#e85d04] cursor-pointer transition-colors"
              >
                Refund Policy
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => onOpenInfo('contact')}
                className="hover:text-[#e85d04] cursor-pointer transition-colors"
              >
                Contact Us
              </button>
            </li>
          </ul>
        </div>

        {/* SUPPORT */}
        <div className="md:col-span-2">
          <h3 className="text-white text-[15px] font-bold uppercase tracking-wide mb-3">
            SUPPORT
          </h3>
          <ul className="space-y-2 text-[12px] text-[#e5e7eb]">
            <li>
              <button
                type="button"
                onClick={() => onOpenInfo('contact')}
                className="hover:text-[#e85d04] cursor-pointer transition-colors"
              >
                Contact Us
              </button>
            </li>
            <li>
              <a
                href={sanitizeExternalUrl(siteConfig.whatsappUrl)}
                target="_blank"
                rel="noreferrer"
                className="hover:text-[#e85d04] transition-colors"
              >
                WhatsApp
              </a>
            </li>
            <li>
              <a
                href={sanitizeExternalUrl(siteConfig.facebookUrl)}
                target="_blank"
                rel="noreferrer"
                className="hover:text-[#e85d04] transition-colors"
              >
                Facebook
              </a>
            </li>
            <li>
              <a
                href={sanitizeExternalUrl(siteConfig.youtubeUrl)}
                target="_blank"
                rel="noreferrer"
                className="hover:text-[#e85d04] transition-colors"
              >
                YouTube
              </a>
            </li>
          </ul>
        </div>

        {/* Navigation */}
        <div className="md:col-span-3">
          <h3 className="text-white text-[15px] font-bold mb-3">Navigation</h3>
          <ul className="space-y-2 text-[12px] text-[#e5e7eb]">
            <li>
              <button
                type="button"
                onClick={onNavigateShop}
                className="hover:text-[#e85d04] cursor-pointer transition-colors"
              >
                Shop
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={onOpenTrackOrder}
                className="hover:text-[#e85d04] cursor-pointer transition-colors"
              >
                Track Order
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={onNavigateShop}
                className="hover:text-[#e85d04] cursor-pointer transition-colors"
              >
                Deals &amp; Offers
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={onNavigateEid}
                className="hover:text-[#e85d04] cursor-pointer transition-colors"
              >
                New Arrivals
              </button>
            </li>
          </ul>
        </div>
      </div>

      {/* Bottom Copyright Bar */}
      <div className="border-t border-dashed border-white/40">
        <div className="max-w-[1250px] mx-auto px-4 xl:px-0 py-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-[11.5px] text-[#e5e7eb]">
          <span>{siteConfig.copyrightText}</span>
          <span>{siteConfig.designCreditText}</span>
        </div>
      </div>
    </footer>
  );
}
