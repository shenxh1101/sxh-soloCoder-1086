import React from 'react';
import type { Decision, User as UserType } from '../shared/types';
import { TagBadge } from './TagBadge';
import { formatRelativeTime, formatDeadline } from '../utils/dateUtils';
import { useStore } from '../store/useStore';
import { Star, Calendar, User as UserIcon, Clock, ChevronDown, ChevronUp, Bell } from 'lucide-react';
import { cn } from '../lib/utils';

interface DecisionCardProps {
  decision: Decision;
  owner: UserType | undefined;
  delay?: number;
}

const statusConfig = {
  pending: { label: '待开始', color: 'bg-neutral-100 text-neutral-600 border-neutral-200' },
  'in-progress': { label: '进行中', color: 'bg-blue-50 text-blue-600 border-blue-200' },
  completed: { label: '已完成', color: 'bg-sage-50 text-sage-600 border-sage-200' },
  overdue: { label: '已逾期', color: 'bg-red-50 text-red-600 border-red-200' },
};

export const DecisionCard: React.FC<DecisionCardProps> = ({ decision, owner, delay = 0 }) => {
  const [expanded, setExpanded] = React.useState(false);
  
  const toggleFavorite = useStore(state => state.toggleFavorite);
  const updateDecisionStatus = useStore(state => state.updateDecisionStatus);

  const status = statusConfig[decision.status];
  const deadlineInfo = formatDeadline(decision.deadline);

  return (
    <div
      className={cn(
        "bg-white rounded-xl border shadow-sm hover:shadow-md transition-all duration-200 animate-fadeIn overflow-hidden relative",
        decision.status === 'overdue' ? 'border-red-300' :
        decision.status === 'completed' ? 'border-sage-300' : 'border-neutral-200'
      )}
      style={{ animationDelay: `${delay}ms` }}
    >
      <div className={cn(
        "absolute left-0 top-0 bottom-0 w-1",
        decision.status === 'completed' ? 'bg-sage' :
        decision.status === 'overdue' ? 'bg-red-500' :
        decision.status === 'in-progress' ? 'bg-primary' : 'bg-neutral-300'
      )} />
      
      <div className="p-5 pl-6">
        <div className="flex items-start justify-between gap-4 mb-3">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-2">
              <h3 className="font-semibold text-lg text-neutral-900">{decision.title}</h3>
              <span className={cn('inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border', status.color)}>
                {status.label}
              </span>
            </div>
            <div className="flex items-center gap-3 flex-wrap text-sm text-neutral-500">
              <span className="flex items-center gap-1">
                <UserIcon className="w-4 h-4" />
                {owner?.name}
              </span>
              <span className={cn('flex items-center gap-1', deadlineInfo.isUrgent ? 'text-red-600 font-medium' : '')}>
                <Calendar className="w-4 h-4" />
                {deadlineInfo.text}
              </span>
              {decision.reminderTime && !decision.reminderTime.startsWith('1970') && (
                <span className="flex items-center gap-1">
                  <Bell className="w-4 h-4" />
                  提醒：{new Date(decision.reminderTime).toLocaleDateString('zh-CN', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                </span>
              )}
              <span className="flex items-center gap-1">
                <Clock className="w-4 h-4" />
                {formatRelativeTime(decision.createdAt)}
              </span>
            </div>
          </div>
          <button
            onClick={() => toggleFavorite(decision.id)}
            className={cn(
              'p-2 rounded-lg transition-colors',
              decision.isFavorite
                ? 'text-yellow-500 bg-yellow-50 hover:bg-yellow-100'
                : 'text-neutral-400 hover:text-yellow-500 hover:bg-yellow-50'
            )}
          >
            <Star className={cn('w-5 h-5', decision.isFavorite ? 'fill-current' : '')} />
          </button>
        </div>

        {expanded && (
          <div className="mt-4 mb-4">
            <h4 className="text-sm font-medium text-neutral-700 mb-2">决策结论</h4>
            <p className="text-neutral-600 bg-neutral-50 rounded-lg p-3 text-sm leading-relaxed">
              {decision.conclusion}
            </p>
          </div>
        )}

        <div className="flex items-center gap-2 flex-wrap">
          <TagBadge type="project" value={decision.project} />
        </div>

        <div className="flex items-center justify-between pt-4 mt-4 border-t border-neutral-100">
          <select
            value={decision.status}
            onChange={(e) => updateDecisionStatus(decision.id, e.target.value as Decision['status'])}
            className="text-sm px-3 py-1.5 border border-neutral-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary bg-white"
          >
            <option value="pending">待开始</option>
            <option value="in-progress">进行中</option>
            <option value="completed">已完成</option>
            <option value="overdue">已逾期</option>
          </select>
          <button
            onClick={() => setExpanded(!expanded)}
            className="flex items-center gap-1 px-3 py-1.5 text-sm text-neutral-600 hover:bg-neutral-100 rounded-lg transition-colors"
          >
            {expanded ? '收起详情' : '查看详情'}
            {expanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>
        </div>
      </div>
    </div>
  );
};
