import React from "react";
import { BookOpen, GraduationCap, Trophy, HelpCircle, ArrowRight, MessageSquare, Plus, Clock } from "lucide-react";
import { User, Course, ScoreboardStanding } from "../types";

interface DashboardViewProps {
  user: User;
  courses: Course[];
  scoreboard: ScoreboardStanding[];
  onNavigate: (tab: string) => void;
  onSelectCourse: (course: Course) => void;
}

export default function DashboardView({
  user,
  courses,
  scoreboard,
  onNavigate,
  onSelectCourse,
}: DashboardViewProps) {
  // Derive some helpful stats
  const totalCourses = courses.length;
  const userQuizzesCount = scoreboard.find(s => s.studentId === user.id)?.quizzesTaken || 0;
  const userPoints = scoreboard.find(s => s.studentId === user.id)?.totalPoints || 0;
  const userAccuracy = scoreboard.find(s => s.studentId === user.id)?.avgAccuracy || 0;

  // Find top ranked user
  const valedictorian = scoreboard.length > 0 ? scoreboard[0] : null;

  return (
    <div className="space-y-8 max-w-7xl mx-auto">
      {/* Onboarding Welcome Banner */}
      <section className="bg-gradient-to-r from-sky-500 via-sky-600 to-indigo-600 rounded-3xl p-6 sm:p-10 text-white relative overflow-hidden shadow-xl shadow-sky-550/10">
        <div className="absolute -top-12 -right-12 w-64 h-64 bg-white/10 rounded-full blur-2xl pointer-events-none" />
        <div className="absolute -bottom-24 -left-20 w-80 h-80 bg-sky-400/20 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 max-w-2xl space-y-4">
          <span className="bg-white/15 px-3.5 py-1.5 rounded-full text-[10.5px] font-bold tracking-widest uppercase font-mono">
            STUDENT & INSTRUCTOR WORKSPACE
          </span>
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold font-display leading-tight">
            Welcome to SkillSphere, <br />{user.name}!
          </h2>
          <p className="text-sm sm:text-base text-sky-100 leading-relaxed font-sans max-w-xl">
            You hold complete Student & Instructor privileges! Access modern curriculum modules, challenge interactive assignments, watch video lessons, publish your own custom courses, upload notes, and coordinate peer classrooms seamlessly.
          </p>

          <div className="flex flex-wrap gap-3 pt-2">
            <button
              onClick={() => onNavigate("courses")}
              className="bg-white hover:bg-slate-50 text-sky-650 text-sky-600 font-bold px-5 py-2.5 rounded-xl text-xs transition-all flex items-center gap-1.5"
            >
              Go to Classroom
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              onClick={() => onNavigate("chat")}
              className="bg-sky-400/20 hover:bg-sky-400/30 border border-white/10 text-white font-bold px-5 py-2.5 rounded-xl text-xs transition-all flex items-center gap-1.5"
            >
              <MessageSquare className="w-4 h-4" />
              Chat Support
            </button>
          </div>
        </div>
      </section>

      {/* Numerical Stats Grid */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800/80 rounded-3xl p-6 shadow-sm flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-xs text-slate-400 font-bold tracking-wider uppercase font-mono">Available courses</span>
            <p className="text-3xl font-extrabold font-display font-mono">{totalCourses}</p>
          </div>
          <div className="p-3 bg-sky-500/10 text-sky-500 rounded-2xl">
            <BookOpen className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800/80 rounded-3xl p-6 shadow-sm flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-xs text-slate-400 font-bold tracking-wider uppercase font-mono">Quizzes Taken</span>
            <p className="text-3xl font-extrabold font-display font-mono">{userQuizzesCount}</p>
          </div>
          <div className="p-3 bg-indigo-500/10 text-indigo-500 rounded-2xl">
            <GraduationCap className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800/80 rounded-3xl p-6 shadow-sm flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-xs text-slate-400 font-bold tracking-wider uppercase font-mono">Total accuracy</span>
            <p className="text-3xl font-extrabold font-display font-mono">{userAccuracy}%</p>
          </div>
          <div className="p-3 bg-emerald-505 bg-emerald-500/10 text-emerald-500 rounded-2xl">
            <Clock className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800/80 rounded-3xl p-6 shadow-sm flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-xs text-slate-400 font-bold tracking-wider uppercase font-mono">My Score Points</span>
            <p className="text-3xl font-extrabold font-display font-mono">{userPoints}</p>
          </div>
          <div className="p-3 bg-amber-500/10 text-amber-500 rounded-2xl">
            <Trophy className="w-6 h-6" />
          </div>
        </div>
      </section>

      {/* Main Splits: Courses browser vs Leaderboard card */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left column: Quick program items (2/3 width) */}
        <div className="lg:col-span-2 space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-xl font-bold font-display text-slate-950 dark:text-white">Active Classroom Courses</h3>
              <p className="text-xs text-slate-400 mt-1">Jump straight back into your ongoing curriculum</p>
            </div>
            <button
              onClick={() => onNavigate("courses")}
              className="text-xs font-bold text-sky-500 hover:underline flex items-center gap-1.5"
            >
              Browse All ({totalCourses})
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            {courses.slice(0, 4).map((course) => (
              <div
                key={course._id}
                onClick={() => onSelectCourse(course)}
                className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800/60 rounded-3xl p-6 shadow-sm hover:shadow-md hover:-translate-y-1 cursor-pointer transition-all flex flex-col justify-between group"
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-2.5">
                    <span className="bg-sky-50 dark:bg-sky-950/45 text-sky-500 px-3 py-1 rounded-full text-[10px] font-bold font-mono uppercase tracking-wider">
                      {course.category}
                    </span>
                    <span className="text-[10px] text-slate-400 font-mono">
                      {new Date(course.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                  <h4 className="text-base font-bold text-slate-900 dark:text-white group-hover:text-sky-500 dark:group-hover:text-sky-400 transition-colors">
                    {course.title}
                  </h4>
                  <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 leading-relaxed">
                    {course.description}
                  </p>
                </div>

                <div className="mt-6 pt-4 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-xs font-semibold">
                  <div className="flex items-center gap-1.5">
                    <div className="w-6 h-6 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-[10px] font-bold uppercase shrink-0">
                      {course.mentorName.charAt(0)}
                    </div>
                    <span className="text-[10.5px] text-slate-600 dark:text-slate-300 truncate max-w-[130px]">{course.mentorName}</span>
                  </div>
                  <span className="text-sky-500 group-hover:translate-x-1 transition-transform inline-flex items-center gap-1 text-[11px]">
                    Open Lect.
                    <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right column: Scholar Board Mini Card (1/3 width) */}
        <div className="space-y-6">
          <div>
            <h3 className="text-xl font-bold font-display text-slate-950 dark:text-white">Leaderboard Standings</h3>
            <p className="text-xs text-slate-400 mt-1">Strive to secure the peak scholar rank</p>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800/80 rounded-3xl p-6 shadow-sm space-y-6">
            {valedictorian && (
              <div className="bg-gradient-to-r from-amber-500/10 to-orange-500/10 border border-amber-500/20 p-4.5 rounded-2xl flex items-center gap-4">
                <div className="bg-amber-500 text-white p-2.5 rounded-xl shadow-lg shadow-amber-500/20 shrink-0">
                  <Trophy className="w-6 h-6" />
                </div>
                <div>
                  <span className="text-[9.5px] font-mono font-bold text-amber-600 uppercase tracking-widest pl-0.5">Valedictorian Scholar</span>
                  <h4 className="text-sm font-extrabold font-display text-slate-900 dark:text-white mt-0.5">{valedictorian.studentName}</h4>
                  <p className="text-xs text-amber-600 dark:text-amber-500 font-semibold font-mono mt-0.5">{valedictorian.totalPoints} pts / {valedictorian.avgAccuracy}% Accuracy</p>
                </div>
              </div>
            )}

            <div className="space-y-3.5">
              <span className="text-[10px] font-bold font-mono tracking-wider text-slate-400 uppercase">Top 5 Performers</span>
              <div className="divide-y divide-slate-100 dark:divide-slate-800/85">
                {scoreboard.slice(0, 5).map((player, index) => (
                  <div key={player.studentId} className="flex items-center justify-between py-2.5 pl-1 pr-1">
                    <div className="flex items-center gap-3 min-w-0">
                      <span className={`w-5 h-5 font-mono text-center text-xs font-black rounded-md flex items-center justify-center ${
                        index === 0 ? "bg-amber-500/20 text-amber-600" :
                        index === 1 ? "bg-slate-500/20 text-slate-600" :
                        index === 2 ? "bg-amber-700/20 text-amber-800" : "text-slate-400"
                      }`}>
                        {index + 1}
                      </span>
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-slate-900 dark:text-white truncate">{player.studentName}</p>
                        <span className="text-[9.5px] text-slate-400 font-semibold uppercase">{player.quizzesTaken} quizzes taken</span>
                      </div>
                    </div>
                    <span className="text-xs font-bold font-mono text-indigo-500 shrink-0">+{player.totalPoints} pts</span>
                  </div>
                ))}

                {scoreboard.length === 0 && (
                  <div className="text-center py-6 text-xs text-slate-450 dark:text-slate-500">
                    No score evaluations submitted yet.
                  </div>
                )}
              </div>
            </div>

            <button
              onClick={() => onNavigate("scoreboard")}
              className="w-full bg-slate-50 hover:bg-slate-100 dark:bg-slate-950 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800 text-xs font-bold py-3 px-4 rounded-xl transition-all block text-center"
            >
              Inspect Global Scoreboard
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
