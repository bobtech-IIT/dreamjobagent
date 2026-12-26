import React from 'react';
import { Shield } from 'lucide-react';
import type { AppView } from '../../types';
import { LEGAL_CONFIG } from '../../constants/legal';

interface FooterProps {
  onNavigate: (view: AppView) => void;
  onOpenQuickStart: () => void;
}

/**
 * Mandatory Trust Surface #3: Persistent Global Footer.
 * Rendered inside the root layout shell on every view, never hidden on sub-tabs or mobile.
 */
export const Footer: React.FC<FooterProps> = ({ onNavigate, onOpenQuickStart }) => {
  const links: Array<{ label: string; action: () => void }> = [
    { label: 'About', action: () => onNavigate('about') },
    { label: 'Free API Guide', action: onOpenQuickStart },
    { label: 'Checkout / ₹999 Gate', action: () => onNavigate('checkout') },
    { label: 'Privacy Policy', action: () => onNavigate('privacy') },
    { label: 'Terms of Service', action: () => onNavigate('terms') },
    { label: 'Refund Policy', action: () => onNavigate('refund') }
  ];

  return (
    <footer
      role="contentinfo"
      className="mt-auto border-t border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950"
    >
      <div className="mx-auto flex max-w-[1440px] flex-col gap-3 px-4 py-4 text-xs text-slate-700 sm:px-6 lg:flex-row lg:items-center lg:justify-between dark:text-slate-300">
        <div className="flex items-start gap-2">
          <Shield className="mt-0.5 h-4 w-4 shrink-0 text-[#0d9488]" aria-hidden="true" />
          <p className="leading-relaxed">
            <strong className="font-semibold text-[#0f2a4a] dark:text-white">
              {LEGAL_CONFIG.productName} © {LEGAL_CONFIG.year} {LEGAL_CONFIG.legalEntity}
            </strong>{' '}
            • Workflow Automation Web App{' '}
            <span className="font-semibold text-[#0f2a4a] dark:text-teal-300">
              (BYOK AI — Uses Your Own API Key; No AI Credits Included)
            </span>
          </p>
        </div>

        <nav
          aria-label="Legal and support links"
          className="flex flex-wrap items-center gap-x-4 gap-y-1.5 font-medium"
        >
          {links.map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={item.action}
              className="text-slate-700 underline-offset-4 hover:text-[#0d9488] hover:underline dark:text-slate-300 dark:hover:text-teal-300"
            >
              {item.label}
            </button>
          ))}
          <a
            href={`mailto:${LEGAL_CONFIG.supportEmail}`}
            className="text-slate-700 underline-offset-4 hover:text-[#0d9488] hover:underline dark:text-slate-300 dark:hover:text-teal-300"
          >
            Support
          </a>
        </nav>
      </div>
    </footer>
  );
};
