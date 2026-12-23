import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { DragDropContext, Droppable } from '@hello-pangea/dnd';
import { AnimatePresence } from 'framer-motion';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { withMineOnly } from '../utils/apiQuery';
import { canSeeAll } from '../utils/roles';
import toast from 'react-hot-toast';
import TaskCard from '../components/TaskCard';
import TaskModal from '../components/TaskModal';
import DailyUpdateModal from '../components/DailyUpdateModal';
import { Plus, ArrowLeft, RefreshCw, Loader2 } from 'lucide-react';
import PageLoader from '../components/PageLoader';

const columnMeta = {
  todo: { dot: 'bg-brand-blue', tint: 'bg-brand-blue/[0.08] text-brand-blue' },
  inprogress: { dot: 'bg-amber-500', tint: 'bg-amber-500/12 text-amber-700' },
  review: { dot: 'bg-rose-500', tint: 'bg-rose-500/12 text-rose-700' },
  done: { dot: 'bg-emerald-500', tint: 'bg-emerald-500/12 text-emerald-700' },
};

const getColumnMeta = (colId) => columnMeta[colId] || { dot: 'bg-slate-400', tint: 'bg-slate-200/70 text-slate-600' };

export default function KanbanPage() {
  const { projectId } = useParams();
  const navigate = useNavigate();
  const { user, adminMineOnly } = useAuth();
  const isAdmin = canSeeAll(user);
  const showMineOnly = isAdmin ? adminMineOnly : true;

  const [project, setProject] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(null);
  const [dailyUpdateTask, setDailyUpdateTask] = useState(null);
  const [saving, setSaving] = useState(false);

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const [projRes, tasksRes] = await Promise.all([
        api.get(`/api/projects/${projectId}`),
        api.get(`/api/tasks/${projectId}${withMineOnly(isAdmin, adminMineOnly)}`),
      ]);
      setProject(projRes.data);
      setTasks(tasksRes.data);
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to load project';
      toast.error(msg);
      navigate('/');
    } finally {
      setLoading(false);
    }
  }, [projectId, navigate, isAdmin, adminMineOnly]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const getTasksByColumn = (colId) =>
    tasks
      .filter((t) => t.column === colId)
      .sort((a, b) => a.order - b.order);

  const onDragEnd = async (result) => {
    const { source, destination, draggableId } = result;
    if (!destination) return;
    if (source.droppableId === destination.droppableId && source.index === destination.index) return;

    const movedTask = tasks.find((t) => t._id === draggableId);
    if (
      movedTask?.waitingOnPredecessor
      && destination.droppableId !== 'todo'
      && destination.droppableId !== 'done'
    ) {
      toast.error(
        `Cannot start yet — waiting for "${movedTask.dependsOn?.title || 'another task'}" to complete.`
      );
      return;
    }

    const sourceTasks = getTasksByColumn(source.droppableId);
    const destTasks =
      source.droppableId === destination.droppableId
        ? sourceTasks
        : getTasksByColumn(destination.droppableId);

    const [moved] = sourceTasks.splice(source.index, 1);

    if (source.droppableId === destination.droppableId) {
      sourceTasks.splice(destination.index, 0, moved);
      const updatedSource = sourceTasks.map((t, i) => ({ ...t, order: i }));
      setTasks((prev) => {
        const others = prev.filter((t) => t.column !== source.droppableId);
        return [...others, ...updatedSource];
      });
    } else {
      const nextMoved = { ...moved, column: destination.droppableId };
      destTasks.splice(destination.index, 0, nextMoved);

      const updatedDest = destTasks.map((t, i) => ({ ...t, order: i }));
      const updatedSource = sourceTasks.map((t, i) => ({ ...t, order: i }));

      setTasks((prev) => {
        const others = prev.filter(
          (t) => t.column !== source.droppableId && t.column !== destination.droppableId
        );
        return [...others, ...updatedSource, ...updatedDest];
      });
    }

    setSaving(true);
    try {
      const finalTasks = [...tasks];
      const movedIdx = finalTasks.findIndex((t) => t._id === draggableId);
      if (movedIdx !== -1) {
        finalTasks[movedIdx] = { ...finalTasks[movedIdx], column: destination.droppableId };
      }

      const updates = [];
      project.columns.forEach((col) => {
        const colTasks = finalTasks
          .filter((t) => t.column === col.id)
          .sort((a, b) => a.order - b.order);
        colTasks.forEach((t, idx) => {
          updates.push({ _id: t._id, column: col.id, order: idx });
        });
      });

      await api.post('/api/tasks/reorder', { updates });
      if (destination.droppableId === 'done' || source.droppableId === 'done') {
        fetchData();
      }
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to save task order');
      fetchData();
    } finally {
      setSaving(false);
    }
  };

  const handleTaskSaved = (savedTask, isEdit) => {
    if (isEdit) {
      setTasks((t) => t.map((x) => x._id === savedTask._id ? savedTask : x));
    } else {
      setTasks((t) => [...t, savedTask]);
    }
  };

  const handleDelete = async (taskId) => {
    if (!window.confirm('Delete this task?')) return;
    try {
      await api.delete(`/api/tasks/${taskId}`);
      setTasks((t) => t.filter((x) => x._id !== taskId));
      toast.success('Task deleted');
    } catch (_) {
      toast.error('Failed to delete task');
    }
  };

  if (loading) return <PageLoader label="Loading board…" />;
  if (!project) return null;

  return (
    <div className="h-full flex flex-col bg-[#F5F5F7]">
      {showMineOnly && (
        <div className="mx-3 sm:mx-6 mt-3 px-4 py-2 bg-brand-green/12 border border-brand-green/25 rounded-xl text-[13px] text-slate-800 flex-shrink-0">
          {isAdmin
            ? 'My Tasks mode — showing only tasks assigned to you. Use the header toggle to see all tasks.'
            : 'Showing only your assigned tasks in this project.'}
        </div>
      )}

      {/* Board header */}
      <div className="bg-white/80 backdrop-blur-md border-b border-black/[0.06] px-3 sm:px-6 py-3 flex items-center gap-3 flex-shrink-0">
        <button
          onClick={() => navigate('/')}
          aria-label="Back to dashboard"
          className="w-8 h-8 rounded-full hover:bg-black/[0.05] text-slate-500 hover:text-slate-900 flex items-center justify-center apple-press"
        >
          <ArrowLeft size={18} />
        </button>
        <div className="flex-1 min-w-0">
          <h2 className="text-[17px] font-semibold text-slate-900 apple-heading truncate">{project.title}</h2>
          {project.description && (
            <p className="text-slate-500 text-xs truncate mt-0.5">{project.description}</p>
          )}
        </div>
        <div className="flex items-center gap-2">
          {saving && (
            <span className="flex items-center gap-1.5 text-xs text-slate-400">
              <Loader2 size={13} className="animate-spin" /> Saving…
            </span>
          )}
          <button
            onClick={fetchData}
            className="w-8 h-8 rounded-full text-slate-500 hover:text-slate-900 hover:bg-black/[0.05] flex items-center justify-center apple-press"
            title="Refresh"
            aria-label="Refresh board"
          >
            <RefreshCw size={15} />
          </button>
          <button
            onClick={() => setModal({ mode: 'create', column: project.columns[0]?.id || 'todo' })}
            className="flex items-center gap-1.5 bg-brand-ink hover:bg-black text-white text-[13px] font-medium px-3.5 py-2 rounded-full apple-press shadow-sm"
          >
            <Plus size={15} /> Add Task
          </button>
        </div>
      </div>

      {/* Kanban board */}
      <div className="flex-1 overflow-x-auto overflow-y-hidden p-3 sm:p-5">
        <DragDropContext onDragEnd={onDragEnd}>
          <div className="flex gap-4 h-full" style={{ minWidth: `${project.columns.length * 304}px` }}>
            {project.columns
              .sort((a, b) => a.order - b.order)
              .map((col) => {
                const colTasks = getTasksByColumn(col.id);
                const meta = getColumnMeta(col.id);
                return (
                  <div
                    key={col.id}
                    className="flex flex-col w-[292px] flex-shrink-0 h-full bg-[#ECEEF2]/80 rounded-[20px] border border-black/[0.05] overflow-hidden"
                  >
                    {/* Column header */}
                    <div className="px-4 py-3 flex items-center justify-between bg-white/75 backdrop-blur-md border-b border-black/[0.05]">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className={`w-2.5 h-2.5 rounded-full flex-shrink-0 ${meta.dot}`} />
                        <span className="text-slate-900 font-semibold text-[13.5px] apple-heading truncate">
                          {col.title}
                        </span>
                        <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full tabular-nums ${meta.tint}`}>
                          {colTasks.length}
                        </span>
                      </div>
                      <button
                        onClick={() => setModal({ mode: 'create', column: col.id })}
                        className="w-7 h-7 rounded-full text-slate-400 hover:text-slate-800 hover:bg-black/[0.05] flex items-center justify-center apple-press"
                        title="Add task"
                        aria-label={`Add task to ${col.title}`}
                      >
                        <Plus size={15} />
                      </button>
                    </div>

                    {/* Droppable area */}
                    <Droppable droppableId={col.id}>
                      {(provided, snapshot) => (
                        <div
                          ref={provided.innerRef}
                          {...provided.droppableProps}
                          className={`flex-1 p-2.5 space-y-2.5 overflow-y-auto scrollbar-thin transition-colors kanban-column ${
                            snapshot.isDraggingOver
                              ? 'bg-brand-blue/[0.06] ring-2 ring-brand-blue/25 ring-inset'
                              : ''
                          }`}
                        >
                          {colTasks.map((task, index) => (
                            <TaskCard
                              key={task._id}
                              task={task}
                              index={index}
                              onEdit={(t) => setModal({ mode: 'edit', task: t })}
                              onDelete={handleDelete}
                              onDailyUpdate={setDailyUpdateTask}
                              canAddDailyUpdate={task.assignee?._id === user?._id && task.column === 'inprogress'}
                            />
                          ))}
                          {provided.placeholder}

                          {colTasks.length === 0 && !snapshot.isDraggingOver && (
                            <div className="text-center py-8">
                              <p className="text-slate-400 text-xs font-medium">Drop tasks here</p>
                            </div>
                          )}

                          <button
                            onClick={() => setModal({ mode: 'create', column: col.id })}
                            className="w-full py-2 rounded-xl border border-dashed border-slate-300/90 text-slate-500 text-xs font-medium hover:border-slate-400 hover:text-slate-800 hover:bg-white/80 apple-press flex items-center justify-center gap-1"
                          >
                            <Plus size={13} /> Add task
                          </button>
                        </div>
                      )}
                    </Droppable>
                  </div>
                );
              })}
          </div>
        </DragDropContext>
      </div>

      <AnimatePresence>
        {modal && (
          <TaskModal
            task={modal.mode === 'edit' ? modal.task : null}
            projectId={projectId}
            column={modal.mode === 'create' ? modal.column : null}
            columns={project.columns}
            projectTasks={tasks}
            onClose={() => setModal(null)}
            onSaved={handleTaskSaved}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {dailyUpdateTask && (
          <DailyUpdateModal
            task={dailyUpdateTask}
            onClose={() => setDailyUpdateTask(null)}
            onSaved={() => {
              setTasks((items) => items.map((item) =>
                item._id === dailyUpdateTask._id
                  ? { ...item, hasTodayUpdate: true, lastUpdateAt: new Date().toISOString() }
                  : item
              ));
            }}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
