import type { ReactNode } from 'react';
import { useAuth } from '../auth';
import { BRAND } from '../lib';
import { Cloth } from './Cloth';

/** The indigo headline block at the top of every page, hemmed with the customer's own cloth. */
export function Hero({ title, badge, children }: { title: string; badge?: ReactNode; children?: ReactNode }) {
  const { customer } = useAuth();
  return (
    <section className="hero">
      {badge}
      <h1>{title}</h1>
      {children && <p>{children}</p>}
      <Cloth seed={customer?.phone ?? BRAND} className="hem" />
    </section>
  );
}
