import { TESTIMONIALS } from '../data/homepageData';

export default function TestimonialsSection() {
  return (
    <section id="about" className="w-full bg-white">
      <div className="max-w-[1440px] mx-auto flex flex-col gap-[19px] px-6 md:px-12 lg:px-[82px] py-[60px]">
        <p className="font-mono font-normal text-[11px] leading-[15px] text-[#494cc9] whitespace-pre">
          {'05  /  DEMO TESTIMONIALS'}
        </p>
        <h2 className="font-display font-extrabold text-[30px] md:text-[36px] leading-[1.38] lg:leading-[50px] text-[#172033]">
          A clearer picture of progress
        </h2>
        <p className="font-sans font-normal text-[15px] leading-[21px] text-[#64748b]">
          Illustrative feedback from the student and teacher journeys.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-[16px] pt-1">
          {TESTIMONIALS.map((item) => (
            <blockquote
              key={item.author}
              className="bg-white border border-[#e3e8f0] rounded-[16px] p-[20px] flex flex-col gap-[12px]"
            >
              <p className="font-display font-extrabold text-[19px] leading-[27px] text-[#172033]">
                {item.quote}
              </p>
              <footer className="font-sans font-normal text-[12px] leading-[17px] text-[#64748b] whitespace-pre-wrap">
                {item.author}
              </footer>
            </blockquote>
          ))}
        </div>
      </div>
    </section>
  );
}
