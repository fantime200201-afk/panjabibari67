import type { SiteConfig } from '../types/store';
import { sanitizeAssetUrl } from '../utils/storeLogic';

interface PromoBannersProps {
  siteConfig: SiteConfig;
  onSelectEid: () => void;
  onSelectBestSelling: () => void;
}

export function PromoBanners({
  siteConfig,
  onSelectEid,
  onSelectBestSelling,
}: PromoBannersProps) {
  const eidImg = sanitizeAssetUrl(
    siteConfig.eidBannerImage,
    '/assets/images/banner-eid.png',
  );
  const bestImg = sanitizeAssetUrl(
    siteConfig.bestSellingBannerImage,
    '/assets/images/banner-bestselling.png',
  );

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {/* Left Banner */}
      <div className="relative h-[248px] rounded-[6px] border border-[#f5b489] bg-[#e4e9ee] overflow-hidden flex items-center justify-end">
        <img
          src={eidImg}
          alt={siteConfig.eidBannerTitle}
          className="absolute left-0 top-0 h-full w-auto max-w-[62%] object-cover object-left pointer-events-none select-none"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-transparent from-40% via-[#e4e9ee]/85 via-58% to-[#e4e9ee] to-68% pointer-events-none"
        />
        <div className="relative z-10 pr-6 sm:pr-12 text-center flex flex-col items-center">
          <h3 className="text-[#111827] text-[22px] font-bold tracking-tight mb-3">
            {siteConfig.eidBannerTitle}
          </h3>
          <button
            type="button"
            onClick={onSelectEid}
            className="bg-[#000000] hover:bg-[#1f2937] text-white text-[12px] font-semibold px-6 py-2.5 rounded-[4px] uppercase tracking-wide cursor-pointer transition-colors"
          >
            {siteConfig.eidBannerCta}
          </button>
        </div>
      </div>

      {/* Right Banner */}
      <div className="relative h-[248px] rounded-[6px] border border-[#f5b489] bg-[#ffffff] overflow-hidden flex items-center justify-end">
        <img
          src={bestImg}
          alt={siteConfig.bestSellingBannerTitle}
          className="absolute left-1 bottom-0 h-full w-auto max-w-[55%] object-contain object-bottom pointer-events-none select-none"
        />
        <div className="relative z-10 pr-6 sm:pr-14 text-center flex flex-col items-center">
          <h3 className="text-[#111827] text-[22px] font-bold tracking-tight mb-3">
            {siteConfig.bestSellingBannerTitle}
          </h3>
          <button
            type="button"
            onClick={onSelectBestSelling}
            className="bg-[#000000] hover:bg-[#1f2937] text-white text-[12px] font-semibold px-6 py-2.5 rounded-[4px] uppercase tracking-wide cursor-pointer transition-colors"
          >
            {siteConfig.bestSellingBannerCta}
          </button>
        </div>
      </div>
    </div>
  );
}
