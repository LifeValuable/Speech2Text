import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { motion, AnimatePresence } from 'motion/react';
import { AlertCircle, CheckCircle, Moon, Sun } from 'lucide-react';
import { register } from '../api';

import { useTheme } from '../context/ThemeContext';
import Input from '../components/ui/Input';
import Button from '../components/ui/Button';
import Footer from '../components/Footer';

const Register = () => {
  const navigate = useNavigate();
  const { theme, toggleTheme } = useTheme();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [agreedTerms, setAgreedTerms] = useState(false);
  const [agreedCrossBorder, setAgreedCrossBorder] = useState(false);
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
    if (!agreedTerms) {
      setError('Необходимо принять Оферту и Политику конфиденциальности.');
      return;
    }
    if (!agreedCrossBorder) {
      setError('Необходимо дать согласие на обработку аудиоданных сервисом Яндекс SpeechKit.');
      return;
    }
    setLoading(true);
    try {
      await register(email, password);
      setDone(true);
    } catch (err) {
      const status = err.response?.status;
      const serverMsg = err.response?.data?.error;
      if (status === 403 || status === 409) {
        setError(serverMsg || 'Этот адрес email недоступен для регистрации. Обратитесь в поддержку, если считаете это ошибкой.');
      } else {
        setError(serverMsg || 'Ошибка регистрации. Попробуйте ещё раз.');
      }
    } finally {
      setLoading(false);
    }
  };

  if (done) {
    return (
      <div className="min-h-screen bg-bg-primary flex flex-col items-center justify-center px-4 transition-colors duration-300">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
          className="bg-bg-secondary rounded-2xl border border-border-secondary shadow-lg p-10 text-center max-w-sm w-full"
        >
          <div className="w-14 h-14 rounded-full bg-success-soft flex items-center justify-center mx-auto mb-4">
            <CheckCircle size={28} className="text-success" />
          </div>
          <h2 className="text-lg font-bold text-text-primary mb-2">Проверьте почту</h2>
          <p className="text-sm text-text-secondary mb-6">
            Мы отправили ссылку для подтверждения на{' '}
            <span className="font-medium text-text-primary">{email}</span>.
            Нажмите на неё, чтобы активировать аккаунт.
          </p>
          <Button onClick={() => navigate('/login')} className="w-full">
            Войти
          </Button>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-bg-primary flex flex-col transition-colors duration-300">
      <Helmet>
        <title>Регистрация — Transcriber Pro</title>
        <meta name="description" content="Создайте бесплатный аккаунт Transcriber Pro и получите 30 минут транскрипции в месяц." />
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
            <h1 className="text-xl font-bold text-text-primary mb-1">Создать аккаунт</h1>
            <p className="text-sm text-text-secondary mb-6">Бесплатно — 30 минут/месяц</p>

            <form onSubmit={handleSubmit} className="space-y-4">
              <Input
                label="Email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoFocus
                placeholder="вы@example.com"
              />
              <Input
                label="Пароль"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                placeholder="Не менее 8 символов"
              />

              <div className="space-y-3 pt-1">
                <label className="flex items-start gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={agreedTerms}
                    onChange={(e) => setAgreedTerms(e.target.checked)}
                    className="mt-0.5 accent-accent"
                  />
                  <span className="text-xs text-text-secondary">
                    Я прочитал(а) и принимаю{' '}
                    <Link to="/offer" className="text-accent hover:underline">Публичную оферту</Link>
                    {' '}и{' '}
                    <Link to="/privacy" className="text-accent hover:underline">Политику конфиденциальности</Link>,
                    а также даю согласие на обработку персональных данных
                  </span>
                </label>

                <label className="flex items-start gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={agreedCrossBorder}
                    onChange={(e) => setAgreedCrossBorder(e.target.checked)}
                    className="mt-0.5 accent-accent"
                  />
                  <span className="text-xs text-text-secondary">
                    Я даю согласие на передачу моих аудиоданных сервису{' '}
                    <a href="https://cloud.yandex.ru/services/speechkit" className="text-accent hover:underline" target="_blank" rel="noopener noreferrer">Яндекс SpeechKit</a>
                    {' '}(ООО «Яндекс Облако», Россия) для целей распознавания речи в соответствии с{' '}
                    <Link to="/privacy#third-parties" className="text-accent hover:underline">разделом 6 Политики конфиденциальности</Link>
                  </span>
                </label>
              </div>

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

              <Button type="submit" loading={loading} className="w-full" size="lg" disabled={!agreedTerms || !agreedCrossBorder}>
                Создать аккаунт
              </Button>
            </form>

            <p className="text-center text-sm text-text-tertiary mt-5">
              Уже есть аккаунт?{' '}
              <Link to="/login" className="text-accent font-medium hover:underline">
                Войти
              </Link>
            </p>
          </div>
        </motion.div>
      </div>

      <Footer />
    </div>
  );
};

export default Register;
