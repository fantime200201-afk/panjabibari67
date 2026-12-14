import type { SiteConfig } from '../types/store';
import { sanitizeAssetUrl } from '../utils/storeLogic';

interface LimitedOfferBannerProps {
  siteConfig: SiteConfig;
  onShopNow: () => void;
}

export function LimitedOfferBanner({
  siteConfig,
  onShopNow,
}: LimitedOfferBannerProps) {
  const backdrop = sanitizeAssetUrl(
    siteConfig.limitedOfferImage,
    '/assets/images/banner-eid.png',
  );

  return (
    <section
      aria-label="Limited Time Offer"
      className="relative w-full h-[358px] bg-[#666666] overflow-hidden flex items-center justify-center text-center"
    >
      <img
        src={backdrop}
        alt=""
        aria-hidden="true"
        className="absolute inset-0 w-full h-full object-cover object-top grayscale opacity-25 scale-110 pointer-events-none select-none"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-[#595959]/65 pointer-events-none"
      />

      <div className="relative z-10 max-w-5xl mx-auto px-4 flex flex-col items-center">
        <h2 className="text-white text-[32px] sm:text-[38px] font-bold tracking-tight leading-tight mb-2">
          {siteConfig.limitedOfferTitle}
        </h2>
        <p className="text-[#e5e7eb] text-[14px] sm:text-[16px] font-normal mb-6">
          {siteConfig.limitedOfferSubtitle}
        </p>
        <button
          type="button"
          onClick={onShopNow}
          className="bg-white hover:bg-gray-100 text-[#000000] text-[12.5px] font-bold px-8 py-3 rounded-[4px] uppercase tracking-wide cursor-pointer transition-colors shadow-sm"
        >
          {siteConfig.limitedOfferCta}
        </button>
      </div>
    </section>
  );
}
