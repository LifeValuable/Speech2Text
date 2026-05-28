import { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { motion } from 'motion/react';
import { AlertCircle, CheckCircle, Loader2, Mail } from 'lucide-react';
import { verifyEmail, resendVerification } from '../api';
import Input from '../components/ui/Input';
import Button from '../components/ui/Button';
import Footer from '../components/Footer';

const VerifyEmail = () => {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');
  const [status, setStatus] = useState(token ? 'loading' : 'no-token');
  const [resendEmail, setResendEmail] = useState('');
  const [resending, setResending] = useState(false);
  const [resent, setResent] = useState(false);

  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    verifyEmail(token)
      .then(() => { if (!cancelled) setStatus('success'); })
      .catch(() => { if (!cancelled) setStatus('error'); });
    return () => { cancelled = true; };
  }, [token]);

  const handleResend = async (e) => {
    e.preventDefault();
    setResending(true);
    try {
      await resendVerification(resendEmail);
      setResent(true);
    } catch {
      setResent(true); // backend returns generic message regardless
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="min-h-screen bg-bg-primary flex flex-col transition-colors duration-300">
      <Helmet>
        <title>Подтверждение email — Transcriber Pro</title>
        <meta name="description" content="Подтвердите адрес электронной почты в Transcriber Pro." />
      </Helmet>

      <div className="flex-1 flex flex-col items-center justify-center px-4 py-12">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
          className="w-full max-w-sm"
        >
          <Link to="/" className="flex items-center justify-center gap-2 mb-8 font-bold text-lg text-text-primary hover:opacity-80 transition-opacity">
            <div className="w-8 h-8 rounded-lg bg-accent flex items-center justify-center shadow-sm">
              <span className="text-white text-sm">T</span>
            </div>
            Transcriber Pro
          </Link>

          <div className="bg-bg-secondary rounded-2xl border border-border-secondary shadow-lg p-8 text-center">
            {status === 'loading' && (
              <>
                <Loader2 size={32} className="text-accent animate-spin mx-auto mb-4" />
                <h1 className="text-lg font-bold text-text-primary mb-1">Подтверждаем email…</h1>
                <p className="text-sm text-text-secondary">Это займёт несколько секунд.</p>
              </>
            )}

            {status === 'success' && (
              <>
                <div className="w-14 h-14 rounded-full bg-success-soft flex items-center justify-center mx-auto mb-4">
                  <CheckCircle size={28} className="text-success" />
                </div>
                <h1 className="text-lg font-bold text-text-primary mb-2">Email подтверждён</h1>
                <p className="text-sm text-text-secondary mb-6">
                  Аккаунт активирован. Можете войти.
                </p>
                <Link to="/login">
                  <Button className="w-full">Войти</Button>
                </Link>
              </>
            )}

            {(status === 'error' || status === 'no-token') && (
              <>
                <div className="w-14 h-14 rounded-full bg-error-soft flex items-center justify-center mx-auto mb-4">
                  {status === 'error' ? <AlertCircle size={28} className="text-error" /> : <Mail size={28} className="text-accent" />}
                </div>
                <h1 className="text-lg font-bold text-text-primary mb-2">
                  {status === 'error' ? 'Ошибка подтверждения' : 'Подтвердите email'}
                </h1>
                <p className="text-sm text-text-secondary mb-6">
                  {status === 'error'
                    ? 'Ссылка недействительна или устарела. Запросите новую ниже.'
                    : 'Введите email, чтобы получить новую ссылку подтверждения.'}
                </p>

                {resent ? (
                  <p className="text-sm text-success bg-success-soft rounded-xl px-3 py-2.5">
                    Если аккаунт с таким адресом существует и не подтверждён, ссылка отправлена.
                  </p>
                ) : (
                  <form onSubmit={handleResend} className="space-y-3 text-left">
                    <Input
                      label="Email"
                      type="email"
                      value={resendEmail}
                      onChange={(e) => setResendEmail(e.target.value)}
                      required
                      placeholder="вы@example.com"
                    />
                    <Button type="submit" loading={resending} className="w-full">
                      Отправить ссылку повторно
                    </Button>
                  </form>
                )}

                <p className="text-center text-sm text-text-tertiary mt-5">
                  <Link to="/login" className="text-accent font-medium hover:underline">
                    Вернуться к входу
                  </Link>
                </p>
              </>
            )}
          </div>
        </motion.div>
      </div>

      <Footer />
    </div>
  );
};

export default VerifyEmail;
