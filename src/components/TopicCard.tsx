import React, { useState } from 'react';
import type { Topic, User as UserType, Comment } from '../shared/types';
import { TagBadge } from './TagBadge';
import { VoteProgress } from './VoteProgress';
import { formatRelativeTime } from '../utils/dateUtils';
import { useStore } from '../store/useStore';
import {
  MessageCircle, AlertTriangle, CheckCircle, Clock, ChevronDown, ChevronUp,
  Send, UserCheck, Bell, BarChart3, User
} from 'lucide-react';
import { cn } from '../lib/utils';

interface TopicCardProps {
  topic: Topic;
  author: UserType | undefined;
  comments: Comment[];
  delay?: number;
}

const statusConfig = {
  open: { label: '讨论中', icon: MessageCircle, color: 'text-blue-600 bg-blue-50' },
  voting: { label: '投票中', icon: UserCheck, color: 'text-purple-600 bg-purple-50' },
  resolved: { label: '已决议', icon: CheckCircle, color: 'text-sage-600 bg-sage-50' },
  stagnant: { label: '停滞', icon: AlertTriangle, color: 'text-red-600 bg-red-50' },
};

export const TopicCard: React.FC<TopicCardProps> = ({ topic, author, comments, delay = 0 }) => {
  const [expanded, setExpanded] = useState(false);
  const [voteComment, setVoteComment] = useState('');
  const [newComment, setNewComment] = useState('');
  const [showResolve, setShowResolve] = useState(false);
  const [conclusion, setConclusion] = useState('');
  const [ownerId, setOwnerId] = useState(author?.id || '');
  const [deadline, setDeadline] = useState('');
  const [reminderTime, setReminderTime] = useState('');
  const [showVoteDetails, setShowVoteDetails] = useState(false);

  const currentUserId = useStore(state => state.currentUserId);
  const users = useStore(state => state.users);
  const voteTopic = useStore(state => state.voteTopic);
  const addComment = useStore(state => state.addComment);
  const resolveTopic = useStore(state => state.resolveTopic);
  const getTopicVoteDetails = useStore(state => state.getTopicVoteDetails);

  const status = statusConfig[topic.status];
  const totalVotes = topic.options.reduce((sum, opt) => sum + opt.votes.length, 0);
  const userVote = topic.options.findIndex(opt => opt.votes.includes(currentUserId));
  const topicComments = comments.filter(c => c.topicId === topic.id);
  const voteDetails = getTopicVoteDetails(topic.id);

  const handleVote = (index: number) => {
    voteTopic(topic.id, index, voteComment);
    setVoteComment('');
  };

  const handleAddComment = () => {
    if (newComment.trim()) {
      addComment(topic.id, newComment.trim());
      setNewComment('');
    }
  };

  const handleResolve = () => {
    if (conclusion.trim() && ownerId && deadline) {
      resolveTopic(topic.id, conclusion.trim(), ownerId, deadline, reminderTime);
      setShowResolve(false);
      setConclusion('');
      setOwnerId('');
      setDeadline('');
      setReminderTime('');
    }
  };

  const isResolved = topic.status === 'resolved';

  return (
    <div
      className={cn(
        "bg-white rounded-xl border shadow-sm hover:shadow-md transition-all duration-200 animate-fadeIn overflow-hidden",
        topic.status === 'stagnant' ? 'border-red-300' : 'border-neutral-200'
      )}
      style={{ animationDelay: `${delay}ms` }}
    >
      <div className="p-5">
        <div className="flex items-start justify-between gap-4 mb-3">
          <div className="flex-1 min-w-0">
            <h3 className="font-semibold text-lg text-neutral-900 mb-2">{topic.title}</h3>
            <div className="flex items-center gap-2 flex-wrap">
              <span className={cn('inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium', status.color)}>
                <status.icon className="w-3 h-3" />
                {status.label}
              </span>
              <TagBadge type="project" value={topic.project} />
              <span className="text-xs text-neutral-400 flex items-center gap-1">
                <Clock className="w-3 h-3" />
                {formatRelativeTime(topic.createdAt)}
              </span>
              {topic.daysStagnant >= 3 && !isResolved && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-600">
                  <AlertTriangle className="w-3 h-3" />
                  停滞 {topic.daysStagnant} 天
                </span>
              )}
            </div>
          </div>
          <img
            src={author?.avatar}
            alt={author?.name}
            className="w-10 h-10 rounded-full object-cover flex-shrink-0"
          />
        </div>

        <p className="text-neutral-600 text-sm mb-4 line-clamp-2">{topic.description}</p>

        {!isResolved && (
          <div className="mb-4">
            <VoteProgress
              options={topic.options}
              selectedIndex={userVote >= 0 ? userVote : undefined}
              onVote={handleVote}
              disabled={isResolved}
            />
            <div className="mt-2">
              <input
                type="text"
                placeholder="补充你的意见（可选）..."
                value={voteComment}
                onChange={(e) => setVoteComment(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-neutral-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
              />
            </div>
          </div>
        )}

        {isResolved && totalVotes > 0 && (
          <div className="mb-4">
            <VoteProgress
              options={topic.options}
              selectedIndex={userVote >= 0 ? userVote : undefined}
              onVote={() => {}}
              disabled={true}
            />
          </div>
        )}

        {totalVotes > 0 && (
          <div className="mb-4">
            <button
              onClick={() => setShowVoteDetails(!showVoteDetails)}
              className="flex items-center gap-2 text-sm text-primary hover:text-primary/80 font-medium transition-colors"
            >
              <BarChart3 className="w-4 h-4" />
              查看投票明细
              {showVoteDetails ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>
            {showVoteDetails && (
              <div className="mt-3 space-y-3 animate-fadeIn">
                {voteDetails.map((detail, idx) => (
                  <div key={idx} className="p-3 rounded-lg bg-neutral-50 border border-neutral-200">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <span className="inline-block w-2 h-2 rounded-full bg-primary" />
                        <span className="font-medium text-sm text-neutral-800">{detail.optionText}</span>
                        <span className="text-xs px-2 py-0.5 rounded-full bg-primary/10 text-primary">
                          {detail.voters.length} 票
                        </span>
                      </div>
                    </div>
                    {detail.voters.length > 0 ? (
                      <div className="space-y-2">
                        {detail.voters.map(voter => {
                          const voterComment = detail.latestComment && detail.latestComment.userId === voter.id
                            ? detail.latestComment
                            : topicComments.find(c =>
                                c.userId === voter.id &&
                                c.content.includes(`"${detail.optionText}"`)
                              );
                          const commentText = voterComment
                            ? voterComment.content.replace(/^【投给"[^"]*"】/, '').trim()
                            : null;
                          return (
                            <div key={voter.id} className="flex items-start gap-2">
                              <img
                                src={voter.avatar}
                                alt={voter.name}
                                className="w-6 h-6 rounded-full object-cover flex-shrink-0 mt-0.5"
                              />
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2">
                                  <User className="w-3 h-3 text-neutral-400" />
                                  <span className="text-sm font-medium text-neutral-700">{voter.name}</span>
                                  <span className="text-xs text-neutral-400">
                                    {voterComment ? formatRelativeTime(voterComment.createdAt) : ''}
                                  </span>
                                </div>
                                {commentText && (
                                  <p className="text-sm text-sage-600 bg-sage/5 rounded px-2 py-1 mt-1">
                                    说明：{commentText}
                                  </p>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <p className="text-sm text-neutral-400">暂无投票</p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        <div className="flex items-center justify-between pt-3 border-t border-neutral-100">
          <div className="flex items-center gap-4 text-sm text-neutral-500">
            <span className="flex items-center gap-1">
              <MessageCircle className="w-4 h-4" />
              {topicComments.length} 条意见
            </span>
            <span className="flex items-center gap-1">
              <UserCheck className="w-4 h-4" />
              {totalVotes} 票
            </span>
          </div>
          <div className="flex items-center gap-2">
            {!isResolved && (
              <button
                onClick={() => setShowResolve(!showResolve)}
                className="px-3 py-1.5 text-sm font-medium text-primary hover:bg-primary/10 rounded-lg transition-colors"
              >
                形成决策
              </button>
            )}
            <button
              onClick={() => setExpanded(!expanded)}
              className="flex items-center gap-1 px-3 py-1.5 text-sm text-neutral-600 hover:bg-neutral-100 rounded-lg transition-colors"
            >
              {expanded ? '收起' : '展开'}
              {expanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </div>

      {showResolve && (
        <div className="px-5 pb-5 border-t border-neutral-100 pt-4 bg-neutral-50">
          <h4 className="font-medium text-neutral-900 mb-3">形成决策记录</h4>
          <div className="space-y-3">
            <textarea
              placeholder="结论说明..."
              value={conclusion}
              onChange={(e) => setConclusion(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-neutral-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary resize-none"
              rows={3}
            />
            <div className="grid grid-cols-2 gap-3">
              <select
                value={ownerId}
                onChange={(e) => setOwnerId(e.target.value)}
                className="px-3 py-2 text-sm border border-neutral-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
              >
                <option value="">选择负责人</option>
                {users.map(u => (
                  <option key={u.id} value={u.id}>{u.name}</option>
                ))}
              </select>
              <input
                type="date"
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
                className="px-3 py-2 text-sm border border-neutral-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                placeholder="截止日期"
              />
            </div>
            <div className="flex items-center gap-2">
              <Bell className="w-4 h-4 text-neutral-400 flex-shrink-0" />
              <input
                type="datetime-local"
                value={reminderTime}
                onChange={(e) => setReminderTime(e.target.value)}
                className="flex-1 px-3 py-2 text-sm border border-neutral-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
              />
              <span className="text-xs text-neutral-400 whitespace-nowrap">到达提醒时间后发送通知</span>
            </div>
            <button
              onClick={handleResolve}
              disabled={!conclusion.trim() || !ownerId || !deadline}
              className="w-full py-2 bg-primary text-white rounded-lg font-medium hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              确认并创建决策记录
            </button>
          </div>
        </div>
      )}

      {expanded && (
        <div className="px-5 pb-5 border-t border-neutral-100 pt-4">
          <h4 className="font-medium text-neutral-900 mb-3">讨论与意见</h4>

          {topicComments.length > 0 ? (
            <div className="space-y-3 mb-4 max-h-64 overflow-y-auto">
              {topicComments.map(comment => {
                const commentAuthor = users.find(u => u.id === comment.userId);
                return (
                  <div key={comment.id} className="flex gap-2">
                    <img
                      src={commentAuthor?.avatar}
                      alt={commentAuthor?.name}
                      className="w-8 h-8 rounded-full object-cover flex-shrink-0"
                    />
                    <div className="flex-1 bg-neutral-50 rounded-lg p-3">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-sm font-medium text-neutral-900">{commentAuthor?.name}</span>
                        <span className="text-xs text-neutral-400">{formatRelativeTime(comment.createdAt)}</span>
                      </div>
                      <p className="text-sm text-neutral-700">{comment.content}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="text-sm text-neutral-400 text-center py-4 mb-4">暂无讨论意见</p>
          )}

          {!isResolved && (
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="发表你的意见..."
                value={newComment}
                onChange={(e) => setNewComment(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleAddComment()}
                className="flex-1 px-3 py-2 text-sm border border-neutral-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
              />
              <button
                onClick={handleAddComment}
                disabled={!newComment.trim()}
                className="px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                <Send className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
