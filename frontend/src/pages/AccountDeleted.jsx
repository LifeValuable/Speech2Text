import { Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { CheckCircle } from 'lucide-react';

const AccountDeleted = () => (
  <div className="min-h-screen bg-bg-primary flex flex-col items-center justify-center px-4 transition-colors duration-300">
    <Helmet>
      <title>Аккаунт удалён — Transcriber Pro</title>
      <meta name="robots" content="noindex" />
    </Helmet>

    <div className="bg-bg-secondary rounded-2xl border border-border-secondary shadow-lg p-10 text-center max-w-sm w-full">
      <div className="w-14 h-14 rounded-full bg-bg-tertiary flex items-center justify-center mx-auto mb-4">
        <CheckCircle size={28} className="text-text-tertiary" />
      </div>
      <h1 className="text-lg font-bold text-text-primary mb-2">Аккаунт удалён</h1>
      <p className="text-sm text-text-secondary mb-4">
        Ваш аккаунт, транскрипции и аудиофайлы были безвозвратно удалены.
      </p>
      <div className="bg-warning/10 border border-warning/30 rounded-xl p-3 text-xs text-text-secondary text-left mb-6">
        <p className="font-semibold text-text-primary mb-1">Повторная регистрация</p>
        <p>
          Если вы зарегистрируетесь повторно с тем же адресом email, бесплатный лимит
          не будет сброшен. Система хранит запись использованных адресов для предотвращения
          злоупотреблений.
        </p>
      </div>
      <Link
        to="/"
        className="inline-block w-full px-4 py-2.5 rounded-xl bg-accent text-white text-sm font-semibold hover:bg-accent-hover transition-colors text-center"
      >
        На главную
      </Link>
    </div>
  </div>
);

export default AccountDeleted;
