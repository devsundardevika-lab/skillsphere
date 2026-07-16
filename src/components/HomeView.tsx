import React, { useState } from "react";
import { BookOpen, Award, Compass, Users, CheckCircle, Shield, ArrowRight, Sparkles, Eye, EyeOff, KeyRound, Mail, X } from "lucide-react";
import { apiRequest, setAuthToken } from "../lib/api";
import { motion } from "motion/react";

interface HomeViewProps {
  onLoginSuccess: (user: any) => void;
}

export default function HomeView({ onLoginSuccess }: HomeViewProps) {
  const [isLogin, setIsLogin] = useState(true);
  const [role, setRole] = useState<"student" | "mentor">("mentor");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showForgotModal, setShowForgotModal] = useState(false);
  const [forgotEmail, setForgotEmail] = useState("");
  const [forgotMessage, setForgotMessage] = useState<string | null>(null);
  const [forgotLoading, setForgotLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      if (isLogin) {
        const data = await apiRequest("/auth/login", {
          method: "POST",
          body: JSON.stringify({ email, password }),
        });
        setAuthToken(data.token);
        onLoginSuccess(data.user);
      } else {
        const data = await apiRequest("/auth/register", {
          method: "POST",
          body: JSON.stringify({ name, email, password, role }),
        });
        setAuthToken(data.token);
        onLoginSuccess(data.user);
      }
    } catch (err: any) {
      setError(err.message || "Authentication error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleExploreRedirect = () => {
    const authCard = document.getElementById("auth-card-section");
    if (authCard) {
      authCard.scrollIntoView({ behavior: "smooth" });
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100 flex flex-col transition-colors duration-200">
      {/* Header Navigation */}
      <header className="sticky top-0 z-50 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md border-b border-slate-100 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="bg-sky-500 text-white p-2 rounded-xl shadow-md shadow-sky-500/20">
              <Compass className="w-5 h-5" id="nav-logo" />
            </div>
            <span className="text-xl font-bold font-display tracking-tight bg-gradient-to-r from-sky-500 to-indigo-600 bg-clip-text text-transparent">
              SkillSphere
            </span>
          </div>
          <div className="flex items-center gap-4">
            <button
              onClick={handleExploreRedirect}
              className="text-sm font-medium hover:text-sky-500 transition-colors"
            >
              Explore Courses
            </button>
            <button
              onClick={handleExploreRedirect}
              className="bg-slate-900 hover:bg-slate-800 dark:bg-slate-800 dark:hover:bg-slate-700 text-white text-xs font-semibold px-4.5 py-2 rounded-xl transition-all"
            >
              Get Started
            </button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <main className="flex-1">
        <section className="relative overflow-hidden py-24 px-6 max-w-7xl mx-auto flex flex-col lg:flex-row items-center justify-between gap-12">
          {/* Decorative gradients */}
          <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-sky-500/10 rounded-full blur-3xl pointer-events-none -z-10" />
          <div className="absolute bottom-10 left-10 w-96 h-96 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none -z-10" />

          {/* Intro Text */}
          <div className="flex-1 space-y-8 max-w-2xl text-left">
            <div className="inline-flex items-center gap-2 bg-sky-50 dark:bg-sky-950/40 text-sky-600 dark:text-sky-400 px-3 py-1.5 rounded-full text-xs font-semibold">
              <Sparkles className="w-3.5 h-3.5" />
              <span>The Next Generation Learning Engine</span>
            </div>
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold font-display leading-[1.1] tracking-tight">
              Master New Skills, <br />
              <span className="bg-gradient-to-r from-sky-500 via-indigo-500 to-sky-600 bg-clip-text text-transparent">
                Collaborate Live
              </span>
            </h1>
            <p className="text-slate-600 dark:text-slate-300 text-lg sm:text-xl leading-relaxed">
              SkillSphere brings the classroom directly to your screen. Browse customized educational material, stream mentoring lectures, download structured notes, test your intellect via real-time self-assessments, and chat directly with field experts.
            </p>
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4 pt-4">
              <button
                onClick={handleExploreRedirect}
                className="bg-sky-500 hover:bg-sky-600 text-white font-semibold rounded-2xl py-3.5 px-7 shadow-lg shadow-sky-500/25 flex items-center justify-center gap-2 group transition-all"
              >
                Explore Courses Now
                <ArrowRight className="w-4.5 h-4.5 group-hover:translate-x-1 transition-transform" />
              </button>
              <button
                onClick={() => {
                  const items = document.getElementById("key-features");
                  items?.scrollIntoView({ behavior: "smooth" });
                }}
                className="bg-white hover:bg-slate-50 dark:bg-slate-900 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800 hover:border-slate-300 font-semibold rounded-2xl py-3.5 px-7 text-center transition-all"
              >
                Learn More
              </button>
            </div>

            {/* Quick Metrics */}
            <div className="grid grid-cols-3 gap-6 pt-8 border-t border-slate-200 dark:border-slate-800/80">
              <div>
                <p className="text-2xl sm:text-3xl font-extrabold font-display text-sky-500 font-mono">25k+</p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 uppercase tracking-wider font-semibold">Active Scholars</p>
              </div>
              <div>
                <p className="text-2xl sm:text-3xl font-extrabold font-display text-sky-500 font-mono">120+</p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 uppercase tracking-wider font-semibold">Interactive Courses</p>
              </div>
              <div>
                <p className="text-2xl sm:text-3xl font-extrabold font-display text-sky-500 font-mono">98%</p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 uppercase tracking-wider font-semibold">Quiz Completion</p>
              </div>
            </div>
          </div>

          {/* Authentication Panel */}
          <div id="auth-card-section" className="w-full max-w-md lg:w-[420px] shrink-0">
            <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800/80 rounded-3xl shadow-xl overflow-hidden p-6 sm:p-8">
              <div className="flex gap-2 p-1.5 bg-slate-100 dark:bg-slate-950 rounded-2xl mb-8">
                <button
                  type="button"
                  onClick={() => { setIsLogin(true); setError(null); }}
                  className={`flex-1 text-center py-2 text-sm font-semibold rounded-xl transition-all ${
                    isLogin
                      ? "bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-sm"
                      : "text-slate-500 dark:text-slate-400 hover:text-slate-800"
                  }`}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => { setIsLogin(false); setError(null); }}
                  className={`flex-1 text-center py-2 text-sm font-semibold rounded-xl transition-all ${
                    !isLogin
                      ? "bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-sm"
                      : "text-slate-500 dark:text-slate-400 hover:text-slate-800"
                  }`}
                >
                  Register Account
                </button>
              </div>

              <div className="text-center mb-6">
                <h3 className="text-xl font-bold font-display text-slate-950 dark:text-white">
                  {isLogin ? "Welcome Back to SkillSphere" : "Let's Begin Your Journey"}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  {isLogin ? "Access your learning portal and schedule" : "Join thousands of certified mentors and students"}
                </p>
              </div>

              {error && (
                <div id="auth-error" className="bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-950 text-rose-600 dark:text-rose-400 text-xs font-medium p-3.5 rounded-2xl mb-6">
                  {error}
                </div>
              )}

               <form onSubmit={handleSubmit} className="space-y-4">
                {!isLogin && (
                  <div>
                    <label className="block text-xs font-bold text-slate-450 dark:text-slate-400 uppercase tracking-wider mb-1.5">
                      Full Name
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="John Doe"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="w-full px-4 py-3 border border-slate-200 dark:border-slate-850 rounded-2xl text-sm bg-transparent focus:ring-2 focus:ring-sky-500 outline-none transition-all dark:placeholder-slate-600"
                    />
                  </div>
                )}

                <div>
                  <label className="block text-xs font-bold text-slate-450 dark:text-slate-400 uppercase tracking-wider mb-1.5">
                    Email Address
                  </label>
                  <input
                    type="email"
                    required
                    placeholder="example@skillsphere.edu"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full px-4 py-3 border border-slate-200 dark:border-slate-850 rounded-2xl text-sm bg-transparent focus:ring-2 focus:ring-sky-500 outline-none transition-all dark:placeholder-slate-600"
                  />
                </div>

                <div>
                  <div className="flex justify-between items-center mb-1.5">
                    <label className="block text-xs font-bold text-slate-450 dark:text-slate-400 uppercase tracking-wider">
                      Password
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setForgotEmail(email);
                        setShowForgotModal(true);
                      }}
                      className="text-[11px] font-bold text-sky-500 hover:text-sky-650 hover:underline transition-colors"
                    >
                      Forgot password?
                    </button>
                  </div>
                  <div className="relative">
                    <input
                      type={showPassword ? "text" : "password"}
                      required
                      placeholder="••••••••"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full pl-4 pr-10 py-3 border border-slate-200 dark:border-slate-850 rounded-2xl text-sm bg-transparent focus:ring-2 focus:ring-sky-500 outline-none transition-all dark:placeholder-slate-600 font-sans"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-350 transition-colors"
                      title={showPassword ? "Hide password" : "Show password"}
                    >
                      {showPassword ? <EyeOff className="w-4.5 h-4.5" /> : <Eye className="w-4.5 h-4.5" />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-sky-500 hover:bg-sky-600 disabled:bg-slate-400 text-white font-semibold py-3.5 px-4 rounded-2xl text-sm shadow-md shadow-sky-500/10 transition-colors mt-6 flex justify-center items-center gap-2"
                >
                  {loading ? (
                    <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  ) : isLogin ? (
                    "Authorize Session"
                  ) : (
                    "Create Account"
                  )}
                </button>
              </form>

              <div className="text-center mt-6">
                <p className="text-xs text-slate-400 font-mono">
                  Demo Mentor log (Sarah Connor): <br />
                  <span className="text-slate-500">sarah@edu.com / password123</span>
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Features Section */}
        <section id="key-features" className="bg-white dark:bg-slate-900 border-y border-slate-100 dark:border-slate-800/80 py-24 px-6">
          <div className="max-w-7xl mx-auto">
            <div className="text-center max-w-3xl mx-auto mb-16 space-y-4">
              <span className="text-sky-500 text-xs font-bold font-mono tracking-widest uppercase">Everything you need</span>
              <h2 className="text-3xl sm:text-4xl font-extrabold font-display">A Modern Desktop Crafted Classroom</h2>
              <p className="text-slate-500 dark:text-slate-400">
                Forget lagging streams and lost attachments. SkillSphere brings together materials, peer conversations, files and progress monitoring onto a single streamlined interface.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
              <div className="bg-slate-50 dark:bg-slate-950 p-6 rounded-3xl border border-slate-100 dark:border-slate-800/60 flex flex-col items-start gap-4 hover:-translate-y-1 transition-all duration-300">
                <div className="p-3 bg-sky-100 dark:bg-sky-950/45 text-sky-500 rounded-2xl">
                  <BookOpen className="w-6 h-6" />
                </div>
                <h4 className="text-lg font-bold font-display">Video Lectures</h4>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                  Mentors upload rich lectures directly to Cloudinary storage. Watch them with customized speed rates securely with static cache fallbacks.
                </p>
              </div>

              <div className="bg-slate-50 dark:bg-slate-950 p-6 rounded-3xl border border-slate-100 dark:border-slate-800/60 flex flex-col items-start gap-4 hover:-translate-y-1 transition-all duration-300">
                <div className="p-3 bg-indigo-100 dark:bg-indigo-950/45 text-indigo-500 rounded-2xl">
                  <Compass className="w-6 h-6" />
                </div>
                <h4 className="text-lg font-bold font-display">Structured Notes</h4>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                  Mentors add PDF course outlines and cheat sheets. Search through notes collections or instantly download copies for dynamic offline study.
                </p>
              </div>

              <div className="bg-slate-50 dark:bg-slate-950 p-6 rounded-3xl border border-slate-100 dark:border-slate-800/60 flex flex-col items-start gap-4 hover:-translate-y-1 transition-all duration-300">
                <div className="p-3 bg-emerald-100 dark:bg-emerald-950/45 text-emerald-500 rounded-2xl">
                  <Award className="w-6 h-6" />
                </div>
                <h4 className="text-lg font-bold font-display">Evaluation Quizzes</h4>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                  Participate in MCQ trivia self-assessments designed for any course. Calculate results in real-time and post scores automatically to global database.
                </p>
              </div>

              <div className="bg-slate-50 dark:bg-slate-950 p-6 rounded-3xl border border-slate-100 dark:border-slate-800/60 flex flex-col items-start gap-4 hover:-translate-y-1 transition-all duration-300">
                <div className="p-3 bg-rose-100 dark:bg-rose-950/45 text-rose-500 rounded-2xl">
                  <Users className="w-6 h-6" />
                </div>
                <h4 className="text-lg font-bold font-display">Real-Time Chat</h4>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                  Experience seamless real-time mentorship chat driven by Socket.io. Track active peer count and subscribe automatically to group lectures.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Information Callout */}
        <section className="py-24 px-6 max-w-3xl mx-auto text-center space-y-8">
          <div className="space-y-4">
            <span className="text-indigo-500 text-xs font-bold font-mono tracking-widest uppercase">Safe and Persistent</span>
            <h2 className="text-3xl sm:text-4xl font-extrabold font-display leading-tight">Advanced Student Performance Monitoring</h2>
            <p className="text-slate-500 dark:text-slate-400 leading-relaxed text-sm sm:text-base">
              The platform implements automatic score audits, real-time leaderboard aggregation, and JWT cookies protection. Both Students and Mentors can check high-fidelity standings and performance ratios at any time, ensuring transparency and motivation.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 max-w-2xl mx-auto text-left pt-2">
            {[
              "Instant Score Calculations",
              "Clean dashboards for courses and assignments",
              "Group chat rooms isolated per active course"
            ].map((text, i) => (
              <div key={i} className="flex items-center gap-3 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 p-3.5 rounded-2xl shadow-sm">
                <div className="text-sky-500 shrink-0">
                  <CheckCircle className="w-5 h-5 fill-sky-500/10" />
                </div>
                <span className="text-xs font-semibold text-slate-705 dark:text-slate-200">{text}</span>
              </div>
            ))}
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="bg-slate-100 dark:bg-slate-950 border-t border-slate-200 dark:border-slate-900 py-12 px-6">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-6 text-slate-550">
          <div className="flex items-center gap-2.5">
            <div className="bg-sky-500 text-white p-1.5 rounded-lg">
              <Compass className="w-4 h-4" />
            </div>
            <span className="font-bold text-slate-900 dark:text-slate-100 font-display">SkillSphere</span>
          </div>
          <p className="text-xs font-mono">
            &copy; {new Date().getFullYear()} SkillSphere Learning Inc. All Rights Reserved.
          </p>
          <div className="flex items-center gap-4 text-xs font-medium">
            <a href="#" className="hover:text-sky-500">Security Policies</a>
            <span className="text-slate-800">|</span>
            <a href="#" className="hover:text-sky-500">Terms of Education</a>
          </div>
        </div>
      </footer>

      {showForgotModal && (
        <div className="fixed inset-0 z-50 overflow-y-auto flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="relative bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-850 rounded-3xl max-w-md w-full p-6 sm:p-8 shadow-2xl animate-in fade-in zoom-in-95 duration-200">
            <button
              onClick={() => {
                setShowForgotModal(false);
                setForgotMessage(null);
              }}
              className="absolute right-4 top-4 p-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-600 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3 mb-6 animate-fade-in">
              <div className="p-2.5 bg-sky-500/10 text-sky-500 rounded-2xl">
                <KeyRound className="w-5 h-5" />
              </div>
              <div className="text-left">
                <h3 className="text-lg font-bold font-display text-slate-950 dark:text-white">Recover Password</h3>
                <p className="text-xs text-slate-400 mt-0.5">Request account credentials or a secure access link</p>
              </div>
            </div>

            {forgotMessage ? (
              <div className="space-y-4">
                <div className="bg-emerald-50 dark:bg-emerald-950/20 border border-emerald-100 dark:border-emerald-900/50 text-emerald-600 dark:text-emerald-400 text-xs font-semibold p-4 rounded-2xl leading-relaxed text-left">
                  {forgotMessage}
                </div>
                <button
                  onClick={() => {
                    setShowForgotModal(false);
                    setForgotMessage(null);
                  }}
                  className="w-full bg-slate-900 hover:bg-slate-800 dark:bg-slate-800 dark:hover:bg-slate-700 text-white font-semibold py-3 px-4 rounded-xl text-xs transition-colors"
                >
                  Return to Dashboard Access
                </button>
              </div>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  setForgotLoading(true);
                  setTimeout(() => {
                    setForgotLoading(false);
                    setForgotMessage(
                      `A secure database resetting token was dispatched to ${forgotEmail || "your inbox"}. For immediate verification in this sandbox workspace: you can access the faculty profile using the user: sarah@edu.com (password: password123).`
                    );
                  }, 800);
                }}
                className="space-y-4 text-left"
              >
                <div>
                  <label className="block text-xs font-bold text-slate-450 dark:text-slate-400 uppercase tracking-wider mb-1.5">
                    Account Email Address
                  </label>
                  <div className="relative">
                    <input
                      type="email"
                      required
                      placeholder="example@skillsphere.edu"
                      value={forgotEmail}
                      onChange={(e) => setForgotEmail(e.target.value)}
                      className="w-full pl-10 pr-4 py-3 border border-slate-200 dark:border-slate-850 rounded-2xl text-sm bg-transparent focus:ring-2 focus:ring-sky-500 outline-none transition-all dark:placeholder-slate-600"
                    />
                    <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={forgotLoading}
                  className="w-full bg-sky-500 hover:bg-sky-600 disabled:bg-slate-400 text-white font-semibold py-3 px-4 rounded-2xl text-sm shadow-md shadow-sky-500/10 transition-colors flex justify-center items-center gap-2"
                >
                  {forgotLoading ? (
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  ) : (
                    "Send Access Recovery Token"
                  )}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
