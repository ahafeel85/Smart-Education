import { PLATFORM_STATS } from '../data/homepageData';

export default function StatsBar() {
  return (
    <section className="w-full bg-white">
      <div className="max-w-[1440px] mx-auto grid grid-cols-2 lg:grid-cols-4 gap-[12px] px-6 md:px-12 lg:px-[82px] py-[27px]">
        {PLATFORM_STATS.map((stat) => (
          <div key={stat.label} className="flex flex-col gap-[3px]">
            <p className="font-display font-extrabold text-[25px] leading-[35px] text-[#172033]">
              {stat.value}
            </p>
            <p className="font-sans font-normal text-[12px] leading-[17px] text-[#64748b]">
              {stat.label}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}
