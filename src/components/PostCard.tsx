import React from 'react';
import type { Post, User } from '../shared/types';
import { TagBadge } from './TagBadge';
import { formatRelativeTime } from '../utils/dateUtils';
import { Clock } from 'lucide-react';

interface PostCardProps {
  post: Post;
  author: User | undefined;
  delay?: number;
}

export const PostCard: React.FC<PostCardProps> = ({ post, author, delay = 0 }) => {
  return (
    <article
      className="bg-white rounded-xl border border-neutral-200 p-5 shadow-sm hover:shadow-md transition-all duration-200 hover:-translate-y-0.5 animate-fadeIn"
      style={{ animationDelay: `${delay}ms` }}
    >
      <div className="flex items-start gap-3">
        <img
          src={author?.avatar}
          alt={author?.name}
          className="w-10 h-10 rounded-full object-cover flex-shrink-0"
        />
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap mb-1">
            <span className="font-medium text-neutral-900">{author?.name}</span>
            <span className="text-xs text-neutral-400 flex items-center gap-1">
              <Clock className="w-3 h-3" />
              {formatRelativeTime(post.createdAt)}
            </span>
          </div>
          <p className="text-neutral-700 leading-relaxed mb-3">{post.content}</p>
          <div className="flex items-center gap-2 flex-wrap">
            <TagBadge type="project" value={post.project} />
            <TagBadge type="priority" value={post.priority} />
          </div>
        </div>
      </div>
    </article>
  );
};
