import { Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { XCircle } from 'lucide-react';

const PaymentCancel = () => (
  <div className="min-h-screen bg-bg-primary flex flex-col items-center justify-center px-4 transition-colors duration-300">
    <Helmet>
      <title>Payment cancelled — Transcriber Pro</title>
      <meta name="robots" content="noindex" />
    </Helmet>

    <div className="bg-bg-secondary rounded-2xl border border-border-secondary shadow-lg p-10 text-center max-w-sm w-full">
      <div className="w-14 h-14 rounded-full bg-error/10 flex items-center justify-center mx-auto mb-4">
        <XCircle size={28} className="text-error" />
      </div>
      <h1 className="text-lg font-bold text-text-primary mb-2">Payment not completed</h1>
      <p className="text-sm text-text-secondary mb-6">
        No charge was made. You can try again whenever you're ready.
      </p>
      <div className="flex flex-col gap-2">
        <Link
          to="/pricing"
          className="w-full py-2.5 rounded-xl bg-accent text-white text-sm font-semibold hover:bg-accent-hover transition-colors text-center"
        >
          View plans
        </Link>
        <Link
          to="/dashboard"
          className="w-full py-2 rounded-xl text-sm text-text-secondary hover:bg-bg-tertiary transition-colors text-center"
        >
          Back to Dashboard
        </Link>
      </div>
    </div>
  </div>
);

export default PaymentCancel;
