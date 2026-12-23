import React, { useEffect, useState } from 'react';
import { Activity, AlertTriangle, Check, ChevronRight, X } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../api/axios';
import PersonName from './PersonName';
import PageLoader from './PageLoader';
import AppleModal from './AppleModal';

export default function DailyUpdateModal({ task, onClose, onSaved }) {
  const [history, setHistory] = useState([]);
  const [today, setToday] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    content: '',
    progressPercent: 0,
    blockers: '',
    nextPlan: '',
  });

  useEffect(() => {
    api.get(`/api/task-updates/${task._id}`)
      .then((res) => {
        setHistory(res.data.updates);
        setToday(res.data.today);
        const existing = res.data.updates.find((update) => update.updateDate === res.data.today);
        if (existing) {
          setForm({
            content: existing.content,
            progressPercent: existing.progressPercent,
            blockers: existing.blockers || '',
            nextPlan: existing.nextPlan || '',
          });
        }
      })
      .catch((error) => toast.error(error.response?.data?.message || 'Failed to load updates'))
      .finally(() => setLoading(false));
  }, [task._id]);

  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    try {
      const res = await api.post(`/api/task-updates/${task._id}`, form);
      setHistory((items) => [
        res.data,
        ...items.filter((item) => item.updateDate !== res.data.updateDate),
      ]);
      onSaved?.(res.data);
      toast.success('Daily update saved');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to save daily update');
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppleModal onClose={onClose} maxWidth="max-w-2xl" zIndex="z-[70]">
      <header className="sticky top-0 bg-white/90 backdrop-blur-md border-b border-slate-100/90 px-6 py-4 flex items-center gap-3 z-10">
        <div className="w-9 h-9 rounded-xl bg-brand-green/15 text-brand-greenDark flex items-center justify-center flex-shrink-0">
          <Activity size={18} />
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="text-[16px] font-semibold text-slate-900 apple-heading">Daily Task Update</h3>
          <p className="text-xs text-slate-500 truncate">{task.title}</p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200/80 text-slate-500 hover:text-slate-700 flex items-center justify-center apple-press"
        >
          <X size={16} />
        </button>
      </header>

      {loading ? (
        <PageLoader label="Loading updates…" />
      ) : (
        <div className="p-6 space-y-6">
          {task.column !== 'done' ? (
            <form onSubmit={submit} className="space-y-4 bg-surface-canvas border border-black/[0.06] rounded-2xl p-5">
              <div>
                <h4 className="font-semibold text-slate-900 text-sm">Update for {today}</h4>
                <p className="text-xs text-slate-500 mt-0.5">You can edit today’s update until the task is completed.</p>
              </div>
              <label className="block">
                <span className="block text-[11px] font-semibold text-slate-500 uppercase apple-label mb-1.5">What did you work on?</span>
                <textarea
                  value={form.content}
                  onChange={(e) => setForm((current) => ({ ...current, content: e.target.value }))}
                  rows={3}
                  required
                  maxLength={2000}
                  placeholder="Describe today's progress…"
                  className="w-full px-3.5 py-2.5 text-sm text-slate-900 apple-input resize-none"
                />
              </label>
              <label className="block">
                <span className="flex justify-between text-[11px] font-semibold text-slate-500 uppercase apple-label mb-1.5">
                  Progress <strong className="text-brand-blue tabular-nums">{form.progressPercent}%</strong>
                </span>
                <input
                  type="range"
                  min="0"
                  max="100"
                  step="5"
                  value={form.progressPercent}
                  onChange={(e) => setForm((current) => ({
                    ...current,
                    progressPercent: Number(e.target.value),
                  }))}
                  className="w-full accent-brand-ink"
                />
              </label>
              <div className="grid sm:grid-cols-2 gap-3">
                <label>
                  <span className="block text-[11px] font-semibold text-slate-500 uppercase apple-label mb-1.5">Blockers</span>
                  <textarea
                    value={form.blockers}
                    onChange={(e) => setForm((current) => ({ ...current, blockers: e.target.value }))}
                    rows={2}
                    placeholder="Anything blocking you?"
                    className="w-full px-3 py-2 text-sm text-slate-900 apple-input resize-none"
                  />
                </label>
                <label>
                  <span className="block text-[11px] font-semibold text-slate-500 uppercase apple-label mb-1.5">Next plan</span>
                  <textarea
                    value={form.nextPlan}
                    onChange={(e) => setForm((current) => ({ ...current, nextPlan: e.target.value }))}
                    rows={2}
                    placeholder="What will you do next?"
                    className="w-full px-3 py-2 text-sm text-slate-900 apple-input resize-none"
                  />
                </label>
              </div>
              <button
                type="submit"
                disabled={saving}
                className="w-full py-2.5 rounded-xl bg-brand-ink hover:bg-black text-white text-sm font-medium flex items-center justify-center gap-2 apple-press disabled:opacity-60 shadow-sm"
              >
                <Check size={15} /> {saving ? 'Saving…' : 'Save Daily Update'}
              </button>
            </form>
          ) : (
            <div className="bg-emerald-50 border border-emerald-200/70 text-emerald-800 p-4 rounded-2xl text-sm">
              This task is completed. Its update history is read-only.
            </div>
          )}

          <section>
            <h4 className="text-sm font-semibold text-slate-900 apple-heading mb-3">Update History</h4>
            {history.length === 0 ? (
              <p className="text-sm text-slate-400 border border-dashed border-slate-200 rounded-2xl p-6 text-center">
                No daily updates yet.
              </p>
            ) : (
              <div className="space-y-3">
                {history.map((update) => (
                  <article key={update._id} className="border border-slate-100 rounded-2xl p-4 bg-white shadow-apple-sm">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-slate-800 tabular-nums">{update.updateDate}</span>
                        <span className="text-xs text-slate-400 inline-flex items-center gap-1">
                          by <PersonName user={update.author} size={16} nameClassName="text-xs text-slate-500" />
                        </span>
                      </div>
                      <span className="text-xs font-semibold text-brand-blue tabular-nums">{update.progressPercent}%</span>
                    </div>
                    <div className="h-1.5 bg-slate-100 rounded-full mb-3 overflow-hidden">
                      <div
                        className="h-full bg-brand-green rounded-full transition-all duration-300"
                        style={{ width: `${update.progressPercent}%` }}
                      />
                    </div>
                    <p className="text-sm text-slate-700 whitespace-pre-wrap leading-relaxed">{update.content}</p>
                    {update.blockers && (
                      <p className="mt-2.5 text-xs text-amber-700 bg-amber-50/80 rounded-lg px-2.5 py-1.5 flex gap-1.5 items-start">
                        <AlertTriangle size={13} className="flex-shrink-0 mt-0.5" />
                        <span><strong>Blocker:</strong> {update.blockers}</span>
                      </p>
                    )}
                    {update.nextPlan && (
                      <p className="mt-2 text-xs text-slate-500 flex gap-1.5 items-start">
                        <ChevronRight size={13} className="flex-shrink-0 mt-0.5" />
                        <span><strong>Next:</strong> {update.nextPlan}</span>
                      </p>
                    )}
                  </article>
                ))}
              </div>
            )}
          </section>
        </div>
      )}
    </AppleModal>
  );
}
