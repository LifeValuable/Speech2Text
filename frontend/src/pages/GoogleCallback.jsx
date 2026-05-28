import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { motion } from 'motion/react';
import { AlertCircle, Loader2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import Button from '../components/ui/Button';

const GoogleCallback = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { saveTokens } = useAuth();
  const [error, setError] = useState(null);

  useEffect(() => {
    const accessToken = searchParams.get('accessToken');
    const refreshToken = searchParams.get('refreshToken');
    const err = searchParams.get('error');

    if (err) {
      setError(err);
      return;
    }
    if (accessToken && refreshToken) {
      saveTokens(accessToken, refreshToken);
      navigate('/dashboard', { replace: true });
    } else {
      setError('Отсутствуют токены аутентификации.');
    }
  }, [searchParams, saveTokens, navigate]);

  return (
    <div className="min-h-screen bg-bg-primary flex items-center justify-center px-4 transition-colors duration-300">
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-bg-secondary rounded-2xl border border-border-secondary shadow-lg p-10 text-center max-w-sm w-full"
      >
        {error ? (
          <>
            <div className="w-14 h-14 rounded-full bg-error-soft flex items-center justify-center mx-auto mb-4">
              <AlertCircle size={28} className="text-error" />
            </div>
            <h1 className="text-lg font-bold text-text-primary mb-2">Ошибка входа</h1>
            <p className="text-sm text-text-secondary mb-6">{error}</p>
            <Link to="/login">
              <Button className="w-full">Назад к входу</Button>
            </Link>
          </>
        ) : (
          <>
            <Loader2 size={32} className="text-accent animate-spin mx-auto mb-4" />
            <h1 className="text-lg font-bold text-text-primary mb-1">Выполняется вход…</h1>
            <p className="text-sm text-text-secondary">Завершается авторизация через Google.</p>
          </>
        )}
      </motion.div>
    </div>
  );
};

export default GoogleCallback;
