import React, { useState, useEffect } from "react";
import { Clock, ArrowLeft, ArrowRight, CheckCircle, AlertTriangle, HelpCircle } from "lucide-react";
import { Quiz, Course } from "../types";
import { apiRequest } from "../lib/api";

interface QuizAssessmentViewProps {
  quiz: Quiz;
  course: Course;
  onCancel: () => void;
  onSubmitSuccess: (result: {
    score: number;
    totalQuestions: number;
    percentage: number;
    timeTakenSeconds: number;
    studentAnswers: { [questionId: string]: number };
  }) => void;
}

export default function QuizAssessmentView({
  quiz,
  course,
  onCancel,
  onSubmitSuccess,
}: QuizAssessmentViewProps) {
  const [currentQuestionIdx, setCurrentQuestionIdx] = useState(0);
  const [answers, setAnswers] = useState<{ [questionId: string]: number }>({});
  const [secondsRemaining, setSecondsRemaining] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [initialTime, setInitialTime] = useState(0);

  // States for custom iframe-safe modal dialog confirmations
  const [showQuitConfirm, setShowQuitConfirm] = useState(false);
  const [showSubmitConfirm, setShowSubmitConfirm] = useState(false);

  const totalQuestions = quiz.questions.length;

  // Initialize timer: 90 seconds per question
  useEffect(() => {
    const timeAllocated = totalQuestions * 90;
    setSecondsRemaining(timeAllocated);
    setInitialTime(timeAllocated);
  }, [totalQuestions]);

  // Countdown timer effect
  useEffect(() => {
    if (secondsRemaining <= 0 && initialTime > 0) {
      // Auto-submit when timer hits zero
      handleAutoSubmit();
      return;
    }

    const interval = setInterval(() => {
      setSecondsRemaining((prev) => Math.max(prev - 1, 0));
    }, 1000);

    return () => clearInterval(interval);
  }, [secondsRemaining, initialTime]);

  const handleSelectOption = (questionId: string, optionIdx: number) => {
    setAnswers((prev) => ({
      ...prev,
      [questionId]: optionIdx,
    }));
  };

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
  };

  const handleAutoSubmit = async () => {
    if (isSubmitting) return;
    setIsSubmitting(true);
    const elapsed = initialTime - Math.max(secondsRemaining, 0);

    try {
      const response = await apiRequest("/quizzes/submit", {
        method: "POST",
        body: JSON.stringify({
          quizId: quiz._id,
          answers: answers,
        }),
      });

      onSubmitSuccess({
        score: response.score,
        totalQuestions: response.totalQuestions,
        percentage: response.percentage,
        timeTakenSeconds: elapsed > 0 ? elapsed : 1,
        studentAnswers: answers,
      });
    } catch (err: any) {
      console.error("Auto submit failed:", err);
      // Fallback submission if API fails
      // Count client-side as safety fallback
      let correct = 0;
      quiz.questions.forEach((q) => {
        if (answers[q._id] !== undefined && Number(answers[q._id]) === q.answerIndex) {
          correct++;
        }
      });
      onSubmitSuccess({
        score: correct,
        totalQuestions: totalQuestions,
        percentage: totalQuestions > 0 ? Math.round((correct / totalQuestions) * 100) : 0,
        timeTakenSeconds: elapsed,
        studentAnswers: answers,
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleManualSubmit = () => {
    setShowSubmitConfirm(true);
  };

  const executeManualSubmit = async () => {
    if (isSubmitting) return;
    setIsSubmitting(true);
    const elapsed = initialTime - Math.max(secondsRemaining, 0);

    try {
      const response = await apiRequest("/quizzes/submit", {
        method: "POST",
        body: JSON.stringify({
          quizId: quiz._id,
          answers: answers,
        }),
      });

      setShowSubmitConfirm(false);
      onSubmitSuccess({
        score: response.score,
        totalQuestions: response.totalQuestions,
        percentage: response.percentage,
        timeTakenSeconds: elapsed,
        studentAnswers: answers,
      });
    } catch (err: any) {
      console.error("Manual submit failed:", err);
      // Fallback calculation in case of server hitch
      let correct = 0;
      quiz.questions.forEach((q) => {
        if (answers[q._id] !== undefined && Number(answers[q._id]) === q.answerIndex) {
          correct++;
        }
      });
      setShowSubmitConfirm(false);
      onSubmitSuccess({
        score: correct,
        totalQuestions: totalQuestions,
        percentage: totalQuestions > 0 ? Math.round((correct / totalQuestions) * 100) : 0,
        timeTakenSeconds: elapsed,
        studentAnswers: answers,
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const currentQuestion = quiz.questions[currentQuestionIdx];
  const progressPercent = Math.round(((currentQuestionIdx + 1) / totalQuestions) * 100);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 py-12 px-4 flex flex-col justify-center items-center">
      <div className="max-w-3xl w-full space-y-8 animate-fade-in">
        
        {/* Navigation / Header */}
        <div className="flex items-center justify-between">
          <button
            onClick={() => {
              setShowQuitConfirm(true);
            }}
            disabled={isSubmitting}
            className="flex items-center gap-2 text-xs font-bold text-slate-400 hover:text-white transition-colors py-2 px-4 rounded-xl border border-slate-800 bg-slate-900/50 hover:bg-slate-900/95 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Quit Assessment</span>
          </button>
          
          <div className="text-right">
            <span className="text-[10px] tracking-widest font-mono text-emerald-400 font-bold uppercase block">
              {course.title}
            </span>
            <span className="text-xs text-slate-400">Section Quiz</span>
          </div>
        </div>

        {/* Quiz Title & Header */}
        <div className="text-center space-y-2">
          <span className="px-3.5 py-1 text-[10px] font-bold tracking-widest font-mono text-emerald-400 bg-emerald-950/40 border border-emerald-500/20 rounded-full inline-block">
            ACTIVE ASSESSMENT
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold font-display tracking-tight text-white mt-2">
            Course Assessment
          </h1>
          <p className="text-sm text-slate-400 max-w-lg mx-auto">
            Test your learning and improve your rank on the global scoreboard.
          </p>
        </div>

        {/* Assessment Card */}
        <div className="bg-slate-900/70 border border-slate-800 backdrop-blur-md rounded-3xl p-6 sm:p-8 shadow-2xl relative space-y-6">
          
          {/* Progress & Timer Bar */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 pb-4 border-b border-slate-800/80">
            <div className="space-y-1 text-left">
              <span className="text-xs text-slate-400 font-medium">Question Progress</span>
              <div className="text-sm font-bold font-mono">
                Question <span className="text-emerald-400">{currentQuestionIdx + 1}</span> of {totalQuestions}
              </div>
            </div>

            {/* Live Countdown Timer */}
            <div className={`flex items-center gap-2.5 px-4.5 py-2.5 rounded-2xl border transition-all ${
              secondsRemaining < 30 
                ? "bg-rose-500/10 border-rose-500 text-rose-400 shadow-lg shadow-rose-500/5 pulse-timer" 
                : "bg-slate-950/60 border-slate-800 text-emerald-400"
            }`}>
              <Clock className="w-4.5 h-4.5 animate-pulse" />
              <div className="text-xs font-bold font-mono tracking-wide leading-none">
                <span className="block text-[8px] text-slate-500 uppercase tracking-widest font-mono mb-0.5">TIME REMAINING</span>
                {formatTime(secondsRemaining)}
              </div>
            </div>
          </div>

          {/* Progress Bar Graphic */}
          <div className="w-full bg-slate-950/80 h-2 rounded-full overflow-hidden border border-slate-900">
            <div
              className="bg-emerald-500 h-full rounded-full transition-all duration-300"
              style={{ width: `${progressPercent}%` }}
            />
          </div>

          {/* Question Text Card */}
          <div className="bg-slate-950/40 border border-slate-800/80 rounded-2xl p-5 sm:p-6 text-left space-y-4">
            <h3 className="text-sm sm:text-base font-bold text-white flex items-start gap-3 leading-relaxed">
              <span className="p-1 px-2.5 bg-emerald-500/10 text-emerald-400 rounded-lg text-xs font-mono shrink-0">
                Q{currentQuestionIdx + 1}
              </span>
              <span>{currentQuestion?.text}</span>
            </h3>
          </div>

          {/* Option Buttons */}
          <div className="grid grid-cols-1 gap-3.5">
            {currentQuestion?.options.map((opt, optIdx) => {
              const matchesSelection = answers[currentQuestion._id] === optIdx;
              return (
                <button
                  key={optIdx}
                  type="button"
                  onClick={() => handleSelectOption(currentQuestion._id, optIdx)}
                  className={`w-full text-left p-4 rounded-2xl text-xs sm:text-sm font-semibold border transition-all flex items-center justify-between ${
                    matchesSelection
                      ? "bg-emerald-500/10 border-emerald-500 text-white shadow-xl shadow-emerald-500/5 ring-1 ring-emerald-500/30"
                      : "border-slate-800/70 bg-slate-950/20 text-slate-300 hover:bg-slate-900/60 hover:text-white"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span className={`w-6 h-6 rounded-lg text-center leading-6 shrink-0 font-bold font-mono text-[11px] uppercase transition-colors ${
                      matchesSelection 
                        ? "bg-emerald-500 text-slate-950" 
                        : "bg-slate-800 text-slate-400"
                    }`}>
                      {String.fromCharCode(65 + optIdx)}
                    </span>
                    <span>{opt}</span>
                  </div>
                  {matchesSelection && (
                    <span className="w-4 h-4 rounded-full bg-emerald-500 border border-slate-950 flex items-center justify-center">
                      <span className="w-1.5 h-1.5 rounded-full bg-slate-950" />
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Navigation & Submit Action footer */}
          <div className="flex items-center justify-between pt-4 border-t border-slate-800/80 gap-3">
            <button
              onClick={() => setCurrentQuestionIdx((prev) => Math.max(prev - 1, 0))}
              disabled={currentQuestionIdx === 0}
              className="flex-1 py-3 px-4 rounded-xl border border-slate-800 bg-slate-950/30 text-xs font-extrabold text-slate-350 hover:text-white transition-colors hover:bg-slate-900/60 disabled:opacity-30 disabled:hover:bg-transparent cursor-pointer flex items-center justify-center gap-1.5"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back</span>
            </button>

            {currentQuestionIdx < totalQuestions - 1 ? (
              <button
                onClick={() => setCurrentQuestionIdx((prev) => Math.min(prev + 1, totalQuestions - 1))}
                className="flex-1 py-3 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-extrabold text-white transition-colors cursor-pointer flex items-center justify-center gap-1.5"
              >
                <span>Next Question</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                onClick={handleManualSubmit}
                disabled={isSubmitting}
                className="flex-1 py-3 px-4 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-xs font-extrabold text-slate-950 font-sans tracking-wide transition-colors cursor-pointer flex items-center justify-center gap-1.5 shadow-lg shadow-emerald-500/10"
              >
                {isSubmitting ? (
                  <div className="w-4 h-4 border-2 border-slate-950 border-t-transparent rounded-full animate-spin" />
                ) : (
                  <>
                    <CheckCircle className="w-4 h-4" />
                    <span>Submit Assessment</span>
                  </>
                )}
              </button>
            )}
          </div>
        </div>

        {/* Info Warn Box */}
        <div className="flex items-start gap-3 bg-slate-900/30 border border-slate-900 rounded-2xl p-4 text-left">
          <AlertTriangle className="w-4.5 h-4.5 text-emerald-400 shrink-0 mt-0.5" />
          <div className="text-[10.5px] leading-relaxed text-slate-400">
            <span className="font-bold text-slate-300 block mb-0.5">Assessment Security Framework</span>
            Closing this browser tab, refreshing, or moving away from this active workspace view counts as quiz abandonment. Please answer each MCQ before submitting.
          </div>
        </div>

      </div>

      {/* Custom Quit Confirmation Modal Overlay */}
      {showQuitConfirm && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4 z-50">
          <div className="bg-slate-900 border border-slate-800 p-6 sm:p-8 rounded-3xl max-w-md w-full space-y-6 shadow-2xl animate-fade-in relative">
            <div className="text-center space-y-3">
              <div className="mx-auto w-12 h-12 bg-rose-500/10 text-rose-400 rounded-2xl flex items-center justify-center border border-rose-500/20">
                <AlertTriangle className="w-6 h-6 animate-pulse" />
              </div>
              <h2 className="text-lg font-extrabold font-display text-white mt-4">Quit Assessment?</h2>
              <p className="text-xs text-slate-400 leading-relaxed">
                Are you sure you want to cancel the assessment? Your active progress will not be saved. You will need to start over to record your score.
              </p>
            </div>
            <div className="flex gap-3">
              <button
                onClick={() => setShowQuitConfirm(false)}
                className="flex-1 py-3 px-4 rounded-xl border border-slate-800 hover:border-slate-700 bg-slate-950/40 text-xs font-extrabold text-slate-300 transition-colors cursor-pointer"
              >
                Resume Test
              </button>
              <button
                onClick={() => {
                  setShowQuitConfirm(false);
                  onCancel();
                }}
                className="flex-1 py-3 px-4 rounded-xl bg-gradient-to-r from-rose-500 to-red-600 hover:from-rose-600 hover:to-red-750 text-xs font-extrabold text-white transition-colors shadow-lg shadow-rose-500/10 cursor-pointer"
              >
                Quit Safely
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Custom Submit Confirmation Modal Overlay */}
      {showSubmitConfirm && (() => {
        const unansweredCount = quiz.questions.filter((q) => answers[q._id] === undefined).length;
        return (
          <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4 z-50">
            <div className="bg-slate-900 border border-slate-800 p-6 sm:p-8 rounded-3xl max-w-md w-full space-y-6 shadow-2xl animate-fade-in relative">
              <div className="text-center space-y-3">
                <div className="mx-auto w-12 h-12 bg-emerald-500/10 text-emerald-400 rounded-2xl flex items-center justify-center border border-emerald-500/20">
                  <CheckCircle className="w-6 h-6 text-emerald-400" />
                </div>
                <h2 className="text-lg font-extrabold font-display text-white mt-4">Submit Assessment?</h2>
                {unansweredCount > 0 ? (
                  <div className="space-y-2">
                    <p className="text-xs text-rose-450 text-rose-400 font-bold bg-rose-500/10 border border-rose-500/20 py-2 px-3 rounded-xl inline-block">
                      ⚠️ Warning: {unansweredCount} Unanswered Question{unansweredCount > 1 ? 's' : ''}
                    </p>
                    <p className="text-xs text-slate-400 leading-relaxed">
                      You have not answered all the questions in this assessment. Submitting now will leave them blank, potentially lowering your score. Ready to submit anyway?
                    </p>
                  </div>
                ) : (
                  <p className="text-xs text-slate-400 leading-relaxed">
                    Are you sure you want to finish and submit your answers to calculate your rank grade? You cannot change your responses after submitting.
                  </p>
                )}
              </div>
              <div className="flex gap-3">
                <button
                  onClick={() => setShowSubmitConfirm(false)}
                  disabled={isSubmitting}
                  className="flex-1 py-3 px-4 rounded-xl border border-slate-800 hover:border-slate-700 bg-slate-950/40 text-xs font-extrabold text-slate-300 transition-colors cursor-pointer"
                >
                  Go Back
                </button>
                <button
                  onClick={executeManualSubmit}
                  disabled={isSubmitting}
                  className="flex-1 py-3 px-4 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-xs font-extrabold text-slate-950 transition-colors shadow-lg shadow-emerald-500/10 flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  {isSubmitting ? (
                    <div className="w-4 h-4 border-2 border-slate-950 border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <span>Submit Assessment</span>
                  )}
                </button>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
