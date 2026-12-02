import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  Database,
  Globe,
  HelpCircle,
  Lock,
  Mail,
  MailCheck,
  Send,
  ShieldCheck,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import { APP_CONFIG } from '../../config/appConfig';
import { useToast } from '../../context/ToastContext';
import { apiClient } from '../../services/apiClient';
import { Badge, Button, Card, ErrorBanner, Input, Textarea } from '../../components/ui/CommonUI';

// ---------------- ABOUT PAGE ----------------
export const AboutPage: React.FC = () => (
  <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
    <Badge tone="info">About {APP_CONFIG.brandName}</Badge>
    <h1 className="mt-3 text-3xl font-extrabold text-slate-900 sm:text-4xl">
      Built Around One Metric: Verified, Accepted Prospective Customers
    </h1>
    <p className="mt-4 text-base leading-relaxed text-slate-600">
      Traditional lead generation forces local and regional businesses to fund ad clicks, agencies,
      or unverified directory exports before knowing whether a single prospect is actually in their
      service area or reachable. {APP_CONFIG.brandName} reverses that risk by pairing AI
      qualification with technical verification and a transparent 72-hour acceptance guarantee.
    </p>

    <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-3">
      <Card padding="md">
        <ShieldCheck className="h-6 w-6 text-blue-700" />
        <h2 className="mt-3 text-base font-bold text-slate-900">Outcome Accountability</h2>
        <p className="mt-1.5 text-sm text-slate-600">
          Pay strictly for accepted leads or subscribe to a predictable monthly quota with free
          replacements for valid disputes.
        </p>
      </Card>
      <Card padding="md">
        <Sparkles className="h-6 w-6 text-emerald-600" />
        <h2 className="mt-3 text-base font-bold text-slate-900">AI + Human QA Hybrid</h2>
        <p className="mt-1.5 text-sm text-slate-600">
          AI accelerates research and ICP scoring; mandatory human QA review prevents hallucinations
          before delivery.
        </p>
      </Card>
      <Card padding="md">
        <Lock className="h-6 w-6 text-blue-700" />
        <h2 className="mt-3 text-base font-bold text-slate-900">Tenant Data Isolation</h2>
        <p className="mt-1.5 text-sm text-slate-600">
          Your exclusion lists, service territory, and delivered leads remain isolated to your
          account—never resold in bulk dumps.
        </p>
      </Card>
    </div>

    <Card padding="lg" className="mt-10 bg-slate-900 text-white">
      <h2 className="text-xl font-bold">Ready to test your first 20-lead batch?</h2>
      <p className="mt-2 text-sm text-slate-300">
        Create your client account in under two minutes and submit your target service area and ICP.
      </p>
      <div className="mt-5 flex flex-wrap gap-3">
        <Link to="/register">
          <Button variant="primary" rightIcon={<ArrowRight className="h-4 w-4" />}>
            Request 20 Verified Leads
          </Button>
        </Link>
        <Link to="/pricing">
          <Button variant="outline" className="border-slate-600 bg-slate-800 text-white hover:bg-slate-700">
            View Pricing
          </Button>
        </Link>
      </div>
    </Card>
  </div>
);

// ---------------- HOW IT WORKS PAGE ----------------
export const HowItWorksPage: React.FC = () => {
  const stages = [
    {
      num: '1',
      title: 'Campaign & Service-Area Intake',
      icon: ClipboardCheck,
      desc: 'You submit a request (default: 20 prospective customers) detailing your industry, target city/region and radius, Ideal Customer Profile criteria, and existing-client exclusion list.',
    },
    {
      num: '2',
      title: 'Exclusion & Deduplication Filtering',
      icon: Database,
      desc: 'Our backend automatically cross-checks candidate prospects against your exclusion domains and previously delivered leads so you never receive duplicates.',
    },
    {
      num: '3',
      title: 'Automated HTTP & Email MX Verification',
      icon: Globe,
      desc: 'Every candidate domain is tested for live website HTTP availability and valid DNS Mail Exchange (MX) records before qualification.',
    },
    {
      num: '4',
      title: 'Gemini AI ICP Fit Scoring & Outreach Drafting',
      icon: Sparkles,
      desc: 'Google Gemini evaluates non-PII prospect criteria against your ICP, assigns a 0–100 fit score, summarizes why the prospect matches, and drafts a customized outreach opener.',
    },
    {
      num: '5',
      title: 'Mandatory Human QA Sign-Off',
      icon: UserCheck,
      desc: 'An operations specialist inspects the scored batch and delivers verified prospects to your Lead Vault with a single summary alert and calendar deadline.',
    },
    {
      num: '6',
      title: '72-Hour Review & Free Replacement Loop',
      icon: MailCheck,
      desc: 'Accept valid leads or file a structured dispute within 72 hours. Approved disputes automatically credit your invoice and queue a fresh replacement prospect.',
    },
  ];

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="text-center">
        <Badge tone="info">End-to-End Verification Pipeline</Badge>
        <h1 className="mt-3 text-3xl font-extrabold text-slate-900 sm:text-4xl">
          How {APP_CONFIG.brandName} Works
        </h1>
        <p className="mx-auto mt-3 max-w-2xl text-base text-slate-600">
          Six deterministic stages ensure every lead in your vault is relevant, reachable, and
          accountable.
        </p>
      </div>

      <div className="mt-10 space-y-4">
        {stages.map((s) => {
          const Icon = s.icon;
          return (
            <Card key={s.num} padding="md" className="flex flex-col gap-4 sm:flex-row sm:items-start">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-700 text-sm font-extrabold text-white">
                {s.num}
              </div>
              <div className="flex-1">
                <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
                  <Icon className="h-5 w-5 text-blue-700" />
                  <span>{s.title}</span>
                </h2>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{s.desc}</p>
              </div>
            </Card>
          );
        })}
      </div>

      <div className="mt-10 text-center">
        <Link to="/register">
          <Button size="lg" rightIcon={<ArrowRight className="h-4 w-4" />}>
            Create Your First 20-Lead Request
          </Button>
        </Link>
      </div>
    </div>
  );
};

// ---------------- FAQ PAGE ----------------
export const FAQPage: React.FC = () => {
  const [query, setQuery] = useState('');
  const faqs = [
    {
      category: 'Lead Quality & Verification',
      q: 'How are leads verified before delivery?',
      a: 'Each prospect passes duplicate/exclusion filtering, live HTTP website reachability checks, DNS MX email domain validation, Gemini AI ICP scoring, and human QA approval prior to release.',
    },
    {
      category: 'Lead Quality & Verification',
      q: 'Can I request a batch size other than 20 leads?',
      a: 'Yes. Twenty prospective customers is our standard validation batch, and you can choose 20-lead Pay-Per-Accepted-Lead requests or 40/80-lead Monthly Packages.',
    },
    {
      category: 'Disputes & Replacements',
      q: 'What happens if a delivered lead is outside my service area or bounces?',
      a: 'Click "Dispute / Replace" in your Lead Vault within 72 hours of delivery, select the reason code, and provide brief details. Once approved by our QA team, you are not charged and a replacement lead is queued.',
    },
    {
      category: 'Disputes & Replacements',
      q: 'What happens after the 72-hour review window expires?',
      a: 'You receive a reminder before expiry. Unchallenged leads automatically transition to Accepted after 72 hours so billing remains predictable.',
    },
    {
      category: 'Billing & Subscriptions',
      q: 'How do invoices and payments work?',
      a: 'Invoices are calculated deterministically from accepted leads (minus approved credits and referral discounts) or monthly package fees. PDF statements are generated in Google Drive and emailed directly to you.',
    },
    {
      category: 'Billing & Subscriptions',
      q: 'Can I pause or cancel a Monthly Package?',
      a: 'Yes. Inside your Billing & Subscriptions portal, you can pause, resume, or cancel your recurring subscription anytime without penalty.',
    },
    {
      category: 'Privacy & AI',
      q: 'Is my private customer list or billing data shared with AI models?',
      a: 'Never. Only anonymized ICP criteria and public business attributes are evaluated by Gemini AI. Passwords, invoices, and private exclusion lists stay isolated inside our secure Google Sheets database.',
    },
  ];

  const filtered = faqs.filter(
    (f) =>
      f.q.toLowerCase().includes(query.toLowerCase()) ||
      f.a.toLowerCase().includes(query.toLowerCase()) ||
      f.category.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="text-center">
        <Badge tone="neutral">Knowledge Base</Badge>
        <h1 className="mt-3 text-3xl font-extrabold text-slate-900 sm:text-4xl">
          Frequently Asked Questions
        </h1>
        <p className="mt-2 text-sm text-slate-600 sm:text-base">
          Everything you need to know about lead qualification, disputes, and packages.
        </p>
      </div>

      <div className="mt-8">
        <Input
          placeholder="Search questions (e.g., dispute, monthly, verification, billing)..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>

      <div className="mt-6 space-y-4">
        {filtered.map((item) => (
          <Card key={item.q} padding="md">
            <span className="text-[11px] font-bold tracking-wider text-blue-700 uppercase">
              {item.category}
            </span>
            <h2 className="mt-1 flex items-start gap-2 text-base font-bold text-slate-900">
              <HelpCircle className="mt-0.5 h-5 w-5 shrink-0 text-blue-700" />
              <span>{item.q}</span>
            </h2>
            <p className="mt-2 pl-7 text-sm leading-relaxed text-slate-600">{item.a}</p>
          </Card>
        ))}
        {filtered.length === 0 && (
          <Card padding="lg" className="text-center text-sm text-slate-500">
            No matching questions found. <Link to="/contact" className="font-semibold text-blue-700 hover:underline">Contact our team</Link> directly.
          </Card>
        )}
      </div>
    </div>
  );
};

// ---------------- CONTACT & SUPPORT PAGE ----------------
export const ContactSupportPage: React.FC = () => {
  const { showToast } = useToast();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [submittedTicketId, setSubmittedTicketId] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (name.trim().length < 2 || !email.includes('@') || message.trim().length < 10) {
      setError('Please enter your name, a valid email address, and a message (min 10 chars).');
      return;
    }

    setSubmitting(true);
    const res = await apiClient.submitPublicContact({
      name: name.trim(),
      email: email.trim(),
      subject: subject.trim() || 'General Inquiry',
      message: message.trim(),
    });
    setSubmitting(false);

    if (res.ok && res.data) {
      setSubmittedTicketId(res.data.ticketId);
      setName('');
      setEmail('');
      setSubject('');
      setMessage('');
      showToast('success', 'Inquiry submitted', `Reference #${res.data.ticketId}`);
    } else {
      setError(res.error ?? 'Unable to send message right now.');
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <Badge tone="info">Contact &amp; Pre-Sales Support</Badge>
          <h1 className="mt-3 text-3xl font-extrabold text-slate-900">Get in Touch</h1>
          <p className="mt-3 text-sm leading-relaxed text-slate-600">
            Have questions about targeting niche B2B industries, custom service areas, or monthly
            lead volume? Send us a direct inquiry and a specialist will respond promptly.
          </p>

          <Card padding="md" className="mt-6 space-y-3">
            <div className="flex items-start gap-3">
              <Mail className="mt-0.5 h-5 w-5 text-blue-700" />
              <div>
                <p className="text-xs font-bold text-slate-500 uppercase">Support Email</p>
                <p className="text-sm font-semibold text-slate-900">{APP_CONFIG.supportEmail}</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <CheckCircle2 className="mt-0.5 h-5 w-5 text-emerald-600" />
              <div>
                <p className="text-xs font-bold text-slate-500 uppercase">Existing Clients</p>
                <p className="text-xs text-slate-600">
                  For faster tracking on active campaigns or disputes,{' '}
                  <Link to="/login" className="font-semibold text-blue-700 hover:underline">
                    sign in to your portal
                  </Link>
                  .
                </p>
              </div>
            </div>
          </Card>
        </div>

        <Card padding="lg" className="lg:col-span-7">
          {submittedTicketId ? (
            <div className="py-6 text-center">
              <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-600" />
              <h2 className="mt-3 text-xl font-bold text-slate-900">Message Received</h2>
              <p className="mt-2 text-sm text-slate-600">
                Your support ticket reference is{' '}
                <span className="font-mono font-bold text-slate-900">{submittedTicketId}</span>. We
                have logged your inquiry and will reply via email.
              </p>
              <Button
                variant="outline"
                className="mt-6"
                onClick={() => setSubmittedTicketId(null)}
              >
                Send Another Message
              </Button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <h2 className="text-lg font-bold text-slate-900">Send a Support Message</h2>
              {error && <ErrorBanner message={error} />}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Input
                  label="Full Name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
                <Input
                  label="Business Email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
              <Input
                label="Subject"
                placeholder="e.g., Target industry feasibility in Phoenix metro"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
              />
              <Textarea
                label="Message"
                rows={4}
                placeholder="Tell us about your target service area, industry, or question..."
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                required
              />
              <Button
                type="submit"
                size="lg"
                isLoading={submitting}
                leftIcon={<Send className="h-4 w-4" />}
                className="w-full sm:w-auto"
              >
                Submit Inquiry
              </Button>
            </form>
          )}
        </Card>
      </div>
    </div>
  );
};

// ---------------- TERMS & PRIVACY PAGES ----------------
export const TermsPage: React.FC = () => (
  <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
    <Card padding="lg" className="space-y-4 text-sm leading-relaxed text-slate-700">
      <Badge tone="neutral">Legal Agreement</Badge>
      <h1 className="text-2xl font-extrabold text-slate-900 sm:text-3xl">Terms and Conditions</h1>
      <p className="text-xs text-slate-500">Effective Date: {new Date().getFullYear()}</p>

      <h2 className="pt-2 text-base font-bold text-slate-900">1. Service Scope</h2>
      <p>
        {APP_CONFIG.brandName} researches, qualifies, and delivers prospective business contacts
        matching the client&apos;s submitted service area, industry, and Ideal Customer Profile.
        While we verify technical reachability and ICP alignment, closed sales outcomes depend on
        client follow-up and commercial offer.
      </p>

      <h2 className="pt-2 text-base font-bold text-slate-900">
        2. 72-Hour Acceptance Window &amp; Disputes
      </h2>
      <p>
        Delivered leads enter a 72-hour review window. Clients may accept leads or file a structured
        dispute for out-of-area, duplicate/excluded, wrong-industry, or invalid-contact entries.
        Leads not disputed within 72 hours transition automatically to Accepted. Approved disputes
        are credited and replaced without additional charge.
      </p>

      <h2 className="pt-2 text-base font-bold text-slate-900">3. Billing &amp; Subscriptions</h2>
      <p>
        Pay-Per-Accepted-Lead campaigns bill deterministically based on accepted leads multiplied by
        the agreed unit rate, less applicable credits or referral discounts. Monthly Packages bill
        for the selected cycle quota and may be paused or cancelled prior to renewal.
      </p>
    </Card>
  </div>
);

export const PrivacyPage: React.FC = () => (
  <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
    <Card padding="lg" className="space-y-4 text-sm leading-relaxed text-slate-700">
      <Badge tone="neutral">Data Protection</Badge>
      <h1 className="text-2xl font-extrabold text-slate-900 sm:text-3xl">Privacy Policy</h1>
      <p className="text-xs text-slate-500">Effective Date: {new Date().getFullYear()}</p>

      <h2 className="pt-2 text-base font-bold text-slate-900">1. Information We Collect</h2>
      <p>
        We store account details (name, company, business email, phone, default service area),
        campaign specifications, exclusion lists, lead review decisions, and billing records solely
        to operate and audit your customer acquisition service.
      </p>

      <h2 className="pt-2 text-base font-bold text-slate-900">2. Security &amp; AI Boundary</h2>
      <p>
        Passwords are stored exclusively as salted iterative cryptographic hashes. Session tokens
        reside in browser session storage and expire automatically. Private client billing data and
        credentials are never transmitted to external AI APIs; AI qualification evaluates only
        non-sensitive prospect and ICP criteria.
      </p>

      <h2 className="pt-2 text-base font-bold text-slate-900">3. Data Isolation &amp; Support</h2>
      <p>
        Every customer account is strictly isolated on the backend. To request data export or
        account closure, contact {APP_CONFIG.supportEmail}.
      </p>
    </Card>
  </div>
);
