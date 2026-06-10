import React, { useState } from 'react';
import { PostCard } from '../components/PostCard';
import { TagBadge } from '../components/TagBadge';
import { useStore } from '../store/useStore';
import { projects } from '../utils/mockData';
import { Plus, Filter, Search } from 'lucide-react';
import { cn } from '../lib/utils';

type PriorityFilter = 'all' | 'low' | 'medium' | 'high' | 'urgent';

const FeedWall: React.FC = () => {
  const [content, setContent] = useState('');
  const [selectedProject, setSelectedProject] = useState('产品规划');
  const [priority, setPriority] = useState<'low' | 'medium' | 'high' | 'urgent'>('medium');
  const [projectFilter, setProjectFilter] = useState('全部');
  const [priorityFilter, setPriorityFilter] = useState<PriorityFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [showFilters, setShowFilters] = useState(false);

  const posts = useStore(state => state.posts);
  const users = useStore(state => state.users);
  const addPost = useStore(state => state.addPost);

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

      {projectFilter !== '全部' ? (
        <div className="space-y-8">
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

      {filteredPosts.length === 0 && (
        <div className="text-center py-12 text-neutral-400">
          <p className="text-lg">暂无动态</p>
          <p className="text-sm mt-1">发布第一条进展吧</p>
        </div>
      )}
    </div>
  );
};

export default FeedWall;
