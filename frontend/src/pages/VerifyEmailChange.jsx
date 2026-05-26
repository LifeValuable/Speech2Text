import { useState, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { CheckCircle, XCircle, Loader2 } from 'lucide-react';
import { confirmEmailChange } from '../api';
import { useAuth } from '../context/AuthContext';
import Nav from '../components/Nav';

const VerifyEmailChange = () => {
  const [params] = useSearchParams();
  const token = params.get('token');
  const { refreshProfile } = useAuth();
  const [status, setStatus] = useState('loading');

  useEffect(() => {
    if (!token) { setStatus('error'); return; }
    confirmEmailChange(token)
      .then(() => {
        refreshProfile().catch(() => {});
        setStatus('success');
      })
      .catch(() => setStatus('error'));
  }, [token]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="min-h-screen bg-bg-primary flex flex-col">
      <Helmet>
        <title>Confirm Email Change — Transcriber Pro</title>
        <meta name="robots" content="noindex" />
      </Helmet>
      <Nav />
      <div className="flex-1 flex items-center justify-center px-4">
        <div className="bg-bg-secondary rounded-2xl border border-border-secondary p-10 text-center max-w-sm w-full">
          {status === 'loading' && <Loader2 size={32} className="text-text-tertiary animate-spin mx-auto mb-4" />}
          {status === 'success' && (
            <>
              <CheckCircle size={40} className="text-success mx-auto mb-4" />
              <h2 className="text-xl font-bold text-text-primary mb-2">Email updated!</h2>
              <p className="text-sm text-text-secondary mb-6">Your email address has been changed successfully.</p>
              <Link to="/settings" className="text-accent hover:underline text-sm">← Back to settings</Link>
            </>
          )}
          {status === 'error' && (
            <>
              <XCircle size={40} className="text-error mx-auto mb-4" />
              <h2 className="text-xl font-bold text-text-primary mb-2">Link invalid</h2>
              <p className="text-sm text-text-secondary mb-6">This link has expired or is invalid. Request a new one from settings.</p>
              <Link to="/settings" className="text-accent hover:underline text-sm">← Back to settings</Link>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default VerifyEmailChange;
