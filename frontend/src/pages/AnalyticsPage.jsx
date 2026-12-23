import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Activity, AlertCircle, CheckCircle2, ClipboardList,
  RefreshCw, TrendingUp, Users, UserRound, Search,
  ArrowUpDown, X, AlertTriangle, Filter, ChevronDown,
} from 'lucide-react';
import {
  Area, Bar, BarChart, CartesianGrid, Cell, ComposedChart,
  Line, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts';
import toast from 'react-hot-toast';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { canViewTeamAnalytics } from '../utils/roles';
import PageLoader from '../components/PageLoader';
import PersonName from '../components/PersonName';
import {
  appleSpring,
  easeOut,
  listContainerVariants,
  listItemVariants,
} from '../utils/motion';

const STATUS_META = [
  { key: 'todo', name: 'To Do', color: '#1E88E5' },
  { key: 'inprogress', name: 'In Progress', color: '#F59E0B' },
  { key: 'review', name: 'Review', color: '#E31C3D' },
  { key: 'done', name: 'Done', color: '#8DC63F' },
];

const RANGE_OPTIONS = [
  { value: 7, label: '7D' },
  { value: 14, label: '14D' },
  { value: 30, label: '30D' },
  { value: 90, label: '90D' },
];

const SERIES_META = [
  { key: 'updates', label: 'Updates', color: '#0B0B0D' },
  { key: 'completed', label: 'Completed', color: '#6BA32A' },
  { key: 'created', label: 'Created', color: '#1E88E5' },
];

function AppleChartTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="apple-glass-popover rounded-xl px-3.5 py-2.5 text-xs min-w-[140px]">
      {label && (
        <p className="font-semibold text-slate-900 mb-1.5 pb-1 border-b border-black/[0.06] tabular-nums">
          {label}
        </p>
      )}
      <div className="space-y-1">
        {payload.map((entry) => (
          <div key={entry.name} className="flex items-center justify-between gap-4">
            <span className="flex items-center gap-1.5 text-slate-600">
              <span
                className="w-2 h-2 rounded-full flex-shrink-0"
                style={{ backgroundColor: entry.color || entry.payload?.color }}
              />
              {entry.name}
            </span>
            <span className="font-semibold text-slate-900 tabular-nums">{entry.value}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function InteractiveCharts({ charts }) {
  const [visibleSeries, setVisibleSeries] = useState({
    updates: true,
    completed: true,
    created: true,
  });
  const [activeSlice, setActiveSlice] = useState(null);
  const [barMetric, setBarMetric] = useState('updates');

  const statusData = useMemo(() => {
    if (!charts?.status) return [];
    return STATUS_META
      .map((item) => ({ ...item, value: charts.status[item.key] || 0 }))
      .filter((row) => row.value > 0);
  }, [charts]);

  const totalTasks = useMemo(
    () => statusData.reduce((sum, item) => sum + item.value, 0),
    [statusData]
  );

  if (!charts?.trend?.length) return null;

  const toggleSeries = (key) => {
    setVisibleSeries((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      if (!Object.values(next).some(Boolean)) return prev;
      return next;
    });
  };

  const focusedSlice = activeSlice !== null ? statusData[activeSlice] : null;
  const focusedPct = focusedSlice && totalTasks > 0
    ? Math.round((focusedSlice.value / totalTasks) * 100)
    : null;

  const activeBarMeta = SERIES_META.find((s) => s.key === barMetric) || SERIES_META[0];

  return (
    <div className="grid lg:grid-cols-12 gap-4 mb-6">
      {/* Activity Trend */}
      <section className="apple-card rounded-2xl p-5 lg:col-span-7 flex flex-col">
        <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
          <div>
            <h3 className="text-[15.5px] font-semibold text-slate-900 apple-heading">Activity Trend</h3>
            <p className="text-xs text-slate-500 mt-0.5">Toggle metrics to compare daily velocity</p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {SERIES_META.map((s) => {
              const on = visibleSeries[s.key];
              return (
                <button
                  key={s.key}
                  type="button"
                  onClick={() => toggleSeries(s.key)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11.5px] font-medium border apple-press ${
                    on
                      ? 'bg-white border-black/[0.12] text-slate-900 shadow-sm'
                      : 'bg-surface-canvas border-transparent text-slate-400'
                  }`}
                >
                  <span
                    className="w-2 h-2 rounded-full transition-opacity"
                    style={{ backgroundColor: s.color, opacity: on ? 1 : 0.3 }}
                  />
                  {s.label}
                </button>
              );
            })}
          </div>
        </div>
        <div className="h-60 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={charts.trend} margin={{ top: 6, right: 8, left: -18, bottom: 0 }}>
              <defs>
                <linearGradient id="appleAreaFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#0B0B0D" stopOpacity={0.14} />
                  <stop offset="95%" stopColor="#0B0B0D" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid vertical={false} strokeDasharray="3 3" stroke="rgba(15,23,42,0.06)" />
              <XAxis
                dataKey="date"
                axisLine={false}
                tickLine={false}
                tick={{ fontSize: 11, fill: '#64748b' }}
              />
              <YAxis
                allowDecimals={false}
                axisLine={false}
                tickLine={false}
                tick={{ fontSize: 11, fill: '#64748b' }}
              />
              <Tooltip content={<AppleChartTooltip />} />
              {visibleSeries.updates && (
                <Area
                  type="monotone"
                  dataKey="updates"
                  name="Updates"
                  stroke="#0B0B0D"
                  strokeWidth={2}
                  fill="url(#appleAreaFill)"
                  activeDot={{ r: 4, strokeWidth: 2, stroke: '#fff' }}
                />
              )}
              {visibleSeries.completed && (
                <Line
                  type="monotone"
                  dataKey="completed"
                  name="Completed"
                  stroke="#6BA32A"
                  strokeWidth={2.2}
                  dot={false}
                  activeDot={{ r: 4, strokeWidth: 2, stroke: '#fff' }}
                />
              )}
              {visibleSeries.created && (
                <Line
                  type="monotone"
                  dataKey="created"
                  name="Created"
                  stroke="#1E88E5"
                  strokeWidth={2}
                  dot={false}
                  activeDot={{ r: 4, strokeWidth: 2, stroke: '#fff' }}
                />
              )}
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* Interactive Status Donut */}
      {statusData.length > 0 && (
        <section className="apple-card rounded-2xl p-5 lg:col-span-5 flex flex-col">
          <div className="mb-3">
            <h3 className="text-[15.5px] font-semibold text-slate-900 apple-heading">Task Status Mix</h3>
            <p className="text-xs text-slate-500 mt-0.5">Hover or tap a segment to inspect share</p>
          </div>
          <div className="flex-1 flex flex-col sm:flex-row lg:flex-col xl:flex-row items-center gap-4">
            <div className="relative h-52 w-52 flex-shrink-0">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={statusData}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={58}
                    outerRadius={82}
                    paddingAngle={3}
                    stroke="none"
                    onMouseEnter={(_, idx) => setActiveSlice(idx)}
                    onMouseLeave={() => setActiveSlice(null)}
                  >
                    {statusData.map((row, idx) => (
                      <Cell
                        key={row.name}
                        fill={row.color}
                        opacity={activeSlice === null || activeSlice === idx ? 1 : 0.32}
                        style={{ cursor: 'pointer', transition: 'opacity 160ms ease' }}
                      />
                    ))}
                  </Pie>
                  <Tooltip content={<AppleChartTooltip />} />
                </PieChart>
              </ResponsiveContainer>
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center px-4">
                <span className="text-[24px] font-semibold text-slate-900 apple-display tabular-nums leading-none">
                  {focusedSlice ? `${focusedPct}%` : totalTasks}
                </span>
                <span className="text-[11px] font-medium text-slate-500 mt-1 truncate max-w-[100px]">
                  {focusedSlice ? focusedSlice.name : 'Total tasks'}
                </span>
              </div>
            </div>

            <div className="flex-1 w-full space-y-1.5">
              {statusData.map((row, idx) => {
                const pct = totalTasks > 0 ? Math.round((row.value / totalTasks) * 100) : 0;
                const isFocused = activeSlice === idx;
                return (
                  <button
                    key={row.name}
                    type="button"
                    onMouseEnter={() => setActiveSlice(idx)}
                    onMouseLeave={() => setActiveSlice(null)}
                    onClick={() => setActiveSlice(isFocused ? null : idx)}
                    className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl text-xs transition-colors ${
                      isFocused ? 'bg-surface-canvas' : 'hover:bg-surface-canvas/70'
                    }`}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <span className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: row.color }} />
                      <span className="font-medium text-slate-700 truncate">{row.name}</span>
                    </span>
                    <span className="font-semibold text-slate-900 tabular-nums">
                      {row.value} <span className="text-slate-400 font-normal">({pct}%)</span>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* Daily Cadence Bar Chart with metric switcher */}
      <section className={`apple-card rounded-2xl p-5 ${statusData.length ? 'lg:col-span-12' : 'lg:col-span-5'}`}>
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <h3 className="text-[15.5px] font-semibold text-slate-900 apple-heading">Daily Breakdown</h3>
            <p className="text-xs text-slate-500 mt-0.5">Switch metric to inspect day-by-day volume</p>
          </div>
          <div className="inline-flex p-1 rounded-full bg-surface-canvas border border-black/[0.05]">
            {SERIES_META.map((m) => (
              <button
                key={m.key}
                type="button"
                onClick={() => setBarMetric(m.key)}
                className={`relative px-3 py-1 rounded-full text-xs font-medium apple-press ${
                  barMetric === m.key ? 'text-slate-900 font-semibold' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                {barMetric === m.key && (
                  <motion.span
                    layoutId="bar-metric-pill"
                    transition={appleSpring}
                    className="absolute inset-0 rounded-full bg-white shadow-sm ring-1 ring-black/[0.06]"
                  />
                )}
                <span className="relative z-10">{m.label}</span>
              </button>
            ))}
          </div>
        </div>
        <div className="h-44 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={charts.trend} margin={{ top: 4, right: 8, left: -18, bottom: 0 }}>
              <CartesianGrid vertical={false} strokeDasharray="3 3" stroke="rgba(15,23,42,0.06)" />
              <XAxis
                dataKey="date"
                axisLine={false}
                tickLine={false}
                tick={{ fontSize: 11, fill: '#64748b' }}
              />
              <YAxis
                allowDecimals={false}
                axisLine={false}
                tickLine={false}
                tick={{ fontSize: 11, fill: '#64748b' }}
              />
              <Tooltip content={<AppleChartTooltip />} cursor={{ fill: 'rgba(15,23,42,0.04)' }} />
              <Bar
                dataKey={barMetric}
                name={activeBarMeta.label}
                fill={activeBarMeta.color === '#0B0B0D' ? '#1E88E5' : activeBarMeta.color}
                radius={[6, 6, 0, 0]}
                maxBarSize={36}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>
    </div>
  );
}

function KpiCard({ icon: Icon, label, value, tone, active = false, onClick, hint }) {
  const interactive = Boolean(onClick);
  const Tag = interactive ? motion.button : motion.div;
  return (
    <Tag
      type={interactive ? 'button' : undefined}
      variants={listItemVariants}
      onClick={onClick}
      className={`apple-card rounded-2xl p-4 sm:p-5 flex items-center gap-3.5 text-left w-full ${
        interactive ? 'apple-card-interactive cursor-pointer' : ''
      } ${active ? 'ring-2 ring-brand-blue/60 border-brand-blue/30' : ''}`}
    >
      <div className={`w-11 h-11 rounded-[14px] flex items-center justify-center flex-shrink-0 ${tone}`}>
        <Icon size={19} />
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-[24px] sm:text-[26px] font-semibold text-slate-900 apple-display tabular-nums leading-none">
          {value ?? 0}
        </p>
        <p className="text-[12px] font-medium text-slate-500 mt-1.5 truncate">{label}</p>
        {hint && <p className="text-[10.5px] text-slate-400 mt-0.5 truncate">{hint}</p>}
      </div>
    </Tag>
  );
}

export default function AnalyticsPage() {
  const { user } = useAuth();
  const isAdmin = canViewTeamAnalytics(user);
  const [tab, setTab] = useState(isAdmin ? 'team' : 'personal');
  const [days, setDays] = useState(7);
  const [overview, setOverview] = useState(null);
  const [personal, setPersonal] = useState(null);
  const [updates, setUpdates] = useState([]);
  const [loading, setLoading] = useState(true);

  // Interactive drill-down & filtering state
  const [personQuery, setPersonQuery] = useState('');
  const [personFilter, setPersonFilter] = useState('all'); // all | missed | blockers | compliant
  const [sortBy, setSortBy] = useState({ key: 'compliancePercent', dir: 'desc' });
  const [selectedPerson, setSelectedPerson] = useState(null);
  const [blockersOnly, setBlockersOnly] = useState(false);
  const [visibleUpdates, setVisibleUpdates] = useState(12);
  const [personalTaskFilter, setPersonalTaskFilter] = useState('all'); // all | missing | updated

  const load = async () => {
    setLoading(true);
    try {
      if (isAdmin && tab === 'team') {
        const [overviewRes, updatesRes] = await Promise.all([
          api.get(`/api/analytics/overview?days=${days}`),
          api.get(`/api/analytics/daily-updates?days=${days}`),
        ]);
        setOverview(overviewRes.data);
        setUpdates(updatesRes.data);
      } else {
        const personalRes = await api.get(`/api/analytics/personal?days=${days}`);
        setPersonal(personalRes.data);
      }
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to load analytics');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [days, tab, isAdmin]);

  const toggleSort = (key) => {
    setSortBy((prev) =>
      prev.key === key
        ? { key, dir: prev.dir === 'desc' ? 'asc' : 'desc' }
        : { key, dir: 'desc' }
    );
  };

  const filteredPeople = useMemo(() => {
    const list = overview?.people || [];
    const q = personQuery.trim().toLowerCase();
    return list
      .filter((p) => {
        if (q && !`${p.username || ''} ${p.email || ''}`.toLowerCase().includes(q)) return false;
        if (personFilter === 'missed') return (p.missingToday || 0) > 0;
        if (personFilter === 'blockers') return (p.blockerCount || 0) > 0;
        if (personFilter === 'compliant') return (p.compliancePercent || 0) >= 90;
        return true;
      })
      .sort((a, b) => {
        const av = a[sortBy.key] ?? 0;
        const bv = b[sortBy.key] ?? 0;
        return sortBy.dir === 'desc' ? bv - av : av - bv;
      });
  }, [overview, personQuery, personFilter, sortBy]);

  const filteredUpdates = useMemo(() => {
    return updates.filter((u) => {
      if (selectedPerson && u.author?._id !== selectedPerson._id) return false;
      if (blockersOnly && !u.blockers) return false;
      return true;
    });
  }, [updates, selectedPerson, blockersOnly]);

  const filteredPersonalTasks = useMemo(() => {
    const list = personal?.openTasks || [];
    if (personalTaskFilter === 'missing') return list.filter((t) => !t.hasTodayUpdate);
    if (personalTaskFilter === 'updated') return list.filter((t) => t.hasTodayUpdate);
    return list;
  }, [personal, personalTaskFilter]);

  if (loading && !(overview || personal)) return <PageLoader label="Loading analytics…" />;

  const SortHeader = ({ label, sortKey }) => (
    <th className="px-4 py-3 font-semibold">
      <button
        type="button"
        onClick={() => toggleSort(sortKey)}
        className={`inline-flex items-center gap-1 uppercase text-[10.5px] tracking-wider transition-colors ${
          sortBy.key === sortKey ? 'text-slate-900' : 'text-slate-500 hover:text-slate-800'
        }`}
      >
        {label}
        <ArrowUpDown size={11} className={sortBy.key === sortKey ? 'text-brand-blue' : 'opacity-50'} />
      </button>
    </th>
  );

  return (
    <div className="p-4 sm:p-7 max-w-7xl mx-auto">
      {/* Header + Segmented Controls */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-7">
        <div>
          <h2 className="text-[26px] sm:text-[30px] font-semibold text-slate-900 apple-display">
            {tab === 'team' ? 'Team Analytics' : 'Personal Report'}
          </h2>
          <p className="text-[13.5px] text-slate-500 mt-1">
            {tab === 'team'
              ? 'Click any KPI, chart segment, or teammate to filter and drill down.'
              : 'Track your active tasks, update compliance, and recent momentum.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isAdmin && (
            <div className="inline-flex p-1 rounded-full bg-white border border-black/[0.07] shadow-apple-sm">
              {[
                { id: 'team', label: 'Team', icon: Users },
                { id: 'personal', label: 'Personal', icon: UserRound },
              ].map((item) => {
                const active = tab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setTab(item.id);
                      setSelectedPerson(null);
                    }}
                    className={`relative px-3.5 py-1.5 rounded-full text-xs font-semibold flex items-center gap-1.5 apple-press ${
                      active ? 'text-white' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="analytics-tab-pill"
                        transition={appleSpring}
                        className="absolute inset-0 rounded-full bg-brand-ink shadow-sm"
                      />
                    )}
                    <item.icon size={13.5} className="relative z-10" />
                    <span className="relative z-10">{item.label}</span>
                  </button>
                );
              })}
            </div>
          )}

          {/* Segmented Date Range */}
          <div className="inline-flex p-1 rounded-full bg-white border border-black/[0.07] shadow-apple-sm">
            {RANGE_OPTIONS.map((opt) => {
              const active = days === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setDays(opt.value)}
                  className={`relative px-3 py-1.5 rounded-full text-xs font-semibold tabular-nums apple-press ${
                    active ? 'text-slate-900' : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="analytics-range-pill"
                      transition={appleSpring}
                      className="absolute inset-0 rounded-full bg-surface-subtle"
                    />
                  )}
                  <span className="relative z-10">{opt.label}</span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={load}
            className="w-9 h-9 rounded-full bg-white border border-black/[0.07] shadow-apple-sm text-slate-500 hover:text-slate-900 flex items-center justify-center apple-press"
            title="Refresh analytics"
            aria-label="Refresh analytics"
          >
            <RefreshCw size={15} className={loading ? 'animate-spin text-brand-blue' : ''} />
          </button>
        </div>
      </div>

      {tab === 'team' && overview ? (
        <>
          {/* Interactive KPI Bento Strip */}
          <motion.div
            variants={listContainerVariants}
            initial="initial"
            animate="animate"
            className="grid grid-cols-2 lg:grid-cols-5 gap-3.5 mb-6"
          >
            <KpiCard
              icon={ClipboardList}
              label="In Progress tasks"
              value={overview.summary.openTasks}
              tone="bg-brand-blue/10 text-brand-blue"
              active={personFilter === 'all' && !selectedPerson}
              onClick={() => { setPersonFilter('all'); setSelectedPerson(null); }}
              hint="Click to show all"
            />
            <KpiCard
              icon={Activity}
              label="Updated today"
              value={overview.summary.updatesToday}
              tone="bg-emerald-500/12 text-emerald-600"
              active={personFilter === 'compliant'}
              onClick={() => setPersonFilter(personFilter === 'compliant' ? 'all' : 'compliant')}
              hint="Filter ≥90% compliant"
            />
            <KpiCard
              icon={AlertCircle}
              label="Missed reports"
              value={overview.summary.missingToday}
              tone="bg-amber-500/12 text-amber-600"
              active={personFilter === 'missed'}
              onClick={() => setPersonFilter(personFilter === 'missed' ? 'all' : 'missed')}
              hint="Filter needs attention"
            />
            <KpiCard
              icon={CheckCircle2}
              label={`Completed (${days}d)`}
              value={overview.summary.completedInPeriod}
              tone="bg-brand-green/15 text-brand-greenDark"
            />
            <KpiCard
              icon={Users}
              label="Active people"
              value={overview.summary.activePeople}
              tone="bg-sky-500/12 text-sky-600"
            />
          </motion.div>

          <InteractiveCharts charts={overview.charts} />

          {/* Interactive Performance by Person Table */}
          <section className="apple-card rounded-2xl overflow-hidden mb-6">
            <div className="px-5 py-4 border-b border-black/[0.06] flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div>
                <h3 className="text-[15.5px] font-semibold text-slate-900 apple-heading">
                  Performance by Person
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Click any row to filter Daily Updates below. Sort by clicking column headers.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <Search size={13.5} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={personQuery}
                    onChange={(e) => setPersonQuery(e.target.value)}
                    placeholder="Find teammate…"
                    className="pl-8 pr-3 py-1.5 text-xs text-slate-900 apple-input w-44"
                  />
                </div>
                <div className="inline-flex gap-1">
                  {[
                    { id: 'all', label: 'All' },
                    { id: 'missed', label: 'Missed' },
                    { id: 'blockers', label: 'Blockers' },
                    { id: 'compliant', label: '≥90%' },
                  ].map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setPersonFilter(f.id)}
                      className={`px-2.5 py-1.5 rounded-full text-[11.5px] font-medium border apple-press ${
                        personFilter === f.id
                          ? 'bg-brand-ink text-white border-brand-ink'
                          : 'bg-surface-canvas text-slate-600 border-black/[0.05] hover:text-slate-900'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px]">
                <thead className="bg-surface-canvas/80 border-b border-black/[0.05]">
                  <tr className="text-left">
                    <th className="px-5 py-3 text-[10.5px] font-semibold uppercase tracking-wider text-slate-500">
                      Person
                    </th>
                    <SortHeader label="Open" sortKey="assignedOpen" />
                    <SortHeader label="Updated Today" sortKey="updatesToday" />
                    <SortHeader label="Missed" sortKey="missingToday" />
                    <SortHeader label={`Reports (${days}d)`} sortKey="updatesInPeriod" />
                    <SortHeader label="Compliance" sortKey="compliancePercent" />
                    <SortHeader label="Blockers" sortKey="blockerCount" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-black/[0.04]">
                  {filteredPeople.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-5 py-10 text-center text-sm text-slate-400">
                        No teammates match the current filter.
                      </td>
                    </tr>
                  ) : (
                    filteredPeople.map((person) => {
                      const isSelected = selectedPerson?._id === person._id;
                      return (
                        <tr
                          key={person._id}
                          onClick={() => setSelectedPerson(isSelected ? null : person)}
                          className={`text-sm cursor-pointer transition-colors ${
                            isSelected ? 'bg-brand-blue/[0.06]' : 'hover:bg-slate-50/80'
                          }`}
                        >
                          <td className="px-5 py-3.5">
                            <div className="flex items-center gap-2">
                              <PersonName user={person} size={28} nameClassName="font-semibold text-slate-900 text-[13.5px]" />
                              {isSelected && (
                                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-brand-blue text-white">
                                  Selected
                                </span>
                              )}
                            </div>
                            <p className="text-[11.5px] text-slate-400 mt-0.5 pl-9">{person.email || 'No email'}</p>
                          </td>
                          <td className="px-4 py-3.5 font-semibold text-slate-800 tabular-nums">
                            {person.assignedOpen}
                          </td>
                          <td className="px-4 py-3.5 text-emerald-600 font-semibold tabular-nums">
                            {person.updatesToday}
                          </td>
                          <td className={`px-4 py-3.5 font-semibold tabular-nums ${person.missingToday ? 'text-amber-600' : 'text-slate-400'}`}>
                            {person.missingToday}
                          </td>
                          <td className="px-4 py-3.5 text-slate-700 tabular-nums">
                            {person.updatesInPeriod}
                          </td>
                          <td className="px-4 py-3.5 min-w-[155px]">
                            <div className="flex items-center gap-2.5">
                              <div className="h-2 flex-1 bg-slate-100 rounded-full overflow-hidden">
                                <motion.div
                                  initial={{ width: 0 }}
                                  animate={{ width: `${person.compliancePercent}%` }}
                                  transition={appleSpring}
                                  className={`h-full rounded-full ${
                                    person.compliancePercent >= 70 ? 'bg-emerald-500' : 'bg-amber-500'
                                  }`}
                                />
                              </div>
                              <span className="text-xs font-semibold text-slate-700 tabular-nums w-9 text-right">
                                {person.compliancePercent}%
                              </span>
                            </div>
                          </td>
                          <td className="px-4 py-3.5 tabular-nums">
                            {person.blockerCount > 0 ? (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 text-xs font-semibold">
                                <AlertTriangle size={11} /> {person.blockerCount}
                              </span>
                            ) : (
                              <span className="text-slate-400">0</span>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </section>

          {/* Interactive Recent Daily Updates Feed */}
          <section className="apple-card rounded-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-black/[0.06] flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-brand-blue/10 text-brand-blue flex items-center justify-center">
                  <TrendingUp size={16} />
                </div>
                <div>
                  <h3 className="text-[15.5px] font-semibold text-slate-900 apple-heading">
                    Recent Daily Updates
                    <span className="text-slate-400 font-normal text-xs ml-2 tabular-nums">
                      ({filteredUpdates.length})
                    </span>
                  </h3>
                  <p className="text-xs text-slate-500">Timezone: {overview.timezone}</p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <AnimatePresence>
                  {selectedPerson && (
                    <motion.button
                      initial={{ opacity: 0, scale: 0.94 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.94 }}
                      transition={{ duration: 0.16, ease: easeOut }}
                      type="button"
                      onClick={() => setSelectedPerson(null)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-brand-blue/10 text-brand-blue text-xs font-semibold apple-press"
                    >
                      <Filter size={11} /> {selectedPerson.username} <X size={12} />
                    </motion.button>
                  )}
                </AnimatePresence>
                <button
                  type="button"
                  onClick={() => setBlockersOnly((v) => !v)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border apple-press ${
                    blockersOnly
                      ? 'bg-amber-50 text-amber-800 border-amber-300'
                      : 'bg-surface-canvas text-slate-600 border-black/[0.05] hover:text-slate-900'
                  }`}
                >
                  <AlertTriangle size={12} /> Blockers only
                </button>
              </div>
            </div>

            <div className="divide-y divide-black/[0.04]">
              {filteredUpdates.length === 0 ? (
                <p className="p-10 text-center text-sm text-slate-400">
                  No daily updates match this filter.
                </p>
              ) : (
                filteredUpdates.slice(0, visibleUpdates).map((update) => (
                  <article key={update._id} className="p-5 hover:bg-slate-50/60 transition-colors">
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                      <div className="flex items-center gap-2">
                        <PersonName user={update.author} size={22} nameClassName="font-semibold text-slate-900 text-[13.5px]" />
                        <span className="text-xs text-slate-400 tabular-nums">· {update.updateDate}</span>
                      </div>
                      <span className="text-xs px-2.5 py-0.5 rounded-full bg-brand-green/15 text-brand-greenDark font-semibold tabular-nums">
                        {update.progressPercent}%
                      </span>
                    </div>
                    <p className="text-xs font-medium text-slate-500 mb-1.5">
                      {update.task?.project?.title} <span className="text-slate-300">/</span> {update.task?.title}
                    </p>
                    <p className="text-[13.5px] text-slate-700 whitespace-pre-wrap leading-relaxed">
                      {update.content}
                    </p>
                    {update.blockers && (
                      <p className="text-xs text-amber-800 bg-amber-50/90 border border-amber-200/70 rounded-xl px-3 py-2 mt-2.5 flex items-start gap-1.5">
                        <AlertTriangle size={13} className="flex-shrink-0 mt-0.5 text-amber-600" />
                        <span><strong>Blocker:</strong> {update.blockers}</span>
                      </p>
                    )}
                  </article>
                ))
              )}
            </div>

            {filteredUpdates.length > visibleUpdates && (
              <div className="p-3 border-t border-black/[0.05] text-center bg-surface-canvas/50">
                <button
                  type="button"
                  onClick={() => setVisibleUpdates((n) => n + 15)}
                  className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-white border border-black/[0.08] text-xs font-semibold text-slate-700 hover:text-slate-900 apple-press shadow-sm"
                >
                  Show more <ChevronDown size={13} />
                </button>
              </div>
            )}
          </section>
        </>
      ) : personal ? (
        <>
          <motion.div
            variants={listContainerVariants}
            initial="initial"
            animate="animate"
            className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 mb-6"
          >
            <KpiCard
              icon={ClipboardList}
              label="My In Progress tasks"
              value={personal.summary.openTasks}
              tone="bg-brand-blue/10 text-brand-blue"
              active={personalTaskFilter === 'all'}
              onClick={() => setPersonalTaskFilter('all')}
            />
            <KpiCard
              icon={Activity}
              label="Updated today"
              value={personal.summary.updatesToday}
              tone="bg-emerald-500/12 text-emerald-600"
              active={personalTaskFilter === 'updated'}
              onClick={() => setPersonalTaskFilter(personalTaskFilter === 'updated' ? 'all' : 'updated')}
            />
            <KpiCard
              icon={AlertCircle}
              label="Missed reports"
              value={personal.summary.missingToday}
              tone="bg-amber-500/12 text-amber-600"
              active={personalTaskFilter === 'missing'}
              onClick={() => setPersonalTaskFilter(personalTaskFilter === 'missing' ? 'all' : 'missing')}
            />
            <KpiCard
              icon={CheckCircle2}
              label={`Completed (${days}d)`}
              value={personal.summary.completedInPeriod}
              tone="bg-brand-green/15 text-brand-greenDark"
            />
          </motion.div>

          <InteractiveCharts charts={personal.charts} />

          <div className="grid lg:grid-cols-2 gap-4 mb-6">
            <section className="apple-card rounded-2xl p-5 flex flex-col justify-between">
              <div>
                <h3 className="text-[15.5px] font-semibold text-slate-900 apple-heading">Compliance Score</h3>
                <p className="text-xs text-slate-500 mt-0.5 mb-5">Timezone: {personal.timezone}</p>
              </div>
              <div>
                <div className="flex items-end justify-between mb-2">
                  <span className="text-3xl font-semibold text-slate-900 apple-display tabular-nums">
                    {personal.summary.compliancePercent}%
                  </span>
                  <span className="text-xs text-slate-500 tabular-nums">
                    Blockers logged: <strong className="text-slate-800">{personal.summary.blockerCount}</strong>
                  </span>
                </div>
                <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${personal.summary.compliancePercent}%` }}
                    transition={appleSpring}
                    className={`h-full rounded-full ${
                      personal.summary.compliancePercent >= 70 ? 'bg-emerald-500' : 'bg-amber-500'
                    }`}
                  />
                </div>
              </div>
            </section>

            <section className="apple-card rounded-2xl overflow-hidden">
              <div className="px-5 py-4 border-b border-black/[0.06] flex items-center justify-between gap-2">
                <h3 className="text-[15.5px] font-semibold text-slate-900 apple-heading">In Progress Tasks</h3>
                <div className="inline-flex gap-1">
                  {[
                    { id: 'all', label: 'All' },
                    { id: 'missing', label: 'Missing' },
                    { id: 'updated', label: 'Updated' },
                  ].map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setPersonalTaskFilter(f.id)}
                      className={`px-2.5 py-1 rounded-full text-[11px] font-semibold apple-press ${
                        personalTaskFilter === f.id
                          ? 'bg-brand-ink text-white'
                          : 'bg-surface-canvas text-slate-500 hover:text-slate-800'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>
              <div className="divide-y divide-black/[0.04] max-h-72 overflow-y-auto scrollbar-thin">
                {filteredPersonalTasks.length === 0 ? (
                  <p className="p-8 text-sm text-slate-400 text-center">No tasks match this filter.</p>
                ) : (
                  filteredPersonalTasks.map((task) => (
                    <div key={task._id} className="px-5 py-3 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-[13.5px] font-semibold text-slate-900 truncate">{task.title}</p>
                        <p className="text-xs text-slate-400 truncate">{task.project}</p>
                      </div>
                      <span
                        className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full flex-shrink-0 ${
                          task.hasTodayUpdate
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-amber-50 text-amber-800'
                        }`}
                      >
                        {task.hasTodayUpdate ? 'Updated' : 'Missing'}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </section>
          </div>

          <section className="apple-card rounded-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-black/[0.06]">
              <h3 className="text-[15.5px] font-semibold text-slate-900 apple-heading">My Recent Updates</h3>
            </div>
            <div className="divide-y divide-black/[0.04]">
              {(personal.recentUpdates || personal.updates || []).length === 0 ? (
                <p className="p-8 text-center text-sm text-slate-400">No updates in this period.</p>
              ) : (
                (personal.recentUpdates || personal.updates || []).map((update) => (
                  <article key={update._id} className="p-5">
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                      <span className="text-xs font-medium text-slate-400 tabular-nums">{update.updateDate}</span>
                      <span className="text-xs px-2.5 py-0.5 rounded-full bg-brand-green/15 text-brand-greenDark font-semibold tabular-nums">
                        {update.progressPercent}%
                      </span>
                    </div>
                    <p className="text-xs font-medium text-slate-500 mb-1.5">
                      {update.task?.project?.title} <span className="text-slate-300">/</span> {update.task?.title}
                    </p>
                    <p className="text-[13.5px] text-slate-700 whitespace-pre-wrap leading-relaxed">
                      {update.content}
                    </p>
                  </article>
                ))
              )}
            </div>
          </section>
        </>
      ) : (
        <div className="py-20 text-center text-slate-500">No analytics data yet.</div>
      )}
    </div>
  );
}
