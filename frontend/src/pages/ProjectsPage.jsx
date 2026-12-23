import React, { useState, useEffect } from 'react';
import { useNavigate, useOutletContext, Navigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { FolderKanban, Plus, Calendar, ArrowRight, Trash2, MoreVertical } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { canViewTeamAnalytics, canManageUsers, canSeeAll } from '../utils/roles';
import ProjectModal from '../components/ProjectModal';
import PageLoader from '../components/PageLoader';
import { popoverVariants, listContainerVariants, listItemVariants } from '../utils/motion';

export default function ProjectsPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { projects, setProjects, projectsReady } = useOutletContext();
  const canLead = canViewTeamAnalytics(user);
  const canManage = canManageUsers(user);
  const [showModal, setShowModal] = useState(false);
  const [menuOpen, setMenuOpen] = useState(null);

  useEffect(() => {
    const closeMenu = () => setMenuOpen(null);
    window.addEventListener('click', closeMenu);
    return () => window.removeEventListener('click', closeMenu);
  }, []);

  if (!canLead) return <Navigate to="/" replace />;
  if (!projectsReady) return <PageLoader label="Loading projects…" />;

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

  return (
    <div className="p-4 sm:p-7 max-w-6xl mx-auto animate-fade-in">
      <div className="flex items-center justify-between gap-3 mb-7">
        <div>
          <h1 className="text-[24px] sm:text-[28px] font-semibold text-slate-900 apple-display flex items-center gap-2.5">
            <FolderKanban size={24} className="text-brand-greenDark" /> Projects
          </h1>
          <p className="text-[13.5px] text-slate-500 mt-1">All company projects. Open one to view the board.</p>
        </div>
        {canSeeAll(user) && (
          <button
            type="button"
            onClick={() => setShowModal(true)}
            className="flex items-center gap-1.5 bg-brand-ink hover:bg-black text-white text-[13px] font-medium px-4 py-2 rounded-full apple-press shadow-sm"
          >
            <Plus size={15} /> New project
          </button>
        )}
      </div>

      {projects.length === 0 ? (
        <div className="apple-card rounded-2xl border-dashed border-slate-200 p-12 text-center">
          <FolderKanban size={36} className="text-slate-300 mx-auto mb-3" />
          <p className="text-slate-500 text-sm">No projects yet</p>
        </div>
      ) : (
        <motion.div
          variants={listContainerVariants}
          initial="initial"
          animate="animate"
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4"
        >
          {projects.map((p) => (
            <motion.div
              key={p._id}
              variants={listItemVariants}
              onClick={() => navigate(`/kanban/${p._id}`)}
              className="apple-card apple-card-interactive rounded-2xl p-5 cursor-pointer group relative"
            >
              <div className="flex items-start justify-between mb-3.5">
                <div className="w-10 h-10 rounded-[12px] bg-brand-ink text-brand-green flex items-center justify-center shadow-sm">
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
                <span className="flex items-center gap-1.5 text-[11.5px] text-slate-400 tabular-nums">
                  <Calendar size={12} />
                  {p.createdAt ? new Date(p.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : ''}
                </span>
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
              setProjects((list) => [proj, ...list]);
              navigate(`/kanban/${proj._id}`);
              setShowModal(false);
            }}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
