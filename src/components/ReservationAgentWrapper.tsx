'use client';

import { usePathname } from 'next/navigation';
import ReservationAgent from './ReservationAgent';

export default function ReservationAgentWrapper() {
  const pathname = usePathname();
  const hiddenOn = ['/product-agent', '/properties', '/']; // Hide on dedicated full-page agents to prevent UI overlap
  
  if (hiddenOn && hiddenOn.includes(pathname)) return null;
  return <ReservationAgent />;
}
