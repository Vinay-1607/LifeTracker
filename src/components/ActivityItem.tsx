
import React, { useState } from 'react';
import { Activity, ActivityType } from '../types';
import { CheckCircle2, Circle, Clock, MapPin, Hash, Trash2, CalendarDays, ChevronDown, ChevronUp, CheckSquare, Square, BookOpen, BrainCircuit } from 'lucide-react';

interface Props {
  activity: Activity;
  onToggle: (id: string) => void;
  onDelete: (id: string) => void;
  onToggleSubTask?: (activityId: string, subTaskId: string) => void;
}

const ActivityItem: React.FC<Props> = ({ activity, onToggle, onDelete, onToggleSubTask }) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const isClass = activity.type === ActivityType.CLASS;
  const isMeal = activity.type === ActivityType.MEAL;
  const isWorkout = activity.type === ActivityType.WORKOUT;
  const isStudy = activity.type === ActivityType.STUDY;
  const isAI = activity.type === ActivityType.AI;
  const hasSubTasks = activity.subTasks && activity.subTasks.length > 0;

  const getContainerStyles = () => {
    if (activity.completed) return 'bg-slate-50 border-slate-200 opacity-60 grayscale';
    if (isClass) return 'bg-blue-50 border-blue-200';
    if (isWorkout) return 'bg-orange-50 border-orange-200';
    if (isMeal) return 'bg-emerald-50 border-emerald-200';
    if (isStudy) return 'bg-indigo-50 border-indigo-200';
    if (isAI) return 'bg-fuchsia-50 border-fuchsia-200';
    return 'bg-white border-slate-200';
  };

  const getBadgeText = () => {
    if (isClass) return 'LECTURE';
    if (isWorkout) return 'WORKOUT';
    if (isMeal) return 'MENU';
    if (isStudy) return 'STUDY';
    if (isAI) return 'AI TIME';
    return 'TASK';
  };

  const getBadgeColor = () => {
      if (isClass) return 'bg-blue-100 text-blue-700';
      if (isWorkout) return 'bg-orange-100 text-orange-700';
      if (isMeal) return 'bg-emerald-100 text-emerald-700';
      if (isStudy) return 'bg-indigo-100 text-indigo-700';
      if (isAI) return 'bg-fuchsia-100 text-fuchsia-700';
      return 'bg-slate-100 text-slate-600';
  }

  // Helper for Duration Display
  const renderDurationOrTime = () => {
    // 1. Meals: Don't show time or duration
    if (isMeal) return null;

    // 2. Class: Show Time + Duration (Important for schedule)
    if (isClass) {
        return (
            <div className="flex gap-2">
                 <div className="flex items-center text-slate-600 bg-white/50 p-1.5 rounded-lg">
                    <Clock className="w-3.5 h-3.5 mr-1.5 opacity-70" />
                    <span>{activity.time}</span>
                </div>
                 <span className="flex items-center text-[10px] font-mono text-slate-500 bg-white/50 px-2 rounded-lg">
                    {activity.durationMinutes}m
                </span>
            </div>
        );
    }

    // 3. Workout/Study/AI: Show Duration only (human readable)
    if (isWorkout || isStudy || isAI) {
        const hours = Math.floor(activity.durationMinutes / 60);
        const mins = activity.durationMinutes % 60;
        let label = '';
        if (hours > 0) label += `${hours} hr${hours > 1 ? 's' : ''}`;
        if (mins > 0) label += ` ${mins} min`;

        return (
            <div className="flex items-center text-slate-700 font-bold bg-white/50 p-1.5 rounded-lg text-xs">
                {label.trim()}
            </div>
        );
    }

    // Default: Show Time
    return (
        <div className="flex items-center text-slate-600 bg-white/50 p-1.5 rounded-lg">
            <Clock className="w-3.5 h-3.5 mr-1.5 opacity-70" />
            <span>{activity.time}</span>
        </div>
    );
  };

  return (
    <div className={`relative flex flex-col p-4 mb-3 rounded-2xl border shadow-sm transition-all ${getContainerStyles()}`}>
      
      <div className="flex gap-3">
        {/* Main Checklist Button */}
        <div className="flex flex-col justify-start pt-1">
            <button 
            onClick={() => onToggle(activity.id)}
            className={`transition-colors focus:outline-none ${activity.completed ? 'text-green-600' : 'text-slate-400 hover:text-primary'}`}
            >
            {activity.completed ? (
                <CheckCircle2 className="w-6 h-6" />
            ) : (
                <Circle className="w-6 h-6" />
            )}
            </button>
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0" onClick={() => hasSubTasks && setIsExpanded(!isExpanded)}>
            <div className="flex justify-between items-start mb-1">
                <div className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${getBadgeColor()}`}>
                    {getBadgeText()}
                </div>
                <div className="flex items-center gap-2">
                    {hasSubTasks && (
                        <div className="text-slate-400">
                            {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                        </div>
                    )}
                </div>
            </div>
            
            <h3 className={`font-bold text-slate-900 leading-tight mb-2 ${activity.completed ? 'line-through text-slate-400' : ''}`}>
            {activity.title}
            </h3>

            {/* Details Grid */}
            <div className="grid grid-cols-2 gap-2 text-xs">
                
                {/* Custom Time/Duration Display */}
                <div className="col-span-2 sm:col-span-1">
                    {renderDurationOrTime()}
                </div>

                {/* Location (Class only) */}
                {(activity.location || isClass) && (
                    <div className="flex items-center text-slate-600 bg-white/50 p-1.5 rounded-lg">
                        <MapPin className="w-3.5 h-3.5 mr-1.5 opacity-70" />
                        <span className="truncate">{activity.location || 'Unknown Location'}</span>
                    </div>
                )}

                {/* Code (Class only) */}
                {(activity.code || isClass) && (
                    <div className="flex items-center text-slate-600 bg-white/50 p-1.5 rounded-lg">
                        <Hash className="w-3.5 h-3.5 mr-1.5 opacity-70" />
                        <span className="truncate">{activity.code || 'No Code'}</span>
                    </div>
                )}

                {/* Description (If not nested) */}
                {activity.description && !hasSubTasks && !isMeal && !isStudy && !isAI && (
                    <div className="flex items-center text-slate-600 bg-white/50 p-1.5 rounded-lg col-span-2 sm:col-span-1">
                        <CalendarDays className="w-3.5 h-3.5 mr-1.5 opacity-70" />
                        <span className="truncate">{activity.description}</span>
                    </div>
                )}
            </div>
        </div>

        {/* Delete (Custom only) */}
        {activity.isCustom && (
            <button 
            onClick={() => onDelete(activity.id)}
            className="absolute top-2 right-2 text-slate-300 hover:text-red-500 transition-colors"
            >
            <Trash2 className="w-4 h-4" />
            </button>
        )}
      </div>

      {/* SubTasks Dropdown */}
      {hasSubTasks && isExpanded && (
        <div className="mt-3 pl-11 pr-2 space-y-2 animate-in slide-in-from-top-2 duration-200">
            <div className="h-px bg-slate-100 w-full mb-3" />
            {activity.subTasks?.map((subTask) => (
                <div 
                    key={subTask.id} 
                    className="flex items-start gap-3 group cursor-pointer"
                    onClick={() => onToggleSubTask && onToggleSubTask(activity.id, subTask.id)}
                >
                    <div className={`mt-0.5 ${subTask.completed ? 'text-green-500' : 'text-slate-300 group-hover:text-primary'}`}>
                        {subTask.completed ? <CheckSquare className="w-4 h-4" /> : <Square className="w-4 h-4" />}
                    </div>
                    <div className="flex-1 flex justify-between items-start text-xs">
                        <span className={`font-medium ${subTask.completed ? 'text-slate-400 line-through' : 'text-slate-700'}`}>
                            {subTask.title}
                        </span>
                        {subTask.details && (
                            <span className="text-slate-400 font-mono text-[10px] bg-slate-100 px-1.5 py-0.5 rounded ml-2 whitespace-nowrap">
                                {subTask.details}
                            </span>
                        )}
                    </div>
                </div>
            ))}
        </div>
      )}

    </div>
  );
};

export default ActivityItem;
