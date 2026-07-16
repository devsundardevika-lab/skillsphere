import React, { useEffect, useRef } from "react";
import { ArrowLeft, Award, Flame, Calendar, Check, X, ShieldAlert, Sparkles, BookOpen } from "lucide-react";
import { Quiz, Course } from "../types";

interface QuizResultViewProps {
  quiz: Quiz;
  course: Course;
  result: {
    score: number;
    totalQuestions: number;
    percentage: number;
    timeTakenSeconds: number;
    studentAnswers: { [questionId: string]: number };
  };
  onReturn: () => void;
}

export default function QuizResultView({
  quiz,
  course,
  result,
  onReturn,
}: QuizResultViewProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Formatting completion time
  const formatTime = (secs: number) => {
    const mins = Math.floor(secs / 60);
    const remainingSecs = secs % 60;
    return `${mins.toString().padStart(2, "0")}:${remainingSecs.toString().padStart(2, "0")} mins`;
  };

  // Determine Rank Badge
  const getRankAndBadge = (pct: number) => {
    if (pct === 100) return { rank: "Confidence Master 🏆", desc: "Perfect run! You dominated this assessment." };
    if (pct >= 80) return { rank: "Expert Scholar 🥇", desc: "Fantastic details recall and understanding!" };
    if (pct >= 60) return { rank: "Rising Star 🥈", desc: "Passed safely! Ready for the next chapters." };
    return { rank: "Apprentice 🎓", desc: "Keep practicing. Read study notes to reinforce topics." };
  };

  const rankInfo = getRankAndBadge(result.percentage);
  const xpEarned = result.score * 50; // 50 XP per correct answer

  // Confetti Canvas Particle Simulation if score is positive or 100%
  useEffect(() => {
    if (result.percentage < 50 || !canvasRef.current) return;

    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animationId: number;
    canvas.width = canvas.parentElement?.clientWidth || window.innerWidth;
    canvas.height = 300;

    const particles: any[] = [];
    const colors = ["#10b981", "#34d399", "#6ee7b7", "#3b82f6", "#60a5fa", "#f59e0b", "#fbbf24"];

    // Initialize particles
    const particleCount = result.percentage === 100 ? 100 : 50;
    for (let i = 0; i < particleCount; i++) {
      particles.push({
        x: canvas.width / 2,
        y: canvas.height + 10,
        vx: (Math.random() - 0.5) * 8,
        vy: -Math.random() * 8 - 4,
        size: Math.random() * 5 + 3,
        color: colors[Math.floor(Math.random() * colors.length)],
        alpha: 1,
        gravity: 0.15,
        decay: Math.random() * 0.015 + 0.005,
      });
    }

    const animate = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      let allDead = true;
      particles.forEach((p) => {
        if (p.alpha > 0) {
          allDead = false;
          p.x += p.vx;
          p.y += p.vy;
          p.vy += p.gravity;
          p.alpha -= p.decay;

          ctx.save();
          ctx.globalAlpha = p.alpha;
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      });

      if (!allDead) {
        animationId = requestAnimationFrame(animate);
      }
    };

    animate();

    return () => {
      cancelAnimationFrame(animationId);
    };
  }, [result]);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 py-12 px-4 flex flex-col justify-center items-center relative overflow-hidden">
      
      {/* Absolute Confetti Overlay container */}
      {result.percentage >= 50 && (
        <div className="absolute top-0 left-0 w-full h-[300px] pointer-events-none z-10">
          <canvas ref={canvasRef} className="w-full h-full" />
        </div>
      )}

      <div className="max-w-3xl w-full space-y-8 animate-fade-in relative z-20">
        
        {/* Navigation / Header */}
        <div className="flex items-center justify-between">
          <button
            onClick={onReturn}
            className="flex items-center gap-2 text-xs font-bold text-slate-400 hover:text-white transition-colors py-2 px-4 rounded-xl border border-slate-800 bg-slate-900/50 hover:bg-slate-900/95 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Return to Course info</span>
          </button>
          
          <div className="text-right">
            <span className="text-[10px] tracking-widest font-mono text-emerald-400 font-bold uppercase block">
              {course.title}
            </span>
            <span className="text-xs text-slate-400">Assessment Complete</span>
          </div>
        </div>

        {/* Course Assessments Title */}
        <div className="text-center space-y-2">
          <span className="px-3.5 py-1 text-[10px] font-bold tracking-widest font-mono text-emerald-400 bg-emerald-950/40 border border-emerald-500/20 rounded-full inline-block uppercase">
            ASSESSMENT COMPLETE
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold font-display tracking-tight text-white mt-2">
            Course Assessments
          </h1>
          <p className="text-sm text-slate-400 max-w-lg mx-auto">
            Take structured quizzes to rank up and view detailed performance review
          </p>
        </div>

        {/* Main Result Card */}
        <div className="bg-slate-900/70 border border-slate-800 backdrop-blur-md rounded-3xl p-6 sm:p-8 shadow-2xl space-y-8">
          
          {/* Confetti Banner text */}
          {result.percentage === 100 && (
            <div className="bg-emerald-500/15 border border-emerald-500/30 p-4 rounded-2xl flex items-center gap-3 text-left">
              <div className="p-2 bg-emerald-500 text-slate-950 rounded-xl">
                <Sparkles className="w-5 h-5 text-slate-950" />
              </div>
              <div>
                <h4 className="text-xs sm:text-sm font-extrabold text-white">Incredible Performance!</h4>
                <p className="text-[11px] text-emerald-400 mt-0.5">You scored a perfect 100%! Confetti burst unlocked.</p>
              </div>
            </div>
          )}

          {/* Core Score Badges column layout */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-center">
            
            {/* Circle Percentage badge */}
            <div className="flex flex-col items-center justify-center p-6 bg-slate-950/40 border border-slate-800/80 rounded-2xl md:col-span-1 space-y-3">
              <span className="text-[10px] font-bold font-mono text-slate-400 uppercase tracking-wider">Your Score</span>
              <div className="relative flex items-center justify-center w-28 h-28">
                {/* SVG Circle Background */}
                <svg className="absolute w-full h-full transform -rotate-90" viewBox="0 0 100 100">
                  <circle
                    className="text-slate-800"
                    strokeWidth="8"
                    stroke="currentColor"
                    fill="transparent"
                    r="40"
                    cx="50"
                    cy="50"
                  />
                  <circle
                    className={result.percentage >= 65 ? "text-emerald-500" : "text-rose-500"}
                    strokeWidth="8"
                    strokeDasharray={2 * Math.PI * 40}
                    strokeDashoffset={2 * Math.PI * 40 * (1 - result.percentage / 100)}
                    strokeLinecap="round"
                    stroke="currentColor"
                    fill="transparent"
                    r="40"
                    cx="50"
                    cy="50"
                  />
                </svg>
                <span className="text-2xl font-black text-white font-mono z-10 select-none">
                  {result.percentage}%
                </span>
              </div>
              <span className={`text-xs font-bold uppercase tracking-wider px-3 py-1 rounded-full ${
                result.percentage >= 65 ? "bg-emerald-500/10 text-emerald-400" : "bg-rose-500/10 text-rose-400"
              }`}>
                {result.percentage >= 65 ? "Assessment Passed" : "Keep Practicing"}
              </span>
            </div>

            {/* Performance Stats */}
            <div className="md:col-span-2 space-y-4 text-left">
              <h3 className="text-base font-bold text-white font-display">Assessment Grade Summary</h3>
              
              <div className="grid grid-cols-2 gap-3.5">
                <div className="p-4 bg-slate-950/20 border border-slate-800/60 rounded-xl">
                  <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Answers Ratio</span>
                  <div className="text-base font-extrabold flex items-baseline gap-1">
                    <span className="text-emerald-400">{result.score} correct</span>
                    <span className="text-xs text-slate-500">out of {result.totalQuestions} Questions</span>
                  </div>
                </div>

                <div className="p-4 bg-slate-950/20 border border-slate-800/60 rounded-xl">
                  <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block mb-1">XP Points</span>
                  <div className="text-base font-extrabold text-amber-400 flex items-center gap-1.5 font-mono">
                    <Flame className="w-4 h-4 fill-amber-400 text-amber-500" />
                    <span>+{xpEarned} XP Earned</span>
                  </div>
                </div>

                <div className="p-4 bg-slate-950/20 border border-slate-800/60 rounded-xl">
                  <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Completion Time</span>
                  <div className="text-xs font-bold text-slate-200 mt-1">
                    Completed in {formatTime(result.timeTakenSeconds)}
                  </div>
                </div>

                <div className="p-4 bg-slate-950/20 border border-slate-800/60 rounded-xl">
                  <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Performance Rank</span>
                  <div className="text-xs font-bold text-emerald-400 truncate mt-1">
                    {rankInfo.rank}
                  </div>
                </div>
              </div>

              <p className="text-[11.5px] text-slate-400 leading-relaxed italic bg-slate-950/35 p-3 rounded-xl border border-slate-850">
                &ldquo;{rankInfo.desc}&rdquo;
              </p>
            </div>
          </div>

          {/* Detailed Question Review List */}
          <div className="space-y-4 pt-4 border-t border-slate-800 text-left">
            <div>
              <h3 className="text-sm font-bold uppercase tracking-wider text-slate-350">Detailed Assessment Review</h3>
              <p className="text-[11px] text-slate-400 mt-0.5">Compare your responses with the optimal course hand-outs answers</p>
            </div>

            <div className="space-y-4 max-h-[380px] overflow-y-auto pr-1.5 scrollbar-thin">
              {quiz.questions.map((q, idx) => {
                const studentSelection = result.studentAnswers[q._id];
                const isCorrect = studentSelection !== undefined && Number(studentSelection) === q.answerIndex;
                return (
                  <div
                    key={q._id}
                    className={`p-4.5 rounded-2xl border transition-colors ${
                      isCorrect
                        ? "bg-emerald-950/5 border-emerald-900/30"
                        : "bg-rose-950/5 border-rose-900/20"
                    }`}
                  >
                    {/* Header Review Status indicator */}
                    <div className="flex items-center justify-between gap-3 mb-3">
                      <span className="text-[10px] font-bold font-mono text-slate-400 uppercase">Question {idx + 1}</span>
                      <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider font-mono ${
                        isCorrect
                          ? "bg-emerald-500/15 text-emerald-400 border border-emerald-500/20"
                          : "bg-rose-500/15 text-rose-450 text-rose-400 border border-rose-500/20"
                      }`}>
                        {isCorrect ? (
                          <>
                            <Check className="w-3.5 h-3.5" />
                            <span>Correct</span>
                          </>
                        ) : (
                          <>
                            <X className="w-3.5 h-3.5" />
                            <span>Wrong</span>
                          </>
                        )}
                      </span>
                    </div>

                    {/* Question text */}
                    <p className="text-xs sm:text-sm font-semibold text-slate-100 mb-3">{q.text}</p>

                    {/* Choices outline & comparison */}
                    <div className="space-y-2 pl-2">
                      {q.options.map((opt, optIdx) => {
                        const isStudentChoice = studentSelection === optIdx;
                        const isCorrectAnswer = q.answerIndex === optIdx;

                        let pillStyle = "border-slate-800/40 bg-slate-950/10 text-slate-400";
                        if (isCorrectAnswer) {
                          pillStyle = "bg-emerald-500/10 border-emerald-500 text-emerald-300 font-semibold";
                        } else if (isStudentChoice && !isCorrect) {
                          pillStyle = "bg-rose-500/10 border-rose-500 text-rose-400 font-semibold";
                        }

                        return (
                          <div
                            key={optIdx}
                            className={`p-2.5 rounded-xl border text-xs flex items-center justify-between ${pillStyle}`}
                          >
                            <span className="flex items-center gap-2">
                              <span className={`inline-block w-4.5 h-4.5 rounded text-[10px] font-bold font-mono text-center leading-4.5 uppercase ${
                                isCorrectAnswer 
                                  ? "bg-emerald-500 text-slate-950" 
                                  : isStudentChoice && !isCorrect 
                                    ? "bg-rose-500 text-white" 
                                    : "bg-slate-805 bg-slate-800 text-slate-400"
                              }`}>
                                {String.fromCharCode(97 + optIdx)}
                              </span>
                              <span>{opt}</span>
                            </span>

                            {/* Marks badges */}
                            {isCorrectAnswer && (
                              <span className="text-[9px] uppercase font-bold font-mono text-emerald-450 text-emerald-400">Correct Choice</span>
                            )}
                            {isStudentChoice && !isCorrect && (
                              <span className="text-[9px] uppercase font-bold font-mono text-rose-450 text-rose-400">Your Selection</span>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Action Back Button */}
          <div className="pt-4 border-t border-slate-800">
            <button
              onClick={onReturn}
              className="w-full py-3.5 px-6 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-xs font-bold text-slate-950 font-sans tracking-widest uppercase transition-all shadow-lg hover:shadow-emerald-500/5 duration-200 cursor-pointer"
            >
              Return To Courses
            </button>
          </div>

        </div>

      </div>
    </div>
  );
}
