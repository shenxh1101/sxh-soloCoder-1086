import React from 'react';
import type { TimelineEvent } from '../shared/types';
import { useStore } from '../store/useStore';
import {
  MessageSquare, FileText, Vote, UserCheck, Clock, AlertTriangle, CheckCircle, User
} from 'lucide-react';
import { formatRelativeTime } from '../utils/dateUtils';
import { cn } from '../lib/utils';

interface ProjectTimelineProps {
  project: string;
  events: TimelineEvent[];
}

const eventIcons: Record<TimelineEvent['type'], typeof MessageSquare> = {
  post: FileText,
  topic: MessageSquare,
  vote: Vote,
  decision: CheckCircle,
  'owner-change': User,
  'status-change': Clock,
  overdue: AlertTriangle,
};

const eventColors: Record<TimelineEvent['type'], string> = {
  post: 'bg-blue-500',
  topic: 'bg-purple-500',
  vote: 'bg-sage',
  decision: 'bg-primary',
  'owner-change': 'bg-yellow-500',
  'status-change': 'bg-neutral-500',
  overdue: 'bg-red-500',
};

const eventBgColors: Record<TimelineEvent['type'], string> = {
  post: 'hover:bg-blue-50',
  topic: 'hover:bg-purple-50',
  vote: 'hover:bg-sage/10',
  decision: 'hover:bg-primary/10',
  'owner-change': 'hover:bg-yellow-50',
  'status-change': 'hover:bg-neutral-50',
  overdue: 'hover:bg-red-50',
};

export const ProjectTimeline: React.FC<ProjectTimelineProps> = ({ project, events }) => {
  const users = useStore(state => state.users);

  const getUser = (id?: string) => users.find(u => u.id === id);

  const groupedByDate = events.reduce((acc, event) => {
    const date = new Date(event.date).toLocaleDateString('zh-CN', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      weekday: 'short',
    });
    if (!acc[date]) acc[date] = [];
    acc[date].push(event);
    return acc;
  }, {} as Record<string, TimelineEvent[]>);

  if (events.length === 0) {
    return (
      <div className="bg-white rounded-xl border border-neutral-200 p-8 text-center">
        <p className="text-neutral-400">该项目暂无历史记录</p>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {Object.entries(groupedByDate).map(([date, dateEvents]) => (
        <div key={date} className="relative pl-8">
          <div className="absolute left-3 top-2 w-3 h-3 rounded-full bg-primary ring-4 ring-primary/10" />
          <div className="absolute left-[17px] top-6 bottom-0 w-px bg-neutral-200" />
          <h3 className="text-sm font-semibold text-neutral-600 mb-4 sticky top-0 bg-warm-gray/95 backdrop-blur-sm py-1">
            {date}
          </h3>
          <div className="space-y-3">
            {dateEvents.map((event, idx) => {
              const Icon = eventIcons[event.type];
              const user = getUser(event.userId) || getUser(event.ownerId);
              const voterUsers = event.voteUsers?.map(v => getUser(v)).filter(Boolean) || [];
              return (
                <div
                  key={event.id}
                  className={cn(
                    'bg-white rounded-xl border border-neutral-200 p-4 transition-all duration-200',
                    eventBgColors[event.type]
                  )}
                  style={{ animationDelay: `${idx * 30}ms` }}
                >
                  <div className="flex items-start gap-4">
                    <div className={cn('p-2 rounded-lg text-white', eventColors[event.type])}>
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1 flex-wrap">
                        <span className="font-medium text-neutral-900">{event.title}</span>
                        <span className="text-xs text-neutral-400">{formatRelativeTime(event.date)}</span>
                      </div>
                      <p className="text-sm text-neutral-600 whitespace-pre-wrap mb-2">{event.content}</p>
                      <div className="flex items-center gap-3 flex-wrap">
                        {user && (
                          <div className="flex items-center gap-1.5 text-xs text-neutral-500">
                            <img src={user.avatar} alt={user.name} className="w-5 h-5 rounded-full object-cover" />
                            <span>{user.name}</span>
                          </div>
                        )}
                        {voterUsers.length > 0 && (
                          <div className="flex items-center gap-1">
                            <div className="flex -space-x-2">
                              {voterUsers.slice(0, 3).map(v => (
                                <img
                                  key={v.id}
                                  src={v.avatar}
                                  alt={v.name}
                                  className="w-5 h-5 rounded-full object-cover ring-2 ring-white"
                                  title={v.name}
                                />
                              ))}
                            </div>
                            {voterUsers.length > 3 && (
                              <span className="text-xs text-neutral-500">+{voterUsers.length - 3}</span>
                            )}
                          </div>
                        )}
                        {event.comment && (
                          <span className="text-xs text-sage-600 bg-sage/10 px-2 py-0.5 rounded">
                            说明：{event.comment}
                          </span>
                        )}
                        {event.status && (
                          <span className={cn(
                            'text-xs px-2 py-0.5 rounded',
                            event.status === 'completed' ? 'bg-sage/10 text-sage-600' :
                            event.status === 'overdue' ? 'bg-red-100 text-red-600' :
                            event.status === 'in-progress' ? 'bg-primary/10 text-primary' :
                            'bg-neutral-100 text-neutral-600'
                          )}>
                            {event.status === 'completed' ? '已完成' :
                             event.status === 'overdue' ? '已逾期' :
                             event.status === 'in-progress' ? '进行中' :
                             event.status}
                          </span>
                        )}
                        {event.optionText && event.type === 'vote' && (
                          <span className="text-xs px-2 py-0.5 rounded bg-purple-100 text-purple-600">
                            选项：{event.optionText}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
};
