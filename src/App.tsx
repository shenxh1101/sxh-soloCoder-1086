import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import { Layout } from "@/components/Layout";
import FeedWall from "@/pages/FeedWall";
import TopicBoard from "@/pages/TopicBoard";
import DecisionLog from "@/pages/DecisionLog";
import TeamStatus from "@/pages/TeamStatus";
import NotificationCenter from "@/pages/NotificationCenter";

export default function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<FeedWall />} />
          <Route path="topics" element={<TopicBoard />} />
          <Route path="decisions" element={<DecisionLog />} />
          <Route path="team" element={<TeamStatus />} />
          <Route path="notifications" element={<NotificationCenter />} />
        </Route>
      </Routes>
    </Router>
  );
}
