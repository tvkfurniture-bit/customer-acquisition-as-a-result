import React, { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Calculator,
  CheckCircle2,
  ShieldCheck,
  Share2,
  Sparkles,
} from 'lucide-react';
import {
  APP_CONFIG,
  DEFAULT_PUBLIC_CATALOG,
  buildSocialShareUrl,
  formatCurrency,
  isBackendConfigured,
} from '../../config/appConfig';
import { apiClient } from '../../services/apiClient';
import type { ServicePackage } from '../../types';
import { Badge, Button, Card, Input } from '../../components/ui/CommonUI';

const PACKAGE_ELIGIBILITY_NOTES: Record<string, { summary: string; idealFor: string[]; sla: string }> = {
  PKG_PER_LEAD_20: {
    summary:
      'Designed for local and regional businesses that want to validate lead quality with zero monthly commitment—paying strictly for accepted prospects.',
    idealFor: [
      'Service businesses testing a new city, postcode, or territory',
      'Owners wanting 20 verified leads delivered on-demand without retainers',
      'Teams with clear ICP rules and an existing customer exclusion list',
    ],
    sla: 'Target initial delivery within 5 business days of campaign intake approval; 72-hour acceptance window per lead.',
  },
  PKG_MONTHLY_GROWTH_40: {
    summary:
      'Built for established sales teams needing a steady pipeline of 40 verified prospects every month across two 20-lead delivery waves.',
    idealFor: [
      'Growing B2B or high-ticket home/commercial service providers',
      'Businesses wanting 20% lower unit lead cost than pay-per-lead',
      'Teams requiring pause/resume flexibility and automated renewal reminders',
    ],
    sla: 'Monthly 40-lead allocation delivered in bi-weekly 20-lead waves; automatic replacement credits for valid disputes.',
  },
  PKG_MONTHLY_SCALE_80: {
    summary:
      'High-volume multi-zone prospecting plan delivering 80 verified prospective customers per month with tailored ICP scoring weights.',
    idealFor: [
      'Multi-territory regional operators and commercial agencies',
      'Dedicated outbound reps requiring continuous verified prospect flow',
      'Businesses prioritizing the lowest effective cost per verified lead',
    ],
    sla: '80 verified leads/month across prioritized service zones with Google Drive PDF statements and priority QA.',
  },
};

export const ServicesAndPricingPage: React.FC = () => {
  const { packageId } = useParams<{ packageId?: string }>();
  const [packages, setPackages] = useState<ServicePackage[]>(DEFAULT_PUBLIC_CATALOG);

  // Deterministic Cost & Break-Even Calculator State
  const [desiredLeads, setDesiredLeads] = useState<number>(20);
  const [avgCustomerValue, setAvgCustomerValue] = useState<number>(1500);
  const [assumedCloseRatePct, setAssumedCloseRatePct] = useState<number>(10);

  useEffect(() => {
    let active = true;
    async function loadCatalog() {
      if (!isBackendConfigured()) return;
      const res = await apiClient.getPublicCatalog();
      if (active && res.ok && res.data?.packages?.length) {
        setPackages(res.data.packages.filter((p) => p.active));
      }
    }
    void loadCatalog();
    return () => {
      active = false;
    };
  }, []);

  const selectedPackage = useMemo(() => {
    if (!packageId) return null;
    return packages.find((p) => p.packageId === packageId) ?? packages[0] ?? null;
  }, [packageId, packages]);

  // Deterministic math for calculator
  const perLeadUnit = packages.find((p) => p.billingType === 'PER_LEAD')?.unitPrice ?? 25;
  const growthPkg = packages.find((p) => p.packageId === 'PKG_MONTHLY_GROWTH_40');
  const monthlyEffectiveUnit = growthPkg
    ? growthPkg.monthlyPrice / Math.max(1, growthPkg.leadQuota)
    : 18.75;

  const safeLeads = Math.max(1, Math.min(500, Number(desiredLeads) || 20));
  const safeDealVal = Math.max(100, Number(avgCustomerValue) || 1500);
  const safeCloseRate = Math.max(1, Math.min(100, Number(assumedCloseRatePct) || 10));

  const perLeadTotalCost = safeLeads * perLeadUnit;
  const monthlyEquivalentCost = safeLeads * monthlyEffectiveUnit;
  const estimatedCustomersAtAssumedRate = (safeLeads * safeCloseRate) / 100;
  const estimatedGrossRevenue = estimatedCustomersAtAssumedRate * safeDealVal;
  const breakEvenDealsNeeded = Math.ceil(perLeadTotalCost / safeDealVal);

  const shareUrl = typeof window !== 'undefined' ? window.location.href : '';
  const shareText = selectedPackage
    ? `${selectedPackage.name} — ${APP_CONFIG.brandName}`
    : `${APP_CONFIG.brandName} — Verified Prospective Customers`;

  // ---------------- DETAILED SERVICE VIEW (/services/:packageId) ----------------
  if (packageId && selectedPackage) {
    const meta = PACKAGE_ELIGIBILITY_NOTES[selectedPackage.packageId] ?? {
      summary:
        'Verified prospect delivery tailored to your industry, service area, and Ideal Customer Profile.',
      idealFor: ['Local & regional B2B or high-value service businesses'],
      sla: `${selectedPackage.reviewWindowHours}-hour acceptance window with free replacement for approved disputes.`,
    };
    const related = packages.filter((p) => p.packageId !== selectedPackage.packageId);

    return (
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
        <Link
          to="/pricing"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-700 hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to All Services &amp; Pricing
        </Link>

        <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-3">
          <div className="space-y-6 lg:col-span-2">
            <Card padding="lg">
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone={selectedPackage.billingType === 'PER_LEAD' ? 'info' : 'success'}>
                  {selectedPackage.billingType === 'PER_LEAD'
                    ? 'Pay-Per-Accepted-Lead'
                    : 'Monthly Package'}
                </Badge>
                <Badge tone="neutral">{selectedPackage.leadQuota} Verified Leads</Badge>
              </div>
              <h1 className="mt-4 text-2xl font-extrabold text-slate-900 sm:text-3xl">
                {selectedPackage.name}
              </h1>
              <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">
                {meta.summary}
              </p>

              <div className="mt-6 border-t border-slate-100 pt-6">
                <h2 className="text-base font-bold text-slate-900">Included Deliverables</h2>
                <ul className="mt-3 space-y-2.5 text-sm text-slate-700">
                  {selectedPackage.features.map((feat, i) => (
                    <li key={i} className="flex items-start gap-2.5">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-6 border-t border-slate-100 pt-6">
                <h2 className="text-base font-bold text-slate-900">Eligibility &amp; Ideal Fit</h2>
                <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm text-slate-600">
                  {meta.idealFor.map((item, i) => (
                    <li key={i}>{item}</li>
                  ))}
                </ul>
              </div>

              <div className="mt-6 rounded-xl border border-blue-100 bg-blue-50/60 p-4">
                <p className="flex items-center gap-2 text-xs font-bold text-blue-900 uppercase">
                  <ShieldCheck className="h-4 w-4 text-blue-700" />
                  Service Level &amp; Replacement Guarantee
                </p>
                <p className="mt-1.5 text-sm text-slate-700">{meta.sla}</p>
              </div>
            </Card>
          </div>

          <div className="space-y-6">
            <Card padding="lg" className="border-blue-200">
              <p className="text-xs font-bold tracking-wider text-slate-500 uppercase">
                Package Rate
              </p>
              <div className="mt-2 flex items-baseline gap-1.5">
                <span className="text-4xl font-extrabold text-slate-900 tabular-nums">
                  {selectedPackage.billingType === 'PER_LEAD'
                    ? formatCurrency(selectedPackage.unitPrice, selectedPackage.currency)
                    : formatCurrency(selectedPackage.monthlyPrice, selectedPackage.currency)}
                </span>
                <span className="text-sm text-slate-500">
                  {selectedPackage.billingType === 'PER_LEAD' ? '/ accepted lead' : '/ month'}
                </span>
              </div>
              <p className="mt-2 text-xs text-slate-500">
                Review window: {selectedPackage.reviewWindowHours} hours per batch.
              </p>

              <div className="mt-6 flex flex-col gap-2.5">
                <Link to="/register">
                  <Button
                    variant="primary"
                    size="lg"
                    className="w-full"
                    rightIcon={<ArrowRight className="h-4 w-4" />}
                  >
                    Start With This Plan
                  </Button>
                </Link>
                <Link to="/contact">
                  <Button variant="outline" size="md" className="w-full">
                    Ask a Pre-Sales Question
                  </Button>
                </Link>
              </div>

              <div className="mt-6 border-t border-slate-100 pt-4">
                <p className="flex items-center gap-1.5 text-xs font-semibold text-slate-600">
                  <Share2 className="h-3.5 w-3.5" />
                  Share This Package
                </p>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {(['linkedin', 'x', 'facebook', 'whatsapp'] as const).map((platform) => (
                    <a
                      key={platform}
                      href={buildSocialShareUrl(platform, shareUrl, shareText)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 capitalize hover:bg-slate-50"
                    >
                      {platform === 'x' ? 'X' : platform}
                    </a>
                  ))}
                </div>
              </div>
            </Card>

            {related.length > 0 && (
              <Card padding="md">
                <h3 className="text-sm font-bold text-slate-900">Other Available Plans</h3>
                <div className="mt-3 space-y-2.5">
                  {related.map((rel) => (
                    <Link
                      key={rel.packageId}
                      to={`/services/${rel.packageId}`}
                      className="block rounded-xl border border-slate-200 p-3 transition-colors hover:border-blue-400 hover:bg-blue-50/40"
                    >
                      <p className="text-sm font-semibold text-slate-900">{rel.name}</p>
                      <p className="mt-0.5 text-xs text-slate-600">
                        {rel.billingType === 'PER_LEAD'
                          ? `${formatCurrency(rel.unitPrice, rel.currency)} / accepted lead`
                          : `${formatCurrency(rel.monthlyPrice, rel.currency)} / month (${rel.leadQuota} leads)`}
                      </p>
                    </Link>
                  ))}
                </div>
              </Card>
            )}
          </div>
        </div>
      </div>
    );
  }

  // ---------------- SERVICES & PRICING OVERVIEW (/pricing) ----------------
  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-3xl text-center">
        <Badge tone="info">Transparent Outcome-Aligned Pricing</Badge>
        <h1 className="mt-3 text-3xl font-extrabold text-slate-900 sm:text-4xl">
          Pay Per Accepted Lead or Monthly Package
        </h1>
        <p className="mt-3 text-base text-slate-600">
          Start with a 20-lead validation batch and pay only for accepted prospects, or choose a
          monthly package for lower unit pricing and recurring pipeline.
        </p>
      </div>

      {/* Packages Grid */}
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
              <div className="flex items-center justify-between">
                <Badge tone={pkg.billingType === 'PER_LEAD' ? 'info' : 'success'}>
                  {pkg.billingType === 'PER_LEAD' ? 'Per Accepted Lead' : 'Monthly Package'}
                </Badge>
                <span className="text-xs font-semibold text-slate-500">
                  {pkg.leadQuota} Verified Leads
                </span>
              </div>
              <h2 className="mt-3 text-xl font-bold text-slate-900">{pkg.name}</h2>
              <div className="mt-4 flex items-baseline gap-1.5">
                <span className="text-4xl font-extrabold text-slate-900 tabular-nums">
                  {pkg.billingType === 'PER_LEAD'
                    ? formatCurrency(pkg.unitPrice, pkg.currency)
                    : formatCurrency(pkg.monthlyPrice, pkg.currency)}
                </span>
                <span className="text-sm text-slate-500">
                  {pkg.billingType === 'PER_LEAD' ? '/ accepted lead' : '/ month'}
                </span>
              </div>
              {pkg.billingType === 'MONTHLY' && (
                <p className="mt-1 text-xs font-medium text-emerald-700">
                  Effective rate: {formatCurrency(pkg.monthlyPrice / Math.max(1, pkg.leadQuota), pkg.currency)} / lead
                </p>
              )}

              <ul className="mt-6 space-y-2.5 text-sm text-slate-600">
                {pkg.features.map((feat, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-8 flex flex-col gap-2">
              <Link to={`/services/${pkg.packageId}`}>
                <Button variant="outline" className="w-full">
                  Full Scope &amp; Eligibility
                </Button>
              </Link>
              <Link to="/register">
                <Button variant="primary" className="w-full">
                  Request Leads Now
                </Button>
              </Link>
            </div>
          </Card>
        ))}
      </div>

      {/* Deterministic Cost & Break-Even Calculator */}
      <Card padding="lg" className="mt-14 border-slate-200 bg-white">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <Badge tone="neutral">
              <Calculator className="h-3.5 w-3.5" />
              Deterministic Cost Estimator
            </Badge>
            <h2 className="mt-3 text-2xl font-extrabold text-slate-900">
              Calculate Your Acquisition Cost &amp; Break-Even
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Adjust your target lead volume, average customer lifetime value, and assumed close
              rate to compare billing models transparently.
            </p>

            <div className="mt-6 space-y-4">
              <Input
                label="Verified Leads Requested"
                type="number"
                min={1}
                max={500}
                value={desiredLeads}
                onChange={(e) => setDesiredLeads(Number(e.target.value))}
                helperText="Standard single request batch is 20 prospective customers."
              />
              <Input
                label="Your Average Deal / Customer Value (USD)"
                type="number"
                min={100}
                step={50}
                value={avgCustomerValue}
                onChange={(e) => setAvgCustomerValue(Number(e.target.value))}
              />
              <Input
                label="Your Assumed Sales Close Rate (%)"
                type="number"
                min={1}
                max={100}
                value={assumedCloseRatePct}
                onChange={(e) => setAssumedCloseRatePct(Number(e.target.value))}
                helperText="Scenario assumption only — not a sales guarantee."
              />
            </div>
          </div>

          <div className="flex flex-col justify-between rounded-2xl bg-slate-900 p-6 text-white lg:col-span-7 sm:p-8">
            <div>
              <p className="flex items-center gap-1.5 text-xs font-bold tracking-wider text-blue-300 uppercase">
                <Sparkles className="h-4 w-4" />
                Deterministic Calculation Summary ({safeLeads} Accepted Leads)
              </p>

              <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="rounded-xl border border-slate-700 bg-slate-800/80 p-4">
                  <p className="text-xs text-slate-400">Pay-Per-Accepted-Lead Cost</p>
                  <p className="mt-1 text-2xl font-extrabold text-white tabular-nums">
                    {formatCurrency(perLeadTotalCost)}
                  </p>
                  <p className="mt-1 text-xs text-slate-400">
                    {safeLeads} leads × {formatCurrency(perLeadUnit)}
                  </p>
                </div>

                <div className="rounded-xl border border-emerald-700/60 bg-emerald-950/50 p-4">
                  <p className="text-xs text-emerald-300">Monthly Growth Unit Equivalent</p>
                  <p className="mt-1 text-2xl font-extrabold text-white tabular-nums">
                    {formatCurrency(monthlyEquivalentCost)}
                  </p>
                  <p className="mt-1 text-xs text-emerald-300">
                    Saves {formatCurrency(Math.max(0, perLeadTotalCost - monthlyEquivalentCost))} vs
                    per-lead rate
                  </p>
                </div>

                <div className="rounded-xl border border-slate-700 bg-slate-800/80 p-4">
                  <p className="text-xs text-slate-400">Break-Even Customers Needed</p>
                  <p className="mt-1 text-2xl font-extrabold text-white tabular-nums">
                    {breakEvenDealsNeeded} deal{breakEvenDealsNeeded === 1 ? '' : 's'}
                  </p>
                  <p className="mt-1 text-xs text-slate-400">
                    At {formatCurrency(safeDealVal)} average deal value
                  </p>
                </div>

                <div className="rounded-xl border border-slate-700 bg-slate-800/80 p-4">
                  <p className="text-xs text-slate-400">Scenario Revenue (@ {safeCloseRate}% close)</p>
                  <p className="mt-1 text-2xl font-extrabold text-white tabular-nums">
                    {formatCurrency(estimatedGrossRevenue)}
                  </p>
                  <p className="mt-1 text-xs text-slate-400">
                    ~{estimatedCustomersAtAssumedRate.toFixed(1)} closed customers
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-6 flex flex-col justify-between gap-3 border-t border-slate-800 pt-5 sm:flex-row sm:items-center">
              <p className="text-xs text-slate-400">
                Figures reflect deterministic arithmetic from your inputs and published package
                rates.
              </p>
              <Link to="/register">
                <Button variant="primary" size="md">
                  Request 20 Leads
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
};
