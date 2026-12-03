import { Navigate, Route, Routes } from 'react-router-dom';
import SignUp from './Register_page/sign_up.jsx';
import SignIn from './Register_page/sign_in.jsx';
import ProtectedRoute from './components/Common/ProtectedRoute.jsx';

// Admin Pages
import AdminDashboard from './pages/admin/AdminDashboard.jsx';
import MembersPage from './pages/admin/MembersPage.jsx';
import GroupsPage from './pages/admin/GroupsPage.jsx';
import DepartmentsPage from './pages/admin/DepartmentsPage.jsx';
import TasksPage from './pages/admin/TasksPage.jsx';
import AnnouncementsPage from './pages/admin/AnnouncementsPage.jsx';

// Team Leader & User Pages
import LeaderDashboard from './pages/leader/LeaderDashboard.jsx';
import UserDashboard from './pages/user/UserDashboard.jsx';

function App() {
  return (
    <div className="min-h-screen">
      <Routes>
        {/* Public Auth Routes */}
        <Route path="/" element={<Navigate to="/signin" replace />} />
        <Route path="/signup" element={<SignUp />} />
        <Route path="/signin" element={<SignIn />} />

        {/* Admin Only Routes */}
        <Route element={<ProtectedRoute allowedRoles={['admin']} />}>
          <Route path="/admin" element={<AdminDashboard />} />
          <Route path="/admin/members" element={<MembersPage />} />
          <Route path="/admin/groups" element={<GroupsPage />} />
          <Route path="/admin/departments" element={<DepartmentsPage />} />
          <Route path="/admin/tasks" element={<TasksPage />} />
          <Route path="/admin/announcements" element={<AnnouncementsPage />} />
        </Route>

        {/* Team Leader Routes */}
        <Route element={<ProtectedRoute allowedRoles={['team_leader', 'admin']} />}>
          <Route path="/leader" element={<LeaderDashboard />} />
          <Route path="/leader/team" element={<LeaderDashboard />} />
          <Route path="/leader/tasks" element={<TasksPage />} />
          <Route path="/leader/announcements" element={<AnnouncementsPage />} />
        </Route>

        {/* Worker / Member Routes */}
        <Route element={<ProtectedRoute allowedRoles={['user', 'team_leader', 'admin']} />}>
          <Route path="/dashboard" element={<UserDashboard />} />
          <Route path="/dashboard/tasks" element={<UserDashboard />} />
          <Route path="/dashboard/announcements" element={<UserDashboard />} />
        </Route>

        {/* Fallback */}
        <Route path="*" element={<Navigate to="/signin" replace />} />
      </Routes>
    </div>
  );
}

export default App;
