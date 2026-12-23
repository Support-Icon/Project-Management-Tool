import React, { useState } from 'react';
import api from '../api/axios';
import toast from 'react-hot-toast';
import { X, FolderKanban, Check } from 'lucide-react';
import AppleModal from './AppleModal';

export default function ProjectModal({ onClose, onCreated }) {
  const [form, setForm] = useState({ title: '', description: '' });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) {
      toast.error('Project title is required');
      return;
    }
    setLoading(true);
    try {
      const res = await api.post('/api/projects', form);
      toast.success('Project created!');
      onCreated(res.data);
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create project');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AppleModal onClose={onClose} maxWidth="max-w-md">
      <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100/90">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-brand-ink text-brand-green flex items-center justify-center shadow-sm">
            <FolderKanban size={17} />
          </div>
          <h3 className="text-[17px] font-semibold text-slate-900 apple-heading">New Project</h3>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200/80 text-slate-500 hover:text-slate-700 flex items-center justify-center apple-press"
        >
          <X size={16} />
        </button>
      </div>

      <form onSubmit={handleSubmit} className="p-6 space-y-4">
        <div>
          <label className="block text-[11px] font-semibold text-slate-500 mb-1.5 uppercase apple-label">
            Project Name <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            value={form.title}
            onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
            placeholder="e.g. Website Redesign"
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
            onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
            placeholder="Brief description of the project…"
            rows={3}
            className="w-full px-3.5 py-2.5 text-slate-900 text-sm apple-input resize-none"
          />
        </div>

        <p className="text-xs text-slate-400 leading-relaxed">
          Starts with 4 columns: <span className="text-slate-600 font-medium">To Do, In Progress, Review, Done</span>.
        </p>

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
              <><Check size={15} /> Create Project</>
            )}
          </button>
        </div>
      </form>
    </AppleModal>
  );
}
