import { useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import { Check, Loader2 } from 'lucide-react';
import Nav from '../components/Nav';
import Footer from '../components/Footer';
import { useAuth } from '../context/AuthContext';
import { createCheckout } from '../api/billing';
import { useToast } from '../components/Toast';

const plans = [
  {
    id: 'FREE',
    name: 'Бесплатно',
    price: '0 ₽',
    per: '/мес',
    minutes: 30,
    desc: 'Попробуйте',
    features: [
      '30 минут в месяц',
      'Полный редактор транскрипций',
      'Экспорт TXT и SRT',
      'Определение спикеров',
    ],
    highlight: false,
    cta: 'Начать бесплатно',
    ctaAction: 'register',
  },
  {
    id: 'BASIC',
    name: 'Базовый',
    price: '390 ₽',
    per: '/мес',
    minutes: 300,
    desc: 'Для эпизодического использования',
    features: [
      '300 минут в месяц (~5 ч)',
      'Все форматы экспорта',
      'История изменений',
      'Публичные ссылки',
    ],
    highlight: false,
    cta: 'Выбрать Базовый',
    ctaAction: 'checkout',
  },
  {
    id: 'REPORTER',
    name: 'Репортёр',
    price: '1 190 ₽',
    per: '/мес',
    minutes: 1000,
    desc: 'Популярный выбор',
    features: [
      '1 000 минут в месяц (~16 ч)',
      'Всё из Базового',
      'Приоритетная обработка',
      'Приоритетная поддержка',
    ],
    highlight: true,
    cta: 'Выбрать Репортёр',
    ctaAction: 'checkout',
  },
  {
    id: 'EDITORIAL',
    name: 'Редакция',
    price: '2 890 ₽',
    per: '/мес',
    minutes: 2900,
    desc: 'Для загруженных редакций',
    features: [
      '2 900 минут в месяц (~48 ч)',
      'Всё из Репортёра',
      'Большие объёмы',
      'Выделенная поддержка',
    ],
    highlight: false,
    cta: 'Выбрать Редакцию',
    ctaAction: 'checkout',
  },
  {
    id: 'BUREAU',
    name: 'Бюро',
    price: '4 890 ₽',
    per: '/мес',
    minutes: 5400,
    desc: 'Максимальный объём',
    features: [
      '5 400 минут в месяц (~90 ч)',
      'Всё из Редакции',
      'Лучшая цена за минуту',
      'Выделенная поддержка',
    ],
    highlight: false,
    cta: 'Выбрать Бюро',
    ctaAction: 'checkout',
  },
];

const Pricing = () => {
  const navigate = useNavigate();
  const addToast = useToast();
  const { profile } = useAuth();
  const [loadingPlan, setLoadingPlan] = useState(null);

  const currentPlan = profile?.plan ?? null;
  const isPaid = currentPlan && currentPlan !== 'FREE';

  const handlePlanClick = async (plan) => {
    if (plan.ctaAction === 'register') {
      if (profile) { navigate('/dashboard'); return; }
      navigate('/register');
      return;
    }

    if (plan.ctaAction === 'checkout') {
      if (!profile) { navigate('/register?next=/pricing'); return; }
      if (currentPlan === plan.id) { navigate('/settings?tab=subscription'); return; }

      setLoadingPlan(plan.id);
      try {
        const res = await createCheckout(plan.id);
        if (res.data?.redirectUrl) {
          window.location.href = res.data.redirectUrl;
        } else {
          addToast('Не удалось начать оплату. Попробуйте ещё раз.', 'error');
        }
      } catch {
        addToast('Не удалось начать оплату. Попробуйте ещё раз.', 'error');
      } finally {
        setLoadingPlan(null);
      }
    }
  };

  const getPlanCta = (plan) => {
    if (!profile) return plan.cta;
    if (currentPlan === plan.id) return 'Текущий тариф';
    if (plan.ctaAction === 'register') return 'Мои транскрипции';
    return plan.cta;
  };

  const isCurrentPlan = (plan) => currentPlan === plan.id;

  return (
    <div className="min-h-screen bg-bg-primary flex flex-col transition-colors duration-300">
      <Helmet>
        <title>Тарифы — Transcriber Pro</title>
        <meta name="description" content="Простые и прозрачные тарифы на транскрипцию аудио. Начните бесплатно — 30 минут в месяц." />
      </Helmet>
      <Nav />

      <main className="flex-1 max-w-7xl mx-auto w-full px-4 py-16">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          className="text-center mb-14"
        >
          <h1 className="text-4xl sm:text-5xl font-extrabold text-text-primary mb-3 tracking-tight">
            Простые и прозрачные тарифы
          </h1>
          <p className="text-lg text-text-secondary">
            Платите за минуты, не за файлы. Никаких скрытых платежей.
          </p>
        </motion.div>

        {/* Plans grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 mb-12">
          {plans.map((plan, i) => {
            const isLoading = loadingPlan === plan.id;
            const isCurrent = isCurrentPlan(plan);
            const disabled = isLoading || isCurrent;

            return (
              <motion.div
                key={plan.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.07, duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                className={[
                  'rounded-2xl p-6 border flex flex-col relative transition-shadow',
                  plan.highlight
                    ? 'bg-accent border-accent text-white shadow-xl'
                    : 'bg-bg-secondary border-border-secondary text-text-primary shadow-sm hover:shadow-md',
                ].join(' ')}
              >
                {plan.highlight && (
                  <span className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-0.5 rounded-full text-xs font-semibold bg-white text-accent whitespace-nowrap">
                    Популярный
                  </span>
                )}

                <div className="mb-5">
                  <p className={`text-xs font-medium mb-1 ${plan.highlight ? 'text-white/70' : 'text-text-tertiary'}`}>
                    {plan.desc}
                  </p>
                  <h2 className="text-xl font-bold">{plan.name}</h2>
                  <div className="mt-2 flex items-end gap-1">
                    <span className="text-3xl font-extrabold">{plan.price}</span>
                    <span className={`text-sm mb-1 ${plan.highlight ? 'text-white/60' : 'text-text-tertiary'}`}>
                      {plan.per}
                    </span>
                  </div>
                </div>

                <ul className="space-y-2 flex-1 mb-6">
                  {plan.features.map((f) => (
                    <li key={f} className="flex items-start gap-2 text-sm">
                      <Check
                        size={14}
                        className={`mt-0.5 shrink-0 ${plan.highlight ? 'text-white/80' : 'text-success'}`}
                      />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>

                <button
                  onClick={() => handlePlanClick(plan)}
                  disabled={disabled}
                  className={[
                    'w-full py-2.5 rounded-xl font-semibold text-sm transition-colors flex items-center justify-center gap-2',
                    isCurrent
                      ? 'cursor-default opacity-60 ' + (plan.highlight ? 'bg-white/20 text-white' : 'bg-bg-tertiary text-text-secondary')
                      : plan.highlight
                        ? 'bg-white text-accent hover:bg-white/90 active:bg-white/80'
                        : 'bg-accent text-white hover:bg-accent-hover active:bg-accent',
                    isLoading && 'opacity-70 cursor-wait',
                  ].join(' ')}
                >
                  {isLoading && <Loader2 size={14} className="animate-spin" />}
                  {getPlanCta(plan)}
                </button>
              </motion.div>
            );
          })}
        </div>

        {/* Trust note */}
        <p className="text-center text-xs text-text-tertiary">
          Оплата обрабатывается через Prodamus. Цены указаны с учётом НДС. Отменить подписку можно в любое время в настройках аккаунта.
        </p>
      </main>

      <Footer />
    </div>
  );
};

export default Pricing;
