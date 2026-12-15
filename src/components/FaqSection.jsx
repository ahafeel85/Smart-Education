import { FAQS } from '../data/homepageData';

export default function FaqSection() {
  return (
    <section className="w-full bg-[#f8fafc]">
      <div className="max-w-[1440px] mx-auto flex flex-col gap-[19px] px-6 md:px-12 lg:px-[82px] py-[60px]">
        <p className="font-mono font-normal text-[11px] leading-[15px] text-[#494cc9] whitespace-pre">
          {'06  /  FAQ'}
        </p>
        <h2 className="font-display font-extrabold text-[30px] md:text-[36px] leading-[1.38] lg:leading-[50px] text-[#172033]">
          Questions, answered
        </h2>

        <div className="flex flex-col gap-[19px]">
          {FAQS.map((faq) => (
            <div
              key={faq.question}
              className="bg-white border border-[#e3e8f0] rounded-[16px] p-[20px] flex flex-col gap-[12px]"
            >
              <h3 className="font-sans font-semibold text-[16px] leading-[22px] text-[#172033]">
                {faq.question}
              </h3>
              <p className="font-sans font-normal text-[13px] leading-[18px] text-[#64748b]">
                {faq.answer}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
