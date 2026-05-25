import { Helmet } from 'react-helmet-async';
import Nav from '../components/Nav';
import Footer from '../components/Footer';

const sections = [
  { id: 'data-collection', title: '1. Data We Collect' },
  { id: 'data-usage', title: '2. How We Use Your Data' },
  { id: 'data-storage', title: '3. Data Storage & Retention' },
  { id: 'third-party', title: '4. Third-Party Services' },
  { id: 'your-rights', title: '5. Your Rights (GDPR)' },
  { id: 'contact', title: '6. Contact Us' },
];

const Privacy = () => (
  <div className="min-h-screen bg-bg-primary flex flex-col transition-colors duration-300">
    <Helmet>
      <title>Privacy Policy — Transcriber Pro</title>
      <meta name="description" content="How Transcriber Pro collects, uses, stores and protects your personal data." />
    </Helmet>
    <Nav />

    <div className="flex-1 max-w-3xl mx-auto w-full px-4 py-12">
      <h1 className="text-3xl font-bold text-text-primary mb-2">Privacy Policy</h1>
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

      <div className="prose-sm space-y-8 text-text-secondary leading-relaxed">
        <section id="data-collection">
          <h2 className="text-xl font-semibold text-text-primary mb-3">1. Data We Collect</h2>
          <p>
            We collect the email address and (optionally) the name you provide when creating an
            account. When you upload audio for transcription, we temporarily store the audio file
            and the generated transcript. We also record basic usage metadata such as task status,
            timestamps and file duration.
          </p>
        </section>

        <section id="data-usage">
          <h2 className="text-xl font-semibold text-text-primary mb-3">2. How We Use Your Data</h2>
          <p>
            Your data is used solely to provide and improve the transcription service: authenticating
            you, processing your audio, delivering transcripts, enforcing plan limits and sending you
            essential account and transcription notifications. We do not sell your personal data.
          </p>
        </section>

        <section id="data-storage">
          <h2 className="text-xl font-semibold text-text-primary mb-3">3. Data Storage & Retention</h2>
          <p>
            Uploaded audio files are automatically deleted after 7 days. Transcripts remain available
            in your account until you delete them or close your account. All data is stored securely
            and access is restricted to authorized systems.
          </p>
        </section>

        <section id="third-party">
          <h2 className="text-xl font-semibold text-text-primary mb-3">4. Third-Party Services</h2>
          <p>
            Audio transcription is performed by Deepgram, a third-party speech-to-text provider. Audio
            is transmitted to Deepgram solely for the purpose of generating your transcript. We
            recommend reviewing Deepgram's privacy policy for details on their processing.
          </p>
        </section>

        <section id="your-rights">
          <h2 className="text-xl font-semibold text-text-primary mb-3">5. Your Rights (GDPR)</h2>
          <p>
            If you are located in the EEA, you have the right to access, rectify, export and erase
            your personal data. You can delete your account and all associated data at any time from
            your account settings. To exercise other rights, contact us using the details below.
          </p>
        </section>

        <section id="contact">
          <h2 className="text-xl font-semibold text-text-primary mb-3">6. Contact Us</h2>
          <p>
            For privacy questions or data requests, contact us at{' '}
            <a href="mailto:privacy@transcriberpro.app" className="text-accent hover:underline">
              privacy@transcriberpro.app
            </a>.
          </p>
        </section>
      </div>
    </div>

    <Footer />
  </div>
);

export default Privacy;
