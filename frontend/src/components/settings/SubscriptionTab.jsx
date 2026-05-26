import Badge from '../ui/Badge';
import Button from '../ui/Button';

const SubscriptionTab = ({ subscription, plan, isPro, onUpgrade, upgrading }) => (
  <div className="space-y-4 max-w-md">
    <h2 className="text-lg font-semibold text-text-primary">Subscription</h2>
    <div className="flex items-center gap-2">
      <span className="text-sm text-text-secondary">Current plan:</span>
      <Badge variant={isPro ? 'success' : 'default'}>{plan}</Badge>
    </div>
    <div className="text-sm text-text-secondary">
      Status: <span className="text-text-primary font-medium">{subscription?.status || 'INACTIVE'}</span>
    </div>
    {subscription?.currentPeriodEnd && subscription.currentPeriodEnd !== 'N/A' && (
      <div className="text-sm text-text-secondary">
        Renews / ends:{' '}
        <span className="text-text-primary font-medium">
          {new Date(subscription.currentPeriodEnd).toLocaleDateString('en-US', {
            day: '2-digit', month: 'short', year: 'numeric',
          })}
        </span>
      </div>
    )}
    <div className="pt-2">
      {isPro ? (
        <Button variant="secondary" onClick={onUpgrade} loading={upgrading}>
          Manage subscription
        </Button>
      ) : (
        <Button onClick={onUpgrade} loading={upgrading}>
          Upgrade to Pro
        </Button>
      )}
    </div>
  </div>
);

export default SubscriptionTab;
