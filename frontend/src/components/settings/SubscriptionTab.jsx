import { useState, useEffect } from 'react';
import Badge from '../ui/Badge';
import Button from '../ui/Button';
import { cancelSubscription, getManageUrl } from '../../api/billing';
import { getUserQuota } from '../../api/user';
import { useToast } from '../Toast';

const PLAN_LABELS = {
  FREE: 'Free',
  BASIC: 'Basic',
  REPORTER: 'Reporter',
  EDITORIAL: 'Editorial',
  BUREAU: 'Bureau',
};

const QuotaBar = ({ used, limit }) => {
  if (!limit || limit === 0) {
    return (
      <div className="space-y-1.5">
        <div className="flex justify-between text-xs text-text-tertiary">
          <span>Minutes used this month</span>
          <span>{used} min used · Unlimited</span>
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
        <span>Minutes used this month</span>
        <span>{used} / {limit} min</span>
      </div>
      <div className="h-1.5 rounded-full bg-bg-tertiary overflow-hidden">
        <div
          className={`h-full rounded-full transition-all ${barColor}`}
          style={{ width: `${pct}%` }}
        />
      </div>
      <p className="text-xs text-text-tertiary">
        {remaining} minutes remaining ({pct}% used)
      </p>
    </div>
  );
};

const SubscriptionTab = ({ subscription, plan, isPro, onUpgrade, upgrading, onCancelled }) => {
  const addToast = useToast();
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
      addToast('Subscription cancelled. Access continues until the end of the billing period.', 'success');
      setConfirmCancel(false);
      onCancelled?.();
    } catch {
      addToast('Failed to cancel subscription. Please contact support.', 'error');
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
      addToast('Could not open billing portal', 'error');
    } finally {
      setLoadingPortal(false);
    }
  };

  const isActive = subscription?.status === 'ACTIVE';
  const isCancelled = subscription?.status === 'CANCELLED' || subscription?.status === 'CANCELED';
  const planLabel = PLAN_LABELS[plan] ?? plan;

  return (
    <div className="space-y-4 max-w-md">
      <h2 className="text-lg font-semibold text-text-primary">Subscription</h2>

      {/* Plan & Status */}
      <div className="bg-bg-tertiary rounded-xl p-4 space-y-3">
        <div className="flex items-center gap-2">
          <span className="text-sm text-text-secondary w-28">Current plan</span>
          <Badge variant={isPro ? 'success' : 'default'}>{planLabel}</Badge>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-sm text-text-secondary w-28">Status</span>
          <span className={`text-sm font-medium ${isActive ? 'text-success' : isCancelled ? 'text-error' : 'text-text-primary'}`}>
            {subscription?.status || 'INACTIVE'}
          </span>
        </div>
        {subscription?.currentPeriodEnd && subscription.currentPeriodEnd !== 'N/A' && (
          <div className="flex items-center gap-2">
            <span className="text-sm text-text-secondary w-28">
              {isCancelled ? 'Access until' : 'Renews'}
            </span>
            <span className="text-sm font-medium text-text-primary">
              {new Date(subscription.currentPeriodEnd).toLocaleDateString('en-US', {
                day: '2-digit', month: 'short', year: 'numeric',
              })}
            </span>
          </div>
        )}
        {subscription?.prodamusSubscriptionId && (
          <div className="flex items-center gap-2">
            <span className="text-sm text-text-secondary w-28">Subscription ID</span>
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
              Manage billing
            </Button>
            {isActive && !confirmCancel && (
              <button
                onClick={() => setConfirmCancel(true)}
                className="text-sm text-error hover:underline text-left"
              >
                Cancel subscription
              </button>
            )}
            {confirmCancel && (
              <div className="bg-error/5 border border-error/20 rounded-xl p-4 space-y-3">
                <p className="text-sm text-text-primary">
                  Your access continues until the end of the current billing period. After that your account reverts to the Free plan.
                </p>
                <div className="flex gap-2">
                  <Button variant="danger" onClick={handleCancelSubscription} loading={cancelling}>
                    Confirm cancellation
                  </Button>
                  <Button variant="secondary" onClick={() => setConfirmCancel(false)} disabled={cancelling}>
                    Keep plan
                  </Button>
                </div>
              </div>
            )}
          </>
        ) : (
          <Button onClick={onUpgrade} loading={upgrading}>
            Upgrade plan
          </Button>
        )}
      </div>

      {/* Billing info */}
      <p className="text-xs text-text-tertiary pt-1">
        Payments are processed securely via Prodamus. Your card details are never stored on our servers.
      </p>
    </div>
  );
};

export default SubscriptionTab;
