import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { CheckCircle, Loader2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const PaymentSuccess = () => {
  const { profile, refreshProfile } = useAuth();
  const [searchParams] = useSearchParams();
  const [checking, setChecking] = useState(true);
  const orderId = searchParams.get('order_id') || searchParams.get('payment_id');

  useEffect(() => {
    // Prodamus webhook to backend may take a few seconds — poll until plan upgrades
    let attempts = 0;
    const maxAttempts = 8;

    const poll = async () => {
      await refreshProfile().catch(() => {});
      attempts++;
      if (attempts < maxAttempts) {
        setTimeout(poll, 1500);
      } else {
        setChecking(false);
      }
    };

    poll();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (profile?.plan && profile.plan !== 'FREE') {
      setChecking(false);
    }
  }, [profile?.plan]);

  const isPro = profile?.plan && profile.plan !== 'FREE';

  return (
    <div className="min-h-screen bg-bg-primary flex flex-col items-center justify-center px-4 transition-colors duration-300">
      <Helmet>
        <title>Payment successful — Transcriber Pro</title>
        <meta name="robots" content="noindex" />
      </Helmet>

      <div className="bg-bg-secondary rounded-2xl border border-border-secondary shadow-lg p-10 text-center max-w-sm w-full">
        {checking && !isPro ? (
          <>
            <div className="w-14 h-14 rounded-full bg-accent/10 flex items-center justify-center mx-auto mb-4">
              <Loader2 size={28} className="text-accent animate-spin" />
            </div>
            <h1 className="text-lg font-bold text-text-primary mb-2">Activating your plan…</h1>
            <p className="text-sm text-text-secondary">
              Your payment was received. We're activating your subscription — this takes a few seconds.
            </p>
          </>
        ) : (
          <>
            <div className="w-14 h-14 rounded-full bg-success/10 flex items-center justify-center mx-auto mb-4">
              <CheckCircle size={28} className="text-success" />
            </div>
            <h1 className="text-lg font-bold text-text-primary mb-2">
              {isPro ? 'Pro plan activated!' : 'Payment received!'}
            </h1>
            <p className="text-sm text-text-secondary mb-1">
              {isPro
                ? 'You now have unlimited transcriptions, speaker diarization, and all export formats.'
                : 'Your plan will be activated shortly. If it doesn\'t appear, please contact support.'}
            </p>
            {orderId && (
              <p className="text-xs text-text-tertiary mb-4">Order: {orderId}</p>
            )}
            <div className="flex flex-col gap-2 mt-6">
              <Link
                to="/dashboard"
                className="w-full py-2.5 rounded-xl bg-accent text-white text-sm font-semibold hover:bg-accent-hover transition-colors text-center"
              >
                Go to Dashboard
              </Link>
              <Link
                to="/settings"
                className="w-full py-2 rounded-xl text-sm text-text-secondary hover:bg-bg-tertiary transition-colors text-center"
              >
                View subscription settings
              </Link>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default PaymentSuccess;
