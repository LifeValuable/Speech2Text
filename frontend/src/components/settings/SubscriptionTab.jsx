import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Badge from '../ui/Badge';
import Button from '../ui/Button';
import { cancelSubscription, getManageUrl } from '../../api/billing';
import { getUserQuota } from '../../api/user';
import { useToast } from '../Toast';

const PLAN_LABELS = {
  FREE: 'Бесплатно',
  BASIC: 'Базовый',
  REPORTER: 'Репортёр',
  EDITORIAL: 'Редакция',
  BUREAU: 'Бюро',
};

const QuotaBar = ({ used, limit }) => {
  if (!limit || limit === 0) {
    return (
      <div className="space-y-1.5">
        <div className="flex justify-between text-xs text-text-tertiary">
          <span>Минут использовано в этом месяце</span>
          <span>{used} мин · Без ограничений</span>
        </div>
        <div className="h-1.5 rounded-full bg-bg-tertiary overflow-hidden">
          <div className="h-full w-0 rounded-full bg-accent" />
        </div>
      </div>
    );
  }

  const pct = Math.min(100, Math.round((used / limit) * 100));
  const remaining = Math.max(0, limit - used);
  const barColor = pct >= 90 ? 'bg-error' : pct >= 75 ? 'bg-warning' : 'bg-accent';

  return (
    <div className="space-y-1.5">
      <div className="flex justify-between text-xs text-text-tertiary">
        <span>Минут использовано в этом месяце</span>
        <span>{used} / {limit} мин</span>
      </div>
      <div className="h-1.5 rounded-full bg-bg-tertiary overflow-hidden">
        <div
          className={`h-full rounded-full transition-all ${barColor}`}
          style={{ width: `${pct}%` }}
        />
      </div>
      <p className="text-xs text-text-tertiary">
        {remaining} мин осталось ({pct}% использовано)
      </p>
    </div>
  );
};

const SubscriptionTab = ({ subscription, plan, isPro, onCancelled }) => {
  const addToast = useToast();
  const navigate = useNavigate();
  const [cancelling, setCancelling] = useState(false);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [loadingPortal, setLoadingPortal] = useState(false);
  const [quota, setQuota] = useState(null);

  useEffect(() => {
    getUserQuota()
      .then((res) => setQuota(res.data))
      .catch(() => {});
  }, [plan]);

  const handleCancelSubscription = async () => {
    setCancelling(true);
    try {
      await cancelSubscription();
      addToast('Подписка отменена. Доступ продолжается до конца расчётного периода.', 'success');
      setConfirmCancel(false);
      onCancelled?.();
    } catch {
      addToast('Не удалось отменить подписку. Обратитесь в поддержку.', 'error');
    } finally {
      setCancelling(false);
    }
  };

  const handleManage = async () => {
    setLoadingPortal(true);
    try {
      const res = await getManageUrl();
      if (res.data?.url) window.open(res.data.url, '_blank');
    } catch {
      addToast('Не удалось открыть портал оплаты', 'error');
    } finally {
      setLoadingPortal(false);
    }
  };

  const isActive = subscription?.status === 'ACTIVE';
  const isCancelled = subscription?.status === 'CANCELLED' || subscription?.status === 'CANCELED';
  const planLabel = PLAN_LABELS[plan] ?? plan;

  return (
    <div className="space-y-4 max-w-md">
      <h2 className="text-lg font-semibold text-text-primary">Подписка</h2>

      {/* Plan & Status */}
      <div className="bg-bg-tertiary rounded-xl p-4 space-y-3">
        <div className="flex items-center gap-2">
          <span className="text-sm text-text-secondary w-28">Тариф</span>
          <Badge variant={isPro ? 'success' : 'default'}>{planLabel}</Badge>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-sm text-text-secondary w-28">Статус</span>
          <span className={`text-sm font-medium ${isActive ? 'text-success' : isCancelled ? 'text-error' : 'text-text-primary'}`}>
            {subscription?.status || 'INACTIVE'}
          </span>
        </div>
        {subscription?.currentPeriodEnd && subscription.currentPeriodEnd !== 'N/A' && (
          <div className="flex items-center gap-2">
            <span className="text-sm text-text-secondary w-28">
              {isCancelled ? 'Доступ до' : 'Следующий платёж'}
            </span>
            <span className="text-sm font-medium text-text-primary">
              {new Date(subscription.currentPeriodEnd).toLocaleDateString('ru-RU', {
                day: '2-digit', month: 'short', year: 'numeric',
              })}
            </span>
          </div>
        )}
        {subscription?.prodamusSubscriptionId && (
          <div className="flex items-center gap-2">
            <span className="text-sm text-text-secondary w-28">ID подписки</span>
            <span className="text-xs font-mono text-text-tertiary">{subscription.prodamusSubscriptionId}</span>
          </div>
        )}

        {/* Quota bar */}
        {quota && (
          <div className="pt-2 border-t border-border-secondary">
            <QuotaBar used={quota.monthlyMinutesUsed} limit={quota.monthlyMinutesLimit} />
          </div>
        )}
      </div>

      {/* Actions */}
      <div className="flex flex-col gap-2 pt-1">
        {isPro ? (
          <>
            <Button variant="secondary" onClick={handleManage} loading={loadingPortal}>
              Управление оплатой
            </Button>
            {isActive && !confirmCancel && (
              <button
                onClick={() => setConfirmCancel(true)}
                className="text-sm text-error hover:underline text-left"
              >
                Отменить подписку
              </button>
            )}
            {confirmCancel && (
              <div className="bg-error/5 border border-error/20 rounded-xl p-4 space-y-3">
                <p className="text-sm text-text-primary">
                  Доступ продолжается до конца текущего расчётного периода. После этого аккаунт переходит на бесплатный тариф.
                </p>
                <div className="flex gap-2">
                  <Button variant="danger" onClick={handleCancelSubscription} loading={cancelling}>
                    Подтвердить отмену
                  </Button>
                  <Button variant="secondary" onClick={() => setConfirmCancel(false)} disabled={cancelling}>
                    Сохранить тариф
                  </Button>
                </div>
              </div>
            )}
          </>
        ) : (
          <Button onClick={() => navigate('/pricing')}>
            Перейти на платный тариф
          </Button>
        )}
      </div>

      {/* Billing info */}
      <p className="text-xs text-text-tertiary pt-1">
        Оплата обрабатывается через Prodamus. Данные карты никогда не хранятся на наших серверах.
      </p>
    </div>
  );
};

export default SubscriptionTab;
