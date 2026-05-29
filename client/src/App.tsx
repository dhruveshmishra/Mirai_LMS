import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';

// Layouts
import { AuthLayout } from './components/layout/AuthLayout';
import { StudentLayout } from './components/layout/StudentLayout';
import { AdminLayout } from './components/layout/AdminLayout';
import { SuperLayout } from './components/layout/SuperLayout';

import { StudentLogin } from './pages/auth/StudentLogin';
import { AdminLogin } from './pages/auth/AdminLogin';
import { SuperLogin } from './pages/auth/SuperLogin';
import { Signup } from './pages/auth/Signup';
import { LandingPage } from './pages/LandingPage';

import { SuperDashboard } from './pages/super/SuperDashboard';
import { CollegesList } from './pages/super/CollegesList';
import { CollegeDetail } from './pages/super/CollegeDetail';
import { GlobalProblemBank } from './pages/super/GlobalProblemBank';

import { AdminDashboard } from './pages/admin/AdminDashboard';
import { AdminProblemBank } from './pages/admin/AdminProblemBank';
import { ProblemEditor } from './pages/admin/ProblemEditor';
import { ContestManager } from './pages/admin/ContestManager';
import { LiveMonitor } from './pages/admin/LiveMonitor';
import { Classrooms } from './pages/admin/Classrooms';

import { StudentDashboard } from './pages/student/StudentDashboard';
import { StudentContests } from './pages/student/StudentContests';
import { ContestArena } from './pages/student/ContestArena';
import { LiveLeaderboard } from './pages/student/LiveLeaderboard';
import { PracticeArchive } from './pages/student/PracticeArchive';
import { PracticeSolve } from './pages/student/PracticeSolve';
import { MySubmissions } from './pages/student/MySubmissions';
import { SubmissionDetail } from './pages/student/SubmissionDetail';

// Shared Pages
const NotFound = () => <div className="p-8 text-center"><h1 className="text-4xl font-bold">404</h1><p>Not Found</p></div>;

// Protected Route wrapper
function ProtectedRoute({ children, allowedRoles }: { children: React.ReactNode, allowedRoles?: string[] }) {
  const { user, isLoading } = useAuth();
  
  if (isLoading) return <div className="h-screen w-screen flex items-center justify-center">Loading...</div>;
  
  if (!user) {
    return <Navigate to="/auth/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to="/app" replace />;
  }

  return <>{children}</>;
}

function App() {
  return (
    <AuthProvider>
      <Router>
        <Routes>
          {/* Landing Page */}
          <Route path="/" element={<LandingPage />} />

          {/* Auth Routes */}
          <Route path="/auth" element={<AuthLayout />}>
            <Route path="login" element={<StudentLogin />} />
            <Route path="admin-login" element={<AdminLogin />} />
            <Route path="super-login" element={<SuperLogin />} />
            <Route path="signup" element={<Signup />} />
          </Route>

          {/* Student Routes */}
          <Route path="/app" element={
            <ProtectedRoute allowedRoles={['STUDENT', 'ADMIN', 'SUPER_ADMIN']}>
              <StudentLayout />
            </ProtectedRoute>
          }>
            <Route index element={<StudentDashboard />} />
            <Route path="contests" element={<StudentContests />} />
            <Route path="contests/:id/arena" element={<ContestArena />} />
            <Route path="contests/:id/leaderboard" element={<LiveLeaderboard />} />
            <Route path="practice" element={<PracticeArchive />} />
            <Route path="practice/:id" element={<PracticeSolve />} />
            <Route path="submissions" element={<MySubmissions />} />
            <Route path="submissions/:id" element={<SubmissionDetail />} />
          </Route>

          {/* Admin Routes */}
          <Route path="/admin" element={
            <ProtectedRoute allowedRoles={['ADMIN']}>
              <AdminLayout />
            </ProtectedRoute>
          }>
            <Route index element={<AdminDashboard />} />
            <Route path="problems" element={<AdminProblemBank />} />
            <Route path="problems/:id" element={<ProblemEditor />} />
            <Route path="contests" element={<ContestManager />} />
            <Route path="contests/:id/monitor" element={<LiveMonitor />} />
            <Route path="classrooms" element={<Classrooms />} />
          </Route>

          {/* Super Admin Routes */}
          <Route path="/super" element={
            <ProtectedRoute allowedRoles={['SUPER_ADMIN']}>
              <SuperLayout />
            </ProtectedRoute>
          }>
            <Route index element={<SuperDashboard />} />
            <Route path="colleges" element={<CollegesList />} />
            <Route path="colleges/:id" element={<CollegeDetail />} />
            <Route path="problems" element={<GlobalProblemBank />} />
          </Route>

          {/* Catch All */}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Router>
    </AuthProvider>
  );
}

export default App;
