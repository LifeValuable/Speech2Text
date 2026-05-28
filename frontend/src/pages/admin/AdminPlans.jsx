import React, { useState, useEffect } from 'react';
import { Loader2, Save, Check, Info } from 'lucide-react';
import { getAdminPlans, updateAdminPlan, getAdminConfig, updateAdminConfig } from '../../api';
import { useToast } from '../../components/Toast';
import Button from '../../components/ui/Button';

const FIELD_META = {
  monthlyMinutes:      { label: 'Минут / месяц',          type: 'number', hint: '0 = без ограничений.' },
  price:               { label: 'Цена (₽/месяц)',          type: 'number', hint: 'Отображается на странице тарифов.' },
  maxFileSizeMb:       { label: 'Макс. размер файла (МБ)', type: 'number', hint: 'Максимальный размер загружаемого файла.' },
  prodamusPaymentLink: { label: 'Ссылка оплаты Prodamus',  type: 'text',   hint: 'Полный URL формы оплаты Prodamus для этого тарифа.' },
};

const PLAN_BADGE = {
  FREE:      { label: 'Бесплатно', cls: 'bg-bg-tertiary text-text-tertiary border-border-secondary' },
  BASIC:     { label: 'Базовый',   cls: 'bg-blue-500/10 text-blue-400 border-blue-500/20' },
  REPORTER:  { label: 'Репортёр',  cls: 'bg-accent/15 text-accent border-accent/20' },
  EDITORIAL: { label: 'Редакция',  cls: 'bg-purple-500/10 text-purple-400 border-purple-500/20' },
  BUREAU:    { label: 'Бюро',      cls: 'bg-amber-500/10 text-amber-400 border-amber-500/20' },
};

const PlanCard = ({ plan, onSave }) => {
  const addToast = useToast();
  const [fields, setFields] = useState({});
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    setFields({
      monthlyMinutes:      plan.monthlyMinutes      ?? '',
      price:               plan.price               ?? '',
      maxFileSizeMb:       plan.maxFileSizeMb       ?? '',
      prodamusPaymentLink: plan.prodamusPaymentLink ?? '',
    });
  }, [plan]);

  const handleSave = async () => {
    setSaving(true);
    try {
      await updateAdminPlan(plan.id, {
        monthlyMinutes:      Number(fields.monthlyMinutes)  || 0,
        price:               Number(fields.price)           || 0,
        maxFileSizeMb:       Number(fields.maxFileSizeMb)   || 0,
        prodamusPaymentLink: fields.prodamusPaymentLink || null,
      });
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
      onSave?.();
      addToast(`Тариф «${plan.name}» обновлён — применяется немедленно`, 'success');
    } catch {
      addToast('Не удалось обновить тариф', 'error');
    } finally {
      setSaving(false);
    }
  };

  const badge = PLAN_BADGE[plan.id] ?? { label: plan.id, cls: 'bg-bg-tertiary text-text-tertiary border-border-secondary' };

  return (
    <div className="bg-bg-secondary rounded-xl border border-border-secondary p-6">
      <div className="flex items-center gap-3 mb-5">
        <h3 className="text-base font-semibold text-text-primary">{plan.name}</h3>
        <span className={`px-2 py-0.5 text-xs rounded-full border ${badge.cls}`}>{badge.label}</span>
        {plan.monthlyMinutes > 0 && (
          <span className="text-xs text-text-tertiary ml-auto">{plan.monthlyMinutes} мин/мес</span>
        )}
        {plan.monthlyMinutes === 0 && (
          <span className="text-xs text-text-tertiary ml-auto">Без ограничений</span>
        )}
      </div>

      <div className="space-y-4">
        {Object.entries(FIELD_META).map(([key, meta]) => (
          <div key={key} className="space-y-1">
            <label className="block text-sm font-medium text-text-primary">{meta.label}</label>
            {meta.hint && <p className="text-xs text-text-tertiary">{meta.hint}</p>}
            <input
              type={meta.type}
              value={fields[key] ?? ''}
              onChange={(e) => setFields((prev) => ({ ...prev, [key]: e.target.value }))}
              className="w-full max-w-xs bg-bg-tertiary border border-border-primary rounded-lg px-3 py-2 text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-accent"
            />
          </div>
        ))}
      </div>

      <div className="mt-6 pt-4 border-t border-border-secondary">
        <button
          onClick={handleSave}
          disabled={saving}
          className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium bg-accent text-white hover:bg-accent-hover disabled:opacity-50 transition-colors"
        >
          {saving ? <Loader2 size={14} className="animate-spin" /> : saved ? <Check size={14} /> : <Save size={14} />}
          {saved ? 'Сохранено!' : 'Сохранить тариф'}
        </button>
      </div>
    </div>
  );
};

const ConfigSection = () => {
  const addToast = useToast();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [registrationEnabled, setRegistrationEnabled] = useState(true);

  useEffect(() => {
    getAdminConfig()
      .then((res) => {
        setRegistrationEnabled(res.data.registrationEnabled ?? true);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const handleSave = async () => {
    setSaving(true);
    try {
      await updateAdminConfig({ registrationEnabled });
      addToast('Конфигурация сохранена', 'success');
    } catch {
      addToast('Не удалось сохранить конфигурацию', 'error');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="flex py-8"><Loader2 size={18} className="text-text-tertiary animate-spin" /></div>;
  }

  return (
    <div className="bg-bg-secondary rounded-xl border border-border-secondary p-6 space-y-6">
      <div className="space-y-2">
        <label className="block text-sm font-medium text-text-primary">Регистрация пользователей</label>
        <p className="text-xs text-text-tertiary">
          При отключении новые пользователи не смогут зарегистрироваться. Существующие аккаунты не затрагиваются.
        </p>
        <div className="flex items-center gap-3">
          <button
            onClick={() => setRegistrationEnabled((v) => !v)}
            className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-accent focus:ring-offset-2 ${
              registrationEnabled ? 'bg-accent' : 'bg-bg-tertiary border border-border-primary'
            }`}
          >
            <span
              className={`pointer-events-none inline-block h-5 w-5 rounded-full bg-white shadow transition duration-200 ease-in-out ${
                registrationEnabled ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
          <span className="text-sm text-text-secondary">
            {registrationEnabled ? 'Регистрация открыта' : 'Регистрация закрыта'}
          </span>
        </div>
      </div>

      <Button icon={Save} onClick={handleSave} loading={saving}>
        Сохранить конфигурацию
      </Button>
    </div>
  );
};

const AdminPlans = () => {
  const addToast = useToast();
  const [plans, setPlans] = useState(null);
  const [loading, setLoading] = useState(true);

  const DEFAULT_PLANS = [
    { id: 'FREE',      name: 'Бесплатно', monthlyMinutes: 30,   maxFileSizeMb: 100, price: 0,    prodamusPaymentLink: null },
    { id: 'BASIC',     name: 'Базовый',   monthlyMinutes: 300,  maxFileSizeMb: 200, price: 390,  prodamusPaymentLink: null },
    { id: 'REPORTER',  name: 'Репортёр',  monthlyMinutes: 1000, maxFileSizeMb: 500, price: 1190, prodamusPaymentLink: null },
    { id: 'EDITORIAL', name: 'Редакция',  monthlyMinutes: 2900, maxFileSizeMb: 500, price: 2890, prodamusPaymentLink: null },
    { id: 'BUREAU',    name: 'Бюро',      monthlyMinutes: 5400, maxFileSizeMb: 500, price: 4890, prodamusPaymentLink: null },
  ];

  const load = () => {
    setLoading(true);
    getAdminPlans()
      .then((res) => setPlans(res.data ?? DEFAULT_PLANS))
      .catch(() => {
        addToast('Не удалось загрузить тарифы — показаны значения по умолчанию', 'warning');
        setPlans(DEFAULT_PLANS);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  if (loading) {
    return (
      <div className="flex justify-center py-24">
        <Loader2 size={24} className="text-text-tertiary animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-10">
      <div>
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-text-primary">Тарифы и конфигурация</h1>
          <p className="text-sm text-text-tertiary mt-1">
            Изменения тарифов применяются немедленно для всех пользователей — перезапуск не требуется.
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
          {plans.map((plan) => (
            <PlanCard key={plan.id} plan={plan} onSave={load} />
          ))}
        </div>

        <div className="mt-6 p-4 bg-bg-secondary border border-border-secondary rounded-xl flex gap-3">
          <Info size={14} className="text-text-tertiary shrink-0 mt-0.5" />
          <ul className="text-xs text-text-tertiary space-y-1">
            <li>Минут/месяц = 0 означает без ограничений. Лимит проверяется по завершённым транскрипциям.</li>
            <li>Ссылка Prodamus — полный URL формы оплаты. Бэкенд добавляет HMAC-подпись при оформлении заказа.</li>
            <li>Для переопределения лимитов отдельного пользователя используйте <strong className="text-text-secondary">Админ → Пользователи → детали пользователя</strong>.</li>
          </ul>
        </div>
      </div>

      <div>
        <h2 className="text-lg font-semibold text-text-primary mb-4">Глобальная конфигурация</h2>
        <ConfigSection />
        <p className="text-xs text-text-tertiary mt-3">
          Переключатель регистрации хранится в памяти и сбрасывается при перезапуске сервера.
        </p>
      </div>
    </div>
  );
};

export default AdminPlans;
