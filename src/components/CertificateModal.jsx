export default function CertificateModal({ certificate, onClose }) {
  if (!certificate) return null;

  const issuedDate = certificate.issued_at
    ? new Date(certificate.issued_at).toLocaleDateString(undefined, {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      })
    : new Date().toLocaleDateString();

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Course Completion Certificate"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0f172a]/70 backdrop-blur-xs p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[740px] bg-white text-[#172033] rounded-[20px] border-4 border-[#5b5fef] p-8 md:p-10 shadow-2xl flex flex-col gap-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4 border-b border-[#e3e8f0] pb-4">
          <div className="flex items-center gap-2">
            <span className="bg-[#5b5fef] text-white px-3 py-1.5 rounded-[8px] font-bold text-[13px]">
              ✦
            </span>
            <div>
              <p className="font-display font-extrabold text-[18px] leading-tight">
                EduMind AI+
              </p>
              <p className="font-mono text-[10px] text-[#5b5fef]">
                LEARN SMARTER. EVALUATE BETTER. GROW FASTER.
              </p>
            </div>
          </div>
          <span className="px-3 py-1 rounded-full bg-[#e8f8ef] text-[#087653] font-mono text-[11px] font-bold">
            ✓ VERIFIED CREDENTIAL
          </span>
        </div>

        <div className="text-center flex flex-col gap-2 py-2">
          <p className="font-mono text-[11px] tracking-widest uppercase text-[#64748b]">
            Certificate of Completion
          </p>
          <p className="font-sans text-[14px] text-[#64748b]">
            This certifies that
          </p>
          <h2 className="font-display font-extrabold text-[32px] md:text-[38px] text-[#172033]">
            {certificate.student_name}
          </h2>
          <p className="font-sans text-[14px] text-[#64748b]">
            has successfully completed all lessons and requirements for
          </p>
          <h3 className="font-display font-extrabold text-[22px] md:text-[26px] text-[#5b5fef]">
            {certificate.course_title}
          </h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 border-t border-b border-[#e3e8f0] py-4 text-center sm:text-left">
          <div>
            <p className="font-mono text-[10px] text-[#64748b]">INSTRUCTOR</p>
            <p className="font-sans font-bold text-[14px]">
              {certificate.instructor_name}
            </p>
          </div>
          <div>
            <p className="font-mono text-[10px] text-[#64748b]">COMPLETION DATE</p>
            <p className="font-sans font-bold text-[14px]">{issuedDate}</p>
          </div>
          <div>
            <p className="font-mono text-[10px] text-[#64748b]">CERTIFICATE ID</p>
            <p className="font-mono font-bold text-[13px] text-[#4549c3]">
              {certificate.certificate_code}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2 print:hidden">
          <button
            type="button"
            onClick={() => window.print()}
            className="cursor-pointer bg-[#5b5fef] hover:bg-[#494cc9] px-4 py-2.5 rounded-[9px] font-sans font-semibold text-[13px] text-white"
          >
            ↓ Download PDF Certificate
          </button>
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer bg-[#eeedff] hover:bg-[#e1dfff] px-4 py-2.5 rounded-[9px] font-sans font-semibold text-[13px] text-[#4549c3]"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
