import React, { useState, useEffect } from "react";
import {
  ArrowLeft, Film, ScrollText, Award, FileUp, PlusCircle, CheckCircle,
  FolderOpen, CirclePlay, ExternalLink, Download, Search, X, Check, HelpCircle, Eye
} from "lucide-react";
import { Course, Video, Note, Quiz, User, Question } from "../types";
import { apiRequest, axios, getSanitizedFileUrl, openFileInNewTab, downloadCloudinaryOrLocalFile } from "../lib/api";

export interface QueueItem {
  id: string;
  file: File;
  title: string;
  status: "pending" | "uploading" | "success" | "failed";
  progress: number;
  error?: string;
}

interface CourseDetailViewProps {
  user: User;
  course: Course;
  onBack: () => void;
  onStartAssessment?: (quiz: Quiz, course: Course) => void;
}

export default function CourseDetailView({ user, course, onBack, onStartAssessment }: CourseDetailViewProps) {
  // Course State Elements
  const [videos, setVideos] = useState<Video[]>([]);
  const [notes, setNotes] = useState<Note[]>([]);
  const [quizzes, setQuizzes] = useState<Quiz[]>([]);
  const [loading, setLoading] = useState(true);

  // Active watching / assessment States
  const [activeVideoUrl, setActiveVideoUrl] = useState<string | null>(null);
  const [activeVideoTitle, setActiveVideoTitle] = useState<string | null>(null);
  const [activeQuiz, setActiveQuiz] = useState<Quiz | null>(null);
  const [quizAnswers, setQuizAnswers] = useState<{ [questionId: string]: number }>({});
  const [quizScoreResult, setQuizScoreResult] = useState<{ score: number; totalQuestions: number; percentage: number } | null>(null);

  // Teacher Modals states
  const [isUploadVideoOpen, setIsUploadVideoOpen] = useState(false);
  const [isVideoLoading, setIsVideoLoading] = useState(false);
  const [videoTitle, setVideoTitle] = useState("");
  const [videoDescription, setVideoDescription] = useState("");
  const [videoFile, setVideoFile] = useState<File | null>(null);

  const [isUploadNoteOpen, setIsUploadNoteOpen] = useState(false);
  const [noteCategory, setNoteCategory] = useState("General Notes");
  const [pdfQueue, setPdfQueue] = useState<QueueItem[]>([]);
  const [isQueueUploading, setIsQueueUploading] = useState(false);

  const [isCreateQuizOpen, setIsCreateQuizOpen] = useState(false);
  const [isQuizLoading, setIsQuizLoading] = useState(false);
  const [quizTitle, setQuizTitle] = useState("");
  const [quizDesc, setQuizDesc] = useState("");
  const [quizQuestions, setQuizQuestions] = useState<Omit<Question, "_id">[]>([
    { text: "", options: ["", "", "", ""], answerIndex: 0 }
  ]);

  const [notesSearch, setNotesSearch] = useState("");

  // CourseDetailView state upgrades
  const [videoProgress, setVideoProgress] = useState(0);
  const [noteProgress, setNoteProgress] = useState(0);
  const [toast, setToast] = useState<{ type: "success" | "error"; message: string } | null>(null);

  // Auto clear toast after 5 seconds
  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 5000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const loadCourseMaterials = async () => {
    try {
      setLoading(true);
      const data = await apiRequest(`/courses/${course._id}`);
      setVideos(data.videos || []);
      setNotes(data.notes || []);
      setQuizzes(data.quizzes || []);

      // Auto load first video if available
      if (data.videos && data.videos.length > 0 && !activeVideoUrl) {
        setActiveVideoUrl(data.videos[0].videoUrl);
        setActiveVideoTitle(data.videos[0].title);
      }
    } catch (err) {
      console.error("Error loading course materials:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCourseMaterials();
  }, [course._id]);

  useEffect(() => {
    const activeSection = (course as any).activeSection;
    if (activeSection) {
      setTimeout(() => {
        const targetId = activeSection === "video" ? "videos-heading" : activeSection === "quiz" ? "quizzes-heading" : "notes-heading";
        const element = document.getElementById(targetId);
        if (element) {
          element.scrollIntoView({ behavior: "smooth", block: "start" });
        }
      }, 700);
    }
  }, [course]);

  // Robust cross-origin PDF download utility
  const handleDownloadPdf = async (url: string, filename: string) => {
    downloadCloudinaryOrLocalFile(url, filename);
  };

  // Video Upload
  const handleUploadVideo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!videoTitle.trim() || !videoFile) {
      setToast({ type: "error", message: "Please enter a title and select a video file." });
      return;
    }

    setIsVideoLoading(true);
    setVideoProgress(5);
    setToast(null);

    const formData = new FormData();
    formData.append("courseId", course._id);
    formData.append("title", videoTitle);
    formData.append("description", videoDescription);
    formData.append("video", videoFile);

    try {
      await axios.post("/courses/upload-video", formData, {
        onUploadProgress: (progressEvent) => {
          if (progressEvent.total) {
            const pct = Math.round((progressEvent.loaded * 100) / progressEvent.total);
            setVideoProgress(pct);
          }
        },
      });

      setToast({ type: "success", message: `Video "${videoTitle}" uploaded successfully!` });
      setVideoTitle("");
      setVideoDescription("");
      setVideoFile(null);
      setVideoProgress(0);
      setIsUploadVideoOpen(false);
      loadCourseMaterials();
    } catch (err: any) {
      console.error(err);
      const errorMsg = err.response?.data?.message || err.message || "Failed to upload video.";
      setToast({ type: "error", message: errorMsg });
    } finally {
      setIsVideoLoading(false);
    }
  };

  // PDF Notes Upload Selection
  const handleFileSelection = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files) return;
    const newItems: QueueItem[] = [];
    for (let i = 0; i < e.target.files.length; i++) {
      const file = e.target.files[i];
      if (file.type === "application/pdf" || file.name.endsWith(".pdf")) {
        const cleanTitle = file.name.replace(/\.pdf$/i, "").replace(/[_-]/g, " ");
        newItems.push({
          id: `${Date.now()}-${i}-${Math.random().toString(36).substring(2, 5)}`,
          file,
          title: cleanTitle,
          status: "pending",
          progress: 0,
        });
      }
    }
    setPdfQueue((prev) => [...prev, ...newItems]);
    e.target.value = "";
  };

  const handleUpdateQueueItemTitle = (id: string, newTitle: string) => {
    setPdfQueue((prev) =>
      prev.map((item) => (item.id === id ? { ...item, title: newTitle } : item))
    );
  };

  const handleRemoveQueueItem = (id: string) => {
    setPdfQueue((prev) => prev.filter((item) => item.id !== id));
  };

  // Sequential Upload Queue
  const handleUploadNotesQueue = async () => {
    if (pdfQueue.length === 0) {
      setToast({ type: "error", message: "Please select at least one PDF file." });
      return;
    }

    const itemsToUpload = pdfQueue.filter((item) => item.status === "pending" || item.status === "failed");
    if (itemsToUpload.length === 0) {
      setToast({ type: "error", message: "All selected documents are already uploaded!" });
      return;
    }

    setIsQueueUploading(true);
    setToast(null);

    let successCount = 0;
    let failCount = 0;

    for (const item of itemsToUpload) {
      setPdfQueue((prev) =>
        prev.map((prevItem) =>
          prevItem.id === item.id
            ? { ...prevItem, status: "uploading", progress: 5, error: undefined }
            : prevItem
        )
      );

      const formData = new FormData();
      formData.append("courseId", course._id);
      formData.append("title", item.title.trim() || item.file.name);
      formData.append("category", noteCategory);
      formData.append("note", item.file);

      try {
        await axios.post("/courses/upload-note", formData, {
          onUploadProgress: (progressEvent) => {
            if (progressEvent.total) {
              const pct = Math.round((progressEvent.loaded * 100) / progressEvent.total);
              setPdfQueue((prev) =>
                prev.map((prevItem) =>
                  prevItem.id === item.id ? { ...prevItem, progress: pct } : prevItem
                )
              );
            }
          },
        });

        setPdfQueue((prev) =>
          prev.map((prevItem) =>
            prevItem.id === item.id
              ? { ...prevItem, status: "success", progress: 100 }
              : prevItem
          )
        );
        successCount++;
      } catch (err: any) {
        console.error(`Failed uploading ${item.title}:`, err);
        const errorMsg = err.response?.data?.message || err.message || "Upload failed.";
        
        setPdfQueue((prev) =>
          prev.map((prevItem) =>
            prevItem.id === item.id
              ? { ...prevItem, status: "failed", progress: 0, error: errorMsg }
              : prevItem
          )
        );
        failCount++;
      }
    }

    setIsQueueUploading(false);
    loadCourseMaterials();

    if (failCount === 0) {
      setToast({
        type: "success",
        message: `Successfully uploaded all ${successCount} study guide(s)!`,
      });
    } else if (successCount > 0) {
      setToast({
        type: "error",
        message: `Uploaded ${successCount} document(s). ${failCount} failed. Please review and retry.`,
      });
    } else {
      setToast({
        type: "error",
        message: "Failed to upload the study guides in the queue.",
      });
    }
  };

  const handleUploadSingleQueueItem = async (id: string) => {
    const item = pdfQueue.find((q) => q.id === id);
    if (!item) return;

    setPdfQueue((prev) =>
      prev.map((prevItem) =>
        prevItem.id === id
          ? { ...prevItem, status: "uploading", progress: 5, error: undefined }
          : prevItem
      )
    );

    const formData = new FormData();
    formData.append("courseId", course._id);
    formData.append("title", item.title.trim() || item.file.name);
    formData.append("category", noteCategory);
    formData.append("note", item.file);

    try {
      await axios.post("/courses/upload-note", formData, {
        onUploadProgress: (progressEvent) => {
          if (progressEvent.total) {
            const pct = Math.round((progressEvent.loaded * 100) / progressEvent.total);
            setPdfQueue((prev) =>
              prev.map((prevItem) =>
                prevItem.id === id ? { ...prevItem, progress: pct } : prevItem
              )
            );
          }
        },
      });

      setPdfQueue((prev) =>
        prev.map((prevItem) =>
          prevItem.id === id
            ? { ...prevItem, status: "success", progress: 100 }
            : prevItem
        )
      );
      setToast({
        type: "success",
        message: `Successfully uploaded "${item.title}"!`,
      });
      loadCourseMaterials();
    } catch (err: any) {
      console.error(`Failed retrying upload of ${item.title}:`, err);
      const errorMsg = err.response?.data?.message || err.message || "Upload failed.";
      setPdfQueue((prev) =>
        prev.map((prevItem) =>
          prevItem.id === id
            ? { ...prevItem, status: "failed", progress: 0, error: errorMsg }
            : prevItem
        )
      );
      setToast({
        type: "error",
        message: `Failed upload of "${item.title}": ${errorMsg}`,
      });
    }
  };

  // Quiz creation helper
  const addQuestionCreator = () => {
    setQuizQuestions([
      ...quizQuestions,
      { text: "", options: ["", "", "", ""], answerIndex: 0 }
    ]);
  };

  const handleCreateQuiz = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quizTitle || quizQuestions.length === 0) return;

    // Basic validity inspect
    for (let i = 0; i < quizQuestions.length; i++) {
      const q = quizQuestions[i];
      if (!q.text || q.options.some(opt => !opt)) {
        alert(`Please complete questions and choices structure inside question index ${i + 1}.`);
        return;
      }
    }

    setIsQuizLoading(true);
    try {
      await apiRequest("/quizzes", {
        method: "POST",
        body: JSON.stringify({
          courseId: course._id,
          title: quizTitle,
          description: quizDesc,
          questions: quizQuestions,
        }),
      });

      setQuizTitle("");
      setQuizDesc("");
      setQuizQuestions([{ text: "", options: ["", "", "", ""], answerIndex: 0 }]);
      setIsCreateQuizOpen(false);
      loadCourseMaterials();
    } catch (err: any) {
      alert(err.message || "Failed to build quiz.");
    } finally {
      setIsQuizLoading(false);
    }
  };

  // Submitting Student Quiz
  const handleQuizSubmit = async () => {
    if (!activeQuiz) return;

    // Check if they answered all questions
    const unanswered = activeQuiz.questions.filter(q => quizAnswers[q._id] === undefined);
    if (unanswered.length > 0) {
      if (!window.confirm(`You left ${unanswered.length} questions unanswered. Are you sure you want to submit?`)) {
        return;
      }
    }

    try {
      const result = await apiRequest("/quizzes/submit", {
        method: "POST",
        body: JSON.stringify({
          quizId: activeQuiz._id,
          answers: quizAnswers,
        }),
      });
      setQuizScoreResult(result);
    } catch (err: any) {
      alert(err.message || "Submission error.");
    }
  };

  // Filter study notes
  const filteredNotes = notes.filter(n =>
    n.title.toLowerCase().includes(notesSearch.toLowerCase()) ||
    n.category.toLowerCase().includes(notesSearch.toLowerCase())
  );

  return (
    <div className="space-y-8 max-w-7xl mx-auto">
      {/* Detail header banner */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5 pl-0.5">
          <button
            onClick={onBack}
            className="p-3 border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-2xl transition-colors shrink-0"
          >
            <ArrowLeft className="w-5 h-5 text-slate-505 text-slate-550" />
          </button>
          <div className="text-left">
            <span className="text-[10px] uppercase font-bold tracking-widest font-mono text-sky-500">{course.category} module</span>
            <h2 className="text-xl sm:text-2xl font-extrabold font-display text-slate-905 text-slate-900 dark:text-white mt-0.5">{course.title}</h2>
          </div>
        </div>

        {/* Mentor dynamic publishing center */}
        {course.mentorId === user.id && (
          <div className="flex flex-wrap items-center gap-2.5 shrink-0 self-start md:self-center">
            <button
              onClick={() => setIsUploadVideoOpen(true)}
              className="bg-sky-500 hover:bg-sky-600 text-white font-bold py-2.5 px-4 rounded-xl text-xs flex items-center gap-1.5 transition-all"
            >
              <Film className="w-4 h-4" />
              Upload Video
            </button>
            <button
              onClick={() => {
                setPdfQueue([]);
                setIsUploadNoteOpen(true);
              }}
              className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-2.5 px-4 rounded-xl text-xs flex items-center gap-1.5 transition-all"
            >
              <ScrollText className="w-4 h-4" />
              Upload PDF Outlines
            </button>
            <button
              onClick={() => setIsCreateQuizOpen(true)}
              className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2.5 px-4 rounded-xl text-xs flex items-center gap-1.5 transition-all"
            >
              <Award className="w-4 h-4" />
              Create MCQ Quiz
            </button>
          </div>
        )}
      </div>

      {loading ? (
        <div className="py-24 text-center flex flex-col items-center justify-center gap-4">
          <div className="w-10 h-10 border-4 border-sky-505 border-sky-500 border-t-transparent rounded-full animate-spin" />
          <p className="text-xs text-slate-400 font-mono">Assembling course assets...</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main materials stream: 2/3 width */}
          <div className="lg:col-span-2 space-y-8">
            {/* Live Video player container */}
            {activeVideoUrl && (
              <div className="bg-slate-900 border border-slate-800 rounded-3xl overflow-hidden shadow-lg p-3 relative">
                <div className="aspect-video bg-black rounded-2xl overflow-hidden relative group">
                  <video
                    key={activeVideoUrl}
                    src={getSanitizedFileUrl(activeVideoUrl)}
                    controls
                    className="w-full h-full object-contain"
                    poster=""
                  />
                </div>
                <div className="p-4 flex items-center justify-between gap-4">
                  <div>
                    <span className="text-[10px] font-bold text-sky-505 text-sky-500 uppercase font-mono tracking-widest pl-0.5">Currently Watching</span>
                    <h3 className="text-base font-bold text-white mt-1 leading-tight">{activeVideoTitle}</h3>
                  </div>
                  <div className="text-[10px] font-mono text-slate-500 hidden md:block">
                    Auto-Streamed securely via Cloudinary
                  </div>
                </div>
              </div>
            )}

            {/* Video Material Section */}
            <div className="space-y-4" id="videos-heading">
              <div className="flex items-center gap-2 border-b border-slate-100 dark:border-slate-800/80 pb-3">
                <Film className="w-5 h-5 text-sky-500" />
                <h3 className="text-lg font-bold font-display text-slate-905 text-slate-900 dark:text-white">Uploaded Video Lectures ({videos.length})</h3>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {videos.map((vid) => (
                  <div
                    key={vid._id}
                    onClick={() => {
                      if (vid.videoUrl) {
                        openFileInNewTab(vid.videoUrl);
                      }
                      setActiveVideoUrl(vid.videoUrl);
                      setActiveVideoTitle(vid.title);
                      // Scroll player to views
                      window.scrollTo({ top: 120, behavior: "smooth" });
                    }}
                    className={`p-4 border rounded-2xl cursor-pointer transition-all flex items-start gap-3 text-left ${
                      activeVideoUrl === vid.videoUrl
                        ? "bg-sky-500/10 border-sky-500 dark:bg-sky-950/20"
                        : "bg-white dark:bg-slate-900 border-slate-100 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50"
                    }`}
                  >
                    <div className="p-2.5 bg-sky-500/10 text-sky-500 rounded-xl shrink-0 mt-0.5">
                      <CirclePlay className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <h4 className="text-xs font-bold font-sans text-slate-900 dark:text-white truncate">{vid.title}</h4>
                      <p className="text-[10.5px] text-slate-400 mt-1 leading-relaxed line-clamp-2">{vid.description || "In-depth lecture walkthrough"}</p>
                    </div>
                  </div>
                ))}

                {videos.length === 0 && (
                  <div className="col-span-full border border-dashed border-slate-205 border-slate-200 dark:border-slate-800 rounded-2xl p-6 text-center text-xs text-slate-400">
                    No video lectures uploaded to this course directory yet.
                  </div>
                )}
              </div>
            </div>

            {/* Notes Outlines section */}
            <div className="space-y-4" id="notes-heading">
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800/80 pb-3">
                <div className="flex items-center gap-2">
                  <ScrollText className="w-5 h-5 text-indigo-500" />
                  <h3 className="text-lg font-bold font-display text-slate-905 text-slate-903 dark:text-white">PDF Materials & Study Notes</h3>
                </div>
                <div className="relative shrink-0 w-full sm:w-56">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="Search PDF files..."
                    value={notesSearch}
                    onChange={(e) => setNotesSearch(e.target.value)}
                    className="w-full pl-9 pr-3 py-1.5 border border-slate-200 dark:border-slate-800 rounded-xl text-xs bg-transparent outline-none focus:ring-1 focus:ring-indigo-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {filteredNotes.map((note) => (
                  <div
                    key={note._id}
                    className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800/85 p-4 rounded-2xl flex flex-col justify-between gap-3 text-left hover:shadow-xs transition-all duration-200"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="p-2.5 bg-rose-500/10 text-rose-500 rounded-xl shrink-0">
                        <ScrollText className="w-5 h-5" />
                      </div>
                      <div className="min-w-0">
                        <h4 className="text-xs font-bold text-slate-900 dark:text-white truncate" title={note.title}>{note.title}</h4>
                        <span className="inline-block text-[9px] bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 font-bold px-2 py-0.5 rounded-full mt-1.5 uppercase font-mono tracking-wide">
                          {note.category}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 mt-1 shrink-0 w-full">
                      <button
                        type="button"
                        onClick={() => openFileInNewTab(note.pdfUrl)}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white rounded-xl text-[11px] font-bold transition-all cursor-pointer bg-transparent"
                        title="Open PDF Document"
                      >
                        <Eye className="w-3.5 h-3.5 text-slate-400" />
                        <span>View</span>
                      </button>
                      
                      <button
                        type="button"
                        onClick={() => handleDownloadPdf(note.pdfUrl, note.title)}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-[11px] font-bold transition-all cursor-pointer"
                        title="Download PDF File"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Download</span>
                      </button>
                    </div>
                  </div>
                ))}

                {filteredNotes.length === 0 && (
                  <div className="col-span-full border border-dashed border-slate-200 dark:border-slate-800 rounded-2xl p-6 text-center text-xs text-slate-400">
                    No PDF handouts or study keys match current search filter.
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Assessment Quiz Selector & Take Quiz panel: 1/3 width */}
          <div className="space-y-6" id="quizzes-heading">
            <div>
              <h3 className="text-xl font-bold font-display text-slate-950 dark:text-white">Course Assessments</h3>
              <p className="text-xs text-slate-400 mt-1">Take structured quizzes to rank up</p>
            </div>

            {/* List of quizzes */}
            {!activeQuiz ? (
              <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800/80 rounded-3xl p-6 shadow-sm space-y-4">
                <span className="text-[10px] font-bold font-mono tracking-wider text-slate-400 uppercase">Available Tests</span>
                <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
                  {quizzes.map((qz) => (
                    <div key={qz._id} className="py-4 flex flex-col items-start gap-2 pr-0.5">
                      <div className="flex items-center gap-2">
                        <Award className="w-4.5 h-4.5 text-emerald-500" />
                        <h4 className="text-xs font-bold text-slate-900 dark:text-white">{qz.title}</h4>
                      </div>
                      <p className="text-[10.5px] text-slate-400 leading-relaxed text-left">{qz.description || "Self-test interactive MCQ questionnaire."}</p>
                      <div className="flex items-center justify-between w-full mt-2">
                        <span className="text-[9.5px] font-semibold text-slate-400 font-mono">{qz.questions.length} Question items</span>
                        <button
                          onClick={() => {
                            if (onStartAssessment) {
                              onStartAssessment(qz, course);
                            } else {
                              setActiveQuiz(qz);
                              setQuizAnswers({});
                              setQuizScoreResult(null);
                            }
                          }}
                          className="bg-emerald-505 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-500 text-[10.5px] font-extrabold px-3.5 py-1.5 rounded-lg transition-all"
                        >
                          Start Assessment
                        </button>
                      </div>
                    </div>
                  ))}

                  {quizzes.length === 0 && (
                    <div className="text-center py-8 text-xs text-slate-400">
                      No active quiz handouts exist for this course yet.
                    </div>
                  )}
                </div>
              </div>
            ) : (
              /* ACTIVE QUIZ ASSESSMENT SCENE */
              <div className="bg-white dark:bg-slate-900 border border-emerald-500/35 rounded-3xl p-6 shadow-xl relative text-left space-y-6">
                <button
                  onClick={() => setActiveQuiz(null)}
                  className="absolute top-5 right-5 p-1 text-slate-450 hover:bg-slate-100 dark:hover:bg-slate-850 rounded-lg"
                >
                  <X className="w-4.5 h-4.5" />
                </button>

                <div>
                  <span className="text-[10px] font-bold font-mono text-emerald-500 uppercase tracking-widest pl-0.5">Active Assessment Handshake</span>
                  <h3 className="text-base font-bold text-slate-950 dark:text-white mt-1 leading-snug">{activeQuiz.title}</h3>
                  <p className="text-xs text-slate-400 mt-1">{activeQuiz.questions.length} Multi Choice Question Items.</p>
                </div>

                {/* Score results card */}
                {quizScoreResult ? (
                  <div className="bg-emerald-500/10 border border-emerald-505 border-emerald-500/20 p-5 rounded-2xl text-center space-y-4">
                    <div className="w-12 h-12 bg-emerald-500 text-white flex items-center justify-center rounded-full mx-auto font-black text-lg shadow-md">
                      {quizScoreResult.percentage}%
                    </div>
                    <div>
                      <h4 className="text-sm font-extrabold text-slate-900 dark:text-white">Assessment Complete</h4>
                      <p className="text-xs text-slate-400 mt-1">You score points count: <span className="font-bold text-emerald-500">{quizScoreResult.score} correct</span> out of {quizScoreResult.totalQuestions} questions.</p>
                    </div>
                    <button
                      onClick={() => {
                        setActiveQuiz(null);
                        setQuizAnswers({});
                        setQuizScoreResult(null);
                      }}
                      className="w-full bg-emerald-555 bg-emerald-500 hover:bg-emerald-600 text-white font-bold py-2 px-4 rounded-xl text-xs transition-colors"
                    >
                      Return to Courses
                    </button>
                  </div>
                ) : (
                  /* EXECUTING MCQ QUESTIONS SCROLL */
                  <div className="space-y-6 overflow-y-auto max-h-[350px] pr-1">
                    {activeQuiz.questions.map((q, qIndex) => (
                      <div key={q._id} className="space-y-2.5 pt-3 border-t border-slate-100 dark:border-slate-850 first:border-t-0 first:pt-0">
                        <p className="text-xs font-bold text-slate-905 text-slate-900 dark:text-white flex items-start gap-1.5">
                          <span className="font-mono text-sky-505 text-sky-500 font-extrabold shrink-0">Q{qIndex + 1}.</span>
                          <span>{q.text}</span>
                        </p>
                        <div className="space-y-1.5 pl-4">
                          {q.options.map((opt, optIdx) => {
                            const isChosen = quizAnswers[q._id] === optIdx;
                            return (
                              <button
                                key={optIdx}
                                type="button"
                                onClick={() => setQuizAnswers({ ...quizAnswers, [q._id]: optIdx })}
                                className={`w-full text-left p-2.5 rounded-xl text-xs font-medium border text-slate-700 dark:text-slate-350 transition-all ${
                                  isChosen
                                    ? "bg-sky-500/10 border-sky-500 text-sky-600 dark:text-sky-400"
                                    : "border-slate-100 dark:border-slate-850 hover:bg-slate-50 dark:hover:bg-slate-850/60"
                                }`}
                              >
                                <span className="inline-block w-4 h-4 rounded-md bg-slate-300/30 font-bold font-mono text-[10px] text-center leading-4 mr-2 capitalize">
                                  {String.fromCharCode(97 + optIdx)}
                                </span>
                                {opt}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    ))}

                    <button
                      onClick={handleQuizSubmit}
                      className="w-full bg-indigo-505 bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-3.5 px-4 rounded-xl text-xs transition-colors mt-4 flex items-center justify-center gap-1.5"
                    >
                      <CheckCircle className="w-4 h-4" />
                      Submit Answers Grid
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* MODAL: Video files upload */}
      {isUploadVideoOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/45 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-3xl max-w-sm w-full p-6 sm:p-8 relative">
            <button
              onClick={() => setIsUploadVideoOpen(false)}
              className="absolute top-5 right-5 p-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800"
            >
              <X className="w-4 h-4" />
            </button>
            <div className="flex items-center gap-2.5 mb-6">
              <Film className="w-5 h-5 text-sky-500" />
              <h3 className="text-base font-bold font-display">Upload Video Handout</h3>
            </div>
            
            {toast && (
              <div className={`p-3.5 mb-4 text-xs font-semibold rounded-2xl border transition-all ${
                toast.type === "success"
                  ? "bg-emerald-50 dark:bg-emerald-950/20 border-emerald-100 dark:border-emerald-900/50 text-emerald-600 dark:text-emerald-400"
                  : "bg-rose-50 dark:bg-rose-950/20 border-rose-100 dark:border-rose-900/50 text-rose-600 dark:text-rose-400"
              }`}>
                {toast.message}
              </div>
            )}

            <form onSubmit={handleUploadVideo} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Video Title</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Hooks and Context Patterns"
                  value={videoTitle}
                  onChange={(e) => setVideoTitle(e.target.value)}
                  className="w-full px-4 py-2 rounded-xl text-xs border dark:border-slate-800 bg-transparent outline-none focus:ring-1 focus:ring-sky-500"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Brief Description</label>
                <textarea
                  placeholder="e.g. Covers useMemo, useCallback, custom hooks..."
                  value={videoDescription}
                  onChange={(e) => setVideoDescription(e.target.value)}
                  className="w-full px-4 py-2 rounded-xl text-xs border dark:border-slate-800 bg-transparent outline-none focus:ring-1 focus:ring-sky-500"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">MP4 lecture Lecture uploader</label>
                <input
                  type="file"
                  required
                  accept="video/mp4,video/mkv"
                  onChange={(e) => setVideoFile(e.target.files?.[0] || null)}
                  className="w-full text-xs text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-sky-500/10 file:text-sky-500 hover:file:bg-sky-500/20"
                />
                <span className="block text-[9.5px] text-slate-400 mt-2 font-mono">// Up to 500MB video lecture limit.</span>
              </div>

              {/* Real-time upload progress bar & loading state */}
              {isVideoLoading && (
                <div className="bg-sky-500/5 border border-sky-500/15 p-4 rounded-2xl space-y-2">
                  <div className="flex items-center justify-between text-xs font-mono">
                    <span className="text-slate-400 font-medium flex items-center gap-1.5">
                      <div className="w-3 h-3 border-2 border-sky-500 border-t-transparent rounded-full animate-spin" />
                      Uploading video stream...
                    </span>
                    <span className="text-sky-500 font-bold">{videoProgress}%</span>
                  </div>
                  <div className="w-full bg-slate-100 dark:bg-slate-800 h-2 rounded-full overflow-hidden">
                    <div 
                      className="bg-sky-500 h-full rounded-full transition-all duration-300"
                      style={{ width: `${videoProgress}%` }}
                    />
                  </div>
                </div>
              )}

              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setIsUploadVideoOpen(false)}
                  className="flex-1 border text-xs font-bold py-2 rounded-xl hover:bg-slate-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isVideoLoading}
                  className="flex-1 bg-sky-500 hover:bg-sky-600 text-white font-bold py-2 rounded-xl text-xs disabled:bg-slate-400 cursor-pointer flex items-center justify-center gap-1.5"
                >
                  {isVideoLoading ? (
                    <>
                      <div className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      <span>{videoProgress}%</span>
                    </>
                  ) : (
                    "Upload File"
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: PDF notes upload */}
      {isUploadNoteOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/45 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-3xl max-w-md w-full p-6 sm:p-8 relative">
            <button
              onClick={() => {
                if (!isQueueUploading) {
                  setPdfQueue([]);
                  setIsUploadNoteOpen(false);
                }
              }}
              disabled={isQueueUploading}
              className="absolute top-5 right-5 p-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 disabled:opacity-50"
            >
              <X className="w-4 h-4" />
            </button>
            <div className="flex items-center gap-2.5 mb-6">
              <ScrollText className="w-5 h-5 text-indigo-500" />
              <h3 className="text-base font-bold font-display">Upload PDF Study Materials</h3>
            </div>

            {toast && (
              <div className={`p-3.5 mb-4 text-xs font-semibold rounded-2xl border transition-all ${
                toast.type === "success"
                  ? "bg-emerald-50 dark:bg-emerald-950/20 border-emerald-100 dark:border-emerald-950/50 text-emerald-600 dark:text-emerald-400"
                  : "bg-rose-50 dark:bg-rose-950/20 border-rose-100 dark:border-rose-950/50 text-rose-600 dark:text-rose-400"
              }`}>
                {toast.message}
              </div>
            )}

            <div className="space-y-4">
              {pdfQueue.length === 0 ? (
                <div className="border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-2xl p-8 text-center bg-slate-50/50 dark:bg-slate-900/30 hover:bg-indigo-500/5 hover:border-indigo-500/20 transition-all group relative cursor-pointer">
                  <input
                    type="file"
                    required
                    accept=".pdf"
                    multiple
                    onChange={handleFileSelection}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                  />
                  <ScrollText className="w-10 h-10 text-slate-400 dark:text-slate-600 mx-auto mb-3 group-hover:text-indigo-500 transition-colors" />
                  <p className="text-xs font-bold text-slate-700 dark:text-slate-300">
                    Select or drag multiple Study Guide PDF files
                  </p>
                  <p className="text-[10px] text-slate-400 mt-1 font-mono">
                    Any size up to 50MB each
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {/* Category block */}
                  <div>
                    <label className="block text-xs font-bold text-slate-404 uppercase tracking-wider mb-2">Study Directory Category</label>
                    <input
                      type="text"
                      placeholder="e.g. Reference Sheets / Exam Prep"
                      value={noteCategory}
                      onChange={(e) => setNoteCategory(e.target.value)}
                      disabled={isQueueUploading}
                      className="w-full px-4 py-2 rounded-xl text-xs border dark:border-slate-800 bg-transparent outline-none focus:ring-1 focus:ring-indigo-500 disabled:opacity-50"
                    />
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Upload Queue ({pdfQueue.length} files)</span>
                    <button
                      type="button"
                      onClick={() => {
                        const input = document.createElement("input");
                        input.type = "file";
                        input.accept = ".pdf";
                        input.multiple = true;
                        input.onchange = (e) => handleFileSelection(e as any);
                        input.click();
                      }}
                      disabled={isQueueUploading}
                      className="text-xs font-bold text-indigo-500 hover:text-indigo-600 disabled:opacity-50 cursor-pointer"
                    >
                      + Add More PDFs
                    </button>
                  </div>

                  <div className="max-h-[220px] overflow-y-auto space-y-2.5 pr-1.5 scrollbar-thin">
                    {pdfQueue.map((item) => (
                      <div 
                        key={item.id} 
                        className="p-3 rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/10 flex flex-col gap-2 relative group"
                      >
                        <div className="flex items-center justify-between gap-3">
                          {/* File details */}
                          <div className="flex-1 min-w-0">
                            <input
                              type="text"
                              value={item.title}
                              onChange={(e) => handleUpdateQueueItemTitle(item.id, e.target.value)}
                              placeholder="Study material title..."
                              disabled={isQueueUploading || item.status === "success"}
                              className="w-full bg-transparent font-medium text-xs text-slate-800 dark:text-white border-b border-transparent hover:border-slate-200 dark:hover:border-slate-800 focus:border-indigo-500 focus:outline-none py-0.5"
                            />
                            <span className="block text-[9px] text-slate-404 font-mono mt-0.5">
                              {(item.file.size / (1024 * 1024)).toFixed(2)} MB • {item.file.name}
                            </span>
                          </div>

                          {/* Status/Actions */}
                          <div className="flex items-center gap-1.5 shrink-0">
                            {item.status === "pending" && (
                              <button
                                type="button"
                                onClick={() => handleRemoveQueueItem(item.id)}
                                disabled={isQueueUploading}
                                className="p-1 text-slate-400 hover:text-rose-500 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors disabled:opacity-50"
                                title="Remove from queue"
                              >
                                <X className="w-4 h-4" />
                              </button>
                            )}

                            {item.status === "uploading" && (
                              <div className="flex items-center gap-1.5 text-indigo-500 font-bold text-[10px] font-mono">
                                <div className="w-3 h-3 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
                                <span>{item.progress}%</span>
                              </div>
                            )}

                            {item.status === "success" && (
                              <span className="flex items-center gap-1 text-emerald-500 font-bold text-[10px] uppercase font-mono tracking-wider">
                                <Check className="w-3.5 h-3.5" />
                                Success
                              </span>
                            )}

                            {item.status === "failed" && (
                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => handleUploadSingleQueueItem(item.id)}
                                  disabled={isQueueUploading}
                                  className="px-2 py-1 text-[9px] bg-indigo-500 hover:bg-indigo-600 text-white font-bold rounded-lg transition-colors disabled:opacity-50"
                                >
                                  Retry
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleRemoveQueueItem(item.id)}
                                  disabled={isQueueUploading}
                                  className="p-1 text-slate-400 hover:text-rose-500 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors disabled:opacity-50"
                                  title="Remove"
                                >
                                  <X className="w-4 h-4" />
                                </button>
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Individual error message if any */}
                        {item.error && (
                          <p className="text-[10px] text-rose-500 font-medium">
                            Error: {item.error}
                          </p>
                        )}

                        {/* Item progress bar */}
                        {item.status === "uploading" && (
                          <div className="w-full bg-slate-100 dark:bg-slate-800 h-1.5 rounded-full overflow-hidden">
                            <div 
                              className="bg-indigo-500 h-full rounded-full transition-all duration-300"
                              style={{ width: `${item.progress}%` }}
                            />
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setPdfQueue([]);
                    setIsUploadNoteOpen(false);
                  }}
                  disabled={isQueueUploading}
                  className="flex-1 border dark:border-slate-800 text-xs font-bold py-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-50"
                >
                  {pdfQueue.length > 0 ? "Clear & Close" : "Cancel"}
                </button>
                {pdfQueue.length > 0 && (
                  <button
                    type="button"
                    onClick={handleUploadNotesQueue}
                    disabled={isQueueUploading || pdfQueue.every(q => q.status === 'success')}
                    className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-2 rounded-xl text-xs disabled:bg-slate-400 disabled:hover:bg-slate-400 cursor-pointer flex items-center justify-center gap-1.5"
                  >
                    {isQueueUploading ? (
                      <>
                        <div className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin" />
                        <span>Uploading...</span>
                      </>
                    ) : pdfQueue.every(q => q.status === 'success') ? (
                      "All Uploaded Successfully"
                    ) : (
                      "Upload Queue"
                    )}
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: MCQ Quiz creations */}
      {isCreateQuizOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/45 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-3xl max-w-lg w-full max-h-[85vh] overflow-y-auto p-6 sm:p-8 relative">
            <button
              onClick={() => setIsCreateQuizOpen(false)}
              className="absolute top-5 right-5 p-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800"
            >
              <X className="w-4 h-4" />
            </button>
            <div className="flex items-center gap-2.5 mb-6">
              <Award className="w-5 h-5 text-emerald-500" />
              <div>
                <h3 className="text-base font-bold font-display">Build MCQ Evaluation Quiz</h3>
                <p className="text-[10.5px] text-slate-400 mt-0.5">Define multi choice checks for grading</p>
              </div>
            </div>

            <form onSubmit={handleCreateQuiz} className="space-y-6 text-left">
              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Quiz Title</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. React 19 State Models Mock"
                  value={quizTitle}
                  onChange={(e) => setQuizTitle(e.target.value)}
                  className="w-full px-4 py-2 rounded-xl text-xs border dark:border-slate-800 bg-transparent outline-none focus:ring-1 focus:ring-emerald-555 focus:ring-emerald-500"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Quiz Goal Description</label>
                <input
                  type="text"
                  placeholder="e.g. Assessment containing 5 questions evaluating props..."
                  value={quizDesc}
                  onChange={(e) => setQuizDesc(e.target.value)}
                  className="w-full px-4 py-2 rounded-xl text-xs border dark:border-slate-800 bg-transparent outline-none focus:ring-1 focus:ring-emerald-555 focus:ring-emerald-500"
                />
              </div>

              {/* Quiz Questions List building block */}
              <div className="space-y-4 pt-4 border-t border-slate-100 dark:border-slate-800">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase text-slate-505 text-slate-400">Questions List Structure</span>
                  <button
                    type="button"
                    onClick={addQuestionCreator}
                    className="text-xs font-semibold text-emerald-505 text-emerald-500 hover:underline flex items-center gap-1"
                  >
                    <PlusCircle className="w-3.5 h-3.5" />
                    Add Question Card
                  </button>
                </div>

                {quizQuestions.map((q, qIndex) => (
                  <div key={qIndex} className="bg-slate-50 dark:bg-slate-950 p-4 rounded-2xl border dark:border-slate-850 space-y-3 relative">
                    {/* Delete question card icon button */}
                    {quizQuestions.length > 1 && (
                      <button
                        type="button"
                        onClick={() => {
                          const updated = [...quizQuestions];
                          updated.splice(qIndex, 1);
                          setQuizQuestions(updated);
                        }}
                        className="absolute top-4 right-4 text-xs font-bold text-rose-500 hover:underline"
                      >
                        Remove
                      </button>
                    )}

                    <span className="text-[10px] font-mono font-bold text-slate-400">Question Item #{qIndex + 1}</span>

                    <div>
                      <input
                        type="text"
                        required
                        placeholder="e.g. Which React hook is suited to memoize computations?"
                        value={q.text}
                        onChange={(e) => {
                          const updated = [...quizQuestions];
                          updated[qIndex].text = e.target.value;
                          setQuizQuestions(updated);
                        }}
                        className="w-full px-3 py-2 rounded-xl text-xs border dark:border-slate-800 bg-white dark:bg-slate-900 outline-none focus:ring-1 focus:ring-emerald-500"
                      />
                    </div>

                    {/* Options choices */}
                    <div className="grid grid-cols-2 gap-2">
                      {q.options.map((opt, optIdx) => (
                        <div key={optIdx} className="flex items-center gap-1">
                          <span className="text-[10px] font-bold text-slate-400 uppercase font-mono tracking-wide">{String.fromCharCode(97 + optIdx)}.</span>
                          <input
                            type="text"
                            required
                            placeholder={`Choice ${optIdx + 1}`}
                            value={opt}
                            onChange={(e) => {
                              const updated = [...quizQuestions];
                              updated[qIndex].options[optIdx] = e.target.value;
                              setQuizQuestions(updated);
                            }}
                            className="w-full px-2 py-1.5 rounded-lg text-xs border dark:border-slate-800 bg-white dark:bg-slate-900 outline-none focus:ring-1 focus:ring-emerald-500"
                          />
                        </div>
                      ))}
                    </div>

                    {/* Correct answer list selection index */}
                    <div>
                      <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Verify Correct Choice index</label>
                      <select
                        value={q.answerIndex}
                        onChange={(e) => {
                          const updated = [...quizQuestions];
                          updated[qIndex].answerIndex = Number(e.target.value);
                          setQuizQuestions(updated);
                        }}
                        className="px-3 py-1 bg-white dark:bg-slate-900 border text-xs rounded-lg text-slate-700 outline-none"
                      >
                        <option value="0">A (Choice 1)</option>
                        <option value="1">B (Choice 2)</option>
                        <option value="2">C (Choice 3)</option>
                        <option value="3">D (Choice 4)</option>
                      </select>
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setIsCreateQuizOpen(false)}
                  className="flex-1 border text-xs font-bold py-3 rounded-xl hover:bg-slate-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isQuizLoading}
                  className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-3 rounded-xl text-xs disabled:bg-slate-400"
                >
                  {isQuizLoading ? "Publishing Assessment..." : "Publish Quiz Package"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
