import type { RAG } from '../types';
const LABEL: Record<RAG, string> = { green: 'Reviewed', amber: 'Not reviewed', red: 'Not updated' };
export function StatusPill({ status, sentBack }: { status: RAG; sentBack?: boolean }) {
  return <span className={`pill pill-${status}`}>{sentBack ? 'Sent back' : LABEL[status]}</span>;
}
export const ragLabel = (s: RAG) => LABEL[s];
