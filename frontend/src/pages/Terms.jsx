import { Helmet } from 'react-helmet-async';
import Nav from '../components/Nav';
import Footer from '../components/Footer';

const sections = [
  { id: 'acceptance', title: '1. Acceptance of Terms' },
  { id: 'acceptable-use', title: '2. Acceptable Use' },
  { id: 'subscription', title: '3. Subscription Terms' },
  { id: 'refunds', title: '4. Refund Policy' },
  { id: 'liability', title: '5. Limitation of Liability' },
  { id: 'changes', title: '6. Changes to These Terms' },
];

const Terms = () => (
  <div className="min-h-screen bg-bg-primary flex flex-col transition-colors duration-300">
    <Helmet>
      <title>Terms of Service — Transcriber Pro</title>
      <meta name="description" content="The terms and conditions governing your use of Transcriber Pro." />
    </Helmet>
    <Nav />

    <div className="flex-1 max-w-3xl mx-auto w-full px-4 py-12">
      <h1 className="text-3xl font-bold text-text-primary mb-2">Terms of Service</h1>
      <p className="text-sm text-text-tertiary mb-8">Last updated: May 26, 2026</p>

      <nav className="bg-bg-secondary rounded-xl border border-border-secondary p-5 mb-10">
        <p className="text-sm font-semibold text-text-primary mb-3">Contents</p>
        <ul className="space-y-1.5">
          {sections.map((s) => (
            <li key={s.id}>
              <a href={`#${s.id}`} className="text-sm text-accent hover:underline">{s.title}</a>
            </li>
          ))}
        </ul>
      </nav>

      <div className="space-y-8 text-text-secondary leading-relaxed">
        <section id="acceptance">
          <h2 className="text-xl font-semibold text-text-primary mb-3">1. Acceptance of Terms</h2>
          <p>
            By accessing or using Transcriber Pro, you agree to be bound by these Terms of Service.
            If you do not agree, you may not use the service.
          </p>
        </section>

        <section id="acceptable-use">
          <h2 className="text-xl font-semibold text-text-primary mb-3">2. Acceptable Use</h2>
          <p>
            You agree to use Transcriber Pro only for lawful purposes. You must have the right to
            upload and transcribe any audio you submit. You may not use the service to process content
            that is illegal, infringing, or that violates the privacy of others. We reserve the right
            to suspend accounts that abuse the service.
          </p>
        </section>

        <section id="subscription">
          <h2 className="text-xl font-semibold text-text-primary mb-3">3. Subscription Terms</h2>
          <p>
            The Free plan includes a limited number of transcriptions per month. Paid plans are billed
            on a recurring basis until cancelled. You may cancel at any time; access to paid features
            continues until the end of the current billing period.
          </p>
        </section>

        <section id="refunds">
          <h2 className="text-xl font-semibold text-text-primary mb-3">4. Refund Policy</h2>
          <p>
            Subscription fees are generally non-refundable. If you believe you were charged in error,
            contact support within 14 days and we will review your request in good faith.
          </p>
        </section>

        <section id="liability">
          <h2 className="text-xl font-semibold text-text-primary mb-3">5. Limitation of Liability</h2>
          <p>
            Transcriber Pro is provided "as is" without warranties of any kind. Transcription accuracy
            is not guaranteed. To the maximum extent permitted by law, we are not liable for any
            indirect, incidental or consequential damages arising from your use of the service.
          </p>
        </section>

        <section id="changes">
          <h2 className="text-xl font-semibold text-text-primary mb-3">6. Changes to These Terms</h2>
          <p>
            We may update these Terms from time to time. Continued use of the service after changes
            take effect constitutes acceptance of the revised Terms.
          </p>
        </section>
      </div>
    </div>

    <Footer />
  </div>
);

export default Terms;
