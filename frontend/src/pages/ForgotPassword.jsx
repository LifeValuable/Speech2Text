import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { motion, AnimatePresence } from 'motion/react';
import { AlertCircle, CheckCircle, Moon, Sun } from 'lucide-react';
import { forgotPassword } from '../api';
import { useTheme } from '../context/ThemeContext';
import Input from '../components/ui/Input';
import Button from '../components/ui/Button';
import Footer from '../components/Footer';

const ForgotPassword = () => {
  const { theme, toggleTheme } = useTheme();
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await forgotPassword(email);
      setDone(true);
    } catch {
      setError('Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-bg-primary flex flex-col transition-colors duration-300">
      <Helmet>
        <title>Forgot password — Transcriber Pro</title>
        <meta name="description" content="Reset your Transcriber Pro account password." />
      </Helmet>

      <div className="flex justify-end px-6 pt-4">
        <button
          onClick={toggleTheme}
          aria-label="Toggle theme"
          className="w-9 h-9 flex items-center justify-center rounded-lg text-text-tertiary hover:text-text-primary hover:bg-bg-tertiary transition-colors"
        >
          {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
        </button>
      </div>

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

          <div className="bg-bg-secondary rounded-2xl border border-border-secondary shadow-lg p-8">
            {done ? (
              <div className="text-center">
                <div className="w-14 h-14 rounded-full bg-success-soft flex items-center justify-center mx-auto mb-4">
                  <CheckCircle size={28} className="text-success" />
                </div>
                <h1 className="text-lg font-bold text-text-primary mb-2">Check your email</h1>
                <p className="text-sm text-text-secondary mb-6">
                  If an account exists for{' '}
                  <span className="font-medium text-text-primary">{email}</span>, we've sent
                  a link to reset your password.
                </p>
                <Link to="/login">
                  <Button className="w-full">Back to sign in</Button>
                </Link>
              </div>
            ) : (
              <>
                <h1 className="text-xl font-bold text-text-primary mb-1">Forgot password?</h1>
                <p className="text-sm text-text-secondary mb-6">
                  Enter your email and we'll send you a reset link.
                </p>

                <form onSubmit={handleSubmit} className="space-y-4">
                  <Input
                    label="Email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    autoFocus
                    placeholder="you@example.com"
                  />

                  <AnimatePresence>
                    {error && (
                      <motion.div
                        initial={{ opacity: 0, y: -8, height: 0 }}
                        animate={{ opacity: 1, y: 0, height: 'auto' }}
                        exit={{ opacity: 0, y: -8, height: 0 }}
                        className="flex items-start gap-2 text-error text-sm bg-error-soft rounded-xl px-3 py-2.5"
                      >
                        <AlertCircle size={15} className="shrink-0 mt-0.5" />
                        {error}
                      </motion.div>
                    )}
                  </AnimatePresence>

                  <Button type="submit" loading={loading} className="w-full" size="lg">
                    Send reset link
                  </Button>
                </form>

                <p className="text-center text-sm text-text-tertiary mt-5">
                  Remembered it?{' '}
                  <Link to="/login" className="text-accent font-medium hover:underline">
                    Sign in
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

export default ForgotPassword;
