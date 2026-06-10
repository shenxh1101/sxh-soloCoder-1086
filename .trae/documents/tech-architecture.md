## 1. 架构设计

```mermaid
graph TB
    subgraph "前端层 (React)"
        A["页面层 (Pages)"]
        B["组件层 (Components)"]
        C["状态管理 (Zustand)"]
        D["路由 (React Router)"]
        E["工具函数 (Utils)"]
    end
    
    subgraph "数据层"
        F["Mock 数据服务"]
        G["本地存储 (LocalStorage)"]
    end
    
    subgraph "外部服务"
        H["Lucide 图标库"]
        I["Google Fonts"]
    end
    
    A --> B
    A --> D
    B --> C
    C --> F
    F --> G
    B --> H
```

## 2. 技术描述
- **前端**：React@18 + TypeScript + tailwindcss@3 + Vite
- **初始化工具**：vite-init
- **状态管理**：Zustand
- **路由**：React Router DOM v6
- **图标**：lucide-react
- **后端**：无（纯前端应用，使用 Mock 数据 + LocalStorage 持久化）
- **数据持久化**：LocalStorage

## 3. 路由定义
| 路由 | 页面 | 用途 |
|------|------|------|
| / | FeedWall | 动态墙 - 团队每日进展时间线 |
| /topics | TopicBoard | 议题板 - 需要讨论的议题列表与投票 |
| /decisions | DecisionLog | 决策记录 - 沉淀的决策与执行追踪 |
| /team | TeamStatus | 成员状态 - 团队成员当前状态与可联系时段 |
| /notifications | NotificationCenter | 通知中心 - 所有通知与提醒 |

## 4. 数据模型

### 4.1 数据模型定义

```mermaid
erDiagram
    USER ||--o{ POST : creates
    USER ||--o{ TOPIC : creates
    USER ||--o{ VOTE : casts
    USER ||--o{ COMMENT : writes
    USER ||--o{ DECISION : owns
    POST ||--o{ POST_TAG : has
    TOPIC ||--o{ VOTE : has
    TOPIC ||--o{ COMMENT : has
    TOPIC ||--o| DECISION : becomes
    DECISION ||--o{ FAVORITE : has
    
    USER {
        string id PK
        string name
        string avatar
        string role
        string currentFocus
        string availableHours
        string status
        string timezone
    }
    
    POST {
        string id PK
        string userId FK
        string content
        string project
        string priority
        datetime createdAt
    }
    
    POST_TAG {
        string id PK
        string postId FK
        string tagType
        string tagValue
    }
    
    TOPIC {
        string id PK
        string userId FK
        string title
        string description
        string status
        json options
        datetime createdAt
        datetime lastActivityAt
        int daysStagnant
    }
    
    VOTE {
        string id PK
        string topicId FK
        string userId FK
        int optionIndex
        string comment
        datetime createdAt
    }
    
    COMMENT {
        string id PK
        string topicId FK
        string userId FK
        string content
        datetime createdAt
    }
    
    DECISION {
        string id PK
        string topicId FK
        string ownerId FK
        string title
        string conclusion
        string project
        datetime deadline
        string status
        boolean isFavorite
        datetime createdAt
    }
    
    FAVORITE {
        string id PK
        string decisionId FK
        string userId FK
        datetime createdAt
    }
    
    NOTIFICATION {
        string id PK
        string userId FK
        string type
        string title
        string content
        string relatedId
        boolean isRead
        datetime createdAt
    }
```

### 4.2 类型定义

```typescript
// shared/types/index.ts

export interface User {
  id: string;
  name: string;
  avatar: string;
  role: 'member' | 'admin';
  currentFocus: string;
  availableHours: string;
  status: 'online' | 'busy' | 'offline';
  timezone: string;
}

export interface Post {
  id: string;
  userId: string;
  content: string;
  project: string;
  priority: 'low' | 'medium' | 'high' | 'urgent';
  createdAt: Date;
}

export interface Topic {
  id: string;
  userId: string;
  title: string;
  description: string;
  status: 'open' | 'voting' | 'resolved' | 'stagnant';
  options: TopicOption[];
  createdAt: Date;
  lastActivityAt: Date;
  daysStagnant: number;
}

export interface TopicOption {
  text: string;
  votes: string[];
}

export interface Vote {
  id: string;
  topicId: string;
  userId: string;
  optionIndex: number;
  comment: string;
  createdAt: Date;
}

export interface Comment {
  id: string;
  topicId: string;
  userId: string;
  content: string;
  createdAt: Date;
}

export interface Decision {
  id: string;
  topicId: string;
  ownerId: string;
  title: string;
  conclusion: string;
  project: string;
  deadline: Date;
  status: 'pending' | 'in-progress' | 'completed' | 'overdue';
  isFavorite: boolean;
  createdAt: Date;
}

export interface Notification {
  id: string;
  userId: string;
  type: 'mention' | 'topic-update' | 'decision' | 'deadline' | 'stagnant';
  title: string;
  content: string;
  relatedId: string;
  isRead: boolean;
  createdAt: Date;
}

export interface WeeklyReport {
  weekStart: Date;
  weekEnd: Date;
  decisions: Decision[];
  posts: Post[];
  topicsResolved: number;
  topicsCreated: number;
  summary: string;
}
```

## 5. 项目结构

```
d:\code\TraeProjects\1086\
├── src/
│   ├── components/          # 可复用组件
│   │   ├── Layout.tsx       # 布局组件（导航+内容区）
│   │   ├── Sidebar.tsx      # 侧边导航
│   │   ├── PostCard.tsx     # 动态卡片
│   │   ├── TopicCard.tsx    # 议题卡片
│   │   ├── DecisionCard.tsx # 决策卡片
│   │   ├── MemberCard.tsx   # 成员卡片
│   │   ├── NotificationItem.tsx # 通知项
│   │   ├── TagBadge.tsx     # 标签徽章
│   │   └── VoteProgress.tsx # 投票进度条
│   ├── pages/               # 页面组件
│   │   ├── FeedWall.tsx     # 动态墙
│   │   ├── TopicBoard.tsx   # 议题板
│   │   ├── DecisionLog.tsx  # 决策记录
│   │   ├── TeamStatus.tsx   # 成员状态
│   │   └── NotificationCenter.tsx # 通知中心
│   ├── store/               # 状态管理
│   │   └── useStore.ts      # Zustand store
│   ├── utils/               # 工具函数
│   │   ├── mockData.ts      # Mock 数据
│   │   ├── storage.ts       # LocalStorage 操作
│   │   ├── dateUtils.ts     # 日期处理
│   │   └── reportUtils.ts   # 周报生成
│   ├── shared/              # 共享类型
│   │   └── types.ts         # 类型定义
│   ├── App.tsx              # 应用入口
│   ├── main.tsx             # React 入口
│   └── index.css            # 全局样式
├── .trae/
│   └── documents/           # 项目文档
├── vite.config.ts
├── tailwind.config.js
├── tsconfig.json
└── package.json
```
