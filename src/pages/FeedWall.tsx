import React, { useState } from 'react';
import { PostCard } from '../components/PostCard';
import { TagBadge } from '../components/TagBadge';
import { ProjectTimeline } from '../components/ProjectTimeline';
import { useStore } from '../store/useStore';
import { projects } from '../utils/mockData';
import { Plus, Filter, Search, MessageCircle, FileCheck2, Clock, ListTodo, GitBranch } from 'lucide-react';
import { cn } from '../lib/utils';
import { formatRelativeTime } from '../utils/dateUtils';

type PriorityFilter = 'all' | 'low' | 'medium' | 'high' | 'urgent';
type ViewMode = 'feed' | 'timeline';

const FeedWall: React.FC = () => {
  const [content, setContent] = useState('');
  const [selectedProject, setSelectedProject] = useState('产品规划');
  const [priority, setPriority] = useState<'low' | 'medium' | 'high' | 'urgent'>('medium');
  const [projectFilter, setProjectFilter] = useState('全部');
  const [priorityFilter, setPriorityFilter] = useState<PriorityFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [viewMode, setViewMode] = useState<ViewMode>('feed');

  const posts = useStore(state => state.posts);
  const users = useStore(state => state.users);
  const topics = useStore(state => state.topics);
  const decisions = useStore(state => state.decisions);
  const addPost = useStore(state => state.addPost);
  const getProjectTimeline = useStore(state => state.getProjectTimeline);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (content.trim()) {
      addPost(content.trim(), selectedProject, priority);
      setContent('');
      setPriority('medium');
    }
  };

  const filteredPosts = posts
    .filter(post => projectFilter === '全部' || post.project === projectFilter)
    .filter(post => priorityFilter === 'all' || post.priority === priorityFilter)
    .filter(post => post.content.toLowerCase().includes(searchQuery.toLowerCase()))
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  const projectPosts = projectFilter !== '全部'
    ? posts.filter(p => p.project === projectFilter)
    : posts;

  const groupedByDate = projectPosts.reduce((acc, post) => {
    const date = new Date(post.createdAt).toLocaleDateString('zh-CN');
    if (!acc[date]) acc[date] = [];
    acc[date].push(post);
    return acc;
  }, {} as Record<string, typeof posts>);

  const projectTopics = projectFilter !== '全部'
    ? topics.filter(t => t.project === projectFilter)
    : [];

  const projectDecisions = projectFilter !== '全部'
    ? decisions.filter(d => d.project === projectFilter)
    : [];

  const timelineEvents = projectFilter !== '全部' ? getProjectTimeline(projectFilter) : [];

  return (
    <div className="space-y-6">
      <div className="animate-fadeIn">
        <h1 className="text-3xl font-serif font-bold text-deep-navy mb-2">动态墙</h1>
        <p className="text-neutral-500">记录每日进展，追踪项目脉络</p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-xl border border-neutral-200 p-5 shadow-sm animate-fadeIn"
        style={{ animationDelay: '50ms' }}
      >
        <textarea
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="分享今日进展或更新..."
          className="w-full px-4 py-3 border border-neutral-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary resize-none transition-all"
          rows={3}
        />
        <div className="flex items-center justify-between mt-4 pt-4 border-t border-neutral-100">
          <div className="flex items-center gap-3">
            <select
              value={selectedProject}
              onChange={(e) => setSelectedProject(e.target.value)}
              className="px-3 py-2 text-sm border border-neutral-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary bg-white"
            >
              {projects.filter(p => p !== '全部').map(project => (
                <option key={project} value={project}>{project}</option>
              ))}
            </select>
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value as typeof priority)}
              className="px-3 py-2 text-sm border border-neutral-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary bg-white"
            >
              <option value="low">低优先级</option>
              <option value="medium">中优先级</option>
              <option value="high">高优先级</option>
              <option value="urgent">紧急</option>
            </select>
          </div>
          <button
            type="submit"
            disabled={!content.trim()}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-primary text-white rounded-lg font-medium hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-sm hover:shadow-md"
          >
            <Plus className="w-4 h-4" />
            发布
          </button>
        </div>
      </form>

      <div className="flex items-center justify-between gap-4 animate-fadeIn" style={{ animationDelay: '100ms' }}>
        <div className="flex items-center gap-4">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400" />
            <input
              type="text"
              placeholder="搜索动态..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 text-sm border border-neutral-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
            />
          </div>
          <div className="flex gap-1 bg-neutral-100 rounded-lg p-1">
            <button
              onClick={() => setViewMode('feed')}
              className={cn(
                'flex items-center gap-1.5 px-3 py-1.5 text-sm rounded-md transition-colors',
                viewMode === 'feed' ? 'bg-white text-primary shadow-sm' : 'text-neutral-500 hover:text-neutral-700'
              )}
            >
              <ListTodo className="w-4 h-4" />
              动态列表
            </button>
            <button
              onClick={() => setViewMode('timeline')}
              disabled={projectFilter === '全部'}
              className={cn(
                'flex items-center gap-1.5 px-3 py-1.5 text-sm rounded-md transition-colors',
                viewMode === 'timeline' ? 'bg-white text-primary shadow-sm' : 'text-neutral-500 hover:text-neutral-700',
                projectFilter === '全部' && 'opacity-50 cursor-not-allowed'
              )}
            >
              <GitBranch className="w-4 h-4" />
              项目时间线
            </button>
          </div>
          <button
            onClick={() => setShowFilters(!showFilters)}
            className={cn(
              'inline-flex items-center gap-2 px-4 py-2 border rounded-lg text-sm font-medium transition-colors',
              showFilters
                ? 'bg-primary/10 border-primary/30 text-primary'
                : 'border-neutral-200 text-neutral-600 hover:bg-neutral-50'
            )}
          >
            <Filter className="w-4 h-4" />
            筛选
          </button>
        </div>
      </div>

      {showFilters && (
        <div className="flex items-center gap-4 p-4 bg-white rounded-xl border border-neutral-200 animate-fadeIn">
          <div className="flex items-center gap-2">
            <span className="text-sm text-neutral-500">项目：</span>
            <div className="flex flex-wrap gap-2">
              {projects.map(project => (
                <button
                  key={project}
                  onClick={() => setProjectFilter(project)}
                  className={cn(
                    'px-3 py-1 text-sm rounded-full border transition-all',
                    projectFilter === project
                      ? 'bg-primary text-white border-primary'
                      : 'border-neutral-200 text-neutral-600 hover:border-primary/50'
                  )}
                >
                  {project}
                </button>
              ))}
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-sm text-neutral-500">优先级：</span>
            <div className="flex gap-2">
              {(['all', 'low', 'medium', 'high', 'urgent'] as PriorityFilter[]).map(p => (
                <button
                  key={p}
                  onClick={() => setPriorityFilter(p)}
                  className={cn(
                    'px-3 py-1 text-sm rounded-full border transition-all',
                    priorityFilter === p
                      ? 'bg-primary text-white border-primary'
                      : 'border-neutral-200 text-neutral-600 hover:border-primary/50'
                  )}
                >
                  {p === 'all' ? '全部' : p === 'low' ? '低' : p === 'medium' ? '中' : p === 'high' ? '高' : '紧急'}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {projectFilter !== '全部' && viewMode === 'timeline' ? (
        <div className="animate-fadeIn" style={{ animationDelay: '150ms' }}>
          <div className="flex items-center gap-3 mb-6">
            <TagBadge type="project" value={projectFilter} className="text-sm px-3 py-1" />
            <span className="text-sm text-neutral-500">
              共 {timelineEvents.length} 条历史记录
            </span>
            <div className="flex items-center gap-4 ml-auto text-xs text-neutral-400">
              <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-blue-500"></span>动态</span>
              <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-purple-500"></span>议题</span>
              <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-sage"></span>投票</span>
              <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-primary"></span>决策</span>
              <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-yellow-500"></span>负责人变更</span>
              <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-red-500"></span>逾期</span>
            </div>
          </div>
          <ProjectTimeline project={projectFilter} events={timelineEvents} />
        </div>
      ) : projectFilter !== '全部' ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-8">
            <div className="flex items-center gap-3">
              <TagBadge type="project" value={projectFilter} className="text-sm px-3 py-1" />
              <span className="text-sm text-neutral-500">共 {projectPosts.length} 条动态</span>
            </div>
            {Object.entries(groupedByDate).map(([date, datePosts]) => (
              <div key={date} className="relative pl-8">
                <div className="absolute left-3 top-2 w-3 h-3 rounded-full bg-primary" />
                <div className="absolute left-[17px] top-5 bottom-0 w-px bg-neutral-200" />
                <h3 className="text-sm font-medium text-neutral-500 mb-4">{date}</h3>
                <div className="space-y-4">
                  {datePosts.map((post, idx) => (
                    <PostCard
                      key={post.id}
                      post={post}
                      author={users.find(u => u.id === post.userId)}
                      delay={idx * 50}
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>

          <div className="space-y-6">
            {projectTopics.length > 0 && (
              <div className="bg-white rounded-xl border border-neutral-200 p-5 shadow-sm">
                <h3 className="font-semibold text-neutral-900 mb-4 flex items-center gap-2">
                  <MessageCircle className="w-4 h-4 text-primary" />
                  相关议题
                  <span className="text-xs font-normal text-neutral-400">({projectTopics.length})</span>
                </h3>
                <div className="space-y-3">
                  {projectTopics.slice(0, 5).map(topic => {
                    const author = users.find(u => u.id === topic.userId);
                    return (
                      <div key={topic.id} className="p-3 rounded-lg bg-neutral-50 hover:bg-neutral-100 transition-colors">
                        <div className="flex items-center gap-2 mb-1">
                          <span className={cn(
                            'inline-block w-2 h-2 rounded-full',
                            topic.status === 'open' ? 'bg-blue-500' :
                            topic.status === 'voting' ? 'bg-purple-500' :
                            topic.status === 'resolved' ? 'bg-sage' : 'bg-red-500'
                          )} />
                          <span className="text-sm font-medium text-neutral-800 line-clamp-1">{topic.title}</span>
                        </div>
                        <div className="flex items-center gap-2 text-xs text-neutral-500">
                          <span>{author?.name}</span>
                          <span>·</span>
                          <span>{topic.options.reduce((s, o) => s + o.votes.length, 0)} 票</span>
                          <span>·</span>
                          <span>{formatRelativeTime(topic.lastActivityAt)}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {projectDecisions.length > 0 && (
              <div className="bg-white rounded-xl border border-neutral-200 p-5 shadow-sm">
                <h3 className="font-semibold text-neutral-900 mb-4 flex items-center gap-2">
                  <FileCheck2 className="w-4 h-4 text-primary" />
                  相关决策
                  <span className="text-xs font-normal text-neutral-400">({projectDecisions.length})</span>
                </h3>
                <div className="space-y-3">
                  {projectDecisions.slice(0, 5).map(decision => {
                    const owner = users.find(u => u.id === decision.ownerId);
                    return (
                      <div key={decision.id} className="p-3 rounded-lg bg-neutral-50 hover:bg-neutral-100 transition-colors">
                        <div className="flex items-center gap-2 mb-1">
                          <span className={cn(
                            'inline-block w-2 h-2 rounded-full',
                            decision.status === 'completed' ? 'bg-sage' :
                            decision.status === 'overdue' ? 'bg-red-500' :
                            decision.status === 'in-progress' ? 'bg-primary' : 'bg-neutral-300'
                          )} />
                          <span className="text-sm font-medium text-neutral-800 line-clamp-1">{decision.title}</span>
                          {decision.isFavorite && <span className="text-yellow-500 text-xs">★</span>}
                        </div>
                        <div className="flex items-center gap-2 text-xs text-neutral-500">
                          <Clock className="w-3 h-3" />
                          <span>{owner?.name}</span>
                          <span>·</span>
                          <span>{decision.status === 'completed' ? '已完成' : decision.status === 'overdue' ? '已逾期' : decision.status === 'in-progress' ? '进行中' : '待开始'}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredPosts.map((post, idx) => (
            <PostCard
              key={post.id}
              post={post}
              author={users.find(u => u.id === post.userId)}
              delay={150 + idx * 50}
            />
          ))}
        </div>
      )}

      {projectFilter !== '全部' && viewMode !== 'timeline' && filteredPosts.length === 0 && (
        <div className="text-center py-12 text-neutral-400">
          <p className="text-lg">暂无动态</p>
          <p className="text-sm mt-1">发布第一条进展吧</p>
        </div>
      )}

      {projectFilter === '全部' && filteredPosts.length === 0 && (
        <div className="text-center py-12 text-neutral-400">
          <p className="text-lg">暂无动态</p>
          <p className="text-sm mt-1">发布第一条进展吧</p>
        </div>
      )}
    </div>
  );
};

export default FeedWall;
