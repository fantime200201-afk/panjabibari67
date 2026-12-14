interface SectionHeaderBarProps {
  title: string;
  onSeeMore?: () => void;
}

export function SectionHeaderBar({ title, onSeeMore }: SectionHeaderBarProps) {
  return (
    <div className="section-header-gradient rounded-[4px] border border-[#d6d9df] h-[54px] px-4 flex items-center justify-between">
      <h2 className="text-white text-[18px] sm:text-[20px] font-bold tracking-tight leading-none">
        {title}
      </h2>
      {onSeeMore && (
        <button
          type="button"
          onClick={onSeeMore}
          className="bg-[#000000] hover:bg-[#1f2937] text-white text-[12px] font-medium px-4 py-2 rounded-[4px] cursor-pointer transition-colors"
        >
          See More
        </button>
      )}
    </div>
  );
}
