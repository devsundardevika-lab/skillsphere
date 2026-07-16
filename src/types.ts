export interface User {
  id: string;
  name: string;
  email: string;
  role: "student" | "mentor";
}

export interface Course {
  _id: string;
  title: string;
  description: string;
  mentorId: string;
  mentorName: string;
  category: string;
  createdAt: string;
  thumbnail?: string;
  videosCount?: number;
  notesCount?: number;
  quizzesCount?: number;
  firstVideoUrl?: string | null;
  firstVideoTitle?: string | null;
  firstPdfUrl?: string | null;
  firstQuizId?: string | null;
}

export interface Video {
  _id: string;
  courseId: string;
  title: string;
  description: string;
  videoUrl: string;
  publicId: string;
  createdAt: string;
}

export interface Note {
  _id: string;
  courseId: string;
  title: string;
  pdfUrl: string;
  category: string;
  createdAt: string;
}

export interface Question {
  _id: string;
  text: string;
  options: string[];
  answerIndex: number;
}

export interface Quiz {
  _id: string;
  courseId: string;
  title: string;
  description: string;
  questions: Question[];
  createdAt: string;
}

export interface ScoreLog {
  _id: string;
  quizId: string;
  courseId: string;
  studentId: string;
  studentName: string;
  score: number;
  totalQuestions: number;
  percentage: number;
  completedAt: string;
}

export interface ScoreboardStanding {
  studentId: string;
  studentName: string;
  totalPoints: number;
  quizzesTaken: number;
  avgAccuracy: number;
  rank: number;
}

export interface ChatMessage {
  _id: string;
  room: string;
  senderId: string;
  senderName: string;
  senderRole: "student" | "mentor";
  text: string;
  createdAt: string;
}

export interface AppNotification {
  id: string;
  type: "presence" | "announcement" | "general";
  title: string;
  message: string;
  createdAt: string;
}
