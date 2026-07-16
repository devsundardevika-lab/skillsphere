import React, { useState, useEffect } from "react";
import { io } from "socket.io-client";
import HomeView from "./components/HomeView";
import Navigation from "./components/Navigation";
import DashboardView from "./components/DashboardView";
import CoursesView from "./components/CoursesView";
import CourseDetailView from "./components/CourseDetailView";
import ScoreboardView from "./components/ScoreboardView";
import InstructorHubView from "./components/InstructorHubView";
import ChatView from "./components/ChatView";
import QuizAssessmentView from "./components/QuizAssessmentView";
import QuizResultView from "./components/QuizResultView";
import { User, Course, ScoreboardStanding, ScoreLog, AppNotification } from "./types";
import { apiRequest, clearAuthToken, getAuthToken } from "./lib/api";

export default function App() {
  // Authentication & Theme States
  const [user, setUser] = useState<User | null>(null);
  const [theme, setTheme] = useState<"light" | "dark">("dark");
  const [appLoading, setAppLoading] = useState(true);

  // Active workspace routing States
  const [activeTab, setActiveTab] = useState<string>("dashboard");
  const [activeCourse, setActiveCourse] = useState<Course | null>(null);

  // Active quiz assessment and results
  const [activeAssessmentQuiz, setActiveAssessmentQuiz] = useState<any | null>(null);
  const [activeAssessmentCourse, setActiveAssessmentCourse] = useState<Course | null>(null);
  const [activeQuizResult, setActiveQuizResult] = useState<any | null>(null);

  // Dynamic Data Lists
  const [courses, setCourses] = useState<Course[]>([]);
  const [scoreboard, setScoreboard] = useState<ScoreboardStanding[]>([]);
  const [recentScores, setRecentScores] = useState<ScoreLog[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);

  // Authenticate user via saved JWT tokens
  const checkStoredAuthProfile = async () => {
    const token = getAuthToken();
    if (!token) {
      setAppLoading(false);
      return;
    }

    try {
      const parsedUser = await apiRequest("/auth/profile");
      setUser(parsedUser);
    } catch (e) {
      console.warn("Stored secure token invalid or expired.");
      clearAuthToken();
      setUser(null);
    } finally {
      setAppLoading(false);
    }
  };

  // Pull site course listings and grades standings
  const fetchModuleListsData = async () => {
    if (!user) return;
    try {
      // Courses
      const retrievedCourses = await apiRequest("/courses");
      setCourses(retrievedCourses || []);

      // Score standings
      const results = await apiRequest("/scoreboard");
      if (results) {
        setScoreboard(results.standings || []);
        setRecentScores(results.recentScores || []);
      }
    } catch (err) {
      console.error("Failed to sync catalog listings details:", err);
    }
  };

  // Setup global websocket subscription for instant real-time synchronized event state changes
  useEffect(() => {
    if (!user) return;

    console.log("Initializing global peer-to-peer workspace connection...");
    const globalSocket = io();

    globalSocket.on("connect", () => {
      console.log("Global Socket.IO connection established.");
      // Initial presence sign-in to default channel
      globalSocket.emit("user:join", {
        userId: user.id,
        name: user.name,
        role: user.role,
        room: activeCourse ? activeCourse._id : "general"
      });
    });

    globalSocket.on("courses:updated", () => {
      console.log("Real-time Alert: Learning material or course curriculum has updated. Re-fetching lists...");
      fetchModuleListsData();
    });

    globalSocket.on("scoreboard:updated", () => {
      console.log("Real-time Alert: Scores leaderboard catalog registered a change. Refreshing standings...");
      fetchModuleListsData();
    });

    globalSocket.on("notification:new", (notif: AppNotification) => {
      console.log("Real-time Alert: Received workspace broadcast notification.", notif);
      handleIncomingNotification(notif);
    });

    globalSocket.on("disconnect", () => {
      console.log("Global Socket.IO pipeline closed.");
    });

    return () => {
      globalSocket.disconnect();
    };
  }, [user]);

  // Sync active classroom presence channels dynamically when user clicks between modules
  useEffect(() => {
    // If we have a temporary chat/other socket it will handle its own, 
    // but the global socket handles updates and active room state.
  }, [activeCourse]);

  useEffect(() => {
    checkStoredAuthProfile();
  }, []);

  // Sync data as soon as user registers / updates
  useEffect(() => {
    if (user) {
      fetchModuleListsData();
    }
  }, [user]);

  // Synchronize CSS class modifiers on document wrapper
  useEffect(() => {
    const root = document.documentElement;
    if (theme === "dark") {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
  }, [theme]);

  const handleLoginSuccess = (authenticatedUser: User) => {
    setUser(authenticatedUser);
    setActiveTab("dashboard");
    setActiveCourse(null);
  };

  const handleLogout = () => {
    clearAuthToken();
    setUser(null);
    setActiveCourse(null);
  };

  // Push new real-time alerts onto navbar bell logs
  const handleIncomingNotification = (notif: AppNotification) => {
    setNotifications((prev) => [notif, ...prev]);
  };

  const handleClearNotifications = () => {
    setNotifications([]);
  };

  if (appLoading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-slate-950 text-sky-500">
        <div className="w-12 h-12 border-4 border-sky-505 border-sky-500 border-t-transparent rounded-full animate-spin mb-4" />
        <h3 className="text-sm font-bold font-mono tracking-wider">SECURE SHIELD LOADING...</h3>
        <p className="text-xs text-slate-500 mt-2 font-mono">Verifying credentials & loading local store</p>
      </div>
    );
  }

  // Render Home/Auth views if unauthenticated
  if (!user) {
    return <HomeView onLoginSuccess={handleLoginSuccess} />;
  }

  // Intercept for dedicated Quiz Assessment and Results full-screen templates
  if (activeAssessmentQuiz && activeAssessmentCourse && activeQuizResult) {
    return (
      <QuizResultView
        quiz={activeAssessmentQuiz}
        course={activeAssessmentCourse}
        result={activeQuizResult}
        onReturn={() => {
          setActiveQuizResult(null);
          setActiveAssessmentQuiz(null);
          setActiveAssessmentCourse(null);
          fetchModuleListsData();
        }}
      />
    );
  }

  if (activeAssessmentQuiz && activeAssessmentCourse) {
    return (
      <QuizAssessmentView
        quiz={activeAssessmentQuiz}
        course={activeAssessmentCourse}
        onCancel={() => {
          setActiveAssessmentQuiz(null);
          setActiveAssessmentCourse(null);
        }}
        onSubmitSuccess={(resultData) => {
          setActiveQuizResult(resultData);
          fetchModuleListsData();
        }}
      />
    );
  }

  // Assemble current view active workspace tab
  const renderTabContent = () => {
    // If a course detail card is selected, isolate DetailView
    if (activeCourse) {
      return (
        <CourseDetailView
          user={user}
          course={activeCourse}
          onBack={() => {
            setActiveCourse(null);
            fetchModuleListsData(); // Sync any new score registrations
          }}
          onStartAssessment={(quiz, course) => {
            setActiveAssessmentQuiz(quiz);
            setActiveAssessmentCourse(course);
            setActiveQuizResult(null);
          }}
        />
      );
    }

    switch (activeTab) {
      case "dashboard":
        return (
          <DashboardView
            user={user}
            courses={courses}
            scoreboard={scoreboard}
            onNavigate={(tab) => {
              setActiveTab(tab);
              setActiveCourse(null);
            }}
            onSelectCourse={(course) => setActiveCourse(course)}
          />
        );
      case "courses":
        return (
          <CoursesView
            user={user}
            courses={courses}
            onSelectCourse={(course) => setActiveCourse(course)}
            onRefreshCourses={fetchModuleListsData}
          />
        );
      case "scoreboard":
        return (
          <ScoreboardView
            standings={scoreboard}
            recentScores={recentScores}
          />
        );
      case "chat":
        return (
          <ChatView
            user={user}
            courses={courses}
            onNewNotification={handleIncomingNotification}
            onRefreshCourses={fetchModuleListsData}
          />
        );
      case "mentor":
        return (
          <InstructorHubView
            user={user}
            courses={courses}
            onSelectCourse={(course) => setActiveCourse(course)}
            onNavigate={(tab) => {
              setActiveTab(tab);
              setActiveCourse(null);
            }}
            onRefreshCourses={fetchModuleListsData}
          />
        );
      default:
        return (
          <div className="py-24 text-center text-slate-450 text-slate-400">
            Work in progress workspace tab element panel path.
          </div>
        );
    }
  };

  return (
    <Navigation
      user={user}
      activeTab={activeTab}
      setActiveTab={(tab) => {
        setActiveTab(tab);
        setActiveCourse(null); // Clear selected course DetailView context when changing top tabs
      }}
      onLogout={handleLogout}
      theme={theme}
      setTheme={setTheme}
      notifications={notifications}
      clearNotifications={handleClearNotifications}
      onUserUpdate={(updatedUser) => setUser(updatedUser)}
    >
      {renderTabContent()}
    </Navigation>
  );
}
