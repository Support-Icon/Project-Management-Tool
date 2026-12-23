import React from 'react';
import { Draggable } from '@hello-pangea/dnd';
import { Activity, Calendar, Edit3, Trash2, Link2, Timer } from 'lucide-react';
import { remainingLabel, formatDuration, formatIST } from '../utils/time';
import UserAvatar from './UserAvatar';

const priorityConfig = {
  high: {
    dot: 'bg-red-500',
    badge: 'text-red-700 bg-red-50',
    border: 'border-l-red-500/80',
  },
  medium: {
    dot: 'bg-amber-500',
    badge: 'text-amber-700 bg-amber-50',
    border: 'border-l-amber-400',
  },
  low: {
    dot: 'bg-emerald-500',
    badge: 'text-emerald-700 bg-emerald-50',
    border: 'border-l-emerald-500/80',
  },
};

export default function TaskCard({ task, index, onEdit, onDelete, onDailyUpdate, canAddDailyUpdate }) {
  const pc = priorityConfig[task.priority] || priorityConfig.medium;

  const isOverdue =
    task.dueDate && new Date(task.dueDate) < new Date() && task.column !== 'done';

  const dueDateStr = task.dueDate || task.deadlineAt
    ? formatIST(task.deadlineAt || task.dueDate).replace(', ', ' · ')
    : null;

  const startDateStr = task.startDate
    ? formatIST(task.startDate).replace(', ', ' · ')
    : null;

  const waiting = task.waitingOnPredecessor;
  const dependsTitle = task.dependsOn?.title;
  const remain = remainingLabel(task.deadlineAt);
  const overdueDeadline = remain === 'Overdue';

  return (
    <Draggable draggableId={task._id} index={index}>
      {(provided, snapshot) => (
        <div
          ref={provided.innerRef}
          {...provided.draggableProps}
          {...provided.dragHandleProps}
          className={`bg-white rounded-[14px] border border-l-[3px] ${pc.border} border-r-black/[0.06] border-t-black/[0.06] border-b-black/[0.06] p-3.5
            ${snapshot.isDragging
              ? 'shadow-apple-lg rotate-[0.8deg] scale-[1.02] ring-2 ring-brand-blue/30'
              : 'shadow-apple-sm hover:shadow-apple-md hover:border-r-black/[0.1] hover:border-t-black/[0.1] hover:border-b-black/[0.1]'}
            transition-[box-shadow,border-color,transform] duration-150 cursor-grab active:cursor-grabbing group`}
        >
          {/* Header */}
          <div className="flex items-start justify-between gap-2 mb-1.5">
            <p className="font-semibold text-slate-900 text-[13.5px] leading-snug flex-1 tracking-[-0.01em]">
              {task.title}
            </p>
            <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity flex-shrink-0">
              {canAddDailyUpdate && task.column === 'inprogress' && (
                <button
                  onClick={(e) => { e.stopPropagation(); onDailyUpdate(task); }}
                  className="p-1.5 text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg apple-press"
                  title="Add daily update"
                >
                  <Activity size={13} />
                </button>
              )}
              <button
                onClick={(e) => { e.stopPropagation(); onEdit(task); }}
                className="p-1.5 text-slate-400 hover:text-brand-blue hover:bg-brand-blue/10 rounded-lg apple-press"
                title="Edit task"
              >
                <Edit3 size={13} />
              </button>
              <button
                onClick={(e) => { e.stopPropagation(); onDelete(task._id); }}
                className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg apple-press"
                title="Delete task"
              >
                <Trash2 size={13} />
              </button>
            </div>
          </div>

          {/* Description */}
          {task.description && (
            <p className="text-slate-500 text-xs mb-3 line-clamp-2 leading-relaxed">
              {task.description}
            </p>
          )}

          {task.duration?.value && (
            <div
              className={`mb-2 px-2.5 py-1.5 rounded-xl text-[11.5px] font-medium flex items-center gap-1.5 tabular-nums ${
                overdueDeadline && task.column !== 'done'
                  ? 'bg-red-50 text-red-700'
                  : 'bg-slate-100/90 text-slate-700'
              }`}
              title={task.deadlineAt ? formatIST(task.deadlineAt) : ''}
            >
              <Timer size={12} />
              {formatDuration(task.duration)}
              {remain && task.column !== 'done' ? ` · ${remain}` : ''}
            </div>
          )}

          {waiting && (
            <div className="mb-2.5 px-2.5 py-1.5 rounded-xl bg-slate-100 text-slate-600 text-[11.5px] font-medium flex items-center gap-1.5">
              <Link2 size={12} />
              <span className="truncate">Starts after: {dependsTitle || 'another task'}</span>
            </div>
          )}

          {task.column === 'inprogress' && task.assignee && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                if (canAddDailyUpdate) onDailyUpdate(task);
              }}
              disabled={!canAddDailyUpdate}
              className={`mb-2.5 w-full px-2.5 py-1.5 rounded-xl text-[11.5px] font-semibold flex items-center justify-center gap-1.5 ${
                task.hasTodayUpdate
                  ? 'bg-emerald-50 text-emerald-700'
                  : 'bg-amber-50 text-amber-800'
              } ${canAddDailyUpdate ? 'hover:brightness-95 apple-press' : 'cursor-default'}`}
            >
              <Activity size={12} />
              {task.hasTodayUpdate ? 'Updated today' : 'Daily update pending'}
            </button>
          )}

          {/* Tags */}
          {task.tags?.length > 0 && (
            <div className="flex flex-wrap gap-1 mb-2.5">
              {task.tags.slice(0, 3).map((tag) => (
                <span
                  key={tag}
                  className="px-2 py-0.5 bg-slate-100/90 text-slate-600 text-[11px] rounded-full font-medium"
                >
                  {tag}
                </span>
              ))}
              {task.tags.length > 3 && (
                <span className="px-2 py-0.5 bg-slate-100/90 text-slate-500 text-[11px] rounded-full tabular-nums">
                  +{task.tags.length - 3}
                </span>
              )}
            </div>
          )}

          {/* Footer */}
          <div className="flex items-center justify-between pt-2 border-t border-slate-100/80 mt-2">
            <span className={`flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-semibold capitalize ${pc.badge}`}>
              <span className={`w-1.5 h-1.5 rounded-full ${pc.dot}`} />
              {task.priority}
            </span>

            <div className="flex items-center gap-2">
              {startDateStr && (
                <span className="flex items-center gap-1 text-[11px] font-medium text-slate-400 tabular-nums" title="Start date">
                  <Calendar size={11} />
                  {startDateStr}
                </span>
              )}
              {dueDateStr && (
                <span
                  className={`flex items-center gap-1 text-[11px] font-medium tabular-nums ${
                    isOverdue ? 'text-red-500' : 'text-slate-400'
                  }`}
                  title="Due date"
                >
                  <Calendar size={11} />
                  {dueDateStr}
                </span>
              )}
              {task.assignee && (
                <UserAvatar user={task.assignee} size={22} className="rounded-full" />
              )}
            </div>
          </div>
        </div>
      )}
    </Draggable>
  );
}
