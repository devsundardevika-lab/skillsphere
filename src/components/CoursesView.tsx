import React, { useState, useEffect } from "react";
import { BookMarked, Search, Plus, Tag, ArrowRight, Grid, List, Sparkles, X, Trash2, FolderPlus, PlayCircle, FileText, CheckSquare } from "lucide-react";
import { Course, User } from "../types";
import { apiRequest, axios, openFileInNewTab, downloadCloudinaryOrLocalFile } from "../lib/api";

interface CoursesViewProps {
  user: User;
  courses: Course[];
  onSelectCourse: (course: Course) => void;
  onRefreshCourses: () => void;
}

export default function CoursesView({
  user,
  courses,
  onSelectCourse,
  onRefreshCourses,
}: CoursesViewProps) {
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const [isNewCourseModal, setIsNewCourseModal] = useState(false);

  // Form Fields
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("General Studies");
  const [errorFields, setErrorFields] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // Dynamic Categories state from MongoDB
  const [categories, setCategories] = useState<any[]>([]);

  const loadCategories = async () => {
    try {
      const response = await axios.get("/categories");
      const res = response.data;
      if (Array.isArray(res)) {
        setCategories(res);
      }
    } catch (err: any) {
      console.error("Failed to load categories in CoursesView:", err);
    }
  };

  useEffect(() => {
    loadCategories();
  }, [courses]);

  // Extract unique categories
  const categoriesList = ["All", ...Array.from(new Set(courses.map((c) => c.category)))];

  // Filtering
  const filteredCourses = courses.filter((c) => {
    const matchesSearch =
      c.title.toLowerCase().includes(search.toLowerCase()) ||
      c.description.toLowerCase().includes(search.toLowerCase());
    const matchesCategory = selectedCategory === "All" || c.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const handleCreateCourseSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorFields(null);
    setLoading(true);

    try {
      if (!title || !description || !category) {
        throw new Error("All fields are required to register a course blueprint.");
      }

      await apiRequest("/courses", {
        method: "POST",
        body: JSON.stringify({ title, description, category }),
      });

      // Reset
      setTitle("");
      setDescription("");
      setCategory("General Studies");
      setIsNewCourseModal(false);
      onRefreshCourses();
    } catch (err: any) {
      setErrorFields(err.message || "Failed to establish course blueprint.");
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteCourse = async (courseId: string, e: React.MouseEvent) => {
    e.stopPropagation(); // Avoid triggering route navigation
    if (!window.confirm("Are you sure you want to completely remove this course blueprint? This removes all associated lectures, notes and quizzes.")) {
      return;
    }

    try {
      await apiRequest(`/courses/${courseId}`, {
        method: "DELETE",
      });
      onRefreshCourses();
    } catch (err: any) {
      alert(err.message || "Unable to delete course.");
    }
  };

  return (
    <div className="space-y-8 max-w-7xl mx-auto">
      {/* Header and Add button */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-extrabold font-display text-slate-950 dark:text-white">Edu-Curriculum Directory</h2>
          <p className="text-xs text-slate-400 mt-1">Explore custom modules, and track assignments</p>
        </div>

        <button
          onClick={() => setIsNewCourseModal(true)}
          className="bg-sky-500 hover:bg-sky-600 text-white font-bold py-3 px-5 rounded-2xl text-xs shadow-md shadow-sky-500/15 flex items-center gap-2 transition-all shrink-0"
        >
          <FolderPlus className="w-4.5 h-4.5" />
          Build New Class
        </button>
      </div>

      {/* Search and Filters bar */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800/80 p-4 rounded-3xl shadow-sm">
        {/* Search */}
        <div className="flex-1 relative">
          <Search className="w-4.5 h-4.5 text-slate-400 absolute left-4.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search classes, lecture topics, or tags..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-11 pr-5 py-3 border border-slate-200 dark:border-slate-800 rounded-2xl text-sm bg-transparent outline-none focus:ring-2 focus:ring-sky-500/20 transition-all"
          />
        </div>

        {/* Category tags overflow slider */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 md:pb-0 scrollbar-none shrink-0 border-t md:border-t-0 pt-3 md:pt-0">
          <Tag className="w-4 h-4 text-slate-400 hidden lg:inline-block pl-0.5" />
          {categoriesList.map((catName) => (
            <button
              key={catName}
              onClick={() => setSelectedCategory(catName)}
              className={`text-xs font-semibold px-4 py-2Rounded py-1.5 rounded-xl transition-all font-sans whitespace-nowrap ${
                selectedCategory === catName
                  ? "bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900"
                  : "bg-slate-100 dark:bg-slate-850 hover:bg-slate-200 text-slate-500 hover:text-slate-800"
              }`}
            >
              {catName}
            </button>
          ))}
        </div>
      </div>

      {/* Grid List matching filtered courses */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        {filteredCourses.map((course) => {
          const isOwner = course.mentorId === user.id;

          return (
            <div
              key={course._id}
              onClick={() => onSelectCourse(course)}
              className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800/60 rounded-3xl p-6.5 shadow-sm hover:shadow-md hover:-translate-y-1 cursor-pointer transition-all flex flex-col justify-between relative group"
            >
              {/* Card top elements */}
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-1">
                  <span className="bg-sky-50 dark:bg-sky-950/40 text-sky-500 px-3.5 py-1 rounded-full text-[10px] font-bold font-mono uppercase tracking-wider">
                    {course.category}
                  </span>
                  
                  {isOwner && (
                    <button
                      onClick={(e) => handleDeleteCourse(course._id, e)}
                      className="p-1.5 bg-slate-100/60 hover:bg-rose-500/10 hover:text-rose-505 text-slate-405 text-slate-400 rounded-lg hover:text-rose-500 transition-colors shrink-0"
                      title="Delete Course blueprint"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>

                <h3 className="text-lg font-bold font-display text-slate-905 text-slate-900 dark:text-white group-hover:text-sky-500 transition-colors">
                  {course.title}
                </h3>

                <p className="text-xs text-slate-500 dark:text-slate-405 dark:text-slate-400 leading-relaxed line-clamp-3">
                  {course.description}
                </p>

                {/* Educational Materials Quick Actions Row */}
                <div 
                  className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800/40 grid grid-cols-3 gap-2 shrink-0"
                  onClick={(e) => e.stopPropagation()}
                >
                  {/* Watch Video */}
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      if (course.firstVideoUrl) {
                        openFileInNewTab(course.firstVideoUrl);
                      } else {
                        onSelectCourse({ ...course, activeSection: "video" } as any);
                      }
                    }}
                    disabled={!course.firstVideoUrl}
                    className={`py-2 px-2.5 rounded-xl text-[10px] font-extrabold flex flex-col items-center justify-center gap-1 border transition-all cursor-pointer ${
                      course.firstVideoUrl
                        ? "bg-rose-50 text-rose-600 border-rose-100 hover:bg-rose-105 hover:scale-[1.02] dark:bg-rose-950/20 dark:text-rose-400 dark:border-rose-900/40"
                        : "bg-slate-50 text-slate-400 border-slate-100 dark:bg-slate-950/10 dark:text-slate-650 cursor-not-allowed opacity-50"
                    }`}
                    title={course.firstVideoUrl ? "Watch Video Lecture" : "No lecture video uploaded"}
                  >
                    <PlayCircle className="w-4.5 h-4.5 shrink-0" />
                    <span className="font-bold text-center select-none truncate w-full">Watch Video</span>
                  </button>

                  {/* Download Notes */}
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      if (course.firstPdfUrl) {
                        downloadCloudinaryOrLocalFile(course.firstPdfUrl, course.title);
                      }
                    }}
                    disabled={!course.firstPdfUrl}
                    className={`py-2 px-2.5 rounded-xl text-[10px] font-extrabold flex flex-col items-center justify-center gap-1 border transition-all cursor-pointer ${
                      course.firstPdfUrl
                        ? "bg-emerald-50 text-emerald-600 border-emerald-100 hover:bg-emerald-105 hover:scale-[1.02] dark:bg-emerald-950/25 dark:text-emerald-450 dark:border-emerald-900/40"
                        : "bg-slate-50 text-slate-400 border-slate-100 dark:bg-slate-950/10 dark:text-slate-650 cursor-not-allowed opacity-50"
                    }`}
                    title={course.firstPdfUrl ? "Download PDF Study Notes" : "No notes uploaded"}
                  >
                    <FileText className="w-4.5 h-4.5 shrink-0" />
                    <span className="font-bold text-center select-none truncate w-full">Download Notes</span>
                  </button>

                  {/* Attend Quiz */}
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectCourse({ ...course, activeSection: "quiz" } as any);
                    }}
                    disabled={!course.firstQuizId}
                    className={`py-2 px-2.5 rounded-xl text-[10px] font-extrabold flex flex-col items-center justify-center gap-1 border transition-all cursor-pointer ${
                      course.firstQuizId
                        ? "bg-indigo-50 text-indigo-600 border-indigo-100 hover:bg-indigo-105 hover:scale-[1.02] dark:bg-indigo-950/20 dark:text-indigo-400 dark:border-indigo-900/40"
                        : "bg-slate-50 text-slate-400 border-slate-100 dark:bg-slate-950/10 dark:text-slate-650 cursor-not-allowed opacity-50"
                    }`}
                    title={course.firstQuizId ? "Attend MCQ Assessment Quiz" : "No quiz attached"}
                  >
                    <CheckSquare className="w-4.5 h-4.5 shrink-0" />
                    <span className="font-bold text-center select-none truncate w-full">Attend Quiz</span>
                  </button>
                </div>
              </div>

              {/* Course mentor details & click footer */}
              <div className="mt-8 pt-4 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-lg bg-sky-500 text-white flex items-center justify-center font-bold text-xs">
                    {course.mentorName.charAt(0)}
                  </div>
                  <div className="text-left">
                    <span className="block text-[10.5px] font-bold text-slate-800 dark:text-slate-200">
                      {course.mentorName}
                    </span>
                    <span className="block text-[9px] text-slate-400 uppercase font-bold font-mono">Instructor</span>
                  </div>
                </div>

                <span className="text-xs font-bold text-sky-500 flex items-center gap-1 group-hover:translate-x-1.5 transition-transform">
                  Enter Class <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </div>
            </div>
          );
        })}

        {filteredCourses.length === 0 && (
          <div className="col-span-full py-16 text-center select-none bg-white dark:bg-slate-900 border border-dashed border-slate-200 dark:border-slate-800 rounded-3xl p-10 space-y-3">
            <BookMarked className="w-10 h-10 text-slate-350 mx-auto" />
            <h4 className="text-sm font-bold text-slate-900 dark:text-white">No courses match search indices</h4>
            <p className="text-xs text-slate-400">Try modifying search tags or check with teachers.</p>
          </div>
        )}
      </div>

      {/* Build Course Modal - Mentor Only */}
      {isNewCourseModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/45 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-3xl max-w-md w-full overflow-hidden shadow-2xl p-6 sm:p-8 relative animate-fade-in">
            <button
              onClick={() => setIsNewCourseModal(false)}
              className="absolute top-5 right-5 p-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-3 mb-6">
              <div className="bg-sky-500 text-white p-2.5 rounded-xl">
                <BookMarked className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-lg font-bold font-display">Build Course Blueprint</h3>
                <p className="text-xs text-slate-400">Instantiate a classroom catalog profile</p>
              </div>
            </div>

            {errorFields && (
              <div className="bg-rose-50 dark:bg-rose-950/35 border border-rose-150 border-rose-200 text-rose-600 text-xs p-3.5 rounded-2xl mb-4 text-left font-medium">
                {errorFields}
              </div>
            )}

            <form onSubmit={handleCreateCourseSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Course Title</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Introduction to React 19 State Models"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full px-4 py-3 border border-slate-200 dark:border-slate-800 rounded-2xl text-sm bg-transparent outline-none focus:ring-2 focus:ring-sky-550"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Category Tag</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full px-4 py-3 border border-slate-200 dark:border-slate-800 rounded-2xl text-sm bg-transparent focus:ring-2 focus:ring-sky-500 dark:bg-slate-900 outline-none"
                >
                  {categories.map((c: any) => (
                    <option key={c._id || c.name} value={c.name}>{c.name}</option>
                  ))}
                  {categories.length === 0 && (
                    <>
                      <option value="Database Systems">Database Systems</option>
                      <option value="General Studies">General Studies</option>
                    </>
                  )}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Descriptive Outline</label>
                <textarea
                  required
                  rows={4}
                  placeholder="Summarize course goals, lectures outline, criteria, and expected milestones..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full px-4 py-3 border border-slate-200 dark:border-slate-800 rounded-2xl text-sm bg-transparent outline-none focus:ring-2 focus:ring-sky-500 font-sans"
                />
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setIsNewCourseModal(false)}
                  className="flex-1 border text-xs font-bold py-3.5 rounded-2xl hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="flex-1 bg-sky-500 hover:bg-sky-600 disabled:bg-slate-400 text-white font-bold py-3.5 rounded-2xl text-xs"
                >
                  {loading ? "Registering..." : "Publish Blueprint"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
