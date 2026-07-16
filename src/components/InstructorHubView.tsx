import React, { useState, useEffect } from "react";
import { FolderPlus, BookOpen, GraduationCap, Award, HelpCircle, ArrowRight, Trash2, ShieldCheck, Flame, X, PlusCircle, Trash, PlayCircle, FileText, CheckCircle, Image, ChevronDown, Search, Check } from "lucide-react";
import { Course, User } from "../types";
import { apiRequest, axios } from "../lib/api";

interface InstructorHubViewProps {
  user: User;
  courses: Course[];
  onSelectCourse: (course: Course) => void;
  onNavigate: (tab: string) => void;
  onRefreshCourses: () => void;
}

export default function InstructorHubView({
  user,
  courses,
  onSelectCourse,
  onNavigate,
  onRefreshCourses,
}: InstructorHubViewProps) {
  const [deletedCourseIds, setDeletedCourseIds] = useState<string[]>([]);
  const [courseToDelete, setCourseToDelete] = useState<Course | null>(null);

  // Filter all curated courses and exclude deleted ones optimistically
  const myCourses = courses
    .filter((c) => !deletedCourseIds.includes(c._id));

  // Loading, progress, status, and alerts toast
  const [toast, setToast] = useState<{ type: "success" | "error"; message: string } | null>(null);
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [statusText, setStatusText] = useState("");

  // Modal Dialog Form States
  const [isOpen, setIsOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("General Studies");
  const [description, setDescription] = useState("");

  // Categories states
  const [categories, setCategories] = useState<any[]>([]);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [categorySearch, setCategorySearch] = useState("");
  const [showNewCategoryModal, setShowNewCategoryModal] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState("");
  const [creatingCategory, setCreatingCategory] = useState(false);
  const [categoryError, setCategoryError] = useState<string | null>(null);

  // Load categories from MongoDB
  const loadCategories = async () => {
    try {
      const res = await apiRequest("/categories");
      if (Array.isArray(res)) {
        setCategories(res);
      }
    } catch (err: any) {
      console.error("Failed to load categories list:", err);
    }
  };

  useEffect(() => {
    loadCategories();
  }, []);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 5000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleDeleteCourse = async (courseId: string) => {
    // Add to optimistically deleted array and remove immediately from screen
    setDeletedCourseIds((prev) => [...prev, courseId]);

    try {
      await apiRequest(`/courses/${courseId}`, {
        method: "DELETE",
      });
      setToast({
        type: "success",
        message: "Course removed successfully.",
      });
      onRefreshCourses();
    } catch (err: any) {
      // Rollback on failure
      setDeletedCourseIds((prev) => prev.filter((id) => id !== courseId));
      setToast({
        type: "error",
        message: err.message || "Failed to delete the course.",
      });
    }
  };

  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    setCategoryError(null);
    const trimmed = newCategoryName.trim();
    if (!trimmed) {
      setCategoryError("Please type a valid category name.");
      return;
    }

    // Duplicate check on frontend side (case-insensitive)
    const isDuplicate = categories.some(
      (c: any) => c.name.trim().toLowerCase() === trimmed.toLowerCase()
    );
    if (isDuplicate) {
      setCategoryError(`"${trimmed}" category tag already exists!`);
      return;
    }

    setCreatingCategory(true);
    try {
      const created = await apiRequest("/categories", {
        method: "POST",
        body: JSON.stringify({ name: trimmed })
      });

      setToast({
        type: "success",
        message: `Successfully registered new program category: "${trimmed}"!`
      });

      // Refresh listings
      await loadCategories();

      // Automatically select newly minted tag
      setCategory(created.name);

      // Settle modal dropdown options
      setNewCategoryName("");
      setShowNewCategoryModal(false);
      setIsDropdownOpen(false);
    } catch (err: any) {
      setCategoryError(err.message || "Unable to save category tag in MongoDB.");
    } finally {
      setCreatingCategory(false);
    }
  };

  // Upload Files state
  const [thumbnail, setThumbnail] = useState<File | null>(null);
  const [video, setVideo] = useState<File | null>(null);
  const [note, setNote] = useState<File | null>(null);

  // MCQ Quiz Creation Builder State
  const [quizQuestions, setQuizQuestions] = useState<any[]>([
    { text: "", options: ["", "", "", ""], answerIndex: 0 },
  ]);

  // Add question card
  const handleAddQuestion = () => {
    setQuizQuestions([
      ...quizQuestions,
      { text: "", options: ["", "", "", ""], answerIndex: 0 }
    ]);
  };

  // Remove question card
  const handleRemoveQuestion = (idx: number) => {
    const updated = [...quizQuestions];
    updated.splice(idx, 1);
    setQuizQuestions(updated);
  };

  // Atomic Multi-part Publish Action
  const handlePublishClass = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !description.trim()) {
      setToast({ type: "error", message: "Course title and descriptive outline are required." });
      return;
    }

    setLoading(true);
    setProgress(5);
    setStatusText("Preparing course syllabus payload...");
    setToast(null);

    try {
      const formData = new FormData();
      formData.append("title", title);
      formData.append("description", description);
      formData.append("category", category);

      // Thumbnail file
      if (thumbnail) {
        formData.append("thumbnail", thumbnail);
      }

      // Video lecture file
      if (video) {
        formData.append("video", video);
      }

      // Handout note PDF file
      if (note) {
        formData.append("note", note);
      }

      // Quiz questions JSON payload (filter empty question text)
      const validQuizzes = quizQuestions.filter(q => q.text.trim() !== "");
      if (validQuizzes.length > 0) {
        formData.append("quizQuestions", JSON.stringify(validQuizzes));
      }

      setStatusText("Uploading files to Cloudinary / server database...");

      // Hit API with real progress monitoring
      await axios.post("/courses/publish", formData, {
        onUploadProgress: (progressEvent) => {
          if (progressEvent.total) {
            const percentage = Math.round((progressEvent.loaded * 100) / progressEvent.total);
            setProgress(percentage);
            if (percentage < 100) {
              setStatusText(`Uploading file streams... ${percentage}%`);
            } else {
              setStatusText("Finalizing database collections on MongoDB...");
            }
          }
        }
      });

      setProgress(100);
      setStatusText("Published successfully!");
      setToast({ type: "success", message: `"${title}" has been successfully broadcast to classroom lists!` });

      // Settle down modal
      setTimeout(() => {
        setIsOpen(false);
        setTitle("");
        setCategory("General Studies");
        setDescription("");
        setThumbnail(null);
        setVideo(null);
        setNote(null);
        setQuizQuestions([{ text: "", options: ["", "", "", ""], answerIndex: 0 }]);
        setProgress(0);
        setStatusText("");
        setToast(null);
        onRefreshCourses();
      }, 1500);

    } catch (err: any) {
      console.error("Course publishing pipeline failure:", err);
      setProgress(0);
      setStatusText("");
      const errorMsg = err.response?.data?.message || err.message || "Pipeline error: course cannot be uploaded.";
      setToast({ type: "error", message: errorMsg });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-8 max-w-7xl mx-auto">
      {toast && !isOpen && (
        <div className={`p-4 rounded-xl text-xs font-semibold leading-relaxed flex justify-between items-center ${
          toast.type === "success" 
            ? "bg-emerald-50 dark:bg-emerald-950/20 border border-emerald-100 dark:border-emerald-900/50 text-emerald-600 dark:text-emerald-400"
            : "bg-rose-50 dark:bg-rose-950/20 border border-rose-100 dark:border-rose-900/50 text-rose-600 dark:text-rose-400"
        }`}>
          <span>{toast.message}</span>
          <button onClick={() => setToast(null)} className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer text-xs font-bold px-2 py-1 select-none">
            Dismiss
          </button>
        </div>
      )}

      {/* Onboarding Welcome Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-extrabold font-display text-slate-905 text-slate-900 dark:text-white">Instructor Hub Studio</h2>
          <p className="text-xs text-slate-400 mt-1 font-sans">Manage programs, upload dynamic material, and create assessments</p>
        </div>

        <button
          onClick={() => setIsOpen(true)}
          className="bg-sky-505 bg-sky-500 hover:bg-sky-600 text-white font-bold py-3 px-5 rounded-xl text-xs shadow-md transition-all shrink-0 flex items-center gap-2 cursor-pointer"
        >
          <FolderPlus className="w-4 h-4" />
          Publish New Class
        </button>
      </div>

      {/* Dynamic Statistics cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl p-5 flex items-center justify-between shadow-sm">
          <div className="text-left space-y-1">
            <span className="text-[10px] font-bold font-mono tracking-wider text-slate-400 uppercase">Classes Curated</span>
            <p className="text-2xl font-black font-display font-mono">{myCourses.length}</p>
          </div>
          <div className="p-2.5 bg-indigo-500/10 text-indigo-505 text-indigo-500 rounded-xl">
            <BookOpen className="w-5.5 h-5.5" />
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl p-5 flex items-center justify-between shadow-sm">
          <div className="text-left space-y-1">
            <span className="text-[10px] font-bold font-mono tracking-wider text-slate-400 uppercase">Certifications Issued</span>
            <p className="text-2xl font-black font-display font-mono">100% Secure</p>
          </div>
          <div className="p-2.5 bg-emerald-505 bg-emerald-505 bg-emerald-500/10 text-emerald-500 rounded-xl">
            <ShieldCheck className="w-5.5 h-5.5" />
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl p-5 flex items-center justify-between shadow-sm">
          <div className="text-left space-y-1">
            <span className="text-[10px] font-bold font-mono tracking-wider text-slate-400 uppercase">Average Student Accuracy</span>
            <p className="text-2xl font-black font-display font-mono">84% Accuracy</p>
          </div>
          <div className="p-2.5 bg-amber-500/10 text-amber-500 rounded-xl">
            <Flame className="w-5.5 h-5.5" />
          </div>
        </div>
      </section>

      {/* Roster list of programs curating */}
      <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800/80 p-6 sm:p-8 rounded-3xl shadow-sm text-left space-y-6">
        <div>
          <h3 className="text-lg font-bold font-display text-slate-950 dark:text-white">Active Classroom Curations</h3>
          <p className="text-xs text-slate-400 mt-1">Select any curated module to upload video lectures, notes or edit quizzes</p>
        </div>

        <div className="divide-y divide-slate-100 dark:divide-slate-800/85">
          {myCourses.map((c) => (
            <div
              key={c._id}
              onClick={() => onSelectCourse(c)}
              className="py-5 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 cursor-pointer hover:bg-slate-50/40 dark:hover:bg-slate-850/40 px-3.5 rounded-2xl transition-colors text-left"
            >
              <div className="space-y-1 max-w-xl">
                <div className="flex items-center gap-2">
                  <span className="bg-indigo-50 dark:bg-indigo-950/40 text-indigo-550 text-indigo-600 px-2.5 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wide font-mono">
                    {c.category}
                  </span>
                  <span className="text-[9.5px] font-mono text-slate-400">Created {new Date(c.createdAt).toLocaleDateString()}</span>
                </div>
                <h4 className="text-sm font-bold text-slate-905 text-slate-900 dark:text-white mt-1 leading-tight">{c.title}</h4>
                <p className="text-xs text-slate-450 text-slate-400 line-clamp-1 mt-0.5 font-sans">{c.description}</p>
              </div>

              <div className="flex flex-col sm:items-end gap-3 shrink-0">
                <span className="text-xs font-bold text-sky-500 flex items-center gap-1 self-start sm:self-auto transition-transform hover:translate-x-1.5 shrink-0">
                  Studio Workspace <ArrowRight className="w-4 h-4" />
                </span>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setCourseToDelete(c);
                  }}
                  className="text-[10px] font-mono font-bold text-rose-500 hover:text-rose-600 bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/20 dark:hover:bg-rose-950/40 px-2.5 py-1.5 rounded-xl transition-colors flex items-center gap-1.5 border border-rose-200/20 w-fit self-start sm:self-auto cursor-pointer"
                  title="Delete Course"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Delete Course
                </button>
              </div>
            </div>
          ))}

          {myCourses.length === 0 && (
            <div className="py-12 text-center text-xs text-slate-400 select-none space-y-2">
              <BookOpen className="w-8 h-8 text-slate-300 mx-auto" />
              <p className="font-bold">You haven't posted any courses directories yet.</p>
              <p className="max-w-xs mx-auto text-[11px] text-slate-450 leading-relaxed">
                Click "Publish New Class" at the top right to start modeling your course modules and quizzes.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Dynamic Course Publisher Modal - Mentor Only */}
      {isOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl max-w-2xl w-full my-8 overflow-hidden shadow-2xl relative flex flex-col max-h-[90vh]">
            {/* Header */}
            <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between shrink-0 text-left">
              <div className="flex items-center gap-3">
                <div className="bg-sky-500/10 text-sky-500 p-2.5 rounded-2xl">
                  <FolderPlus className="w-5.5 h-5.5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold font-display text-slate-950 dark:text-white">Publish Course Program</h3>
                  <p className="text-xs text-slate-400">Deploy a classroom folder with videos, study guides, and assessments</p>
                </div>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className="p-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
                disabled={loading}
              >
                <X className="w-4.5 h-4.5" />
              </button>
            </div>

            {/* Scrollable Form Area */}
            <div className="p-6 overflow-y-auto flex-1 space-y-6 text-left">
              {toast && (
                <div className={`p-4 rounded-xl text-xs font-semibold leading-relaxed ${
                  toast.type === "success" 
                    ? "bg-emerald-50 dark:bg-emerald-950/20 border border-emerald-100 dark:border-emerald-900/50 text-emerald-600 dark:text-emerald-400"
                    : "bg-rose-50 dark:bg-rose-950/20 border border-rose-100 dark:border-rose-900/50 text-rose-600 dark:text-rose-400"
                }`}>
                  {toast.message}
                </div>
              )}

              {/* Progress Tracker (Visible when active uploading) */}
              {loading && (
                <div className="bg-sky-500/5 border border-sky-500/15 p-4 rounded-2xl space-y-2">
                  <div className="flex items-center justify-between text-xs font-mono">
                    <span className="text-slate-400 font-medium">{statusText}</span>
                    <span className="text-sky-500 font-bold">{progress}%</span>
                  </div>
                  <div className="w-full bg-slate-100 dark:bg-slate-800 h-2 rounded-full overflow-hidden">
                    <div 
                      className="bg-sky-500 h-full rounded-full transition-all duration-300"
                      style={{ width: `${progress}%` }}
                    />
                  </div>
                </div>
              )}

              {/* Course Title and Description fields */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Course Title</label>
                  <input
                    type="text"
                    required
                    disabled={loading}
                    placeholder="e.g. Introduction to MongoDB & NoSQL"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="w-full px-4 py-3 border border-slate-200 dark:border-slate-800 rounded-2xl text-sm bg-transparent outline-none focus:ring-2 focus:ring-sky-500/30 transition-all"
                  />
                </div>

                <div className="relative">
                  <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Category Tag</label>
                  
                  {/* Select button triggering popover */}
                  <div
                    onClick={() => !loading && setIsDropdownOpen(!isDropdownOpen)}
                    className="w-full px-4 py-3 border border-slate-200 dark:border-slate-800 rounded-2xl text-sm bg-transparent focus:ring-2 focus:ring-sky-500/30 outline-none dark:bg-slate-900 cursor-pointer flex items-center justify-between select-none"
                  >
                    <span className="truncate text-slate-800 dark:text-slate-100 font-semibold">
                      {category || "Select a category"}
                    </span>
                    <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform ${isDropdownOpen ? "rotate-180" : ""}`} />
                  </div>

                  {isDropdownOpen && (
                    <div className="absolute top-[102%] left-0 right-0 z-50 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xl overflow-hidden animate-in fade-in slide-in-from-top-1 duration-150 p-2.5 space-y-2">
                      {/* Search box inside the custom dropdown */}
                      <div className="relative">
                        <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          placeholder="Search categories..."
                          value={categorySearch}
                          onChange={(e) => setCategorySearch(e.target.value)}
                          className="w-full pl-8.5 pr-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800/60 rounded-xl text-xs outline-none focus:ring-1 focus:ring-sky-500 text-slate-705 dark:text-slate-200"
                        />
                      </div>

                      {/* Options lists flow */}
                      <div className="max-h-48 overflow-y-auto space-y-0.5">
                        {categories
                          .filter((c: any) =>
                            c.name.toLowerCase().includes(categorySearch.toLowerCase())
                          )
                          .map((c: any) => (
                            <div
                              key={c._id || c.name}
                              onClick={() => {
                                setCategory(c.name);
                                setIsDropdownOpen(false);
                                setCategorySearch("");
                              }}
                              className={`flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold cursor-pointer select-none transition-all ${
                                category === c.name
                                  ? "bg-sky-500/10 text-sky-500"
                                  : "hover:bg-slate-50 dark:hover:bg-slate-900 text-slate-600 dark:text-slate-300"
                              }`}
                            >
                              <span>{c.name}</span>
                              {category === c.name && <Check className="w-3.5 h-3.5 text-sky-500 font-bold" />}
                            </div>
                          ))}

                        {categories.filter((c: any) =>
                          c.name.toLowerCase().includes(categorySearch.toLowerCase())
                        ).length === 0 && (
                          <div className="text-[11px] text-slate-400 text-center py-2 select-none">
                            No matching category tag
                          </div>
                        )}
                      </div>

                      {/* Static "+ Create New Category" trigger link inside dropdown */}
                      <div className="border-t border-slate-100 dark:border-slate-800/60 pt-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            setShowNewCategoryModal(true);
                            setCategoryError(null);
                          }}
                          className="w-full text-center py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-900 hover:dark:bg-slate-850 text-slate-750 dark:text-sky-400 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer border border-transparent dark:border-slate-800"
                        >
                          <PlusCircle className="w-3.5 h-3.5" />
                          <span>Create New Category</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Descriptive Outline</label>
                <textarea
                  required
                  disabled={loading}
                  rows={3}
                  placeholder="Summarize course goals, core tech stack, weekly outlines, homework and prerequisites..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full px-4 py-3 border border-slate-200 dark:border-slate-800 rounded-2xl text-sm bg-transparent outline-none focus:ring-2 focus:ring-sky-500/30 transition-all font-sans"
                />
              </div>

              {/* Dynamic Media Upload Section */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 border-t border-slate-100 dark:border-slate-800/60 pt-4">
                {/* Thumbnail upload box */}
                <div className="p-4 border border-dashed border-slate-200 dark:border-slate-800 rounded-2xl flex flex-col items-center justify-center text-center space-y-2 relative bg-slate-50/50 dark:bg-slate-950/20">
                  <Image className="w-6 h-6 text-slate-400" />
                  <span className="text-[10.5px] font-bold text-slate-700 dark:text-slate-350">Thumbnail Upload</span>
                  <p className="text-[9.5px] text-slate-400 font-sans">Image banner (PNG/JPG)</p>
                  
                  <input
                    type="file"
                    disabled={loading}
                    accept="image/*"
                    onChange={(e) => setThumbnail(e.target.files?.[0] || null)}
                    className="opacity-0 absolute inset-0 cursor-pointer w-full h-full text-xs"
                  />
                  {thumbnail && (
                    <div className="absolute inset-0 bg-sky-500/10 dark:bg-sky-950/40 border border-sky-500 rounded-2xl flex items-center justify-center p-2 text-center pointer-events-none">
                      <span className="text-[10px] font-bold text-sky-600 dark:text-sky-450 line-clamp-2 px-1">{thumbnail.name}</span>
                    </div>
                  )}
                </div>

                {/* Video lecture upload box */}
                <div className="p-4 border border-dashed border-slate-200 dark:border-slate-800 rounded-2xl flex flex-col items-center justify-center text-center space-y-2 relative bg-slate-50/50 dark:bg-slate-950/20">
                  <PlayCircle className="w-6 h-6 text-slate-400" />
                  <span className="text-[10.5px] font-bold text-slate-700 dark:text-slate-350">Video Upload</span>
                  <p className="text-[9.5px] text-slate-400 font-sans">MP4 Class Lecture</p>
                  
                  <input
                    type="file"
                    disabled={loading}
                    accept="video/mp4,video/mkv,video/avi"
                    onChange={(e) => setVideo(e.target.files?.[0] || null)}
                    className="opacity-0 absolute inset-0 cursor-pointer w-full h-full text-xs"
                  />
                  {video && (
                    <div className="absolute inset-0 bg-sky-500/10 dark:bg-sky-950/40 border border-sky-500 rounded-2xl flex items-center justify-center p-2 text-center pointer-events-none">
                      <span className="text-[10px] font-bold text-sky-600 dark:text-sky-450 line-clamp-2 px-1">{video.name}</span>
                    </div>
                  )}
                </div>

                {/* PDF materials document upload box */}
                <div className="p-4 border border-dashed border-slate-200 dark:border-slate-800 rounded-2xl flex flex-col items-center justify-center text-center space-y-2 relative bg-slate-50/50 dark:bg-slate-950/20">
                  <FileText className="w-6 h-6 text-slate-400" />
                  <span className="text-[10.5px] font-bold text-slate-700 dark:text-slate-350">PDF Notes Upload</span>
                  <p className="text-[9.5px] text-slate-400 font-sans">Cheat sheet pdf handout</p>
                  
                  <input
                    type="file"
                    disabled={loading}
                    accept=".pdf"
                    onChange={(e) => setNote(e.target.files?.[0] || null)}
                    className="opacity-0 absolute inset-0 cursor-pointer w-full h-full text-xs"
                  />
                  {note && (
                    <div className="absolute inset-0 bg-sky-500/10 dark:bg-sky-950/40 border border-sky-500 rounded-2xl flex items-center justify-center p-2 text-center pointer-events-none">
                      <span className="text-[10px] font-bold text-sky-600 dark:text-sky-45s line-clamp-2 px-1">{note.name}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Assessment Quiz MCQ Builder section */}
              <div className="border-t border-slate-100 dark:border-slate-800 pt-5 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 select-none">Quiz Creation Section</h4>
                    <p className="text-[10.5px] text-slate-450">Design multiple choice questions linked directly to this course</p>
                  </div>
                  <button
                    type="button"
                    disabled={loading}
                    onClick={handleAddQuestion}
                    className="text-xs font-bold text-sky-500 hover:text-sky-600 flex items-center gap-1 hover:underline transition-colors cursor-pointer"
                  >
                    <PlusCircle className="w-4 h-4" />
                    Add MCQ Question
                  </button>
                </div>

                <div className="space-y-4 max-h-[220px] overflow-y-auto pr-1">
                  {quizQuestions.map((q, qIdx) => (
                    <div key={qIdx} className="bg-slate-50 dark:bg-slate-950 p-4 rounded-2xl border border-slate-100 dark:border-slate-850 space-y-3.5 relative">
                      {quizQuestions.length > 1 && (
                        <button
                          type="button"
                          disabled={loading}
                          onClick={() => handleRemoveQuestion(qIdx)}
                          className="absolute top-4 right-4 text-[10px] font-bold text-rose-500 hover:underline flex items-center gap-0.5 cursor-pointer"
                        >
                          <Trash className="w-3 h-3" /> Delete
                        </button>
                      )}

                      <span className="text-[9.5px] font-mono font-bold text-slate-400 uppercase tracking-widest block">Question #{qIdx + 1}</span>
                      
                      <div>
                        <input
                          type="text"
                          disabled={loading}
                          placeholder="e.g. Which keyword instantiates Mongoose models?"
                          value={q.text}
                          onChange={(e) => {
                            const updated = [...quizQuestions];
                            updated[qIdx].text = e.target.value;
                            setQuizQuestions(updated);
                          }}
                          className="w-full px-3.5 py-2 rounded-xl text-xs border border-slate-205 dark:border-slate-800 bg-white dark:bg-slate-900 outline-none focus:ring-1 focus:ring-sky-500"
                        />
                      </div>

                      {/* Four customized MCQ options */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {q.options.map((opt: string, optIdx: number) => (
                          <div key={optIdx} className="flex items-center gap-1.5 min-w-0">
                            <span className="text-xs font-bold font-mono text-slate-400">{String.fromCharCode(65 + optIdx)}.</span>
                            <input
                              type="text"
                              disabled={loading}
                              placeholder={`Option choice ${optIdx + 1}`}
                              value={opt}
                              onChange={(e) => {
                                const updated = [...quizQuestions];
                                updated[qIdx].options[optIdx] = e.target.value;
                                setQuizQuestions(updated);
                              }}
                              className="w-full px-2.5 py-1.5 rounded-lg text-xs border border-slate-205 dark:border-slate-800 bg-white dark:bg-slate-900 outline-none focus:ring-1 focus:ring-sky-500"
                            />
                          </div>
                        ))}
                      </div>

                      {/* Select correction choice index */}
                      <div className="flex items-center gap-3">
                        <span className="text-[10.5px] font-bold text-slate-400 uppercase tracking-wider">Correct Option Selected:</span>
                        <select
                          disabled={loading}
                          value={q.answerIndex}
                          onChange={(e) => {
                            const updated = [...quizQuestions];
                            updated[qIdx].answerIndex = Number(e.target.value);
                            setQuizQuestions(updated);
                          }}
                          className="text-xs px-2.5 py-1 bg-white dark:bg-slate-900 border border-slate-205 dark:border-slate-805 rounded-lg text-slate-700 dark:text-slate-200"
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
              </div>
            </div>

            {/* Actions footer */}
            <div className="p-6 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-3 shrink-0 bg-slate-50/50 dark:bg-slate-900/50">
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                disabled={loading}
                className="px-5 py-3 border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-2xl text-xs font-bold transition-all cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={loading}
                onClick={handlePublishClass}
                className="bg-sky-500 hover:bg-sky-600 disabled:bg-slate-400 text-white font-extrabold px-6 py-3 rounded-2xl text-xs shadow-md shadow-sky-500/10 transition-all cursor-pointer flex items-center gap-1.5"
              >
                {loading ? (
                  <>
                    <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    <span>Uploading files...</span>
                  </>
                ) : (
                  <>
                    <CheckCircle className="w-4 h-4" />
                    <span>Publish Button</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Category Creation Overlay Modal */}
      {showNewCategoryModal && (
        <div className="fixed inset-0 z-[100] bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-sm w-full p-6 shadow-2xl space-y-4 text-left">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-extrabold text-slate-950 dark:text-white uppercase tracking-wider">Create Custom Tag</h3>
              <button
                type="button"
                onClick={() => {
                  setShowNewCategoryModal(false);
                  setNewCategoryName("");
                  setCategoryError(null);
                }}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            
            <p className="text-xs text-slate-400 font-sans">
              Extend SkillSphere's academic catalog tags. All users and instructors will instantly have access to filter, search, and design programs on this topic.
            </p>

            <form onSubmit={handleCreateCategory} className="space-y-3">
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">Category Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Cyber Security, AI Tools, UI/UX"
                  value={newCategoryName}
                  onChange={(e) => {
                    setNewCategoryName(e.target.value);
                    if (categoryError) setCategoryError(null);
                  }}
                  className="w-full px-3.5 py-2.5 border border-slate-250 dark:border-slate-800 bg-transparent rounded-xl text-xs outline-none focus:ring-1 focus:ring-sky-505 focus:border-sky-505 dark:text-white text-slate-850 font-semibold"
                />
                {categoryError && (
                  <p className="text-[10px] text-rose-500 font-medium mt-1.5">{categoryError}</p>
                )}
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowNewCategoryModal(false);
                    setNewCategoryName("");
                    setCategoryError(null);
                  }}
                  className="px-3.5 py-2 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 rounded-xl transition-all cursor-pointer text-slate-600 dark:text-slate-400"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creatingCategory}
                  className="px-4 py-2 bg-sky-500 hover:bg-sky-600 disabled:bg-slate-400 text-white text-xs font-bold rounded-xl transition-all cursor-pointer flex items-center gap-1"
                >
                  {creatingCategory ? "Creating..." : "Save Tag"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Course Confirmation Overlay Modal */}
      {courseToDelete && (
        <div className="fixed inset-0 z-[100] bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-5 text-left animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="bg-rose-500/10 text-rose-500 p-2 rounded-xl">
                  <Trash2 className="w-5 h-5" />
                </div>
                <h3 className="text-sm font-extrabold text-slate-950 dark:text-white uppercase tracking-wider">Delete Course?</h3>
              </div>
              <button
                type="button"
                onClick={() => setCourseToDelete(null)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-white cursor-pointer rounded-lg p-1 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
              >
                <X className="w-4.5 h-4.5" />
              </button>
            </div>
            
            <div className="space-y-3 font-sans">
              <p className="text-xs text-slate-600 dark:text-slate-350 dark:text-slate-300 leading-relaxed">
                Are you absolutely sure you want to permanently delete the course <span className="font-bold text-slate-900 dark:text-white">"{courseToDelete.title}"</span>?
              </p>
              <div className="text-[11px] text-rose-600 dark:text-rose-400 bg-rose-500/5 dark:bg-rose-950/20 border border-rose-500/10 dark:border-rose-900/40 rounded-xl p-3.5 leading-relaxed font-semibold">
                Warning: This action cannot be undone. All course materials (including video lectures, PDF notes, quiz assessments, score results, and classroom discussion messages) will be permanently wiped.
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setCourseToDelete(null)}
                className="px-4 py-2.5 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-850 rounded-xl transition-all cursor-pointer text-slate-600 dark:text-slate-400"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  const targetId = courseToDelete._id;
                  setCourseToDelete(null);
                  await handleDeleteCourse(targetId);
                }}
                className="px-4 py-2.5 bg-rose-500 hover:bg-rose-600 active:bg-rose-700 text-white text-xs font-extrabold rounded-xl transition-all cursor-pointer flex items-center gap-1.5 shadow-md shadow-rose-500/10"
              >
                <Trash2 className="w-4 h-4" />
                <span>Permanently Delete</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
