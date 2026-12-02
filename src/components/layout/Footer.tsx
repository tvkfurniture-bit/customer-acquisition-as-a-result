import React from 'react';
import { Link } from 'react-router-dom';
import { Share2, ShieldCheck } from 'lucide-react';
import { APP_CONFIG, FOOTER_SOCIAL_LINKS, buildSocialShareUrl } from '../../config/appConfig';
import { useToast } from '../../context/ToastContext';

const SocialIconSvg: React.FC<{ id: 'linkedin' | 'x' | 'facebook' | 'whatsapp' }> = ({ id }) => {
  switch (id) {
    case 'linkedin':
      return (
        <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" aria-hidden="true">
          <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z" />
        </svg>
      );
    case 'x':
      return (
        <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" aria-hidden="true">
          <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
        </svg>
      );
    case 'facebook':
      return (
        <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" aria-hidden="true">
          <path d="M12 2.04c-5.5 0-10 4.49-10 10.02 0 5 3.66 9.15 8.44 9.9v-7H7.9v-2.9h2.54V9.85c0-2.51 1.49-3.89 3.78-3.89 1.09 0 2.23.19 2.23.19v2.47h-1.26c-1.24 0-1.63.77-1.63 1.56v1.88h2.78l-.45 2.9h-2.33v7a10 10 0 0 0 8.44-9.9c0-5.53-4.5-10.02-10-10.02z" />
        </svg>
      );
    case 'whatsapp':
      return (
        <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" aria-hidden="true">
          <path d="M12.04 2c-5.46 0-9.91 4.45-9.91 9.91 0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.816 9.816 0 0 0 12.04 2m5.81 14.09c-.24.68-1.41 1.3-1.95 1.38-.52.08-1.18.11-1.9-.12-.44-.14-1-.33-1.72-.64-3.02-1.3-4.99-4.35-5.14-4.55-.15-.2-1.23-1.64-1.23-3.13 0-1.49.78-2.22 1.06-2.52.27-.3.6-.38.8-.38.2 0 .4 0 .57.01.18.01.43-.07.67.51.25.6.85 2.07.92 2.22.08.15.13.33.03.53-.1.2-.15.33-.3.5-.15.18-.32.4-.45.54-.15.15-.31.31-.13.61.18.3.79 1.3 1.7 2.11 1.17 1.04 2.15 1.36 2.46 1.51.3.15.48.13.66-.08.18-.2.75-.87.95-1.17.2-.3.4-.25.67-.15.28.1 1.75.82 2.05.97.3.15.5.23.57.35.08.13.08.73-.16 1.41z" />
        </svg>
      );
  }
};

export const Footer: React.FC = () => {
  const { showToast } = useToast();
  const currentUrl =
    typeof window !== 'undefined' ? `${window.location.origin}${window.location.pathname}` : '';
  const shareText = `${APP_CONFIG.brandName} — ${APP_CONFIG.tagline}`;

  const handleCopyShare = async () => {
    try {
      await navigator.clipboard.writeText(currentUrl);
      showToast('success', 'Link copied', 'Share URL copied to your clipboard.');
    } catch {
      showToast('info', 'Share URL', currentUrl);
    }
  };

  return (
    <footer className="border-t border-slate-200 bg-slate-900 text-slate-300">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-4">
          {/* Brand */}
          <div className="space-y-4">
            <div className="flex items-center gap-2.5 text-white">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600">
                <ShieldCheck className="h-5 w-5" />
              </span>
              <span className="text-base font-extrabold tracking-tight">{APP_CONFIG.brandName}</span>
            </div>
            <p className="text-sm leading-relaxed text-slate-400">
              AI-researched, technically verified, and human-QA-approved local prospects. Request
              20 genuine prospective customers in your service area—pay per accepted lead or monthly
              package.
            </p>
            <div className="flex items-center gap-2 pt-1">
              {FOOTER_SOCIAL_LINKS.map((item) => (
                <a
                  key={item.id}
                  href={item.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Follow on ${item.label}`}
                  className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-700 bg-slate-800 text-slate-300 transition-colors hover:border-blue-500 hover:bg-blue-600 hover:text-white"
                >
                  <SocialIconSvg id={item.id} />
                </a>
              ))}
            </div>
          </div>

          {/* Platform Links */}
          <div>
            <h3 className="text-xs font-bold tracking-wider text-white uppercase">Platform</h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link to="/" className="transition-colors hover:text-white">
                  Home
                </Link>
              </li>
              <li>
                <Link to="/how-it-works" className="transition-colors hover:text-white">
                  How It Works
                </Link>
              </li>
              <li>
                <Link to="/pricing" className="transition-colors hover:text-white">
                  Services &amp; Pricing
                </Link>
              </li>
              <li>
                <Link to="/about" className="transition-colors hover:text-white">
                  About Us
                </Link>
              </li>
            </ul>
          </div>

          {/* Customer & Support */}
          <div>
            <h3 className="text-xs font-bold tracking-wider text-white uppercase">
              Client Access &amp; Legal
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link to="/register" className="transition-colors hover:text-white">
                  Request 20 Leads (Register)
                </Link>
              </li>
              <li>
                <Link to="/login" className="transition-colors hover:text-white">
                  Customer &amp; Admin Login
                </Link>
              </li>
              <li>
                <Link to="/faqs" className="transition-colors hover:text-white">
                  FAQs
                </Link>
              </li>
              <li>
                <Link to="/contact" className="transition-colors hover:text-white">
                  Contact &amp; Support
                </Link>
              </li>
              <li>
                <Link to="/terms" className="transition-colors hover:text-white">
                  Terms &amp; Conditions
                </Link>
              </li>
              <li>
                <Link to="/privacy" className="transition-colors hover:text-white">
                  Privacy Policy
                </Link>
              </li>
            </ul>
          </div>

          {/* Quick Share */}
          <div>
            <h3 className="text-xs font-bold tracking-wider text-white uppercase">
              Share With a Business Owner
            </h3>
            <p className="mt-4 text-xs leading-relaxed text-slate-400">
              Know another local business looking for qualified customers in their service area?
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              {(['linkedin', 'x', 'facebook', 'whatsapp'] as const).map((platform) => (
                <a
                  key={platform}
                  href={buildSocialShareUrl(platform, currentUrl, shareText)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:border-slate-500 hover:bg-slate-700"
                >
                  <SocialIconSvg id={platform} />
                  <span className="capitalize">{platform === 'x' ? 'X' : platform}</span>
                </a>
              ))}
              <button
                type="button"
                onClick={handleCopyShare}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:border-slate-500 hover:bg-slate-700"
              >
                <Share2 className="h-3.5 w-3.5" />
                Copy Link
              </button>
            </div>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-3 border-t border-slate-800 pt-6 text-xs text-slate-500 sm:flex-row">
          <p>
            &copy; {new Date().getFullYear()} {APP_CONFIG.brandName}. All rights reserved.
          </p>
          <p>Support: {APP_CONFIG.supportEmail}</p>
        </div>
      </div>
    </footer>
  );
};
