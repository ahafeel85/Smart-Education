import { HOW_IT_WORKS_STEPS } from '../data/homepageData';

export default function HowItWorksSection() {
  return (
    <section id="how-it-works" className="w-full bg-white">
      <div className="max-w-[1440px] mx-auto flex flex-col gap-[19px] px-6 md:px-12 lg:px-[82px] py-[60px]">
        <p className="font-mono font-normal text-[11px] leading-[15px] text-[#494cc9] whitespace-pre">
          {'02  /  HOW IT WORKS'}
        </p>
        <h2 className="font-display font-extrabold text-[30px] md:text-[36px] leading-[1.38] lg:leading-[50px] text-[#172033]">
          From a question to a clear next step
        </h2>
        <p className="font-sans font-normal text-[15px] leading-[21px] text-[#64748b]">
          A simple workflow for independent study and classroom assessment.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-[14px] pt-1">
          {HOW_IT_WORKS_STEPS.map((item) => (
            <article
              key={item.step}
              className="bg-white border border-[#e3e8f0] rounded-[16px] p-[20px] flex flex-col gap-[12px]"
            >
              <p className="font-mono font-normal text-[21px] leading-[29px] text-[#494cc9]">
                {item.step}
              </p>
              <h3 className="font-display font-extrabold text-[20px] leading-[28px] text-[#172033]">
                {item.title}
              </h3>
              <p className="font-sans font-normal text-[14px] leading-[20px] text-[#64748b]">
                {item.description}
              </p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
