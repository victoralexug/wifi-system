import { useState, type ReactNode } from 'react';
import { useAuth } from '../auth';
import { firstName } from '../lib';
import { Cloth } from './Cloth';

type Props = { planName: string; code: string | null; badge?: ReactNode; children?: ReactNode };

/** A voucher as a paper ticket: its own cloth, the code (tap to copy), and a tear-off stub for details. */
export function Ticket({ planName, code, badge, children }: Props) {
  const { customer } = useAuth();
  const [copied, setCopied] = useState(false);
  const name = firstName(customer);

  const copy = async () => {
    if (!code) return;
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard can be blocked in in-app browsers; the code is still on screen.
    }
  };

  return (
    <article className="ticket">
      <Cloth seed={code ?? planName} />
      <div className="ticket-top">
        <div className="ticket-head">
          <div>
            <strong>{planName}</strong>
            <span>{name ? `${name}’s voucher code` : 'Your voucher code'}</span>
          </div>
          {badge}
        </div>
        {code ? (
          <button type="button" className="ticket-code" onClick={copy} aria-label={`Voucher code ${code}, tap to copy`}>
            <span className="mono">{code}</span>
            <span className="ticket-copy">{copied ? 'Copied' : 'Copy'}</span>
          </button>
        ) : (
          <p>Your code will appear here shortly.</p>
        )}
      </div>
      {children && <div className="ticket-stub">{children}</div>}
    </article>
  );
}
