import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Check } from 'lucide-react';
import { motion } from 'motion/react';

const plans = [
  {
    name: 'Free',
    price: '$0',
    desc: 'Get started for free',
    features: ['5 transcriptions/month', 'Basic editor', 'Export TXT & SRT'],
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
    desc: 'For teams & agencies',
    features: ['Everything in Pro', 'Collaboration tools', 'Admin dashboard', 'API access'],
    highlight: false,
  },
];

const Pricing = () => {
  const [email, setEmail] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await fetch('/api/interest', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      setSubmitted(true);
      setEmail('');
    } catch {
      setError('Failed to subscribe. Please try again.');
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-white">
      <header className="bg-white border-b border-gray-100 px-4 py-3 shadow-sm">
        <div className="max-w-5xl mx-auto flex items-center gap-3">
          <Link to="/" className="flex items-center gap-2 text-gray-500 hover:text-gray-900 transition-colors text-sm font-medium">
            <ArrowLeft size={18} />
            Back
          </Link>
          <span className="text-gray-200">|</span>
          <span className="text-gray-700 font-semibold">Transcriber Pro</span>
        </div>
      </header>

      <div className="max-w-5xl mx-auto px-4 py-16">
        <div className="text-center mb-14">
          <h1 className="text-4xl font-extrabold text-gray-900 mb-3">Simple, transparent pricing</h1>
          <p className="text-lg text-gray-500">Start free. Upgrade when you need more.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-16">
          {plans.map((plan, i) => (
            <motion.div
              key={plan.name}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.1 }}
              className={[
                'rounded-2xl p-8 border flex flex-col transition-shadow hover:shadow-xl',
                plan.highlight
                  ? 'bg-indigo-600 border-indigo-600 text-white shadow-2xl scale-105'
                  : 'bg-white border-gray-200 text-gray-900 shadow-sm',
              ].join(' ')}
            >
              <div className="mb-6">
                <p className={`text-sm font-medium mb-1 ${plan.highlight ? 'text-indigo-200' : 'text-gray-500'}`}>{plan.desc}</p>
                <h2 className="text-2xl font-bold">{plan.name}</h2>
                <div className="mt-2 flex items-end gap-1">
                  <span className="text-4xl font-extrabold">{plan.price}</span>
                  {plan.per && <span className={`text-sm mb-1 ${plan.highlight ? 'text-indigo-200' : 'text-gray-400'}`}>{plan.per}</span>}
                </div>
              </div>
              <ul className="space-y-2 flex-1 mb-8">
                {plan.features.map((f) => (
                  <li key={f} className="flex items-center gap-2 text-sm">
                    <Check size={16} className={plan.highlight ? 'text-indigo-200' : 'text-emerald-500'} />
                    {f}
                  </li>
                ))}
              </ul>
              <button
                disabled
                className={[
                  'w-full py-3 rounded-xl font-semibold text-sm cursor-not-allowed',
                  plan.highlight ? 'bg-white/20 text-white' : 'bg-gray-100 text-gray-400',
                ].join(' ')}
              >
                Coming Soon
              </button>
            </motion.div>
          ))}
        </div>

        <div className="max-w-lg mx-auto text-center">
          <h3 className="text-xl font-bold text-gray-900 mb-2">Get notified on launch</h3>
          <p className="text-gray-500 mb-6 text-sm">Be the first to know when plans go live. No spam, ever.</p>

          {submitted ? (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="flex items-center justify-center gap-2 text-emerald-600 font-semibold"
            >
              <Check size={20} />
              You're on the list!
            </motion.div>
          ) : (
            <form onSubmit={handleSubmit} className="flex gap-2">
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="your@email.com"
                required
                className="flex-1 border border-gray-200 rounded-xl px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-indigo-400 text-sm"
              />
              <button
                type="submit"
                className="px-6 py-2.5 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 transition-colors font-semibold text-sm"
              >
                Subscribe
              </button>
            </form>
          )}
          {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
        </div>
      </div>
    </div>
  );
};

export default Pricing;
