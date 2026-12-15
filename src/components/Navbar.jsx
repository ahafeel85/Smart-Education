import { useState } from 'react';
import { NAV_LINKS } from '../data/homepageData';
import { MobileNavMenu } from './MobileNavMenu';

export function BrandLogo() {
  return (
    <a href="#home" className="flex items-center gap-2 shrink-0 group">
      <span className="bg-[#5b5fef] flex items-center justify-center px-[14px] py-[10px] rounded-[9px] text-[13px] font-semibold leading-[18px] text-white transition-transform group-hover:scale-105">
        ✦
      </span>
      <span className="font-display font-extrabold text-[19px] leading-[27px] text-[#172033]">
        EduMind AI+
      </span>
    </a>
  );
}

export default function Navbar({ onOpenModal }) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleNavClick = (targetId) => {
    setMobileOpen(false);
    const el = document.getElementById(targetId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <header className="sticky top-0 z-40 w-full bg-white/95 backdrop-blur-sm border-b border-[#e3e8f0]/60">
      <div className="max-w-[1440px] mx-auto flex items-center justify-between gap-6 px-6 md:px-12 lg:px-[82px] py-[20px]">
        <BrandLogo />

        <nav
          aria-label="Primary navigation"
          className="hidden lg:flex flex-1 items-center justify-center gap-[20px]"
        >
          {NAV_LINKS.map((link) => (
            <button
              key={link.targetId}
              type="button"
              onClick={() => handleNavClick(link.targetId)}
              className="cursor-pointer font-sans font-semibold text-[13px] leading-[18px] text-[#64748b] hover:text-[#172033] transition-colors whitespace-nowrap"
            >
              {link.label}
            </button>
          ))}
        </nav>

        <div className="hidden sm:flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => onOpenModal('login')}
            className="cursor-pointer bg-white hover:bg-[#f8fafc] px-[14px] py-[10px] rounded-[9px] font-sans font-semibold text-[13px] leading-[18px] text-[#494cc9] transition-colors whitespace-nowrap"
          >
            Login
          </button>
          <button
            type="button"
            onClick={() => onOpenModal('roles')}
            className="cursor-pointer bg-[#5b5fef] hover:bg-[#494cc9] px-[14px] py-[10px] rounded-[9px] font-sans font-semibold text-[13px] leading-[18px] text-white transition-colors whitespace-nowrap"
          >
            Get Started →
          </button>
        </div>

        <button
          type="button"
          aria-label="Toggle menu"
          aria-expanded={mobileOpen}
          onClick={() => setMobileOpen((prev) => !prev)}
          className="lg:hidden cursor-pointer bg-[#eeedff] hover:bg-[#e1dfff] min-h-[44px] px-[12px] rounded-[9px] text-[#484cc9] text-[13px] font-semibold whitespace-pre"
        >
          {'☰  Menu'}
        </button>
      </div>

      <MobileNavMenu open={mobileOpen} onClose={() => setMobileOpen(false)} />
    </header>
  );
}
