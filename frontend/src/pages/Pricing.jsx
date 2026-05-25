import { useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { motion, AnimatePresence } from 'motion/react';
import { Check } from 'lucide-react';
import Nav from '../components/Nav';
import Footer from '../components/Footer';
import Input from '../components/ui/Input';
import Button from '../components/ui/Button';

const plans = [
  {
    name: 'Free',
    price: '$0',
    desc: 'Get started for free',
    features: ['5 transcriptions/month', 'Basic editor', 'TXT and SRT export'],
    highlight: false,
  },
  {
    name: 'Pro',
    price: '$19',
    per: '/mo',
    desc: 'For power users',
    features: ['Unlimited transcriptions', 'Speaker diarization', 'All export formats', 'Priority support'],
    highlight: true,
  },
  {
    name: 'Team',
    price: '$49',
    per: '/mo',
    desc: 'For teams and agencies',
    features: ['Everything in Pro', 'Team collaboration', 'Admin dashboard', 'API access'],
    highlight: false,
  },
];

const Pricing = () => {
  const [email, setEmail] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    setSubmitted(true);
    setEmail('');
  };

  return (
    <div className="min-h-screen bg-bg-primary flex flex-col transition-colors duration-300">
      <Helmet>
        <title>Pricing — Transcriber Pro</title>
        <meta name="description" content="Transcriber Pro pricing. Start free with 5 transcriptions per month, upgrade to Pro for unlimited transcriptions and speaker diarization." />
      </Helmet>
      <Nav />

      <main className="flex-1 max-w-5xl mx-auto w-full px-4 py-16">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          className="text-center mb-14"
        >
          <h1 className="text-4xl sm:text-5xl font-extrabold text-text-primary mb-3 tracking-tight">
            Simple pricing
          </h1>
          <p className="text-lg text-text-secondary">
            Start for free. Upgrade as you grow.
          </p>
          <p className="text-sm text-text-tertiary mt-1">
            No hidden limits. Free = 5 files/month, always.
          </p>
        </motion.div>

        {/* Plans */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-16 items-center">
          {plans.map((plan, i) => (
            <motion.div
              key={plan.name}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.1, duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
              whileHover={{ y: -4, transition: { duration: 0.2 } }}
              className={[
                'rounded-2xl p-8 border flex flex-col transition-shadow',
                plan.highlight
                  ? 'bg-accent border-accent text-white shadow-xl scale-105'
                  : 'bg-bg-secondary border-border-secondary text-text-primary shadow-sm hover:shadow-md',
              ].join(' ')}
            >
              <div className="mb-6">
                <p className={`text-sm font-medium mb-1 ${plan.highlight ? 'text-white/70' : 'text-text-tertiary'}`}>
                  {plan.desc}
                </p>
                <h2 className="text-2xl font-bold">{plan.name}</h2>
                <div className="mt-2 flex items-end gap-1">
                  <span className="text-4xl font-extrabold">{plan.price}</span>
                  {plan.per && (
                    <span className={`text-sm mb-1 ${plan.highlight ? 'text-white/60' : 'text-text-tertiary'}`}>
                      {plan.per}
                    </span>
                  )}
                </div>
              </div>

              <ul className="space-y-2.5 flex-1 mb-8">
                {plan.features.map((f) => (
                  <li key={f} className="flex items-center gap-2 text-sm">
                    <Check
                      size={16}
                      className={plan.highlight ? 'text-white/80 shrink-0' : 'text-success shrink-0'}
                    />
                    {f}
                  </li>
                ))}
              </ul>

              <button
                disabled
                className={[
                  'w-full py-3 rounded-xl font-semibold text-sm cursor-not-allowed transition-colors',
                  plan.highlight
                    ? 'bg-white/20 text-white'
                    : 'bg-bg-tertiary text-text-tertiary',
                ].join(' ')}
              >
                Coming soon
              </button>
            </motion.div>
          ))}
        </div>

        {/* Waitlist */}
        <div className="max-w-lg mx-auto text-center">
          <h3 className="text-xl font-bold text-text-primary mb-2">Get notified at launch</h3>
          <p className="text-text-secondary mb-6 text-sm">
            Be the first to know when plans are available. No spam.
          </p>

          <AnimatePresence mode="wait">
            {submitted ? (
              <motion.div
                key="done"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="flex items-center justify-center gap-2 text-success font-semibold py-3"
              >
                <Check size={20} />
                You're on the list!
              </motion.div>
            ) : (
              <motion.form
                key="form"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                onSubmit={handleSubmit}
                className="flex gap-2"
              >
                <Input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="your@email.com"
                  required
                />
                <Button type="submit">Subscribe</Button>
              </motion.form>
            )}
          </AnimatePresence>
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default Pricing;
