import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { motion, AnimatePresence } from 'motion/react';
import { AlertCircle, Moon, Sun } from 'lucide-react';
import { login } from '../api';
import GoogleButton from '../components/GoogleButton';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import Input from '../components/ui/Input';
import Button from '../components/ui/Button';
import Footer from '../components/Footer';

const Login = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { saveTokens } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [needsVerify, setNeedsVerify] = useState(false);
  const [loading, setLoading] = useState(false);

  const from = location.state?.from?.pathname ?? '/dashboard';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setNeedsVerify(false);
    setLoading(true);
    try {
      const res = await login(email, password);
      saveTokens(res.data.accessToken, res.data.refreshToken);
      navigate(from, { replace: true });
    } catch (err) {
      const msg = err.response?.data?.error;
      if (msg === 'Email not verified') {
        setNeedsVerify(true);
        setError('Please verify your email before signing in. Check your inbox.');
      } else {
        setError(msg || 'Invalid email or password.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-bg-primary flex flex-col transition-colors duration-300">
      <Helmet>
        <title>Sign in — Transcriber Pro</title>
        <meta name="description" content="Sign in to your Transcriber Pro account to manage your transcriptions." />
      </Helmet>
      {/* Theme toggle */}
      <div className="flex justify-end px-6 pt-4">
        <button
          onClick={toggleTheme}
          aria-label="Toggle theme"
          className="w-9 h-9 flex items-center justify-center rounded-lg text-text-tertiary hover:text-text-primary hover:bg-bg-tertiary transition-colors"
        >
          {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
        </button>
      </div>

      {/* Centered card */}
      <div className="flex-1 flex flex-col items-center justify-center px-4 py-12">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
          className="w-full max-w-sm"
        >
          {/* Logo */}
          <Link to="/" className="flex items-center justify-center gap-2 mb-8 font-bold text-lg text-text-primary hover:opacity-80 transition-opacity">
            <div className="w-8 h-8 rounded-lg bg-accent flex items-center justify-center shadow-sm">
              <span className="text-white text-sm">T</span>
            </div>
            Transcriber Pro
          </Link>

          <div className="bg-bg-secondary rounded-2xl border border-border-secondary shadow-lg p-8">
            <h1 className="text-xl font-bold text-text-primary mb-1">Welcome back</h1>
            <p className="text-sm text-text-secondary mb-6">Sign in to your account</p>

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
              <Input
                label="Password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                placeholder="••••••••"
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
                    <div>
                      {error}
                      {needsVerify && (
                        <>
                          {' '}
                          <Link to="/verify-email" className="font-medium underline">
                            Resend verification
                          </Link>
                        </>
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              <Button type="submit" loading={loading} className="w-full" size="lg">
                Sign in
              </Button>
            </form>

            <div className="flex items-center gap-3 my-5">
              <div className="flex-1 h-px bg-border-secondary" />
              <span className="text-xs text-text-tertiary">or</span>
              <div className="flex-1 h-px bg-border-secondary" />
            </div>

            <GoogleButton />

            <p className="text-center text-sm text-text-tertiary mt-5">
              No account?{' '}
              <Link to="/register" className="text-accent font-medium hover:underline">
                Create one
              </Link>
            </p>
            <p className="text-center text-xs text-text-tertiary mt-2">
              <Link to="/forgot-password" className="hover:text-text-secondary transition-colors">
                Forgot password?
              </Link>
            </p>
          </div>
        </motion.div>
      </div>

      <Footer />
    </div>
  );
};

export default Login;
