import React, { useState } from 'react';
import { useStore } from '@/src/context/StoreContext';
import { formatPKR, getEffectivePrice } from '@/src/utils/storeLogic';

export function WinterAdvisorModal() {
  const { advisorOpen, setAdvisorOpen, products } = useStore();
  const [prompt, setPrompt] = useState(
    'Going to Murree in January (0°C). Which jacket & layering sweater in Medium fit best under PKR 8,000?',
  );
  const [loading, setLoading] = useState(false);
  const [advice, setAdvice] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!advisorOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prompt.trim()) return;
    setLoading(true);
    setErrorMsg(null);
    setAdvice(null);

    const catalogSummary = products
      .map(
        (p) =>
          `- ${p.name} (${p.category}): ${formatPKR(getEffectivePrice(p))}, sizes [${p.sizes.join(
            ', ',
          )}], colors [${p.colors.join(', ')}], stock: ${p.stock}`,
      )
      .join('\n');

    try {
      const res = await fetch('/api/ai/advise', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt, catalogSummary }),
      });
      const data = (await res.json()) as { advice?: string; error?: string };
      if (!res.ok) {
        setErrorMsg(data.error || `Request failed (${res.status}).`);
      } else {
        setAdvice(data.advice || 'No recommendation returned.');
      }
    } catch {
      setErrorMsg('Unable to reach the advisor server endpoint.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="advisor-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-primary/60 p-gutter-md"
    >
      <div className="w-full max-w-xl bg-surface rounded-md shadow-2xl border border-outline-variant/50 overflow-hidden flex flex-col max-h-[90vh]">
        <div className="bg-primary text-on-primary px-gutter-lg py-gutter-md flex items-center justify-between">
          <div className="flex items-center gap-gutter-sm">
            <span className="material-symbols-outlined text-golden-yellow" aria-hidden="true">
              auto_awesome
            </span>
            <div>
              <h2 id="advisor-title" className="font-headline text-title-lg text-on-primary">
                WinterWear Style & Sizing Advisor
              </h2>
              <p className="font-body text-label-md text-teal-cyan">
                Gemini Deep Reasoning (gemini-4-carbon)
              </p>
            </div>
          </div>
          <button
            type="button"
            aria-label="Close advisor"
            onClick={() => setAdvisorOpen(false)}
            className="w-9 h-9 rounded-full inline-flex items-center justify-center text-on-primary/80 hover:bg-on-primary/10"
          >
            <span className="material-symbols-outlined" aria-hidden="true">
              close
            </span>
          </button>
        </div>

        <div className="p-gutter-lg overflow-y-auto flex flex-col gap-gutter-md">
          <form onSubmit={handleSubmit} className="flex flex-col gap-gutter-sm">
            <label htmlFor="advisor-input" className="font-label text-label-lg text-on-surface">
              Describe your destination, temperature, or chest size:
            </label>
            <textarea
              id="advisor-input"
              rows={3}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="e.g. Chest 40 inches, looking for office overcoat + sweater in Lahore..."
              className="w-full rounded-DEFAULT border border-outline-variant bg-surface-container-low px-gutter-md py-gutter-sm font-body text-body-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary"
            />
            <div className="flex justify-end gap-gutter-sm">
              <button
                type="button"
                onClick={() => setAdvisorOpen(false)}
                className="px-gutter-lg py-gutter-xs rounded-full border border-outline-variant font-label text-label-md text-primary"
              >
                Close
              </button>
              <button
                type="submit"
                disabled={loading}
                className="inline-flex items-center gap-gutter-xs px-gutter-xl py-gutter-xs rounded-full bg-secondary text-on-secondary font-label text-label-md hover:bg-warm-orange disabled:opacity-60"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  psychology
                </span>
                <span>{loading ? 'Thinking...' : 'Get Recommendation'}</span>
              </button>
            </div>
          </form>

          {errorMsg && (
            <div className="p-gutter-md rounded-DEFAULT bg-warm-orange-tint border border-secondary/30 text-secondary font-body text-body-md">
              {errorMsg}
            </div>
          )}

          {advice && (
            <div className="p-gutter-md rounded-DEFAULT bg-surface-container-low border border-outline-variant/40 font-body text-body-md text-on-surface whitespace-pre-wrap">
              {advice}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
