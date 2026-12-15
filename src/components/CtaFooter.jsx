import { BrandLogo } from './Navbar';

export default function CtaFooter({ onOpenModal }) {
  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <>
      <section className="w-full bg-[#171835]">
        <div className="max-w-[1440px] mx-auto flex flex-col items-start gap-[19px] px-6 md:px-12 lg:px-[82px] py-[60px]">
          <p className="font-mono font-normal text-[11px] leading-[15px] text-[#bfc0ff]">
            READY TO EXPLORE?
          </p>
          <h2 className="font-display font-extrabold text-[30px] md:text-[36px] leading-[1.38] lg:leading-[50px] text-white">
            Make the next lesson count.
          </h2>
          <p className="font-sans font-normal text-[15px] leading-[21px] text-[#c7c9e6]">
            Learn Smarter. Evaluate Better. Grow Faster.
          </p>
          <button
            type="button"
            onClick={() => onOpenModal('roles')}
            className="cursor-pointer bg-[#5b5fef] hover:bg-[#494cc9] px-[14px] py-[10px] rounded-[9px] font-sans font-semibold text-[13px] leading-[18px] text-white transition-colors whitespace-nowrap"
          >
            Get Started →
          </button>
        </div>
      </section>

      <footer className="w-full bg-white">
        <div className="max-w-[1440px] mx-auto flex flex-wrap items-center justify-between gap-[18px] px-6 md:px-12 lg:px-[82px] py-[24px]">
          <BrandLogo />

          <p className="font-sans font-normal text-[12px] leading-[17px] text-[#64748b] flex-1 min-w-[200px] whitespace-pre-wrap">
            {'© 2025 EduMind AI+  ·  Hackathon product concept'}
          </p>

          <button
            type="button"
            onClick={scrollToTop}
            className="cursor-pointer bg-white hover:bg-[#f8fafc] px-[14px] py-[10px] rounded-[9px] font-sans font-semibold text-[13px] leading-[18px] text-[#494cc9] transition-colors whitespace-nowrap"
          >
            Back to top ↑
          </button>
        </div>
      </footer>
    </>
  );
}
