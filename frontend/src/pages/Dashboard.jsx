import React, { useState, useEffect } from 'react';
import { useNavigate, useOutletContext } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import api from '../api/axios';
import { withMineOnly } from '../utils/apiQuery';
import { canSeeAll, canManageUsers } from '../utils/roles';
import {
  Plus, FolderKanban, Users, CheckSquare, TrendingUp,
  Calendar, ArrowRight, Trash2, MoreVertical, Activity
} from 'lucide-react';
import toast from 'react-hot-toast';
import ProjectModal from '../components/ProjectModal';
import PageLoader from '../components/PageLoader';
import PersonName from '../components/PersonName';
import { appleSpring, popoverVariants, listContainerVariants, listItemVariants } from '../utils/motion';

const StatCard = ({ icon: Icon, label, value, color, bg }) => (
  <motion.div variants={listItemVariants} className="apple-card rounded-2xl p-5 flex items-center gap-4">
    <div className={`w-11 h-11 rounded-[14px] ${bg} flex items-center justify-center flex-shrink-0`}>
      <Icon size={20} className={color} />
    </div>
    <div className="min-w-0">
      <p className="text-[26px] font-semibold text-slate-900 apple-display tabular-nums leading-none">
        {value}
      </p>
      <p className="text-[12.5px] font-medium text-slate-500 mt-1.5 truncate">{label}</p>
    </div>
  </motion.div>
);

export default function Dashboard() {
  const { user, adminMineOnly } = useAuth();
  const isAdmin = canSeeAll(user);
  const canManage = canManageUsers(user);
  const navigate = useNavigate();
  const { projects, setProjects, projectsReady } = useOutletContext();
  const [taskStats, setTaskStats] = useState({ total: 0, done: 0 });
  const [userCount, setUserCount] = useState(0);
  const [showModal, setShowModal] = useState(false);
  const [menuOpen, setMenuOpen] = useState(null);
  const [pendingUpdates, setPendingUpdates] = useState({ date: '', tasks: [] });
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const closeMenu = () => setMenuOpen(null);
    window.addEventListener('click', closeMenu);
    return () => window.removeEventListener('click', closeMenu);
  }, []);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const [pendingRes, statsRes, usersRes] = await Promise.all([
          api.get('/api/task-updates/pending/mine'),
          api.get(`/api/tasks/summary${withMineOnly(isAdmin, adminMineOnly)}`),
          canManage ? api.get('/api/users') : Promise.resolve({ data: [] }),
        ]);
        setPendingUpdates(pendingRes.data);
        setTaskStats({ total: statsRes.data.total || 0, done: statsRes.data.done || 0 });
        if (canManage) setUserCount(usersRes.data.length);
      } catch (_) {}
      finally { setReady(true); }
    };
    fetchStats();
  }, [user, isAdmin, adminMineOnly, canManage]);

  const handleDelete = async (e, id) => {
    e.stopPropagation();
    if (!window.confirm('Delete this project and all its tasks?')) return;
    try {
      await api.delete(`/api/projects/${id}`);
      setProjects((p) => p.filter((pr) => pr._id !== id));
      toast.success('Project deleted');
    } catch (_) {
      toast.error('Failed to delete project');
    }
    setMenuOpen(null);
  };

  const greeting = () => {
    const h = new Date().getHours();
    if (h < 12) return 'Good morning';
    if (h < 18) return 'Good afternoon';
    return 'Good evening';
  };

  const completionPct = taskStats.total > 0
    ? Math.round((taskStats.done / taskStats.total) * 100)
    : 0;

  if (!ready || !projectsReady) return <PageLoader label="Loading dashboard…" />;

  return (
    <div className="p-4 sm:p-7 max-w-6xl mx-auto animate-fade-in">
      {/* Header */}
      <div className="mb-7">
        <h2 className="text-[26px] sm:text-[30px] font-semibold text-slate-900 apple-display">
          <span className="inline-flex items-center flex-wrap gap-2.5">
            {greeting()}, <PersonName user={user} size={32} nameClassName="font-semibold text-slate-900" />
          </span>
        </h2>
        <p className="text-slate-500 text-[14px] mt-1.5">
          Here’s what’s happening at <span className="font-medium text-slate-800">{user?.company?.name}</span> today.
        </p>
      </div>

      {canManage && userCount <= 1 && (
        <div className="mb-6 bg-white border border-brand-green/35 rounded-2xl p-5 shadow-apple-sm">
          <h3 className="font-semibold text-slate-900 apple-heading">Set up Manager and Team Lead</h3>
          <p className="text-sm text-slate-600 mt-1 leading-relaxed">
            Next, add the other roles from Team Members: <strong>Admin</strong>, <strong>Manager</strong>,
            and <strong>Team Lead</strong>. Managers see everyone’s work; team leads see only their members.
          </p>
          <button
            type="button"
            onClick={() => navigate('/users')}
            className="mt-3.5 px-4 py-2 rounded-xl bg-brand-ink hover:bg-black text-white text-sm font-medium apple-press shadow-sm"
          >
            Add Manager / Team Lead
          </button>
        </div>
      )}

      {pendingUpdates.tasks.length > 0 && (
        <div className="mb-6 bg-amber-50/85 border border-amber-200/80 rounded-2xl p-5 shadow-apple-sm">
          <div className="flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center flex-shrink-0">
              <Activity size={19} />
            </div>
            <div className="flex-1 min-w-0">
              <h3 className="font-semibold text-amber-950 text-[15px] apple-heading">
                {pendingUpdates.tasks.length} daily update{pendingUpdates.tasks.length !== 1 ? 's' : ''} pending
              </h3>
              <p className="text-xs text-amber-800/80 mt-0.5">
                Add today’s progress before completing your assigned tasks.
              </p>
              <div className="flex flex-wrap gap-2 mt-3">
                {pendingUpdates.tasks.slice(0, 5).map((task) => (
                  <button
                    key={task._id}
                    onClick={() => navigate(`/kanban/${task.project._id}`)}
                    className="px-3 py-1.5 rounded-full bg-white border border-amber-200/90 text-xs font-medium text-amber-900 hover:border-amber-400 apple-press shadow-sm"
                  >
                    {task.title}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Stats */}
      <motion.div
        variants={listContainerVariants}
        initial="initial"
        animate="animate"
        className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4 mb-6"
      >
        <StatCard icon={FolderKanban} label="Total Projects" value={projects.length} color="text-brand-greenDark" bg="bg-brand-green/15" />
        <StatCard icon={CheckSquare} label="Total Tasks" value={taskStats.total} color="text-brand-blue" bg="bg-brand-blue/10" />
        <StatCard icon={TrendingUp} label="Completed" value={taskStats.done} color="text-emerald-600" bg="bg-emerald-500/10" />
        {canManage && (
          <StatCard icon={Users} label="Team Members" value={userCount} color="text-amber-600" bg="bg-amber-500/10" />
        )}
      </motion.div>

      {/* Progress bar */}
      {taskStats.total > 0 && (
        <div className="apple-card rounded-2xl p-5 mb-8">
          <div className="flex items-center justify-between mb-3">
            <p className="text-[13.5px] font-semibold text-slate-800 apple-heading">Overall Progress</p>
            <span className="text-[13.5px] font-semibold text-brand-blue tabular-nums">{completionPct}%</span>
          </div>
          <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${completionPct}%` }}
              transition={appleSpring}
              className="h-full bg-gradient-to-r from-brand-ink via-brand-blue to-brand-green rounded-full"
            />
          </div>
          <p className="text-xs text-slate-400 mt-2.5 tabular-nums">
            {taskStats.done} of {taskStats.total} tasks completed
            {isAdmin && !adminMineOnly ? ' across all projects' : ' (your assigned tasks)'}
          </p>
        </div>
      )}

      {/* Projects grid */}
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-[18px] font-semibold text-slate-900 apple-heading">Projects</h3>
        {canManage && (
          <button
            onClick={() => setShowModal(true)}
            className="flex items-center gap-1.5 bg-brand-ink hover:bg-black text-white text-[13px] font-medium px-4 py-2 rounded-full apple-press shadow-sm"
          >
            <Plus size={15} />
            New Project
          </button>
        )}
      </div>

      {projects.length === 0 ? (
        <div className="apple-card rounded-2xl border-dashed border-slate-200 p-12 text-center">
          <FolderKanban size={36} className="text-slate-300 mx-auto mb-3" />
          <h4 className="text-slate-700 font-semibold mb-1 apple-heading">
            {canManage ? 'No projects yet' : 'No projects assigned to you'}
          </h4>
          <p className="text-slate-400 text-sm mb-5">
            {canManage
              ? 'Create your first project to get started'
              : 'Ask your admin to assign you tasks in a project'}
          </p>
          {canManage && (
            <button
              onClick={() => setShowModal(true)}
              className="inline-flex items-center gap-1.5 bg-brand-ink hover:bg-black text-white text-sm font-medium px-5 py-2.5 rounded-full apple-press shadow-sm"
            >
              <Plus size={15} /> Create Project
            </button>
          )}
        </div>
      ) : (
        <motion.div
          variants={listContainerVariants}
          initial="initial"
          animate="animate"
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4"
        >
          {projects.map((p) => (
            <motion.div
              key={p._id}
              variants={listItemVariants}
              onClick={() => navigate(`/kanban/${p._id}`)}
              className="apple-card apple-card-interactive rounded-2xl p-5 cursor-pointer group relative"
            >
              <div className="flex items-start justify-between mb-3.5">
                <div className="w-10 h-10 rounded-[12px] bg-brand-ink text-brand-green flex items-center justify-center flex-shrink-0 shadow-sm">
                  <FolderKanban size={17} />
                </div>
                {canManage && (
                  <div className="relative">
                    <button
                      type="button"
                      onClick={(e) => { e.stopPropagation(); setMenuOpen(menuOpen === p._id ? null : p._id); }}
                      className="text-slate-400 hover:text-slate-700 hover:bg-black/[0.05] rounded-lg p-1.5 apple-press"
                      aria-label="Project options"
                    >
                      <MoreVertical size={15} />
                    </button>
                    <AnimatePresence>
                      {menuOpen === p._id && (
                        <motion.div
                          variants={popoverVariants}
                          initial="initial"
                          animate="animate"
                          exit="exit"
                          style={{ transformOrigin: 'top right' }}
                          className="absolute right-0 top-8 apple-glass-popover rounded-xl py-1 z-20 w-36 overflow-hidden"
                        >
                          <button
                            type="button"
                            onClick={(e) => handleDelete(e, p._id)}
                            className="w-full text-left px-3.5 py-2 text-[13px] font-medium text-red-600 hover:bg-red-50/90 flex items-center gap-2 transition-colors"
                          >
                            <Trash2 size={13.5} /> Delete
                          </button>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                )}
              </div>
              <h4 className="font-semibold text-slate-900 text-[15px] apple-heading mb-1">{p.title}</h4>
              <p className="text-slate-500 text-[12.5px] mb-4 line-clamp-2 leading-relaxed">
                {p.description || 'No description'}
              </p>
              <div className="flex items-center justify-between pt-3 border-t border-slate-100/90">
                <div className="flex items-center gap-1.5 text-[11.5px] text-slate-400 tabular-nums">
                  <Calendar size={12} />
                  {new Date(p.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                </div>
                <span className="flex items-center gap-1 text-[12px] font-medium text-brand-blue group-hover:translate-x-0.5 transition-transform">
                  Open <ArrowRight size={12} />
                </span>
              </div>
            </motion.div>
          ))}
        </motion.div>
      )}

      <AnimatePresence>
        {showModal && (
          <ProjectModal
            onClose={() => setShowModal(false)}
            onCreated={(proj) => {
              setProjects((p) => [proj, ...p]);
              navigate(`/kanban/${proj._id}`);
              setShowModal(false);
            }}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
