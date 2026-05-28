import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { motion, AnimatePresence } from 'motion/react';
import { AlertCircle, CheckCircle, Moon, Sun } from 'lucide-react';
import { resetPassword } from '../api';
import { useTheme } from '../context/ThemeContext';
import Input from '../components/ui/Input';
import Button from '../components/ui/Button';
import Footer from '../components/Footer';

const ResetPassword = () => {
  const { theme, toggleTheme } = useTheme();
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (password.length < 8) {
      setError('Пароль должен содержать не менее 8 символов.');
      return;
    }
    if (password !== confirm) {
      setError('Пароли не совпадают.');
      return;
    }
    setLoading(true);
    try {
      await resetPassword(token, password);
      setDone(true);
    } catch (err) {
      setError(err.response?.data?.error || 'Ссылка недействительна или устарела.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-bg-primary flex flex-col transition-colors duration-300">
      <Helmet>
        <title>Новый пароль — Transcriber Pro</title>
        <meta name="description" content="Установите новый пароль для аккаунта Transcriber Pro." />
      </Helmet>

      <div className="flex justify-end px-6 pt-4">
        <button
          onClick={toggleTheme}
          aria-label="Переключить тему"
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
                <h1 className="text-lg font-bold text-text-primary mb-2">Пароль обновлён</h1>
                <p className="text-sm text-text-secondary mb-6">
                  Ваш пароль успешно изменён.
                </p>
                <Link to="/login">
                  <Button className="w-full">Войти</Button>
                </Link>
              </div>
            ) : !token ? (
              <div className="text-center">
                <div className="w-14 h-14 rounded-full bg-error-soft flex items-center justify-center mx-auto mb-4">
                  <AlertCircle size={28} className="text-error" />
                </div>
                <h1 className="text-lg font-bold text-text-primary mb-2">Недействительная ссылка</h1>
                <p className="text-sm text-text-secondary mb-6">
                  Ссылка для сброса пароля отсутствует или недействительна.
                </p>
                <Link to="/forgot-password">
                  <Button className="w-full">Запросить новую ссылку</Button>
                </Link>
              </div>
            ) : (
              <>
                <h1 className="text-xl font-bold text-text-primary mb-1">Новый пароль</h1>
                <p className="text-sm text-text-secondary mb-6">
                  Придумайте надёжный пароль для вашего аккаунта.
                </p>

                <form onSubmit={handleSubmit} className="space-y-4">
                  <Input
                    label="Новый пароль"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    autoFocus
                    placeholder="Не менее 8 символов"
                  />
                  <Input
                    label="Подтвердите пароль"
                    type="password"
                    value={confirm}
                    onChange={(e) => setConfirm(e.target.value)}
                    required
                    placeholder="Повторите пароль"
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
                    Сохранить пароль
                  </Button>
                </form>
              </>
            )}
          </div>
        </motion.div>
      </div>

      <Footer />
    </div>
  );
};

export default ResetPassword;
