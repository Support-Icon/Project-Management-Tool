import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Send, Sparkles, FolderPlus, ClipboardList, BarChart3,
  UserRound, X, Maximize2, CheckCircle2, ArrowRight,
  Check, Calendar, FolderKanban, Circle, PanelLeft,
  Pin, Star, Plus,
} from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import AiMessageContent from './AiMessageContent';
import AiConversationList from './AiConversationList';
import { canViewTeamAnalytics, canManageUsers } from '../utils/roles';
import { chatMessageVariants, easeOut, appleBackdropTransition } from '../utils/motion';

const tomorrowIso = () => {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return d.toISOString().slice(0, 10);
};

const nextWeekIso = () => {
  const d = new Date();
  d.setDate(d.getDate() + 7);
  return d.toISOString().slice(0, 10);
};

/* ---------- Inline Generative UI Widgets ---------- */

function InlineProjectWidget({ onCreated, onCancel, onOpenBoard }) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [saving, setSaving] = useState(false);
  const [created, setCreated] = useState(null);

  const submit = async (e) => {
    e.preventDefault();
    if (!title.trim() || saving) return;
    setSaving(true);
    try {
      const res = await api.post('/api/projects', {
        title: title.trim(),
        description: description.trim(),
      });
      setCreated(res.data);
      onCreated?.(res.data);
      toast.success('Project created');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to create project');
    } finally {
      setSaving(false);
    }
  };

  if (created) {
    return (
      <div className="rounded-2xl bg-emerald-50/70 border border-emerald-200/80 p-3.5 space-y-2.5">
        <div className="flex items-center gap-2 text-emerald-800">
          <CheckCircle2 size={16} className="text-emerald-600 flex-shrink-0" />
          <span className="text-xs font-semibold uppercase tracking-wide">Project Created</span>
        </div>
        <div>
          <p className="text-sm font-semibold text-slate-900">{created.title}</p>
          {created.description && (
            <p className="text-xs text-slate-600 mt-0.5">{created.description}</p>
          )}
        </div>
        <button
          type="button"
          onClick={() => onOpenBoard(created._id)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-brand-ink hover:bg-black text-white text-xs font-medium apple-press"
        >
          Open Board <ArrowRight size={12} />
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="w-6 h-6 rounded-lg bg-brand-ink text-brand-green flex items-center justify-center">
            <FolderPlus size={13} />
          </span>
          <span className="text-[13px] font-semibold text-slate-900 apple-heading">New Project</span>
        </div>
        <button
          type="button"
          onClick={onCancel}
          className="text-[11px] font-medium text-slate-400 hover:text-slate-700"
        >
          Dismiss
        </button>
      </div>

      <div className="space-y-2">
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Project name (e.g. Website Redesign)"
          required
          autoFocus
          className="w-full px-3 py-2 text-xs text-slate-900 apple-input"
        />
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Short description (optional)"
          rows={2}
          className="w-full px-3 py-2 text-xs text-slate-900 apple-input resize-none"
        />
      </div>

      <div className="flex flex-wrap gap-1.5">
        {['Website Redesign', 'Mobile App', 'Marketing Launch'].map((preset) => (
          <button
            key={preset}
            type="button"
            onClick={() => setTitle(preset)}
            className="text-[11px] px-2.5 py-1 rounded-full bg-surface-canvas hover:bg-slate-200/70 text-slate-600 font-medium apple-press"
          >
            {preset}
          </button>
        ))}
      </div>

      <button
        type="submit"
        disabled={saving || !title.trim()}
        className="w-full py-2 rounded-xl bg-brand-ink hover:bg-black text-white text-xs font-semibold flex items-center justify-center gap-1.5 apple-press disabled:opacity-50"
      >
        <Check size={14} /> {saving ? 'Creating…' : 'Create Project'}
      </button>
    </form>
  );
}

function InlineTaskWidget({
  projects,
  members,
  openTasks,
  isAdmin,
  currentUser,
  onCreated,
  onCancel,
  onOpenBoard,
}) {
  const [projectId, setProjectId] = useState(projects[0]?._id || '');
  const [title, setTitle] = useState('');
  const [assigneeId, setAssigneeId] = useState(currentUser?._id || '');
  const [priority, setPriority] = useState('medium');
  const [dueDate, setDueDate] = useState('');
  const [dependsOn, setDependsOn] = useState('');
  const [saving, setSaving] = useState(false);
  const [created, setCreated] = useState(null);

  const selectedProject = projects.find((p) => p._id === projectId);

  const submit = async (e) => {
    e.preventDefault();
    if (!projectId || !title.trim() || saving) return;
    setSaving(true);
    try {
      const res = await api.post('/api/tasks', {
        title: title.trim(),
        projectId,
        column: 'todo',
        priority,
        assigneeId: isAdmin ? (assigneeId || undefined) : currentUser?._id,
        dueDate: dueDate || undefined,
        dependsOn: dependsOn || undefined,
      });
      setCreated({ task: res.data, projectTitle: selectedProject?.title || 'Project' });
      onCreated?.(res.data);
      toast.success('Task created');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to create task');
    } finally {
      setSaving(false);
    }
  };

  if (created) {
    return (
      <div className="rounded-2xl bg-emerald-50/70 border border-emerald-200/80 p-3.5 space-y-2.5">
        <div className="flex items-center gap-2 text-emerald-800">
          <CheckCircle2 size={16} className="text-emerald-600 flex-shrink-0" />
          <span className="text-xs font-semibold uppercase tracking-wide">Task Created</span>
        </div>
        <div>
          <p className="text-sm font-semibold text-slate-900">{created.task.title}</p>
          <div className="flex flex-wrap items-center gap-1.5 mt-1.5 text-[11px] text-slate-600">
            <span className="px-2 py-0.5 rounded-full bg-white border border-black/[0.06] font-medium">
              {created.projectTitle}
            </span>
            <span className="px-2 py-0.5 rounded-full bg-white border border-black/[0.06] capitalize font-medium">
              {created.task.priority}
            </span>
            {created.task.assignee?.username && (
              <span className="px-2 py-0.5 rounded-full bg-white border border-black/[0.06] font-medium">
                @{created.task.assignee.username}
              </span>
            )}
          </div>
        </div>
        <button
          type="button"
          onClick={() => onOpenBoard(projectId)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-brand-ink hover:bg-black text-white text-xs font-medium apple-press"
        >
          View on Board <ArrowRight size={12} />
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="w-6 h-6 rounded-lg bg-brand-blue/10 text-brand-blue flex items-center justify-center">
            <ClipboardList size={13} />
          </span>
          <span className="text-[13px] font-semibold text-slate-900 apple-heading">Quick Task Builder</span>
        </div>
        <button
          type="button"
          onClick={onCancel}
          className="text-[11px] font-medium text-slate-400 hover:text-slate-700"
        >
          Dismiss
        </button>
      </div>

      <div className="space-y-1">
        <label className="block text-[10.5px] font-semibold uppercase tracking-wider text-slate-400">
          Project
        </label>
        <div className="flex gap-1.5 overflow-x-auto pb-0.5 scrollbar-thin">
          {projects.map((p) => (
            <button
              key={p._id}
              type="button"
              onClick={() => setProjectId(p._id)}
              className={`whitespace-nowrap px-2.5 py-1 rounded-full text-[11.5px] font-medium border apple-press ${
                projectId === p._id
                  ? 'bg-brand-ink text-white border-brand-ink'
                  : 'bg-surface-canvas text-slate-600 border-black/[0.06] hover:text-slate-900'
              }`}
            >
              {p.title}
            </button>
          ))}
        </div>
      </div>

      <input
        type="text"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        placeholder="What needs to be done?"
        required
        autoFocus
        className="w-full px-3 py-2 text-xs text-slate-900 apple-input"
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <div>
          <label className="block text-[10.5px] font-semibold uppercase tracking-wider text-slate-400 mb-1">
            Priority
          </label>
          <div className="flex p-0.5 rounded-xl bg-slate-100 gap-0.5">
            {['low', 'medium', 'high'].map((level) => (
              <button
                key={level}
                type="button"
                onClick={() => setPriority(level)}
                className={`flex-1 py-1 rounded-lg text-[11px] font-semibold capitalize apple-press ${
                  priority === level
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                {level}
              </button>
            ))}
          </div>
        </div>

        {isAdmin && members.length > 0 && (
          <div>
            <label className="block text-[10.5px] font-semibold uppercase tracking-wider text-slate-400 mb-1">
              Assignee
            </label>
            <select
              value={assigneeId}
              onChange={(e) => setAssigneeId(e.target.value)}
              className="w-full px-2.5 py-1.5 text-xs text-slate-900 apple-input"
            >
              <option value="">Unassigned</option>
              {members.map((m) => (
                <option key={m._id} value={m._id}>{m.username}</option>
              ))}
            </select>
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        <span className="text-[11px] text-slate-400 flex items-center gap-1 mr-0.5">
          <Calendar size={11} /> Due:
        </span>
        {[
          { label: 'Tomorrow', val: tomorrowIso() },
          { label: 'Next week', val: nextWeekIso() },
        ].map((opt) => (
          <button
            key={opt.label}
            type="button"
            onClick={() => setDueDate(dueDate === opt.val ? '' : opt.val)}
            className={`px-2 py-0.5 rounded-full text-[11px] font-medium border apple-press ${
              dueDate === opt.val
                ? 'bg-brand-blue/10 text-brand-blue border-brand-blue/30'
                : 'bg-surface-canvas text-slate-600 border-black/[0.06]'
            }`}
          >
            {opt.label}
          </button>
        ))}
        <input
          type="date"
          value={dueDate}
          onChange={(e) => setDueDate(e.target.value)}
          className="px-2 py-0.5 text-[11px] text-slate-700 apple-input"
        />
      </div>

      {openTasks.length > 0 && (
        <select
          value={dependsOn}
          onChange={(e) => setDependsOn(e.target.value)}
          className="w-full px-2.5 py-1.5 text-xs text-slate-700 apple-input"
        >
          <option value="">Starts after: None (start anytime)</option>
          {openTasks.slice(0, 12).map((t) => (
            <option key={t._id} value={t._id}>After: {t.title}</option>
          ))}
        </select>
      )}

      <button
        type="submit"
        disabled={saving || !title.trim() || !projectId}
        className="w-full py-2 rounded-xl bg-brand-ink hover:bg-black text-white text-xs font-semibold flex items-center justify-center gap-1.5 apple-press disabled:opacity-50"
      >
        <Check size={14} /> {saving ? 'Creating…' : 'Create Task'}
      </button>
    </form>
  );
}

function InlineCompleteTasksWidget({ tasks, onCompleted, onCancel }) {
  const [completedIds, setCompletedIds] = useState([]);
  const [busyId, setBusyId] = useState(null);

  const toggleDone = async (task) => {
    if (completedIds.includes(task._id) || busyId) return;
    setBusyId(task._id);
    try {
      await api.put(`/api/tasks/${task._id}`, { column: 'done' });
      setCompletedIds((prev) => [...prev, task._id]);
      onCompleted?.(task);
      toast.success(`Completed “${task.title}”`);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to complete task');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="w-6 h-6 rounded-lg bg-emerald-500/12 text-emerald-600 flex items-center justify-center">
            <CheckCircle2 size={13} />
          </span>
          <span className="text-[13px] font-semibold text-slate-900 apple-heading">
            Open Tasks ({tasks.length - completedIds.length})
          </span>
        </div>
        <button
          type="button"
          onClick={onCancel}
          className="text-[11px] font-medium text-slate-400 hover:text-slate-700"
        >
          Done
        </button>
      </div>

      <div className="space-y-1.5 max-h-56 overflow-y-auto scrollbar-thin pr-0.5">
        {tasks.slice(0, 10).map((task) => {
          const isDone = completedIds.includes(task._id);
          const isBusy = busyId === task._id;
          return (
            <button
              key={task._id}
              type="button"
              disabled={isDone || isBusy}
              onClick={() => toggleDone(task)}
              className={`w-full text-left px-3 py-2 rounded-xl border flex items-center gap-2.5 apple-press-sm transition-colors ${
                isDone
                  ? 'bg-emerald-50/70 border-emerald-200/70 text-emerald-800'
                  : 'bg-surface-canvas hover:bg-white border-black/[0.06] text-slate-800'
              }`}
            >
              {isDone ? (
                <CheckCircle2 size={15} className="text-emerald-600 flex-shrink-0" />
              ) : (
                <Circle size={15} className={`flex-shrink-0 ${isBusy ? 'text-brand-blue animate-pulse' : 'text-slate-400'}`} />
              )}
              <span className={`text-xs font-medium flex-1 truncate ${isDone ? 'line-through opacity-75' : ''}`}>
                {task.title}
              </span>
              <span className="text-[10.5px] px-2 py-0.5 rounded-full bg-white border border-black/[0.05] text-slate-500 capitalize">
                {isDone ? 'Done' : task.priority || 'medium'}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

/* ---------- Main Ask AI Panel with Persistent Conversations ---------- */

export default function AiChatPanel({ compact = false, onClose, onExpand }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const isAdmin = canViewTeamAnalytics(user);
  const canManage = canManageUsers(user);

  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [projects, setProjects] = useState([]);
  const [members, setMembers] = useState([]);
  const [openTasks, setOpenTasks] = useState([]);
  const [messages, setMessages] = useState([]);

  // Conversation management state
  const [conversations, setConversations] = useState([]);
  const [loadingConvs, setLoadingConvs] = useState(true);
  const [activeConvId, setActiveConvId] = useState(null);
  const [convFilter, setConvFilter] = useState('all');
  const [convSearch, setConvSearch] = useState('');
  const [showSidebar, setShowSidebar] = useState(!compact);
  const [editingHeaderTitle, setEditingHeaderTitle] = useState(false);
  const [headerTitleDraft, setHeaderTitleDraft] = useState('');

  const endRef = useRef(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending]);

  const sortConversations = (list) =>
    [...list].sort((a, b) => {
      const ap = a.annotations?.pinned ? 1 : 0;
      const bp = b.annotations?.pinned ? 1 : 0;
      if (ap !== bp) return bp - ap;
      return new Date(b.updatedAt || 0).getTime() - new Date(a.updatedAt || 0).getTime();
    });

  const fetchConversations = useCallback(async () => {
    setLoadingConvs(true);
    try {
      const res = await api.get('/api/ai/conversations?includeArchived=true');
      setConversations(sortConversations(res.data || []));
    } catch (_) {
      // Backend might not have been restarted yet; keep graceful empty list
    } finally {
      setLoadingConvs(false);
    }
  }, []);

  const loadWorkspaceContext = async () => {
    try {
      const projectRes = await api.get('/api/projects');
      const projectList = projectRes.data || [];
      setProjects(projectList);
      const taskLists = await Promise.all(
        projectList.slice(0, 12).map((p) =>
          api.get(`/api/tasks/${p._id}`).then((r) => r.data).catch(() => [])
        )
      );
      const flat = taskLists.flat().filter((t) => t.column !== 'done');
      setOpenTasks(flat);
      return { projectList, flat };
    } catch (_) {
      return { projectList: [], flat: [] };
    }
  };

  useEffect(() => {
    fetchConversations();
    const load = async () => {
      await loadWorkspaceContext();
      if (isAdmin) {
        try {
          const userRes = await api.get('/api/users');
          setMembers(userRes.data || []);
        } catch (_) {}
      }
    };
    load();
  }, [isAdmin, fetchConversations]);

  const activeConv = useMemo(
    () => conversations.find((c) => c._id === activeConvId) || null,
    [conversations, activeConvId]
  );

  const selectConversation = async (id) => {
    setActiveConvId(id);
    setEditingHeaderTitle(false);
    if (compact || window.innerWidth < 768) setShowSidebar(false);
    try {
      const res = await api.get(`/api/ai/conversations/${id}`);
      const loaded = (res.data.messages || []).map((m, i) => ({
        id: m.id || `${id}-${i}`,
        role: m.role,
        content: m.content,
        toolsUsed: m.toolsUsed || [],
      }));
      setMessages(loaded);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to open conversation');
    }
  };

  const startNewConversation = () => {
    setActiveConvId(null);
    setMessages([]);
    setInput('');
    setEditingHeaderTitle(false);
    if (compact || window.innerWidth < 768) setShowSidebar(false);
  };

  const updateAnnotations = async (id, patch) => {
    try {
      const res = await api.patch(`/api/ai/conversations/${id}`, { annotations: patch });
      const updated = res.data;
      setConversations((prev) =>
        sortConversations(prev.map((c) => (c._id === id ? updated : c)))
      );
      if (patch.archived === true && activeConvId === id) {
        toast.success('Conversation archived');
      } else if (patch.archived === false) {
        toast.success('Conversation restored');
      }
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to update conversation');
    }
  };

  const deleteConversation = async (id) => {
    if (!window.confirm('Delete this conversation permanently?')) return;
    try {
      await api.delete(`/api/ai/conversations/${id}`);
      setConversations((prev) => prev.filter((c) => c._id !== id));
      if (activeConvId === id) {
        setActiveConvId(null);
        setMessages([]);
      }
      toast.success('Conversation deleted');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to delete conversation');
    }
  };

  const pushMessage = (msg) => {
    setMessages((prev) => [...prev, { id: `${Date.now()}-${Math.random()}`, ...msg }]);
  };

  const removeMessage = (id) => {
    setMessages((prev) => prev.filter((m) => m.id !== id));
  };

  const openProjectWidget = () => {
    if (!canManage) {
      toast.error('Only admins or managers can create projects');
      return;
    }
    pushMessage({ role: 'assistant', widget: 'create_project' });
  };

  const openTaskWidget = () => {
    if (!projects.length) {
      pushMessage({
        role: 'assistant',
        content: canManage
          ? 'No projects yet. Create a project first, then add tasks.'
          : 'No projects assigned to you yet.',
      });
      return;
    }
    pushMessage({ role: 'assistant', widget: 'create_task' });
  };

  const openCompleteWidget = async () => {
    const { flat } = await loadWorkspaceContext();
    if (!flat.length) {
      pushMessage({ role: 'assistant', content: 'You have no open tasks to complete right now.' });
      return;
    }
    pushMessage({ role: 'assistant', widget: 'complete_task', tasksSnapshot: flat });
  };

  const askReport = async () => {
    await sendFreeform(isAdmin ? 'Show the full team daily update report' : 'Show my personal report');
  };

  const sendFreeform = async (text) => {
    const message = (text || input).trim();
    if (!message || sending) return;

    const userMsg = { id: `${Date.now()}-u`, role: 'user', content: message };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput('');
    setSending(true);

    try {
      const apiHistory = nextHistory
        .filter((m) => m.content)
        .slice(-10)
        .map(({ role, content }) => ({ role, content }));

      const res = await api.post(
        '/api/ai/chat',
        {
          message,
          conversationId: activeConvId || undefined,
          persist: true,
          history: apiHistory,
        },
        { timeout: 90000 }
      );

      pushMessage({
        role: 'assistant',
        content: res.data.reply,
        toolsUsed: res.data.toolsUsed || [],
      });

      if (res.data.conversation) {
        const meta = res.data.conversation;
        setActiveConvId(meta._id);
        setConversations((prev) => {
          const exists = prev.some((c) => c._id === meta._id);
          const next = exists ? prev.map((c) => (c._id === meta._id ? meta : c)) : [meta, ...prev];
          return sortConversations(next);
        });
      }
    } catch (error) {
      const err = error.response?.data?.message || error.message || 'AI request failed';
      toast.error(err);
      pushMessage({ role: 'assistant', content: `Sorry — ${err}` });
    } finally {
      setSending(false);
    }
  };

  const handleOpenBoard = (projectId) => {
    onClose?.();
    navigate(`/kanban/${projectId}`);
  };

  const commitHeaderRename = async () => {
    setEditingHeaderTitle(false);
    if (!activeConv) return;
    const next = headerTitleDraft.trim();
    if (next !== (activeConv.annotations?.title || '')) {
      await updateAnnotations(activeConv._id, { title: next });
    }
  };

  const quickActions = [
    canManage && {
      label: 'Create project',
      desc: 'Inline project builder',
      icon: FolderPlus,
      tint: 'bg-brand-green/15 text-brand-greenDark',
      onClick: openProjectWidget,
    },
    {
      label: 'Create task',
      desc: 'Assign & schedule fast',
      icon: ClipboardList,
      tint: 'bg-brand-blue/10 text-brand-blue',
      onClick: openTaskWidget,
    },
    {
      label: 'Complete task',
      desc: `${openTasks.length} open right now`,
      icon: CheckCircle2,
      tint: 'bg-emerald-500/12 text-emerald-600',
      onClick: openCompleteWidget,
    },
    {
      label: isAdmin ? 'Team report' : 'My report',
      desc: 'Daily progress summary',
      icon: isAdmin ? BarChart3 : UserRound,
      tint: 'bg-amber-500/12 text-amber-600',
      onClick: askReport,
    },
  ].filter(Boolean);

  return (
    <div
      className={`flex bg-white relative overflow-hidden ${
        compact
          ? 'h-full'
          : 'h-full min-h-[560px] rounded-[22px] border border-black/[0.07] shadow-apple-md'
      }`}
    >
      {/* Desktop persistent sidebar (full-page mode) */}
      {!compact && showSidebar && (
        <div className="hidden md:block w-64 flex-shrink-0 h-full">
          <AiConversationList
            conversations={conversations}
            activeId={activeConvId}
            filter={convFilter}
            onFilterChange={setConvFilter}
            search={convSearch}
            onSearchChange={setConvSearch}
            onSelect={selectConversation}
            onNew={startNewConversation}
            onUpdateAnnotations={updateAnnotations}
            onDelete={deleteConversation}
            loading={loadingConvs}
          />
        </div>
      )}

      {/* Slide-over drawer for compact widget or mobile */}
      <AnimatePresence>
        {showSidebar && (
          <div className={compact ? 'absolute inset-0 z-30 flex' : 'md:hidden absolute inset-0 z-30 flex'}>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={appleBackdropTransition}
              onClick={() => setShowSidebar(false)}
              className="absolute inset-0 bg-black/25 backdrop-blur-[2px]"
            />
            <motion.div
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ duration: 0.24, ease: easeOut }}
              className="relative z-10 w-64 max-w-[82%] h-full shadow-apple-lg"
            >
              <AiConversationList
                conversations={conversations}
                activeId={activeConvId}
                filter={convFilter}
                onFilterChange={setConvFilter}
                search={convSearch}
                onSearchChange={setConvSearch}
                onSelect={selectConversation}
                onNew={startNewConversation}
                onUpdateAnnotations={updateAnnotations}
                onDelete={deleteConversation}
                loading={loadingConvs}
              />
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Main Chat Column */}
      <div className="flex-1 flex flex-col min-w-0 h-full">
        {/* Translucent top chrome */}
        <header className="px-3.5 py-2.5 bg-white/90 backdrop-blur-md border-b border-black/[0.06] flex items-center gap-2.5 flex-shrink-0">
          <button
            type="button"
            onClick={() => setShowSidebar((v) => !v)}
            className="w-8 h-8 rounded-xl text-slate-500 hover:text-slate-900 hover:bg-black/[0.05] flex items-center justify-center apple-press flex-shrink-0"
            title="Toggle conversations"
            aria-label="Toggle conversations"
          >
            <PanelLeft size={16} />
          </button>

          <div className="w-8 h-8 rounded-xl bg-brand-ink text-brand-green flex items-center justify-center shadow-sm flex-shrink-0">
            <Sparkles size={15} />
          </div>

          <div className="min-w-0 flex-1">
            {editingHeaderTitle && activeConv ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  commitHeaderRename();
                }}
                className="flex items-center gap-1"
              >
                <input
                  type="text"
                  value={headerTitleDraft}
                  onChange={(e) => setHeaderTitleDraft(e.target.value)}
                  onBlur={commitHeaderRename}
                  autoFocus
                  className="w-full max-w-xs px-2 py-0.5 text-xs font-semibold text-slate-900 apple-input"
                />
              </form>
            ) : (
              <div className="flex items-center gap-2 min-w-0">
                <button
                  type="button"
                  onClick={() => {
                    if (!activeConv) return;
                    setHeaderTitleDraft(activeConv.annotations?.title || activeConv.title || '');
                    setEditingHeaderTitle(true);
                  }}
                  title={activeConv ? 'Click to rename conversation' : 'Ask AI'}
                  className="font-semibold text-[14px] text-slate-900 apple-heading truncate text-left hover:text-brand-blue transition-colors"
                >
                  {activeConv ? activeConv.title : 'Ask AI'}
                </button>
                {!activeConv && (
                  <span className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-surface-canvas text-[10.5px] font-medium text-slate-500 tabular-nums flex-shrink-0">
                    <FolderKanban size={10} /> {projects.length} · {openTasks.length} open
                  </span>
                )}
              </div>
            )}
            <p className="text-[11px] text-slate-500 truncate">
              {activeConv
                ? `${activeConv.messageCount || messages.length} messages${activeConv.annotations?.archived ? ' · Archived' : ''}`
                : isAdmin ? 'Workspace & team assistant' : 'Personal task assistant'}
            </p>
          </div>

          <div className="flex items-center gap-0.5 flex-shrink-0">
            {activeConv && (
              <>
                <button
                  type="button"
                  onClick={() => updateAnnotations(activeConv._id, { pinned: !activeConv.annotations?.pinned })}
                  className={`w-8 h-8 rounded-full flex items-center justify-center apple-press ${
                    activeConv.annotations?.pinned
                      ? 'text-brand-blue bg-brand-blue/10'
                      : 'text-slate-400 hover:text-slate-800 hover:bg-black/[0.05]'
                  }`}
                  title={activeConv.annotations?.pinned ? 'Unpin' : 'Pin conversation'}
                >
                  <Pin size={14} className={activeConv.annotations?.pinned ? 'fill-brand-blue' : ''} />
                </button>
                <button
                  type="button"
                  onClick={() => updateAnnotations(activeConv._id, { starred: !activeConv.annotations?.starred })}
                  className={`w-8 h-8 rounded-full flex items-center justify-center apple-press ${
                    activeConv.annotations?.starred
                      ? 'text-amber-500 bg-amber-50'
                      : 'text-slate-400 hover:text-slate-800 hover:bg-black/[0.05]'
                  }`}
                  title={activeConv.annotations?.starred ? 'Remove star' : 'Star conversation'}
                >
                  <Star size={14} className={activeConv.annotations?.starred ? 'fill-amber-400' : ''} />
                </button>
              </>
            )}
            {messages.length > 0 && (
              <button
                type="button"
                onClick={startNewConversation}
                className="w-8 h-8 rounded-full text-slate-400 hover:text-slate-800 hover:bg-black/[0.05] flex items-center justify-center apple-press"
                title="New conversation"
                aria-label="New conversation"
              >
                <Plus size={15} />
              </button>
            )}
            {onExpand && (
              <button
                type="button"
                onClick={onExpand}
                className="w-8 h-8 rounded-full text-slate-400 hover:text-slate-800 hover:bg-black/[0.05] flex items-center justify-center apple-press"
                title="Open full page"
                aria-label="Open full page"
              >
                <Maximize2 size={14} />
              </button>
            )}
            {onClose && (
              <button
                type="button"
                onClick={onClose}
                className="w-8 h-8 rounded-full text-slate-400 hover:text-slate-800 hover:bg-black/[0.05] flex items-center justify-center apple-press"
                title="Close"
                aria-label="Close"
              >
                <X size={15} />
              </button>
            )}
          </div>
        </header>

        {/* Stream / Welcome Canvas */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-[#F5F5F7] scrollbar-thin">
          {messages.length === 0 ? (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.22, ease: easeOut }}
              className="h-full flex flex-col justify-center max-w-lg mx-auto py-4"
            >
              <div className="text-center mb-5">
                <div className="w-11 h-11 rounded-2xl bg-brand-ink text-brand-green flex items-center justify-center mx-auto mb-3 shadow-apple-sm">
                  <Sparkles size={20} />
                </div>
                <h3 className="text-[18px] font-semibold text-slate-900 apple-display">
                  How can I help, {user?.username}?
                </h3>
                <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                  Conversations are saved automatically. Launch an inline widget or type anything below.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                {quickActions.map((action, idx) => (
                  <motion.button
                    key={action.label}
                    type="button"
                    initial={{ opacity: 0, y: 8, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    transition={{ duration: 0.2, delay: idx * 0.035, ease: easeOut }}
                    onClick={action.onClick}
                    className="apple-card apple-card-interactive rounded-2xl p-3.5 text-left flex flex-col gap-2"
                  >
                    <span className={`w-8 h-8 rounded-xl flex items-center justify-center ${action.tint}`}>
                      <action.icon size={16} />
                    </span>
                    <div>
                      <p className="text-[13px] font-semibold text-slate-900 leading-tight">{action.label}</p>
                      <p className="text-[11px] text-slate-500 mt-0.5">{action.desc}</p>
                    </div>
                  </motion.button>
                ))}
              </div>
            </motion.div>
          ) : (
            <AnimatePresence initial={false}>
              {messages.map((msg) => {
                const isUser = msg.role === 'user';
                return (
                  <motion.div
                    key={msg.id}
                    custom={isUser}
                    variants={chatMessageVariants}
                    initial="initial"
                    animate="animate"
                    exit="exit"
                    className={`max-w-[92%] rounded-[18px] px-4 py-3 ${
                      isUser
                        ? 'ml-auto bg-brand-ink text-white text-[13.5px] whitespace-pre-wrap shadow-sm'
                        : 'bg-white border border-black/[0.06] shadow-apple-sm'
                    }`}
                  >
                    {msg.widget === 'create_project' ? (
                      <InlineProjectWidget
                        onCreated={(proj) => setProjects((prev) => [proj, ...prev])}
                        onCancel={() => removeMessage(msg.id)}
                        onOpenBoard={handleOpenBoard}
                      />
                    ) : msg.widget === 'create_task' ? (
                      <InlineTaskWidget
                        projects={projects}
                        members={members}
                        openTasks={openTasks}
                        isAdmin={isAdmin}
                        currentUser={user}
                        onCreated={() => loadWorkspaceContext()}
                        onCancel={() => removeMessage(msg.id)}
                        onOpenBoard={handleOpenBoard}
                      />
                    ) : msg.widget === 'complete_task' ? (
                      <InlineCompleteTasksWidget
                        tasks={msg.tasksSnapshot || openTasks}
                        onCompleted={() => loadWorkspaceContext()}
                        onCancel={() => removeMessage(msg.id)}
                      />
                    ) : isUser ? (
                      msg.content
                    ) : (
                      <>
                        <AiMessageContent content={msg.content} allowCopy />
                        {msg.toolsUsed?.length > 0 && (
                          <div className="mt-2.5 pt-2 border-t border-slate-100 flex flex-wrap gap-1">
                            {msg.toolsUsed.map((tool) => (
                              <span
                                key={tool}
                                className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-surface-canvas text-slate-500"
                              >
                                {tool}
                              </span>
                            ))}
                          </div>
                        )}
                      </>
                    )}
                  </motion.div>
                );
              })}
            </AnimatePresence>
          )}

          <AnimatePresence>
            {sending && (
              <motion.div
                key="ai-thinking"
                initial={{ opacity: 0, y: 6, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -4, scale: 0.96 }}
                transition={{ duration: 0.16, ease: easeOut }}
                className="bg-white border border-black/[0.06] shadow-apple-sm rounded-2xl px-3.5 py-2.5 w-fit flex items-center gap-2.5"
              >
                <div className="flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-brand-ink ai-dot" />
                  <span className="w-1.5 h-1.5 rounded-full bg-brand-blue ai-dot" />
                  <span className="w-1.5 h-1.5 rounded-full bg-brand-green ai-dot" />
                </div>
                <span className="text-xs font-medium text-slate-500">Thinking…</span>
              </motion.div>
            )}
          </AnimatePresence>

          <div ref={endRef} />
        </div>

        {/* Compact action strip once conversation is active */}
        {messages.length > 0 && (
          <div className="px-3 pt-2.5 pb-1 flex gap-1.5 overflow-x-auto border-t border-black/[0.05] bg-white scrollbar-thin">
            {quickActions.map((chip) => (
              <button
                key={chip.label}
                type="button"
                onClick={chip.onClick}
                disabled={sending}
                className="whitespace-nowrap text-[11.5px] font-medium px-3 py-1.5 rounded-full bg-surface-canvas text-slate-700 hover:bg-slate-200/70 hover:text-slate-900 border border-black/[0.05] flex items-center gap-1.5 apple-press"
              >
                <chip.icon size={12} />
                {chip.label}
              </button>
            ))}
          </div>
        )}

        {/* Composer */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendFreeform();
          }}
          className="p-3 border-t border-black/[0.05] flex items-center gap-2 bg-white flex-shrink-0"
        >
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask anything about projects, tasks, or reports…"
            className="flex-1 px-3.5 py-2.5 text-[13.5px] text-slate-900 apple-input"
          />
          <button
            type="submit"
            disabled={sending || !input.trim()}
            aria-label="Send message"
            className="w-10 h-10 rounded-xl bg-brand-ink hover:bg-black text-white flex items-center justify-center disabled:opacity-40 apple-press shadow-sm flex-shrink-0"
          >
            <Send size={15} />
          </button>
        </form>
      </div>
    </div>
  );
}
