import { ROLE_BENEFITS } from '../data/homepageData';

export default function AudienceSection({ onOpenModal }) {
  return (
    <section className="w-full bg-[#f8fafc]">
      <div className="max-w-[1440px] mx-auto grid grid-cols-1 md:grid-cols-2 gap-[16px] px-6 md:px-12 lg:px-[82px] py-[60px]">
        {ROLE_BENEFITS.map((role) => (
          <article
            key={role.id}
            id={role.id}
            className="bg-white border border-[#e3e8f0] rounded-[16px] p-[20px] flex flex-col items-start gap-[12px]"
          >
            <p className="font-mono font-normal text-[11px] leading-[15px] text-[#494cc9] whitespace-pre">
              {role.eyebrow}
            </p>
            <h2 className="font-display font-extrabold text-[30px] md:text-[36px] leading-[1.38] lg:leading-[50px] text-[#172033]">
              {role.title}
            </h2>
            <p className="font-sans font-normal text-[15px] leading-[21px] text-[#64748b] flex-1">
              {role.description}
            </p>
            <button
              type="button"
              onClick={() => onOpenModal(role.modalKey)}
              className="cursor-pointer bg-[#eeedff] hover:bg-[#e1dfff] px-[14px] py-[10px] rounded-[9px] font-sans font-semibold text-[13px] leading-[18px] text-[#494cc9] transition-colors whitespace-nowrap"
            >
              Preview workspace →
            </button>
          </article>
        ))}
      </div>
    </section>
  );
}
