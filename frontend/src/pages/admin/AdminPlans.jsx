import React, { useState, useEffect } from 'react';
import { Loader2, Save, Plus, Check } from 'lucide-react';
import { getAdminPlans, updateAdminPlan } from '../../api';
import { useToast } from '../../components/Toast';

const FIELD_META = {
  monthlyLimit:   { label: 'Monthly transcription limit', type: 'number', hint: 'Max tasks per month. 0 = unlimited.' },
  maxFileSizeMb:  { label: 'Max file size (MB)',          type: 'number', hint: 'Maximum upload size in megabytes.' },
  maxDurationMin: { label: 'Max audio duration (min)',    type: 'number', hint: 'Maximum audio length per task.' },
  price:          { label: 'Price (USD/month)',           type: 'number', hint: 'Shown on pricing page.' },
  stripePriceId:  { label: 'Stripe Price ID',            type: 'text',   hint: 'price_xxx from Stripe dashboard.' },
};

const PlanCard = ({ plan, onSave }) => {
  const addToast = useToast();
  const [fields, setFields] = useState({});
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    setFields({
      monthlyLimit:   plan.monthlyLimit   ?? '',
      maxFileSizeMb:  plan.maxFileSizeMb  ?? '',
      maxDurationMin: plan.maxDurationMin ?? '',
      price:          plan.price          ?? '',
      stripePriceId:  plan.stripePriceId  ?? '',
    });
  }, [plan]);

  const handleSave = async () => {
    setSaving(true);
    try {
      const payload = {
        monthlyLimit:   Number(fields.monthlyLimit)   || 0,
        maxFileSizeMb:  Number(fields.maxFileSizeMb)  || 0,
        maxDurationMin: Number(fields.maxDurationMin) || 0,
        price:          Number(fields.price)          || 0,
        stripePriceId:  fields.stripePriceId || null,
      };
      await updateAdminPlan(plan.id, payload);
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
      onSave?.();
      addToast(`Plan "${plan.name}" updated`, 'success');
    } catch {
      addToast('Failed to update plan', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="bg-bg-secondary rounded-xl border border-border-secondary p-6">
      <div className="flex items-center gap-3 mb-5">
        <h3 className="text-base font-semibold text-text-primary">{plan.name}</h3>
        {plan.id === 'FREE' && (
          <span className="px-2 py-0.5 text-xs rounded-full bg-bg-tertiary text-text-tertiary border border-border-secondary">Free</span>
        )}
        {plan.id === 'PRO' && (
          <span className="px-2 py-0.5 text-xs rounded-full bg-accent/15 text-accent border border-accent/20">Pro</span>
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
          {saving ? (
            <Loader2 size={14} className="animate-spin" />
          ) : saved ? (
            <Check size={14} />
          ) : (
            <Save size={14} />
          )}
          {saved ? 'Saved!' : 'Save plan'}
        </button>
      </div>
    </div>
  );
};

const AdminPlans = () => {
  const addToast = useToast();
  const [plans, setPlans] = useState(null);
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    getAdminPlans()
      .then((res) => setPlans(res.data ?? []))
      .catch(() => {
        addToast('Plans API not yet available — showing defaults', 'info');
        setPlans([
          { id: 'FREE', name: 'Free',     monthlyLimit: 5,  maxFileSizeMb: 100, maxDurationMin: 60,  price: 0,  stripePriceId: null },
          { id: 'PRO',  name: 'Pro',      monthlyLimit: 0,  maxFileSizeMb: 500, maxDurationMin: 240, price: 9,  stripePriceId: null },
        ]);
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
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-text-primary">Plans & Pricing</h1>
        <p className="text-xs text-text-tertiary">Changes take effect immediately for new users.</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {plans.map((plan) => (
          <PlanCard key={plan.id} plan={plan} onSave={load} />
        ))}
      </div>

      <div className="mt-8 p-4 bg-bg-secondary border border-border-secondary rounded-xl">
        <h3 className="text-sm font-semibold text-text-primary mb-2 flex items-center gap-2">
          <Plus size={14} />
          Notes
        </h3>
        <ul className="text-xs text-text-tertiary space-y-1 list-disc list-inside">
          <li>Monthly limit = 0 means unlimited.</li>
          <li>Stripe Price ID must match the product in your Stripe dashboard for billing to work.</li>
          <li>Existing user subscriptions are not retroactively updated — plan changes apply to new billing cycles.</li>
          <li>To upgrade/downgrade a specific user, use the Admin → Users → user detail page.</li>
        </ul>
      </div>
    </div>
  );
};

export default AdminPlans;
