import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  ClipboardList,
  Globe,
  HelpCircle,
  MailCheck,
  MapPin,
  ShieldCheck,
  Sparkles,
  Target,
  UserCheck,
} from 'lucide-react';
import { DEFAULT_PUBLIC_CATALOG, formatCurrency, isBackendConfigured } from '../../config/appConfig';
import { apiClient } from '../../services/apiClient';
import type { ServicePackage } from '../../types';
import { Badge, Button, Card } from '../../components/ui/CommonUI';

const HOW_IT_WORKS_STEPS = [
  {
    step: '01',
    title: 'Request 20 Prospective Customers',
    description:
      'Specify your industry, service area radius, Ideal Customer Profile (ICP), and existing customer exclusion list.',
    icon: ClipboardList,
  },
  {
    step: '02',
    title: 'Technical & AI Qualification',
    description:
      'Each prospect undergoes live website HTTP checks, email MX DNS verification, exclusion filtering, and Gemini AI ICP scoring.',
    icon: Sparkles,
  },
  {
    step: '03',
    title: 'Human QA & Batch Delivery',
    description:
      'Our team reviews AI-scored candidates before releasing your verified batch with tailored outreach openers.',
    icon: UserCheck,
  },
  {
    step: '04',
    title: '72-Hour Acceptance Guarantee',
    description:
      'Accept genuine matches in your Lead Vault or dispute invalid ones within 72 hours for automatic free replacement.',
    icon: ShieldCheck,
  },
];

const HOME_FAQS = [
  {
    q: 'What counts as a "genuine prospective customer"?',
    a: 'A genuine prospect matches your requested industry and service area, is not on your exclusion list, has verified active web/email DNS reachability where applicable, and passes both AI fit scoring and human QA review.',
  },
  {
    q: 'How does Pay-Per-Accepted-Lead billing work?',
    a: 'When a batch is delivered, you have 72 hours to review each lead. You only pay for accepted leads. Approved disputes are never billed and trigger a free replacement lead.',
  },
  {
    q: 'When should I choose a Monthly Package instead?',
    a: 'Choose a Monthly Package if your sales team wants predictable recurring delivery (40 or 80 verified leads per month) at a lower effective per-lead unit cost.',
  },
];

export const HomePage: React.FC = () => {
  const [packages, setPackages] = useState<ServicePackage[]>(DEFAULT_PUBLIC_CATALOG);

  useEffect(() => {
    let mounted = true;
    async function fetchCatalog() {
      if (!isBackendConfigured()) return;
      const res = await apiClient.getPublicCatalog();
      if (mounted && res.ok && res.data?.packages?.length) {
        setPackages(res.data.packages.filter((p) => p.active));
      }
    }
    void fetchCatalog();
    return () => {
      mounted = false;
    };
  }, []);

  return (
    <div className="flex flex-col">
      {/* HERO SECTION */}
      <section className="relative overflow-hidden border-b border-slate-200/80 bg-gradient-to-b from-white via-slate-50 to-slate-100/70 py-14 sm:py-20">
        <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-12 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
          <div className="lg:col-span-7">
            <Badge tone="info" className="mb-4">
              <MapPin className="h-3.5 w-3.5" />
              Service-Area Targeted B2B Prospecting
            </Badge>
            <h1 className="text-3xl leading-tight font-extrabold tracking-tight text-slate-900 sm:text-5xl">
              Request 20 Genuine Prospective Customers in Your Service Area.
            </h1>
            <p className="mt-5 max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg">
              Stop burning budget on broad ad clicks or stale contact lists. Our AI researches,
              technically verifies, and qualifies local prospects against your exact Ideal Customer
              Profile—delivered ready for outreach.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
              <Link to="/register">
                <Button
                  size="lg"
                  className="w-full sm:w-auto"
                  rightIcon={<ArrowRight className="h-4 w-4" />}
                >
                  Request 20 Verified Leads
                </Button>
              </Link>
              <Link to="/pricing">
                <Button variant="outline" size="lg" className="w-full sm:w-auto">
                  Explore Pricing &amp; Packages
                </Button>
              </Link>
            </div>
            <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-medium text-slate-600 sm:text-sm">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                Pay per accepted lead or monthly package
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                HTTP + MX DNS + AI Fit Scoring
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                72-hour dispute &amp; replacement guarantee
              </span>
            </div>
          </div>

          {/* Bespoke Inline SVG Hero Illustration */}
          <div className="lg:col-span-5">
            <Card padding="md" className="border-blue-100 bg-white shadow-lg">
              <svg
                viewBox="0 0 420 340"
                className="h-auto w-full"
                role="img"
                aria-label="Illustration of AI research, technical verification, and 20-lead delivery pipeline"
              >
                <defs>
                  <linearGradient id="heroCardGrad" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#EFF6FF" />
                    <stop offset="100%" stopColor="#ECFDF5" />
                  </linearGradient>
                </defs>
                <rect x="8" y="8" width="404" height="324" rx="20" fill="url(#heroCardGrad)" />
                {/* Step 1 Node */}
                <rect x="28" y="28" width="364" height="66" rx="14" fill="#FFFFFF" stroke="#CBD5E1" />
                <circle cx="58" cy="61" r="16" fill="#DBEAFE" />
                <text x="58" y="66" textAnchor="middle" fontSize="13" fontWeight="700" fill="#1D4ED8">
                  1
                </text>
                <text x="86" y="55" fontSize="13" fontWeight="700" fill="#0F172A">
                  Service Area &amp; ICP Intake
                </text>
                <text x="86" y="74" fontSize="11" fill="#475569">
                  Target: 20 Local Prospects • Exclusions Applied
                </text>

                {/* Connector */}
                <line x1="210" y1="94" x2="210" y2="118" stroke="#94A3B8" strokeWidth="2" strokeDasharray="4 3" />

                {/* Step 2 Node */}
                <rect x="28" y="118" width="364" height="86" rx="14" fill="#FFFFFF" stroke="#93C5FD" />
                <circle cx="58" cy="161" r="16" fill="#1D4ED8" />
                <text x="58" y="166" textAnchor="middle" fontSize="13" fontWeight="700" fill="#FFFFFF">
                  AI
                </text>
                <text x="86" y="148" fontSize="13" fontWeight="700" fill="#0F172A">
                  Automated Verification &amp; Scoring
                </text>
                <rect x="86" y="160" width="84" height="24" rx="8" fill="#ECFDF5" />
                <text x="128" y="176" textAnchor="middle" fontSize="10" fontWeight="600" fill="#047857">
                  HTTP 200 OK
                </text>
                <rect x="178" y="160" width="84" height="24" rx="8" fill="#ECFDF5" />
                <text x="220" y="176" textAnchor="middle" fontSize="10" fontWeight="600" fill="#047857">
                  MX DNS Valid
                </text>
                <rect x="270" y="160" width="102" height="24" rx="8" fill="#EFF6FF" />
                <text x="321" y="176" textAnchor="middle" fontSize="10" fontWeight="600" fill="#1D4ED8">
                  Human QA Gate
                </text>

                {/* Connector */}
                <line x1="210" y1="204" x2="210" y2="228" stroke="#94A3B8" strokeWidth="2" strokeDasharray="4 3" />

                {/* Step 3 Node */}
                <rect x="28" y="228" width="364" height="80" rx="14" fill="#0F172A" />
                <text x="50" y="258" fontSize="13" fontWeight="700" fill="#FFFFFF">
                  Verified Batch Delivered to Vault
                </text>
                <text x="50" y="278" fontSize="11" fill="#CBD5E1">
                  Outreach Opener • 72h Acceptance Window
                </text>
                <rect x="286" y="246" width="88" height="36" rx="10" fill="#059669" />
                <text x="330" y="269" textAnchor="middle" fontSize="12" fontWeight="700" fill="#FFFFFF">
                  20 Ready
                </text>
              </svg>
            </Card>
          </div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section className="mx-auto w-full max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <Badge tone="neutral">Built for Accountability</Badge>
          <h2 className="mt-3 text-2xl font-extrabold text-slate-900 sm:text-3xl">
            How We Turn Your Service Area Into Verified Pipeline
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">
            Every batch combines automated technical checks, Gemini AI ICP qualification, and a
            mandatory human QA gate before you review or pay.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {HOW_IT_WORKS_STEPS.map((item) => {
            const Icon = item.icon;
            return (
              <Card key={item.step} padding="md" className="relative flex flex-col gap-3">
                <div className="flex items-center justify-between">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
                    <Icon className="h-5 w-5" />
                  </span>
                  <span className="text-xs font-extrabold text-slate-300">{item.step}</span>
                </div>
                <h3 className="text-base font-bold text-slate-900">{item.title}</h3>
                <p className="text-sm leading-relaxed text-slate-600">{item.description}</p>
              </Card>
            );
          })}
        </div>
      </section>

      {/* SERVICE PACKAGES PREVIEW */}
      <section className="border-y border-slate-200 bg-white py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <Badge tone="info">Flexible Revenue Models</Badge>
              <h2 className="mt-3 text-2xl font-extrabold text-slate-900 sm:text-3xl">
                Pay Per Accepted Lead or Monthly Quota
              </h2>
              <p className="mt-2 max-w-2xl text-sm text-slate-600 sm:text-base">
                Start with a single 20-lead validation batch or lock in consistent monthly prospect
                flow at reduced unit pricing.
              </p>
            </div>
            <Link to="/pricing">
              <Button variant="outline" rightIcon={<ArrowRight className="h-4 w-4" />}>
                Compare All Options &amp; Calculator
              </Button>
            </Link>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-3">
            {packages.map((pkg) => (
              <Card
                key={pkg.packageId}
                padding="lg"
                className={`flex flex-col justify-between ${
                  pkg.packageId === 'PKG_MONTHLY_GROWTH_40'
                    ? 'border-blue-600 ring-1 ring-blue-600'
                    : ''
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <Badge tone={pkg.billingType === 'PER_LEAD' ? 'info' : 'success'}>
                      {pkg.billingType === 'PER_LEAD' ? 'Pay Per Accepted Lead' : 'Monthly Package'}
                    </Badge>
                    <span className="text-xs font-semibold text-slate-500">
                      {pkg.leadQuota} Leads
                    </span>
                  </div>
                  <h3 className="mt-3 text-lg font-bold text-slate-900">{pkg.name}</h3>
                  <div className="mt-4 flex items-baseline gap-1.5">
                    <span className="text-3xl font-extrabold text-slate-900 tabular-nums">
                      {pkg.billingType === 'PER_LEAD'
                        ? formatCurrency(pkg.unitPrice, pkg.currency)
                        : formatCurrency(pkg.monthlyPrice, pkg.currency)}
                    </span>
                    <span className="text-sm text-slate-500">
                      {pkg.billingType === 'PER_LEAD' ? '/ accepted lead' : '/ month'}
                    </span>
                  </div>
                  <ul className="mt-5 space-y-2.5 text-sm text-slate-600">
                    {pkg.features.map((feat, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-6 flex flex-col gap-2 pt-4">
                  <Link to={`/services/${pkg.packageId}`}>
                    <Button variant="outline" className="w-full">
                      View Scope &amp; Eligibility
                    </Button>
                  </Link>
                  <Link to="/register">
                    <Button variant="primary" className="w-full">
                      Get Started
                    </Button>
                  </Link>
                </div>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* DIFFERENTIATORS & VERIFICATION STANDARDS */}
      <section className="mx-auto w-full max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
          <div>
            <Badge tone="success">Why Businesses Switch</Badge>
            <h2 className="mt-3 text-2xl font-extrabold text-slate-900 sm:text-3xl">
              Built to Eliminate Bad Leads Before They Reach Your Inbox
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">
              Most directories sell unverified contact dumps to dozens of competitors at once. We
              qualify every prospect specifically for your service territory and exclusion rules.
            </p>
            <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="rounded-xl border border-slate-200 bg-white p-4">
                <Globe className="h-5 w-5 text-blue-700" />
                <h3 className="mt-2 text-sm font-bold text-slate-900">Live Website Verification</h3>
                <p className="mt-1 text-xs text-slate-600">
                  Automated HTTP status checks confirm the business operates an active site.
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-4">
                <MailCheck className="h-5 w-5 text-emerald-600" />
                <h3 className="mt-2 text-sm font-bold text-slate-900">DNS MX Mail Check</h3>
                <p className="mt-1 text-xs text-slate-600">
                  Validates domain mail exchange records so outreach reaches real inboxes.
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-4">
                <Target className="h-5 w-5 text-blue-700" />
                <h3 className="mt-2 text-sm font-bold text-slate-900">Exclusion List Guard</h3>
                <p className="mt-1 text-xs text-slate-600">
                  Automatically filters out your existing clients and previously delivered leads.
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-4">
                <ShieldCheck className="h-5 w-5 text-emerald-600" />
                <h3 className="mt-2 text-sm font-bold text-slate-900">Free Replacement Loop</h3>
                <p className="mt-1 text-xs text-slate-600">
                  Approved disputes immediately credit your account and queue a fresh prospect.
                </p>
              </div>
            </div>
          </div>

          {/* Transparent Placeholder for Customer Testimonials (Rule: Never fabricate reviews) */}
          <Card padding="lg" className="flex flex-col justify-between bg-slate-900 text-white">
            <div>
              <Badge tone="warning">Verified Client Feedback Policy</Badge>
              <h3 className="mt-4 text-xl font-bold">
                Genuine Client Results Published Only After Verification
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-300">
                We never publish synthetic reviews or unverified case studies. Verified client
                testimonials and acceptance-rate benchmarks will appear here once approved by
                enrolled customers.
              </p>

              <div className="mt-6 rounded-xl border border-slate-700 bg-slate-800/80 p-4">
                <p className="text-xs font-semibold tracking-wider text-slate-400 uppercase">
                  Placeholder — Verified Client Review Slot
                </p>
                <p className="mt-2 text-sm text-slate-300 italic">
                  &ldquo;Reserved for verified feedback from an active business customer following
                  completion of their 20-lead delivery and 72-hour acceptance cycle.&rdquo;
                </p>
              </div>
            </div>

            <div className="mt-6 border-t border-slate-800 pt-5">
              <p className="text-xs text-slate-400">
                Want to evaluate lead quality firsthand with zero long-term lock-in?
              </p>
              <Link to="/register" className="mt-3 inline-block">
                <Button variant="primary" size="md" rightIcon={<ArrowRight className="h-4 w-4" />}>
                  Start With a 20-Lead Batch
                </Button>
              </Link>
            </div>
          </Card>
        </div>
      </section>

      {/* FAQ PREVIEW & BOTTOM CTA */}
      <section className="border-t border-slate-200 bg-white py-16">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <h2 className="text-2xl font-extrabold text-slate-900 sm:text-3xl">
              Frequently Asked Questions
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              Clear answers on lead quality, acceptance windows, and billing.
            </p>
          </div>

          <div className="mt-8 space-y-4">
            {HOME_FAQS.map((item) => (
              <Card key={item.q} padding="md">
                <h3 className="flex items-start gap-2.5 text-base font-bold text-slate-900">
                  <HelpCircle className="mt-0.5 h-5 w-5 shrink-0 text-blue-700" />
                  <span>{item.q}</span>
                </h3>
                <p className="mt-2 pl-7 text-sm leading-relaxed text-slate-600">{item.a}</p>
              </Card>
            ))}
          </div>

          <div className="mt-8 text-center">
            <Link to="/faqs">
              <Button variant="outline">Read All FAQs</Button>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
};
