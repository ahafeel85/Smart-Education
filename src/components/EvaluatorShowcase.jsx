import { RUBRIC_RESULTS } from '../data/homepageData';

export default function EvaluatorShowcase({ onOpenModal }) {
  return (
    <section
      className="w-full"
      style={{
        backgroundImage:
          'linear-gradient(152.77deg, rgb(22, 24, 53) 0%, rgb(41, 37, 82) 101.01%)',
      }}
    >
      <div className="max-w-[1440px] mx-auto flex flex-col lg:flex-row items-center gap-[36px] px-6 md:px-12 lg:px-[82px] py-[60px]">
        <div className="flex-1 flex flex-col items-start gap-[14px] min-w-0">
          <p className="font-mono font-normal text-[11px] leading-[15px] text-[#bfc0ff] whitespace-pre">
            {'03  /  FLAGSHIP WORKSPACE'}
          </p>
          <h2 className="font-display font-extrabold text-[30px] md:text-[36px] leading-[1.38] lg:leading-[50px] text-white">
            A score you can explain.
          </h2>
          <p className="font-sans font-normal text-[15px] leading-[21px] text-[#c7c9e6]">
            Go beyond a grade with an editable rubric, evidence-linked scoring,
            and practical improvement suggestions.
          </p>
          <button
            type="button"
            onClick={() => onOpenModal('evaluator')}
            className="cursor-pointer bg-[#5b5fef] hover:bg-[#494cc9] px-[14px] py-[10px] rounded-[9px] font-sans font-semibold text-[13px] leading-[18px] text-white transition-colors whitespace-nowrap"
          >
            Try the sample evaluation →
          </button>
        </div>

        <div className="w-full lg:w-[480px] shrink-0 bg-[#272950] rounded-[16px] p-[20px] flex flex-col gap-[10px]">
          <p className="font-mono font-normal text-[11px] leading-[15px] text-[#bfc0ff] whitespace-pre">
            {'EVALUATION #EM-1042   /   RUBRIC RESULTS'}
          </p>

          {RUBRIC_RESULTS.map((row) => (
            <div
              key={row.criterion}
              className="flex items-center justify-between gap-[12px]"
            >
              <p className="font-sans font-normal text-[14px] leading-[20px] text-white">
                {row.criterion}
              </p>
              <p className="font-mono font-normal text-[13px] leading-[18px] text-[#c8c9ff] whitespace-nowrap">
                {row.score}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
