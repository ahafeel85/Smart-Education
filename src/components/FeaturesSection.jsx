import { CORE_FEATURES } from '../data/homepageData';

export default function FeaturesSection({ onOpenModal }) {
  return (
    <section id="features" className="w-full bg-[#f8fafc]">
      <div className="max-w-[1440px] mx-auto flex flex-col gap-[19px] px-6 md:px-12 lg:px-[82px] py-[60px]">
        <p className="font-mono font-normal text-[11px] leading-[15px] text-[#494cc9] whitespace-pre">
          {'01  /  CORE FEATURES'}
        </p>
        <h2 className="font-display font-extrabold text-[30px] md:text-[36px] leading-[1.38] lg:leading-[50px] text-[#172033]">
          One workspace for better learning
        </h2>
        <p className="font-sans font-normal text-[15px] leading-[21px] text-[#64748b]">
          Move from a great explanation to measurable progress without leaving
          EduMind AI+.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-[14px] pt-1">
          {CORE_FEATURES.map((feature) => (
            <article
              key={feature.id}
              className="bg-white border border-[#e3e8f0] rounded-[16px] p-[20px] flex flex-col items-start gap-[12px] hover:border-[#bfc0ff] transition-colors"
            >
              <div className="bg-[#eeedff] px-[14px] py-[10px] rounded-[9px]">
                <span className="font-sans font-semibold text-[13px] leading-[18px] text-[#494cc9]">
                  {feature.icon}
                </span>
              </div>

              <h3 className="font-display font-extrabold text-[21px] leading-[29px] text-[#172033]">
                {feature.title}
              </h3>

              <p className="font-sans font-normal text-[14px] leading-[20px] text-[#64748b] flex-1">
                {feature.description}
              </p>

              <button
                type="button"
                onClick={() => onOpenModal(feature.id)}
                className="cursor-pointer bg-[#eeedff] hover:bg-[#e1dfff] px-[14px] py-[10px] rounded-[9px] font-sans font-semibold text-[13px] leading-[18px] text-[#494cc9] transition-colors whitespace-nowrap"
              >
                Explore →
              </button>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
