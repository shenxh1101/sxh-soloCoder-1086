import React from 'react';
import type { Notification } from '../shared/types';
import { formatRelativeTime } from '../utils/dateUtils';
import { useStore } from '../store/useStore';
import { AtSign, MessageSquare, FileCheck2, Clock, AlertTriangle } from 'lucide-react';
import { cn } from '../lib/utils';

interface NotificationItemProps {
  notification: Notification;
  delay?: number;
}

const typeConfig = {
  mention: { icon: AtSign, color: 'bg-blue-100 text-blue-600' },
  'topic-update': { icon: MessageSquare, color: 'bg-purple-100 text-purple-600' },
  decision: { icon: FileCheck2, color: 'bg-sage-100 text-sage-600' },
  deadline: { icon: Clock, color: 'bg-orange-100 text-orange-600' },
  stagnant: { icon: AlertTriangle, color: 'bg-red-100 text-red-600' },
};

export const NotificationItem: React.FC<NotificationItemProps> = ({ notification, delay = 0 }) => {
  const markNotificationRead = useStore(state => state.markNotificationRead);
  const config = typeConfig[notification.type];
  const Icon = config.icon;

  const handleClick = () => {
    if (!notification.isRead) {
      markNotificationRead(notification.id);
    }
  };

  return (
    <div
      onClick={handleClick}
      className={cn(
        'p-4 border-b border-neutral-100 cursor-pointer transition-all duration-200 hover:bg-neutral-50 animate-slideIn',
        notification.isRead ? 'bg-white' : 'bg-primary/5'
      )}
      style={{ animationDelay: `${delay}ms` }}
    >
      <div className="flex items-start gap-3">
        <div className={cn('p-2 rounded-lg flex-shrink-0', config.color)}>
          <Icon className="w-4 h-4" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2">
              {!notification.isRead && (
                <div className="w-2 h-2 rounded-full bg-primary flex-shrink-0" />
              )}
              <h4 className={cn(
                'text-sm',
                notification.isRead ? 'font-normal text-neutral-600' : 'font-medium text-neutral-900'
              )}>
                {notification.title}
              </h4>
            </div>
            <span className="text-xs text-neutral-400 flex-shrink-0">
              {formatRelativeTime(notification.createdAt)}
            </span>
          </div>
          <p className={cn(
            'text-sm mt-1 ml-0',
            notification.isRead ? 'text-neutral-500' : 'text-neutral-700'
          )}>
            {notification.content}
          </p>
        </div>
      </div>
    </div>
  );
};
