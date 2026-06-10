import React from 'react';
import { cn } from '../lib/utils';

type Priority = 'low' | 'medium' | 'high' | 'urgent';

interface TagBadgeProps {
  type: 'project' | 'priority';
  value: string;
  className?: string;
}

const priorityColors: Record<Priority, string> = {
  low: 'bg-sage-100 text-sage-700 border-sage-200',
  medium: 'bg-amber-100 text-amber-700 border-amber-200',
  high: 'bg-orange-100 text-orange-700 border-orange-200',
  urgent: 'bg-red-100 text-red-700 border-red-200',
};

const priorityLabels: Record<Priority, string> = {
  low: '低优先级',
  medium: '中优先级',
  high: '高优先级',
  urgent: '紧急',
};

const projectColors = [
  'bg-blue-50 text-blue-700 border-blue-200',
  'bg-purple-50 text-purple-700 border-purple-200',
  'bg-pink-50 text-pink-700 border-pink-200',
  'bg-teal-50 text-teal-700 border-teal-200',
  'bg-indigo-50 text-indigo-700 border-indigo-200',
  'bg-emerald-50 text-emerald-700 border-emerald-200',
];

const getProjectColor = (project: string): string => {
  const index = project.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
  return projectColors[index % projectColors.length];
};

export const TagBadge: React.FC<TagBadgeProps> = ({ type, value, className }) => {
  if (type === 'priority') {
    const colorClass = priorityColors[value as Priority] || priorityColors.medium;
    const label = priorityLabels[value as Priority] || value;
    return (
      <span className={cn(
        'inline-flex items-center px-2 py-0.5 text-xs font-medium rounded-md border',
        colorClass,
        className
      )}>
        {label}
      </span>
    );
  }

  return (
    <span className={cn(
      'inline-flex items-center px-2 py-0.5 text-xs font-medium rounded-md border',
      getProjectColor(value),
      className
    )}>
      {value}
    </span>
  );
};
