import s from './site.module.css';
import Icon from './Icons';
import CheckoutButton from '@/components/billing/CheckoutButton';
import { PLANS, TOPUPS } from '@/lib/billing/plans';

function fmt(n, lang) {
  try { return new Intl.NumberFormat(lang).format(n); } catch { return String(n); }
}

export default function PricingPlans({ t, lang, showTopups = false }) {
  return (
    <>
      <div className={s.planGrid}>
        {PLANS.map((plan) => (
          <div key={plan.id} className={`${s.plan} ${plan.highlight ? s.planHot : ''}`}>
            {plan.highlight && <span className={s.planTag}>{t('pricing.popular')}</span>}
            <span className={s.planName}>{plan.name}</span>
            <p className={s.planPrice}>
              <span className={s.planAmount}>${plan.priceUsd}</span>
              <span className={s.planPer}>{t('pricing.month')}</span>
            </p>
            <p className={s.planCredits}>{t('pricing.credits', { n: fmt(plan.monthlyCredits, lang) })}</p>
            <ul className={s.planList}>
              {(plan.featureKeys || []).map((key) => (
                <li key={key}><Icon name="check" size={16} className={s.check} style={{ color: '#22d3ee' }} />{t(key)}</li>
              ))}
            </ul>
            <CheckoutButton kind="plan" id={plan.id} busyLabel="…" errorClassName={s.checkoutError}
              className={`${s.btn} ${s.btnBlock} ${plan.highlight ? s.btnPrimary : s.btnGhost}`}>
              {t('pricing.choose', { plan: plan.name })}
            </CheckoutButton>
          </div>
        ))}
      </div>

      {showTopups && (
        <div style={{ marginTop: 64 }}>
          <h2 className={s.h2} style={{ fontSize: 28 }}>{t('pricing.topups')}</h2>
          <p className={s.lead} style={{ marginBottom: 22 }}>{t('pricing.topupsSub')}</p>
          <div className={s.topupGrid}>
            {TOPUPS.map((pack) => {
              const label = t('pricing.pack', { n: fmt(pack.credits, lang) });
              return (
                <div key={pack.id} className={s.topup}>
                  <div>
                    <div className={s.topupName}>{label}</div>
                    <div className={s.topupPrice}>${pack.priceUsd}</div>
                  </div>
                  <CheckoutButton kind="topup" id={pack.id} busyLabel="…" errorClassName={s.checkoutError}
                    className={`${s.btn} ${s.btnGhost}`}>
                    {t('pricing.buy', { pack: label })}
                  </CheckoutButton>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <p className={s.fine}>{t('pricing.tax')} {t('pricing.free')}</p>
    </>
  );
}
