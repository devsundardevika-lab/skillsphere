import React, { useState } from "react";
import {
  Compass, LayoutDashboard, BookMarked, Award, MessageCircle, Settings,
  LogOut, Sun, Moon, Bell, Play, FileText, PlusCircle, HelpCircle, User, Users, Menu, X
} from "lucide-react";
import { User as UserType, AppNotification } from "../types";
import EditProfileModal from "./EditProfileModal";

interface NavigationProps {
  user: UserType;
  activeTab: string;
  setActiveTab: (tab: string) => void;
  onLogout: () => void;
  theme: "light" | "dark";
  setTheme: (theme: "light" | "dark") => void;
  notifications: AppNotification[];
  clearNotifications: () => void;
  children: React.ReactNode;
  onUserUpdate: (updatedUser: UserType) => void;
}

export default function Navigation({
  user,
  activeTab,
  setActiveTab,
  onLogout,
  theme,
  setTheme,
  notifications,
  clearNotifications,
  children,
  onUserUpdate,
}: NavigationProps) {
  const [isOpenMobile, setIsOpenMobile] = useState(false);
  const [notifyOpen, setNotifyOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);

  const toggleTheme = () => {
    setTheme(theme === "light" ? "dark" : "light");
  };

  const menuItems = [
    { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
    { id: "courses", label: "Browse Courses", icon: BookMarked },
    { id: "scoreboard", label: "Global Scores", icon: Award },
    { id: "chat", label: "Chat", icon: MessageCircle },
  ];

  // Mentors get an exclusive section in their sidebar to manage classes
  const mentorItems = [
    { id: "mentor", label: "Instructor Hub", icon: PlusCircle },
  ];

  // Combine items to grant all accounts dual/unified access
  const currentItems = [...menuItems, ...mentorItems];

  return (
    <div className={`min-h-screen flex ${theme === "dark" ? "bg-slate-950 text-slate-100" : "bg-slate-50 text-slate-800"} transition-colors duration-200`}>
      {/* Sidebar - Desktop Layout */}
      <aside className={`hidden md:flex flex-col w-64 shrink-0 border-r ${
        theme === "dark" ? "bg-slate-900 border-slate-800" : "bg-white border-slate-200"
      }`}>
        {/* Brand Header */}
        <div className="h-16 flex items-center gap-3.5 px-6 border-b border-inherit">
          <div className="bg-sky-500 text-white p-2 rounded-xl shadow-md shadow-sky-500/25">
            <Compass className="w-5 h-5 animate-pulse" />
          </div>
          <span className="text-lg font-bold font-display tracking-tight bg-gradient-to-r from-sky-500 to-indigo-600 bg-clip-text text-transparent">
            SkillSphere
          </span>
        </div>

        {/* User Identity Display - Clickable to edit profile */}
        <div className="p-4 border-b border-inherit">
          <button
            onClick={() => setIsProfileOpen(true)}
            className="w-full flex items-center gap-3 bg-slate-100/60 dark:bg-slate-950/60 p-3 rounded-2xl border border-slate-200/30 dark:border-slate-850/40 hover:bg-slate-200/40 dark:hover:bg-slate-900 shadow-sm transition-all text-left relative group select-none"
            title="Configure Academic Profile"
            id="sidebar-profile-setting-trigger"
          >
            <div className="w-10 h-10 rounded-xl flex items-center justify-center font-bold text-sm shadow-inner uppercase shrink-0 transition-transform group-hover:scale-105 bg-sky-500 text-white">
              {user.name.substring(0, 2)}
            </div>
            <div className="overflow-hidden flex-1 min-w-0 pr-6">
              <h4 className="text-xs font-extrabold truncate text-slate-800 dark:text-slate-100 group-hover:text-sky-500 transition-colors">{user.name}</h4>
              <span className="inline-block text-[9px] font-extrabold uppercase px-2 py-0.5 mt-1 rounded-full bg-emerald-500/10 text-emerald-500">
                UNIFIED ACADEMY MEMBER
              </span>
            </div>
            <div className="absolute right-3.5 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-opacity">
              <Settings className="w-4 h-4 text-slate-400 rotate-0 group-hover:rotate-45 transition-transform" />
            </div>
          </button>
        </div>

        {/* Sidebar Menu Options */}
        <nav className="flex-1 px-4 py-6 space-y-1.5 overflow-y-auto">
          <div className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest pl-3 mb-2 font-mono">
            Navigation Link
          </div>
          {menuItems.map((item) => {
            const IconComponent = item.icon;
            const isSelected = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center gap-3.5 px-3 py-2.5 rounded-2xl text-sm font-semibold transition-all text-left ${
                  isSelected
                    ? "bg-sky-500 text-white shadow-lg shadow-sky-500/15"
                    : "text-slate-505 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/80 hover:text-slate-900 dark:hover:text-white"
                }`}
              >
                <IconComponent className={`w-5 h-5 ${isSelected ? "text-white" : "text-sky-500"}`} />
                {item.label}
              </button>
            );
          })}

          <div className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest pl-3 mt-6 mb-2 font-mono">
            MENTOR ACTIONS
          </div>
          {mentorItems.map((item) => {
            const IconComponent = item.icon;
            const isSelected = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center gap-3.5 px-3 py-2.5 rounded-2xl text-sm font-semibold transition-all text-left ${
                  isSelected
                    ? "bg-indigo-505 bg-indigo-600 text-white shadow-lg shadow-indigo-600/15"
                    : "text-slate-505 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/80 hover:text-slate-900 dark:hover:text-white"
                }`}
              >
                <IconComponent className={`w-5 h-5 ${isSelected ? "text-white" : "text-indigo-550"}`} />
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Footer Actions */}
        <div className="p-4 border-t border-inherit space-y-2">
          {/* Dark / Light Toggle */}
          <button
            onClick={toggleTheme}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold border text-left transition-colors ${
              theme === "dark"
                ? "border-slate-800 hover:bg-slate-800"
                : "border-slate-200 hover:bg-slate-50"
            }`}
          >
            {theme === "light" ? (
              <>
                <Moon className="w-4 h-4 text-emerald-500" />
                <span>Go Dark</span>
              </>
            ) : (
              <>
                <Sun className="w-4 h-4 text-yellow-500" />
                <span>Go Light</span>
              </>
            )}
          </button>

          {/* Sign Out */}
          <button
            onClick={onLogout}
            className="w-full flex items-center gap-3 px-3 py-2.5 text-xs font-semibold text-rose-500 hover:bg-rose-500/10 dark:hover:bg-rose-500/20 rounded-xl text-left transition-colors"
          >
            <LogOut className="w-4 h-4" />
            <span>Log Out</span>
          </button>
        </div>
      </aside>

      {/* Main Container Wrapper */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Header Dashboard Nav */}
        <header className={`h-16 flex items-center justify-between px-6 border-b ${
          theme === "dark" ? "bg-slate-900/40 border-slate-800/80" : "bg-white/40 border-slate-200"
        } sticky top-0 z-40 backdrop-blur-md`}>
          {/* Left: Mobile Trigger and Tab titles */}
          <div className="flex items-center gap-4">
            <button
              onClick={() => setIsOpenMobile(true)}
              className="md:hidden p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="text-lg font-bold font-display capitalize hidden sm:block">
              {activeTab === "courses" ? "Browse Curriculum" : activeTab} Panel
            </h1>
          </div>

          {/* Right Area: Announcements & User avatar */}
          <div className="flex items-center gap-4">
            {/* Notification drop */}
            <div className="relative">
              <button
                onClick={() => setNotifyOpen(!notifyOpen)}
                className={`p-2.5 rounded-xl relative transition-colors ${
                  theme === "dark" ? "hover:bg-slate-800" : "hover:bg-slate-100"
                }`}
              >
                <Bell className="w-5 h-5" />
                {notifications.length > 0 && (
                  <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-rose-500 rounded-full animate-bounce" />
                )}
              </button>

              {notifyOpen && (
                <div className={`absolute right-0 mt-3 w-80 rounded-2xl shadow-xl border overflow-hidden z-50 ${
                  theme === "dark" ? "bg-slate-900 border-slate-800" : "bg-white border-slate-200"
                }`}>
                  <div className="p-3.5 border-b border-inherit flex items-center justify-between">
                    <span className="text-xs font-bold font-display">Announcements ({notifications.length})</span>
                    {notifications.length > 0 && (
                      <button
                        onClick={() => { clearNotifications(); setNotifyOpen(false); }}
                        className="text-[10px] font-semibold text-sky-500 hover:underline"
                      >
                        Dismiss All
                      </button>
                    )}
                  </div>
                  <div className="max-h-72 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
                    {notifications.length === 0 ? (
                      <div className="p-6 text-center text-xs text-slate-400">
                        No active announcements or peer logs.
                      </div>
                    ) : (
                      notifications.map((n) => (
                        <div key={n.id} className="p-3.5 hover:bg-slate-50 dark:hover:bg-slate-800/50">
                          <div className="flex justify-between items-start gap-2">
                            <span className="text-xs font-bold text-slate-900 dark:text-white truncate">{n.title}</span>
                            <span className="text-[9px] font-mono text-slate-455 text-slate-400 shrink-0">
                              {new Date(n.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 font-sans">{n.message}</p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Quick user name tag - Click to open settings modal */}
            <button
              onClick={() => setIsProfileOpen(true)}
              className="flex items-center gap-2 border-l pl-4 border-slate-200 dark:border-slate-800 hover:opacity-85 active:scale-95 transition-all outline-none"
              title="Edit Profile Settings"
              id="header-profile-trigger"
            >
              <span className="text-xs font-extrabold hidden md:inline-block">Hi, {user.name.split(" ")[0]}</span>
              <div className="w-8 h-8 rounded-lg bg-sky-500 text-white flex items-center justify-center text-xs font-black uppercase shadow-sm">
                {user.name.charAt(0)}
              </div>
            </button>
          </div>
        </header>

        {/* Scrollable Workspace Container */}
        <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
          {children}
        </main>
      </div>

      {/* Mobile Drawer Backdrop */}
      {isOpenMobile && (
        <div className="fixed inset-0 z-50 md:hidden bg-slate-950/40 backdrop-blur-sm flex">
          <div className={`w-64 h-full flex flex-col p-6 animate-slide-in relative ${
            theme === "dark" ? "bg-slate-900" : "bg-white"
          }`}>
            <button
              onClick={() => setIsOpenMobile(false)}
              className="absolute top-4 right-4 p-1.5 rounded-xl bg-slate-100 dark:bg-slate-800"
            >
              <X className="w-4 h-4" />
            </button>

            {/* Brand */}
            <div className="flex items-center gap-3.5 mb-8">
              <div className="bg-sky-500 text-white p-1.5 rounded-lg">
                <Compass className="w-4 h-4" />
              </div>
              <span className="font-bold text-sky-500 font-display">SkillSphere</span>
            </div>

            <div className="flex-1 space-y-1.5">
              <div className="text-[10px] font-semibold text-slate-400 uppercase tracking-widest pl-2 mb-2 font-mono">
                LINK MENU
              </div>
              {currentItems.map((item) => {
                const IconComponent = item.icon;
                const isSelected = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => { setActiveTab(item.id); setIsOpenMobile(false); }}
                    className={`w-full flex items-center gap-3.5 px-3 py-2.5 rounded-xl text-sm font-semibold text-left transition-colors ${
                      isSelected
                        ? "bg-sky-500 text-white"
                        : "text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                    }`}
                  >
                    <IconComponent className="w-4 h-4" />
                    {item.label}
                  </button>
                );
              })}
            </div>

            <div className="border-t pt-4 space-y-2">
              <button
                onClick={() => { setIsProfileOpen(true); setIsOpenMobile(false); }}
                className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 text-left transition-colors"
                id="mobile-profile-trigger"
              >
                <Settings className="w-4 h-4 text-sky-500" />
                <span>Account Settings</span>
              </button>
              <button
                onClick={toggleTheme}
                className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 text-left transition-colors"
              >
                {theme === "light" ? <Moon className="w-4 h-4 text-emerald-500" /> : <Sun className="w-4 h-4 text-yellow-500" />}
                Toggle Colors
              </button>
              <button
                onClick={() => { onLogout(); setIsOpenMobile(false); }}
                className="w-full flex items-center gap-3 px-3 py-2.5 text-xs font-semibold text-rose-500 hover:bg-rose-500/10 text-left transition-colors"
              >
                <LogOut className="w-4 h-4" />
                Logout
              </button>
            </div>
          </div>
        </div>
      )}
      <EditProfileModal
        user={user}
        isOpen={isProfileOpen}
        onClose={() => setIsProfileOpen(false)}
        onUserUpdate={onUserUpdate}
      />
    </div>
  );
}
