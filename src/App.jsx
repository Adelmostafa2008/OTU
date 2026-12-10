import { useEffect, useRef } from "react";
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation, useNavigate } from "react-router-dom";
import Header from "./Header";
import Footer from "./Footer";
import HomePage from "./HomePage";
import ProfilePage from "./Profile";
import LoginPage from "./LoginPage";
import AdminDashboard from "./AdminDashboard";
import AddUser from "./AddUser";
import Subjects from "./Subjects";
import AllLessonsPage from "./AllLessonsPage";
import Upload from "./Upload";
import AllQuizzesPage from "./AllQuizzesPage";
import AllMeetingsPage from "./AllMeetingsPage";
import AllAssignmentsPage from "./AllAssignmentsPage";
import QuizDetailsPage from "./QuizDetailsPage";
import MeetingDetailsPage from "./MeetingDetailsPage";
import AssignmentDetailsPage from "./AssignmentDetailsPage";
import LessonDetailsPage from "./LessonDetailsPage";
import QuizEditPage from "./QuizEditPage";
import MeetingEditPage from "./MeetingEditPage";
import AssignmentEditPage from "./AssignmentEditPage";
import LessonEditPage from "./LessonEditPage";
import ChangePassword from "./ChangePassword";
import { useAuth } from "./AuthContext";
import api from "./AxiosHelper";

// Re-reads the signed-in user from the server. The app shell calls it on first
// load and on every route change, so every page except /login gets a fresh
// user without each page wiring up its own request.
const Authorize = () => api.get("Reg/auth/user", { withCredentials: true });

const ProtectedRoute = ({ children, allowedRoles, deniedRoles }) => {
  const { user, loading } = useAuth();

  if (loading) {
    return null;
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (deniedRoles && deniedRoles.includes(user.role)) {
    return <Navigate to="/" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to="/" replace />;
  }

  return children;
};

const AppContent = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { login, logout, isGuest } = useAuth();
  const isAuthPage = location.pathname === "/login";

  // login/logout are recreated on every auth render, so the authorize effect
  // reads them through a ref instead of depending on their identity (which
  // would re-trigger the request forever).
  const authRef = useRef({});

  useEffect(() => {
    authRef.current = { login, logout, navigate };
  }, [login, logout, navigate]);

  useEffect(() => {
    if (isAuthPage) return undefined;
    // A guest session is restored from localStorage and the whole app runs on
    // the sample data in props.js, so the shell makes no server round-trip.
    if (isGuest) return undefined;

    let cancelled = false;

    const authorize = async () => {
      try {
        const res = await Authorize();
        if (cancelled) return;
        const userData = res?.data;
        if (userData && typeof userData === "object") {
          authRef.current.login(userData);
        }
      } catch {
        if (cancelled) return;
        authRef.current.logout();
        localStorage.removeItem("user");
        authRef.current.navigate("/login", { replace: true });
      }
    };

    authorize();

    return () => {
      cancelled = true;
    };
  }, [isAuthPage, isGuest, location.pathname]);

  if (isAuthPage) {
    return (
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    );
  }

  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <div className="flex flex-1 flex-col pt-(--mobile-bar-height) lg:pl-(--sidebar-width) lg:pt-0">
        <main className="flex-1">
          <div className="page-shell">
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route
                path="/profile"
                element={
                  <ProtectedRoute>
                    <ProfilePage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/change-password"
                element={
                  <ProtectedRoute>
                    <ChangePassword />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/subjects"
                element={
                  <ProtectedRoute>
                    <Subjects />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/all-lessons"
                element={
                  <ProtectedRoute>
                    <AllLessonsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/upload"
                element={
                  <ProtectedRoute allowedRoles={["instructor", "admin"]}>
                    <Upload />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin"
                element={
                  <ProtectedRoute allowedRoles={["admin"]}>
                    <AdminDashboard />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/add-user"
                element={
                  <ProtectedRoute allowedRoles={["admin"]}>
                    <AddUser />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/add-student"
                element={
                  <ProtectedRoute allowedRoles={["admin"]}>
                    <Navigate to="/add-user" replace />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/quizzes"
                element={
                  <ProtectedRoute>
                    <AllQuizzesPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/meetings"
                element={
                  <ProtectedRoute>
                    <AllMeetingsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/assignments"
                element={
                  <ProtectedRoute>
                    <AllAssignmentsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/quiz/:id"
                element={
                  <ProtectedRoute>
                    <QuizDetailsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/meeting/:id"
                element={
                  <ProtectedRoute>
                    <MeetingDetailsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/lesson/:id"
                element={
                  <ProtectedRoute>
                    <LessonDetailsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/assignment/:id"
                element={
                  <ProtectedRoute>
                    <AssignmentDetailsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/lesson/:id/edit"
                element={
                  <ProtectedRoute allowedRoles={["instructor", "admin"]} deniedRoles={["guest"]}>
                    <LessonEditPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/quiz/:id/edit"
                element={
                  <ProtectedRoute allowedRoles={["instructor", "admin"]} deniedRoles={["guest"]}>
                    <QuizEditPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/meeting/:id/edit"
                element={
                  <ProtectedRoute allowedRoles={["instructor", "admin"]} deniedRoles={["guest"]}>
                    <MeetingEditPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/assignment/:id/edit"
                element={
                  <ProtectedRoute allowedRoles={["instructor", "admin"]} deniedRoles={["guest"]}>
                    <AssignmentEditPage />
                  </ProtectedRoute>
                }
              />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </div>
        </main>
        <Footer />
      </div>
    </div>
  );
};

function App() {
  return (
    <Router>
      <AppContent />
    </Router>
  );
}

export default App;
