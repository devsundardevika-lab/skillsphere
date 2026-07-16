import fs from "fs";
import path from "path";
import { Router } from "express";
import multer from "multer";
import { register, login, getProfile, updateProfile } from "../controllers/authController";
import { getCourses, createCourse, getCourseDetails, deleteCourse, publishCourse, getCategories, createCategory } from "../controllers/courseController";
import { uploadVideo, uploadNote, createQuiz, submitQuizResult, getScoreboard } from "../controllers/learningController";
import { authenticateToken, requireRole } from "../middleware/auth";

const router = Router();

// Configure Multer for Disk Storage with ESM/CJS compatibility wrapper
const multerCreator = (multer as any).default || multer;
const storage = multerCreator.diskStorage({
  destination: (req, file, cb) => {
    const dir = path.join(process.cwd(), "public", "uploads");
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    cb(null, dir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
    cb(null, uniqueSuffix + path.extname(file.originalname || ""));
  }
});

const upload = multerCreator({
  storage,
  limits: {
    fileSize: 500 * 1024 * 1024, // Support up to 500MB uploads
  },
});

// --- AUTHENTICATION ENDPOINTS ---
router.post("/auth/register", register);
router.post("/auth/login", login);
router.get("/auth/profile", authenticateToken, getProfile);
router.put("/auth/profile", authenticateToken, updateProfile);

// --- COURSES DIRECTORY ENDPOINTS ---
router.get("/courses", authenticateToken, getCourses);
router.post("/courses", authenticateToken, requireRole("mentor"), createCourse);
router.post(
  "/courses/publish",
  authenticateToken,
  requireRole("mentor"),
  upload.fields([
    { name: "thumbnail", maxCount: 1 },
    { name: "video", maxCount: 1 },
    { name: "note", maxCount: 1 }
  ]),
  publishCourse
);
router.get("/courses/:courseId", authenticateToken, getCourseDetails);
router.delete("/courses/:courseId", authenticateToken, requireRole("mentor"), deleteCourse);

// --- DYNAMIC CATEGORIES ENDPOINTS ---
router.get("/categories", authenticateToken, getCategories);
router.post("/categories", authenticateToken, createCategory);

// --- FILES & NOTES UPLOADS ENDPOINTS ---
// Mentor uploads a lecture video
router.post(
  "/courses/upload-video",
  authenticateToken,
  requireRole("mentor"),
  upload.single("video"),
  uploadVideo
);

// Mentor uploads notes document
router.post(
  "/courses/upload-note",
  authenticateToken,
  requireRole("mentor"),
  upload.single("note"),
  uploadNote
);

// --- ASSESSMENT QUIZZES ENDPOINTS ---
// Mentor designs new quiz
router.post("/quizzes", authenticateToken, requireRole("mentor"), createQuiz);

// Student submits quiz answer card sheets
router.post("/quizzes/submit", authenticateToken, submitQuizResult);

// --- GLOBAL LEADERBOARDS & SCORES ---
router.get("/scoreboard", authenticateToken, getScoreboard);

// --- CHAT MESSAGES ENDPOINTS ---
import { Message } from "../database";
router.delete("/chat/messages/:messageId", authenticateToken, async (req: any, res: any) => {
  try {
    const { messageId } = req.params;
    const msg = await Message.findById(messageId);
    if (!msg) {
      return res.status(404).json({ error: "Message not found" });
    }

    // Only allow message owner or admin (mentor role) to delete messages
    if (msg.senderId !== req.user.id && req.user.role !== "mentor") {
      return res.status(403).json({ error: "Unauthorized to delete this message" });
    }

    await Message.findByIdAndDelete(messageId);

    // Broadcast deletion event instantly to other clients via Socket.io
    const io = req.app.get("io");
    if (io) {
      io.to(msg.room).emit("chat:deleted", { messageId });
    }

    res.json({ success: true, messageId });
  } catch (err: any) {
    console.error("Error deleting chat message: ", err);
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
