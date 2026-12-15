import assessmentRingSvg from '../assets/assessment-ring.svg';

export default function Hero({ onOpenModal }) {
  const scrollToFeatures = () => {
    const el = document.getElementById('features');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <section
      id="home"
      className="w-full"
      style={{
        backgroundImage:
          'linear-gradient(138.6deg, rgb(248, 248, 255) 0%, rgb(232, 229, 255) 101.01%)',
      }}
    >
      <div className="max-w-[1440px] mx-auto flex flex-col lg:flex-row items-center gap-[40px] px-6 md:px-12 lg:px-[82px] py-14 lg:py-[72px]">
        <div className="flex-1 flex flex-col items-start gap-[22px] min-w-0">
          <div className="bg-[#eeedff] px-[14px] py-[10px] rounded-[9px]">
            <p className="font-sans font-semibold text-[13px] leading-[18px] text-[#494cc9] whitespace-pre">
              {'✦   THE AI LEARNING WORKSPACE'}
            </p>
          </div>

          <h1 className="font-display font-extrabold text-[42px] sm:text-[52px] lg:text-[61px] leading-[1.08] lg:leading-[66px] text-[#172033]">
            The Future of
            <br />
            Learning Starts Here.
          </h1>

          <p className="font-sans font-normal text-[17px] leading-[24px] text-[#64748b] max-w-[652px]">
            Experience intelligent education with AI-powered tutoring, automated
            examination evaluation, personalized learning roadmaps, and smart
            performance analytics.
          </p>

          <div className="flex flex-wrap items-center gap-[12px]">
            <button
              type="button"
              onClick={() => onOpenModal('login')}
              className="cursor-pointer bg-[#5b5fef] hover:bg-[#494cc9] px-[14px] py-[10px] rounded-[9px] font-sans font-semibold text-[13px] leading-[18px] text-white transition-colors whitespace-nowrap"
            >
              Start Learning →
            </button>
            <button
              type="button"
              onClick={scrollToFeatures}
              className="cursor-pointer bg-white hover:bg-[#f8fafc] px-[14px] py-[10px] rounded-[9px] font-sans font-semibold text-[13px] leading-[18px] text-[#494cc9] transition-colors whitespace-nowrap"
            >
              Explore Features
            </button>
          </div>

          <p className="font-mono font-normal text-[10px] leading-[14px] text-[#494cc9] tracking-wide">
            LEARN SMARTER. EVALUATE BETTER. GROW FASTER.
          </p>
        </div>

        <div
          className="w-full lg:w-[584px] shrink-0 flex flex-col gap-[14px] p-[22px] rounded-[20px]"
          style={{
            backgroundImage:
              'linear-gradient(126.25deg, rgb(21, 22, 50) 0%, rgb(42, 38, 92) 101.01%)',
          }}
        >
          <div className="flex items-center justify-between gap-[12px]">
            <p className="font-mono font-normal text-[11px] leading-[15px] text-[#bfc0ff] whitespace-pre">
              {'✦   ASSESSMENT STUDIO'}
            </p>
            <button
              type="button"
              onClick={() => onOpenModal('evaluator')}
              className="cursor-pointer bg-[#171835] hover:bg-[#1f2148] px-[14px] py-[10px] rounded-[9px] font-sans font-semibold text-[13px] leading-[18px] text-[#bfc0ff] transition-colors whitespace-pre"
            >
              {'●  LIVE DEMO'}
            </button>
          </div>

          <div className="bg-[#27294d] flex items-center justify-between gap-[15px] p-[18px] rounded-[13px]">
            <div className="flex-1 flex flex-col gap-[5px] min-w-0">
              <p className="font-display font-extrabold text-[20px] leading-[28px] text-white">
                AI Examination Evaluator
              </p>
              <p className="font-sans font-normal text-[12px] leading-[17px] text-[#d3d4f0]">
                Algorithms · Evaluation #EM-1042
              </p>
              <p className="font-sans font-semibold text-[14px] leading-[20px] text-[#b5f2d7] whitespace-pre-wrap">
                {'✓  Excellent   ·   8.5 / 10 marks'}
              </p>
            </div>

            <div className="relative shrink-0 size-[98px] flex items-center justify-center">
              <img
                src={assessmentRingSvg}
                alt="85% assessment score ring"
                width={98}
                height={98}
                className="block size-[98px]"
              />
              <span className="absolute font-display font-extrabold text-[21px] leading-[29px] text-white">
                85%
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-[12px]">
            <div className="bg-[#27294d] flex flex-col gap-[5px] p-[13px] rounded-[10px]">
              <p className="font-mono font-normal text-[10px] leading-[14px] text-[#bfc0ff] whitespace-pre">
                {'✦  AI TUTOR'}
              </p>
              <p className="font-display font-extrabold text-[15px] leading-[21px] text-white">
                Why O(log n)?
              </p>
              <p className="font-sans font-normal text-[11px] leading-[15px] text-[#c8c9e5]">
                Each step halves the list.
              </p>
            </div>

            <div className="bg-[#27294d] flex flex-col gap-[5px] p-[13px] rounded-[10px]">
              <p className="font-mono font-normal text-[10px] leading-[14px] text-[#bfc0ff] whitespace-pre">
                {'◈  ROADMAP'}
              </p>
              <p className="font-display font-extrabold text-[15px] leading-[21px] text-white">
                Loops & Functions
              </p>
              <p className="font-sans font-normal text-[11px] leading-[15px] text-[#c8c9e5]">
                Week 3 of 4 · 48% complete
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
