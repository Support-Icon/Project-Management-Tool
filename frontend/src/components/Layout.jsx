import React, { useState, useEffect } from 'react';
import { Outlet, NavLink, useNavigate, useLocation } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import api from '../api/axios';
import { withMineOnly } from '../utils/apiQuery';
import {
  LayoutDashboard, Users, FolderKanban, LogOut,
  Menu, X, Building2, FileSpreadsheet, UserCheck,
  BarChart3, Settings, MessageSquare, CalendarDays, Video, Palmtree
} from 'lucide-react';
import toast from 'react-hot-toast';
import ProjectModal from './ProjectModal';
import AiChatWidget from './AiChatWidget';
import NotificationBell from './NotificationBell';
import DayStatusBar from './DayStatusBar';
import BrandLogo from './BrandLogo';
import UserAvatar from './UserAvatar';
import AskAiIcon from './AskAiIcon';
import { canSeeAll, canManageUsers, canViewTeamAnalytics, ROLE_LABELS } from '../utils/roles';
import { useNotifications } from '../context/NotificationContext';
import { appleSpring, appleBackdropTransition, easeOut } from '../utils/motion';

function SidebarLink({ to, end, icon, label, badge, onClick }) {
  return (
    <NavLink
      to={to}
      end={end}
      onClick={onClick}
      className="relative flex items-center gap-3 px-3 py-2 rounded-xl text-[13.5px] font-medium apple-press-sm group"
    >
      {({ isActive }) => (
        <>
          {isActive && (
            <motion.span
              layoutId="sidebar-active-pill"
              transition={appleSpring}
              className="absolute inset-0 rounded-xl bg-brand-green shadow-[0_4px_16px_rgba(141,198,63,0.28)]"
            />
          )}
          <span
            className={`relative z-10 flex items-center justify-center transition-colors ${
              isActive ? 'text-brand-ink' : 'text-slate-400 group-hover:text-white'
            }`}
          >
            {icon}
          </span>
          <span
            className={`relative z-10 flex-1 truncate transition-colors ${
              isActive ? 'text-brand-ink font-semibold' : 'text-slate-300/90 group-hover:text-white'
            }`}
          >
            {label}
          </span>
          {badge > 0 && (
            <span
              className={`relative z-10 min-w-[18px] h-[18px] px-1.5 rounded-full text-[10px] font-bold flex items-center justify-center tabular-nums ${
                isActive ? 'bg-brand-ink text-brand-green' : 'bg-brand-red text-white'
              }`}
            >
              {badge > 99 ? '99+' : badge}
            </span>
          )}
        </>
      )}
    </NavLink>
  );
}

export default function Layout() {
  const { user, logout, adminMineOnly, toggleAdminMineOnly } = useAuth();
  const isAdmin = canSeeAll(user);
  const canManage = canManageUsers(user);
  const canLead = canViewTeamAnalytics(user);
  const { unreadMessages } = useNotifications() || {};
  const reduceMotion = useReducedMotion();
  const navigate = useNavigate();
  const location = useLocation();
  const [projects, setProjects] = useState([]);
  const [projectsReady, setProjectsReady] = useState(false);
  const [showProjectModal, setShowProjectModal] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 768 : true
  );

  const closeMobileNav = () => {
    if (typeof window !== 'undefined' && window.innerWidth < 768) setSidebarOpen(false);
  };

  const fetchProjects = async () => {
    try {
      const res = await api.get(`/api/projects${withMineOnly(isAdmin, adminMineOnly)}`);
      setProjects(res.data);
    } catch (_) {
      setProjects([]);
    } finally {
      setProjectsReady(true);
    }
  };

  useEffect(() => { fetchProjects(); }, [isAdmin, adminMineOnly]);

  useEffect(() => {
    const onResize = () => {
      if (window.innerWidth >= 768) setSidebarOpen(true);
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const handleLogout = () => {
    logout();
    toast.success('Logged out successfully');
    navigate('/login');
  };

  const handleProjectCreated = (proj) => {
    setProjects((p) => [proj, ...p]);
    navigate(`/kanban/${proj._id}`);
  };

  const inMeetRoom = /^\/meet\/[^/]+$/.test(location.pathname);
  const fillPage = location.pathname.startsWith('/messages') || location.pathname.startsWith('/kanban');

  if (inMeetRoom) {
    return (
      <>
        <Outlet context={{ projects, setProjects, refetchProjects: fetchProjects, projectsReady }} />
        <AnimatePresence>
          {showProjectModal && (
            <ProjectModal
              onClose={() => setShowProjectModal(false)}
              onCreated={handleProjectCreated}
            />
          )}
        </AnimatePresence>
      </>
    );
  }

  const tabClass = ({ isActive }) =>
    `flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold apple-press transition-colors ${
      isActive ? 'text-brand-green' : 'text-slate-400'
    }`;

  return (
    <div className="flex h-screen bg-[#F5F5F7] overflow-hidden">
      <AnimatePresence>
        {sidebarOpen && (
          <motion.button
            type="button"
            aria-label="Close menu"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={appleBackdropTransition}
            className="fixed inset-0 bg-black/40 backdrop-blur-[4px] z-40 md:hidden"
            onClick={() => setSidebarOpen(false)}
          />
        )}
      </AnimatePresence>

      <aside
        className={`fixed md:static inset-y-0 left-0 z-50 flex flex-col apple-glass-dark border-r border-white/[0.08] shadow-2xl md:shadow-none transition-[transform,width] duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] w-64
          ${sidebarOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}
          ${!sidebarOpen ? 'md:w-0 md:overflow-hidden md:border-r-0' : ''}
        `}
      >
        <div className="px-4 py-4 border-b border-white/[0.08] flex items-start justify-between gap-2">
          <div className="min-w-0">
            <BrandLogo className="h-10 w-auto max-w-[200px]" />
            <div className="flex items-center gap-1.5 text-slate-400 text-[11.5px] mt-2 px-0.5 font-medium">
              <Building2 size={11} className="text-brand-blue flex-shrink-0" />
              <span className="truncate max-w-[190px]">{user?.company?.name}</span>
            </div>
          </div>
          <button
            type="button"
            className="md:hidden text-slate-400 hover:text-white p-1.5 rounded-lg hover:bg-white/10 apple-press"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close sidebar"
          >
            <X size={17} />
          </button>
        </div>

        <nav className="flex-1 px-3 py-3 overflow-y-auto scrollbar-thin space-y-4">
          <div className="space-y-0.5">
            <p className="px-3 pb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
              Workspace
            </p>
            <SidebarLink to="/" end icon={<LayoutDashboard size={16} />} label="Dashboard" onClick={closeMobileNav} />
            {canLead && (
              <SidebarLink to="/projects" icon={<FolderKanban size={16} />} label="Projects" onClick={closeMobileNav} />
            )}
            <SidebarLink
              to="/ai-chat"
              icon={<AskAiIcon size={15} className="w-[16px] h-[16px] rounded-none bg-transparent text-current" />}
              label="Ask AI"
              onClick={closeMobileNav}
            />
            <SidebarLink
              to="/messages"
              icon={<MessageSquare size={16} />}
              label="Messages"
              badge={unreadMessages}
              onClick={closeMobileNav}
            />
            <SidebarLink to="/meet" icon={<Video size={16} />} label="Live Meet" onClick={closeMobileNav} />
            <SidebarLink to="/leaves" icon={<Palmtree size={16} />} label="Leave" onClick={closeMobileNav} />
            <SidebarLink to="/analytics" icon={<BarChart3 size={16} />} label="Analytics" onClick={closeMobileNav} />
          </div>

          {(canLead || canManage) && (
            <div className="space-y-0.5">
              <p className="px-3 pb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                Team
              </p>
              {canLead && (
                <SidebarLink to="/attendance" icon={<CalendarDays size={16} />} label="Attendance" onClick={closeMobileNav} />
              )}
              {canLead && (
                <SidebarLink to="/team-work" icon={<Users size={16} />} label="Team Work" onClick={closeMobileNav} />
              )}
              {canManage && (
                <SidebarLink to="/users" icon={<Users size={16} />} label="Team Members" onClick={closeMobileNav} />
              )}
            </div>
          )}

          {isAdmin && (
            <div className="space-y-0.5">
              <p className="px-3 pb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                Admin
              </p>
              <SidebarLink to="/reports" icon={<FileSpreadsheet size={16} />} label="Reports" onClick={closeMobileNav} />
              <SidebarLink to="/settings" icon={<Settings size={16} />} label="Settings" onClick={closeMobileNav} />
            </div>
          )}
        </nav>

        <div className="p-3 border-t border-white/[0.08]">
          <div className="flex items-center gap-2.5 px-2 py-2 rounded-xl hover:bg-white/[0.06] transition-colors">
            <button
              type="button"
              onClick={() => { closeMobileNav(); navigate('/profile'); }}
              title="Profile photo"
              className="apple-press flex-shrink-0"
            >
              <UserAvatar user={user} size={32} />
            </button>
            <button
              type="button"
              onClick={() => { closeMobileNav(); navigate('/profile'); }}
              className="flex-1 min-w-0 text-left"
            >
              <p className="text-white text-[13px] font-semibold truncate leading-tight">{user?.username}</p>
              <p className="text-slate-400 text-[11px] truncate mt-0.5">{ROLE_LABELS[user?.role] || user?.role}</p>
            </button>
            <button
              onClick={handleLogout}
              className="text-slate-400 hover:text-red-400 hover:bg-white/10 transition-colors p-1.5 rounded-lg apple-press"
              title="Logout"
              aria-label="Logout"
            >
              <LogOut size={15} />
            </button>
          </div>
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0 relative">
        {!inMeetRoom && (
          <header className="h-14 apple-glass-bar flex items-center px-3 sm:px-5 gap-2 sm:gap-3.5 flex-shrink-0 z-20">
            <button
              onClick={() => setSidebarOpen((v) => !v)}
              className="text-slate-500 hover:text-slate-900 hover:bg-black/[0.05] transition-colors p-2 rounded-xl apple-press"
              aria-label="Toggle menu"
            >
              {sidebarOpen
                ? <X size={18} className="hidden md:block" />
                : <Menu size={18} className="hidden md:block" />}
              <Menu size={18} className="md:hidden" />
            </button>
            <div className="flex-1 min-w-0 overflow-x-auto">
              <DayStatusBar />
            </div>
            <NotificationBell />
            {isAdmin && (
              <button
                type="button"
                onClick={toggleAdminMineOnly}
                className={`hidden sm:flex items-center gap-1.5 text-[12.5px] font-semibold px-3 py-1.5 rounded-full border apple-press ${
                  adminMineOnly
                    ? 'bg-brand-ink text-brand-green border-brand-ink shadow-sm'
                    : 'bg-white/80 text-slate-600 border-black/[0.08] hover:border-black/[0.16] hover:text-slate-900'
                }`}
                title={adminMineOnly ? 'Showing only your tasks — click for all tasks' : 'Show only tasks assigned to you'}
              >
                <UserCheck size={14} />
                <span className="hidden lg:inline">{adminMineOnly ? 'My Tasks' : 'My Tasks Only'}</span>
              </button>
            )}
            <div className="hidden lg:flex items-center gap-1.5 text-[12.5px] text-slate-500 pl-1">
              <Building2 size={13} className="text-slate-400" />
              <span className="font-medium text-slate-700">{user?.company?.name}</span>
            </div>
          </header>
        )}

        <main className={`flex-1 min-h-0 ${inMeetRoom ? 'overflow-hidden' : fillPage ? 'overflow-hidden pb-16 md:pb-0' : 'overflow-auto pb-16 md:pb-0'}`}>
          <motion.div
            key={location.pathname}
            initial={{ opacity: 0, y: reduceMotion ? 0 : 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2, ease: easeOut }}
            className={fillPage || inMeetRoom ? 'h-full' : 'min-h-full'}
          >
            <Outlet context={{ projects, setProjects, refetchProjects: fetchProjects, projectsReady }} />
          </motion.div>
        </main>
      </div>

      {!inMeetRoom && (
        <nav className="md:hidden fixed bottom-0 inset-x-0 z-30 apple-glass-dark border-t border-white/[0.12] pb-[env(safe-area-inset-bottom)]">
          <div className="grid grid-cols-5 h-14">
            <NavLink to="/" end className={tabClass}>
              <LayoutDashboard size={18} />
              Home
            </NavLink>
            <NavLink to="/messages" className={tabClass}>
              <span className="relative">
                <MessageSquare size={18} />
                {unreadMessages > 0 && (
                  <span className="absolute -top-1 -right-2 min-w-[14px] h-[14px] rounded-full bg-brand-red text-white text-[9px] font-bold flex items-center justify-center px-0.5 tabular-nums">
                    {unreadMessages > 9 ? '9+' : unreadMessages}
                  </span>
                )}
              </span>
              Chat
            </NavLink>
            <NavLink to="/meet" className={tabClass}>
              <Video size={18} />
              Meet
            </NavLink>
            <NavLink to="/leaves" className={tabClass}>
              <Palmtree size={18} />
              Leave
            </NavLink>
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold text-slate-400 apple-press"
            >
              <Menu size={18} />
              Menu
            </button>
          </div>
        </nav>
      )}

      <AnimatePresence>
        {showProjectModal && (
          <ProjectModal
            onClose={() => setShowProjectModal(false)}
            onCreated={handleProjectCreated}
          />
        )}
      </AnimatePresence>

      <AiChatWidget />
    </div>
  );
}
