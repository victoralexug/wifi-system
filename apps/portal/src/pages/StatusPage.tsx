import { formatNaira, type OrderStatusResponse } from '@yourwifi/shared';
import { useAuth } from '../auth';
import { Hero } from '../components/Hero';
import { Ticket } from '../components/Ticket';
import { useCallback, useEffect, useRef, useState } from 'react';
import { api, ApiError, firstName, formatLagosTime, navigate, signInUrl, store, SUPPORT_PHONE } from '../lib';

const POLL_MS = 3000;
const GIVE_UP_MS = 3 * 60_000;

/** Paystack returns here with ?reference=… This page only displays the result; the backend decides. */
export function StatusPage() {
  const { customer } = useAuth();
  const q = new URLSearchParams(location.search);
  const reference = q.get('reference') || q.get('trxref') || store.get('yw:reference');
  const [order, setOrder] = useState<OrderStatusResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);
  const [timedOut, setTimedOut] = useState(false);
  const startedAt = useRef(Date.now());
  const triedVerify = useRef(false);

  // A paid order can briefly wait for a voucher (its plan sold out mid-checkout), so keep polling for it.
  const done = (o: OrderStatusResponse | null) => !!o && o.status !== 'pending' && !(o.status === 'success' && !o.voucherCode);

  const verify = useCallback(async () => {
    if (!reference) return;
    setChecking(true);
    try {
      setOrder(await api.verify(reference));
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setChecking(false);
    }
  }, [reference]);

  useEffect(() => {
    if (!reference) return;
    let stopped = false;
    let timer: ReturnType<typeof setTimeout>;
    const tick = async () => {
      try {
        const o = await api.order(reference);
        if (stopped) return;
        setOrder(o);
        setError(null);
        if (done(o)) return;
        // The webhook is normally faster. If it's late, ask the backend to check with Paystack once.
        if (!triedVerify.current && Date.now() - startedAt.current > 8000) {
          triedVerify.current = true;
          const v = await api.verify(reference).catch(() => null);
          if (v && !stopped) setOrder(v);
          if (done(v)) return;
        }
      } catch (e) {
        // Some browsers drop cookies across the Paystack redirect.
        if (e instanceof ApiError && e.status === 401) {
          navigate(signInUrl(`/status?reference=${encodeURIComponent(reference)}`));
          return;
        }
        if (!stopped) setError((e as Error).message);
      }
      if (Date.now() - startedAt.current > GIVE_UP_MS) {
        setTimedOut(true);
        return;
      }
      timer = setTimeout(tick, POLL_MS);
    };
    void tick();
    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  }, [reference]);

  if (!reference) {
    return (
      <>
        <Hero title="No payment found">We couldn't find a payment to check on this device.</Hero>
        <a className="btn primary block" href="/">
          See plans
        </a>
      </>
    );
  }

  if (order?.status === 'success') {
    const name = firstName(customer);
    return (
      <div className="stack">
        <Hero title={name ? `Thank you, ${name}!` : 'Thank you!'} badge={<div className="badge bright">Payment successful</div>}>
          Your payment for {order.planName} went through.
        </Hero>
        <Ticket planName={order.planName} code={order.voucherCode}>
          <p>
            {order.voucherCode
              ? 'Connect to the Wi-Fi and open any website. When the login page appears, enter this voucher code.'
              : 'Your voucher code is being prepared. It will appear here and under My plans shortly.'}
            {!order.voucherCode && SUPPORT_PHONE && ` If it hasn't appeared within a few minutes, call ${SUPPORT_PHONE}.`}
          </p>
        </Ticket>
        <section className="card">
          <dl className="receipt">
            <dt>Amount</dt>
            <dd>{formatNaira(order.amountKobo)}</dd>
            <dt>Plan</dt>
            <dd>{order.planName}</dd>
            {order.paidAt && (
              <>
                <dt>Paid</dt>
                <dd>{formatLagosTime(order.paidAt)}</dd>
              </>
            )}
            <dt>Reference</dt>
            <dd className="mono">{order.reference}</dd>
          </dl>
          <a className="btn primary block" href="/account">
            View my purchases
          </a>
        </section>
        <a className="btn block" href="/">
          Buy another plan
        </a>
      </div>
    );
  }

  if (order?.status === 'failed') {
    return (
      <>
        <Hero title="Your payment didn't go through" badge={<div className="badge bad">Payment declined</div>}>
          You have not been charged. You can try again with the same or another payment method.
        </Hero>
        <section className="card">
          <code className="ref">{reference}</code>
          <a className="btn primary block" href="/">
            Try again
          </a>
        </section>
      </>
    );
  }

  if (order?.status === 'flagged') {
    return (
      <>
        <Hero title="We're checking your payment" badge={<div className="badge">Under review</div>}>
          Something about this payment needs a manual check. Contact support{SUPPORT_PHONE && ` on ${SUPPORT_PHONE}`} with
          this reference:
        </Hero>
        <section className="card">
          <code className="ref">{reference}</code>
        </section>
      </>
    );
  }

  return (
    <>
      <Hero title="Confirming your payment…">
        {order && `${order.planName} · ${formatNaira(order.amountKobo)}`}
      </Hero>
      <section className="card">
        <div className="spinner" aria-hidden="true" />
        {error && <div className="alert">{error}</div>}
        {(timedOut || error) && (
          <>
            <p className="muted">If you completed payment, tap below and we'll check with Paystack.</p>
            <button className="btn primary block" onClick={verify} disabled={checking}>
              {checking ? 'Checking…' : 'Check my payment'}
            </button>
          </>
        )}
        <p className="muted small">Reference: {reference}</p>
      </section>
    </>
  );
}
