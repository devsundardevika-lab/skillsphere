import React from "react";
import { Award, Trophy, Medal, GraduationCap, Clock, AlertCircle, Sparkles, Flame } from "lucide-react";
import { ScoreboardStanding, ScoreLog } from "../types";

interface ScoreboardViewProps {
  standings: ScoreboardStanding[];
  recentScores: ScoreLog[];
}

export default function ScoreboardView({ standings, recentScores }: ScoreboardViewProps) {
  // Extract top 3 for podium rendering
  const goldUser = standings.find((s) => s.rank === 1);
  const silverUser = standings.find((s) => s.rank === 2);
  const bronzeUser = standings.find((s) => s.rank === 3);

  // Remaining list
  const runnersList = standings.filter((s) => s.rank > 3);

  return (
    <div className="space-y-8 max-w-7xl mx-auto">
      {/* Intro Heading Banner */}
      <div>
        <h2 className="text-2xl font-extrabold font-display text-slate-905 text-slate-900 dark:text-white">Academic Honor Scores</h2>
        <p className="text-xs text-slate-400 mt-1">Real-time aggregate course standings and rankings</p>
      </div>

      {/* Podium Visualization */}
      {standings.length > 0 && (
        <section className="grid grid-cols-1 md:grid-cols-3 gap-6 items-end pt-12 max-w-4xl mx-auto">
          {/* Silver - 2nd place (Left on desktop) */}
          {silverUser ? (
            <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-3xl p-6.5 shadow-sm space-y-4 text-center order-2 md:order-1 relative overflow-hidden group hover:scale-[1.02] transition-transform">
              <div className="absolute top-0 left-0 right-0 h-1.5 bg-slate-300" />
              <div className="mx-auto w-12 h-12 rounded-full bg-slate-100 dark:bg-slate-800 border-2 border-slate-350 border-slate-300 flex items-center justify-center text-slate-600 dark:text-slate-300 relative">
                <Medal className="w-6 h-6" />
                <span className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-slate-300 border border-white text-[10px] font-mono font-black flex items-center justify-center text-slate-800">
                  2
                </span>
              </div>
              <div>
                <h4 className="text-sm font-extrabold text-slate-900 dark:text-white truncate">{silverUser.studentName}</h4>
                <p className="text-[10px] font-mono text-slate-400 mt-0.5">Runner Up</p>
              </div>
              <div className="border-t border-slate-100 dark:border-slate-800/80 pt-4 font-mono text-xs text-slate-600 dark:text-slate-455 dark:text-slate-400 space-y-1">
                <span className="block font-black text-slate-900 dark:text-slate-100 text-sm">+{silverUser.totalPoints} pts</span>
                <span className="block">{silverUser.quizzesTaken} Quiz takes / {silverUser.avgAccuracy}% Accuracy</span>
              </div>
            </div>
          ) : (
            <div className="order-2 md:order-1 hidden md:block" />
          )}

          {/* Gold - 1st place (Center, taller) */}
          {goldUser && (
            <div className="bg-gradient-to-b from-amber-500/10 via-white to-white dark:from-amber-600/10 dark:via-slate-900 dark:to-slate-900 border border-amber-500/35 rounded-3xl p-8 shadow-md space-y-5 text-center order-1 md:order-2 relative overflow-hidden group hover:scale-[1.03] transition-all">
              <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-amber-450 via-amber-500 to-amber-605 bg-amber-500" />
              <div className="mx-auto w-16 h-16 rounded-full bg-amber-100/50 dark:bg-amber-950/40 border-2 border-amber-500 flex items-center justify-center text-amber-500 relative">
                <Trophy className="w-8 h-8 animate-bounce mt-1" />
                <span className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-amber-500 border border-white text-[11px] font-mono font-black flex items-center justify-center text-white">
                  1
                </span>
              </div>
              <div>
                <div className="inline-flex items-center gap-1.5 bg-amber-400/10 text-amber-600 dark:text-amber-505 px-3 py-1 rounded-full text-[9px] font-bold font-mono tracking-wider uppercase mb-1.5">
                  <Flame className="w-3 h-3 text-amber-550 fill-amber-550" />
                  Valedictorian
                </div>
                <h4 className="text-base font-extrabold text-slate-905 text-slate-900 dark:text-white truncate">{goldUser.studentName}</h4>
                <p className="text-[10px] font-mono text-slate-400">Class Champion</p>
              </div>
              <div className="border-t border-indigo-500/10 pt-4 font-mono text-xs text-slate-600 dark:text-slate-400 space-y-1">
                <span className="block font-black text-amber-600 dark:text-amber-500 text-base">+{goldUser.totalPoints} pts</span>
                <span className="block">{goldUser.quizzesTaken} Quiz takes / {goldUser.avgAccuracy}% Accuracy</span>
              </div>
            </div>
          )}

          {/* Bronze - 3rd place (Right on desktop) */}
          {bronzeUser ? (
            <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-3xl p-6.5 shadow-sm space-y-4 text-center order-3 relative overflow-hidden group hover:scale-[1.02] transition-transform">
              <div className="absolute top-0 left-0 right-0 h-1.5 bg-amber-700/60" />
              <div className="mx-auto w-12 h-12 rounded-full bg-slate-100 dark:bg-slate-850 border-2 border-amber-700/35 flex items-center justify-center text-amber-700 relative">
                <Medal className="w-6 h-6" />
                <span className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-amber-700 border border-white text-[10px] font-mono font-black flex items-center justify-center text-white">
                  3
                </span>
              </div>
              <div>
                <h4 className="text-sm font-extrabold text-slate-900 dark:text-white truncate">{bronzeUser.studentName}</h4>
                <p className="text-[10px] font-mono text-slate-400 mt-0.5">Third Winner</p>
              </div>
              <div className="border-t border-slate-100 dark:border-slate-800/85 pt-4 font-mono text-xs text-slate-600 dark:text-slate-400 space-y-1">
                <span className="block font-black text-slate-900 dark:text-slate-100 text-sm">+{bronzeUser.totalPoints} pts</span>
                <span className="block">{bronzeUser.quizzesTaken} Quiz takes / {bronzeUser.avgAccuracy}% Accuracy</span>
              </div>
            </div>
          ) : (
            <div className="order-3 hidden md:block" />
          )}
        </section>
      )}

      {/* Splits: Complete Roster vs Recent Logs */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left: Complete standing chart (2/3 width) */}
        <div className="lg:col-span-2 space-y-4 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-805 dark:border-slate-800/80 p-6 rounded-3xl shadow-sm text-left">
          <span className="text-xs font-mono font-bold tracking-wider text-slate-400 uppercase">Complete Class Stands Roster</span>

          <div className="overflow-x-auto w-full pt-4">
            <table className="w-full text-xs font-sans text-slate-650 text-slate-600 dark:text-slate-350 divide-y divide-slate-100 dark:divide-slate-800/85">
              <thead>
                <tr className="text-[10.5px] uppercase font-mono text-slate-400 text-left">
                  <th className="pb-3 pl-2.5">Rank</th>
                  <th className="pb-3">Student Name</th>
                  <th className="pb-3 text-center">Quizzes Took</th>
                  <th className="pb-3 text-center">Average Accuracy</th>
                  <th className="pb-3 text-right pr-2.5">Cumulative points</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50 dark:divide-slate-850">
                {standings.map((player) => (
                  <tr key={player.studentId} className="hover:bg-slate-50/50 dark:hover:bg-slate-850/40 transition-colors">
                    <td className="py-3.5 pl-2.5 font-bold font-mono">
                      {player.rank === 1 ? "🥇 1" :
                       player.rank === 2 ? "🥈 2" :
                       player.rank === 3 ? "🥉 3" : `#${player.rank}`}
                    </td>
                    <td className="py-3.5 font-bold text-slate-900 dark:text-white">
                      {player.studentName}
                    </td>
                    <td className="py-3.5 text-center font-semibold font-mono text-slate-700 dark:text-slate-300">
                      {player.quizzesTaken}
                    </td>
                    <td className="py-3.5 text-center font-bold">
                      <div className="inline-flex items-center gap-1.5">
                        <span className="font-mono text-sky-505 text-sky-500">{player.avgAccuracy}%</span>
                        <div className="w-12 h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden hidden md:block">
                          <div
                            className="h-full bg-sky-500"
                            style={{ width: `${player.avgAccuracy}%` }}
                          />
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 text-right pr-2.5 font-mono font-black text-indigo-505 text-indigo-600 dark:text-sky-400">
                      +{player.totalPoints} pts
                    </td>
                  </tr>
                ))}

                {standings.length === 0 && (
                  <tr>
                    <td colSpan={5} className="py-12 text-center text-slate-400">
                      Currently empty. Participate in lesson quizzes to register rankings scores.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right: Recent Score entries (1/3 width) */}
        <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800/80 p-6 rounded-3xl shadow-sm text-left space-y-4">
          <span className="text-xs font-mono font-bold tracking-wider text-slate-400 uppercase">Recent Quiz submissions</span>

          <div className="space-y-4 max-h-[380px] overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800 scrollbar-none pt-2">
            {recentScores.map((log) => (
              <div key={log._id} className="pt-3 first:pt-0 flex flex-col gap-1 pr-1.5">
                <div className="flex items-center justify-between gap-1.5">
                  <span className="text-xs font-bold text-slate-900 dark:text-white truncate">{log.studentName}</span>
                  <span className="text-[10px] font-bold font-mono text-emerald-500 bg-emerald-500/10 px-2 py-0.5 rounded">
                    +{log.score} corr.
                  </span>
                </div>
                <div className="flex items-center justify-between text-[10px] text-slate-400">
                  <span className="truncate max-w-[130px] font-medium font-sans">Module: Quiz Assessment</span>
                  <span className="font-mono">{new Date(log.completedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span>
                </div>
              </div>
            ))}

            {recentScores.length === 0 && (
              <div className="py-12 text-center text-xs text-slate-400">
                No active mock test uploads submitted.
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
