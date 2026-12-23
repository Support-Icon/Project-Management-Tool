import React, { useState, useEffect } from 'react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';
import { X, Check, Flag, Calendar, User, Tag, Link2, Timer } from 'lucide-react';
import { canAssignOthers } from '../utils/roles';
import {
  previewDeadline, formatDuration, formatIST,
  toDateOnly, toTimeOnly, fromDateOnly, fromDateOnlyEnd, fromTimeOnly,
} from '../utils/time';
import AppleModal from './AppleModal';

const priorities = [
  { value: 'low', label: 'Low', active: 'bg-white text-emerald-700 shadow-sm ring-1 ring-black/[0.06]' },
  { value: 'medium', label: 'Medium', active: 'bg-white text-amber-700 shadow-sm ring-1 ring-black/[0.06]' },
  { value: 'high', label: 'High', active: 'bg-white text-red-600 shadow-sm ring-1 ring-black/[0.06]' },
];

export default function TaskModal({ task, projectId, column, columns, projectTasks = [], onClose, onSaved }) {
  const { user } = useAuth();
  const canAssign = canAssignOthers(user);

  const [form, setForm] = useState({
    title: task?.title || '',
    description: task?.description || '',
    column: task?.column || column || 'todo',
    priority: task?.priority || 'medium',
    assigneeId: task?.assignee?._id || user?._id || '',
    startDate: toDateOnly(task?.startDate),
    dueDate: toDateOnly(task?.dueDate),
    startTime: toTimeOnly(task?.startDate),
    dueTime: toTimeOnly(task?.dueDate || task?.deadlineAt),
    dependsOn: task?.dependsOn?._id || task?.dependsOn || '',
    durationValue: task?.duration?.value || '',
    durationUnit: task?.duration?.unit || 'hours',
    tags: task?.tags?.join(', ') || '',
  });
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (canAssign) {
      api.get('/api/users/assignable').then((r) => setMembers(r.data)).catch(() => {});
    }
  }, [canAssign]);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const dependencyOptions = projectTasks.filter((t) => t._id !== task?._id);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) {
      toast.error('Task title is required');
      return;
    }
    const isDays = form.durationUnit === 'days';
    if (isDays && form.startDate && form.dueDate && form.startDate > form.dueDate) {
      toast.error('Start date must be on or before due date');
      return;
    }
    if (!isDays && form.startTime && form.dueTime && form.startTime > form.dueTime) {
      toast.error('Start time must be before due time');
      return;
    }
    setLoading(true);
    try {
      const payload = {
        title: form.title.trim(),
        description: form.description.trim(),
        column: form.column,
        priority: form.priority,
        assigneeId: canAssign ? (form.assigneeId || null) : user._id,
        startDate: isDays ? fromDateOnly(form.startDate) : fromTimeOnly(form.startTime),
        dueDate: isDays ? fromDateOnlyEnd(form.dueDate) : fromTimeOnly(form.dueTime),
        duration: form.durationValue
          ? { value: Number(form.durationValue), unit: form.durationUnit || 'hours' }
          : null,
        dependsOn: form.dependsOn || null,
        tags: form.tags ? form.tags.split(',').map((t) => t.trim()).filter(Boolean) : [],
      };

      let res;
      if (task) {
        res = await api.put(`/api/tasks/${task._id}`, payload);
        toast.success('Task updated');
      } else {
        res = await api.post('/api/tasks', { ...payload, projectId });
        toast.success('Task created');
      }
      onSaved(res.data, !!task);
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save task');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AppleModal onClose={onClose} maxWidth="max-w-lg">
      <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100/90 sticky top-0 bg-white/90 backdrop-blur-md z-10">
        <h3 className="text-[17px] font-semibold text-slate-900 apple-heading">
          {task ? 'Edit Task' : 'New Task'}
        </h3>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200/80 text-slate-500 hover:text-slate-700 flex items-center justify-center apple-press"
        >
          <X size={16} />
        </button>
      </div>

      <form onSubmit={handleSubmit} className="p-6 space-y-5">
        <div>
          <label className="block text-[11px] font-semibold text-slate-500 mb-1.5 uppercase apple-label">
            Title <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            value={form.title}
            onChange={set('title')}
            placeholder="What needs to be done?"
            required
            autoFocus
            className="w-full px-3.5 py-2.5 text-slate-900 text-sm apple-input"
          />
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-slate-500 mb-1.5 uppercase apple-label">
            Description
          </label>
          <textarea
            value={form.description}
            onChange={set('description')}
            placeholder="Add more details…"
            rows={3}
            className="w-full px-3.5 py-2.5 text-slate-900 text-sm apple-input resize-none"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-[11px] font-semibold text-slate-500 mb-1.5 uppercase apple-label flex items-center gap-1">
              <Flag size={11} /> Priority
            </label>
            <div className="flex p-1 rounded-xl bg-slate-100/90 gap-1">
              {priorities.map((p) => (
                <button
                  key={p.value}
                  type="button"
                  onClick={() => setForm((f) => ({ ...f, priority: p.value }))}
                  className={`flex-1 py-1.5 px-2 rounded-lg text-xs font-semibold apple-press ${
                    form.priority === p.value
                      ? p.active
                      : 'text-slate-500 hover:text-slate-700'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-500 mb-1.5 uppercase apple-label">
              Column
            </label>
            <select
              value={form.column}
              onChange={set('column')}
              className="w-full px-3 py-2 text-slate-900 text-sm apple-input"
            >
              {(columns || []).map((c) => (
                <option key={c.id} value={c.id}>{c.title}</option>
              ))}
            </select>
          </div>
        </div>

        {canAssign && (
          <div>
            <label className="block text-[11px] font-semibold text-slate-500 mb-1.5 uppercase apple-label flex items-center gap-1">
              <User size={11} /> Assignee
            </label>
            <select
              value={form.assigneeId}
              onChange={set('assigneeId')}
              className="w-full px-3 py-2.5 text-slate-900 text-sm apple-input"
            >
              <option value="">Unassigned</option>
              {members.map((m) => (
                <option key={m._id} value={m._id}>{m.username}</option>
              ))}
            </select>
          </div>
        )}

        {form.durationUnit === 'days' && (
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-[11px] font-semibold text-slate-500 mb-1.5 uppercase apple-label flex items-center gap-1">
                <Calendar size={11} /> Start date
              </label>
              <input
                type="date"
                value={form.startDate}
                onChange={set('startDate')}
                className="w-full px-3 py-2.5 text-slate-900 text-sm apple-input"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-500 mb-1.5 uppercase apple-label flex items-center gap-1">
                <Calendar size={11} /> Due date
              </label>
              <input
                type="date"
                value={form.dueDate}
                onChange={set('dueDate')}
                className="w-full px-3 py-2.5 text-slate-900 text-sm apple-input"
              />
            </div>
          </div>
        )}

        <div>
          <label className="block text-[11px] font-semibold text-slate-500 mb-1.5 uppercase apple-label flex items-center gap-1">
            <Timer size={11} /> Complete within (IST)
          </label>
          <div className="grid grid-cols-2 gap-2.5">
            <input
              type="number"
              min="0"
              step="0.5"
              value={form.durationValue}
              onChange={set('durationValue')}
              placeholder="e.g. 2"
              className="w-full px-3 py-2.5 text-slate-900 text-sm apple-input tabular-nums"
            />
            <select
              value={form.durationUnit}
              onChange={(e) => setForm((f) => ({
                ...f,
                durationUnit: e.target.value,
                startDate: e.target.value === 'days' ? f.startDate : '',
                dueDate: e.target.value === 'days' ? f.dueDate : '',
                startTime: e.target.value === 'days' ? '' : f.startTime,
                dueTime: e.target.value === 'days' ? '' : f.dueTime,
              }))}
              className="w-full px-3 py-2.5 text-slate-900 text-sm apple-input"
            >
              <option value="minutes">Minutes</option>
              <option value="hours">Hours</option>
              <option value="days">Days</option>
            </select>
          </div>
          <p className="text-[11px] text-slate-400 mt-1.5">
            {form.durationValue
              ? `Deadline ≈ ${previewDeadline(form.durationValue, form.durationUnit)}`
              : form.durationUnit === 'days'
                ? 'Pick start and due dates above. Deadline uses Indian calendar days.'
                : 'Pick start and due times below. Deadline uses Indian time.'}
            {task?.deadlineAt && !form.durationValue && ` Current: ${formatIST(task.deadlineAt)}`}
            {task?.duration?.value && !form.durationValue && ` (${formatDuration(task.duration)})`}
          </p>
        </div>

        {form.durationUnit !== 'days' && (
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-[11px] font-semibold text-slate-500 mb-1.5 uppercase apple-label flex items-center gap-1">
                <Timer size={11} /> Start time (IST)
              </label>
              <input
                type="time"
                value={form.startTime}
                onChange={set('startTime')}
                className="w-full px-3 py-2.5 text-slate-900 text-sm apple-input"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-500 mb-1.5 uppercase apple-label flex items-center gap-1">
                <Timer size={11} /> Due time (IST)
              </label>
              <input
                type="time"
                value={form.dueTime}
                onChange={set('dueTime')}
                className="w-full px-3 py-2.5 text-slate-900 text-sm apple-input"
              />
            </div>
          </div>
        )}

        <div>
          <label className="block text-[11px] font-semibold text-slate-500 mb-1.5 uppercase apple-label flex items-center gap-1">
            <Link2 size={11} /> Start after task completes
          </label>
          <select
            value={form.dependsOn}
            onChange={set('dependsOn')}
            className="w-full px-3 py-2.5 text-slate-900 text-sm apple-input"
          >
            <option value="">None — can start anytime</option>
            {dependencyOptions.map((t) => (
              <option key={t._id} value={t._id}>
                {t.title}{t.column === 'done' ? ' (done)' : ''}
              </option>
            ))}
          </select>
          <p className="text-[11px] text-slate-400 mt-1.5">
            This task waits until the selected task is completed, then unlocks automatically.
          </p>
        </div>

        {!canAssign && (
          <p className="text-xs text-brand-blue bg-brand-blue/[0.06] border border-brand-blue/15 px-3.5 py-2.5 rounded-xl">
            This task will be assigned to you automatically.
          </p>
        )}

        <div>
          <label className="block text-[11px] font-semibold text-slate-500 mb-1.5 uppercase apple-label flex items-center gap-1">
            <Tag size={11} /> Tags
          </label>
          <input
            type="text"
            value={form.tags}
            onChange={set('tags')}
            placeholder="bug, frontend, urgent (comma separated)"
            className="w-full px-3.5 py-2.5 text-slate-900 text-sm apple-input"
          />
        </div>

        <div className="flex gap-2.5 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200/75 text-slate-700 text-sm font-medium apple-press"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={loading}
            className="flex-1 px-4 py-2.5 rounded-xl bg-brand-ink hover:bg-black text-white text-sm font-medium apple-press disabled:opacity-60 flex items-center justify-center gap-2 shadow-sm"
          >
            {loading ? (
              <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            ) : (
              <><Check size={15} /> {task ? 'Save Changes' : 'Create Task'}</>
            )}
          </button>
        </div>
      </form>
    </AppleModal>
  );
}
