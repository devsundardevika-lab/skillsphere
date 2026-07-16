import fs from "fs";
import { Response } from "express";
import { AuthenticatedRequest } from "../middleware/auth";
import { Video, Note, Quiz, Score, Course, User } from "../database";
import { uploadToStorage } from "../cloudinary";

// Video management
export const uploadVideo = async (req: AuthenticatedRequest, res: Response) => {
  const file = req.file;
  try {
    const { courseId, title, description } = req.body;

    if (!courseId || !title || !file) {
      if (file && file.path && fs.existsSync(file.path)) {
        try { fs.unlinkSync(file.path); } catch (e) {}
      }
      res.status(400).json({ message: "Course ID, video title, and file are required." });
      return;
    }

    // Verify course exists
    const currentCourse = await Course.findById(courseId);
    if (!currentCourse) {
      if (file.path && fs.existsSync(file.path)) {
        try { fs.unlinkSync(file.path); } catch (e) {}
      }
      res.status(404).json({ message: "Course not found." });
      return;
    }

    // Direct multi-part upload
    const uploadResult = await uploadToStorage(file, "video");

    const newVideo = await Video.create({
      courseId,
      title,
      description: description || "",
      videoUrl: uploadResult.url,
      publicId: uploadResult.publicId,
      createdAt: new Date().toISOString()
    });

    const io = req.app.get("io");
    if (io) {
      io.emit("courses:updated");
    }

    res.status(201).json(newVideo);
  } catch (error: any) {
    console.error("Video uploads crash: ", error);
    if (file && file.path && fs.existsSync(file.path)) {
      try { fs.unlinkSync(file.path); } catch (e) {}
    }
    res.status(500).json({ message: "Unable to complete video upload process." });
  }
};

// Notes management
export const uploadNote = async (req: AuthenticatedRequest, res: Response) => {
  const file = req.file;
  try {
    const { courseId, title, category } = req.body;

    if (!courseId || !title || !file) {
      if (file && file.path && fs.existsSync(file.path)) {
        try { fs.unlinkSync(file.path); } catch (e) {}
      }
      res.status(400).json({ message: "Course ID, document title, and PDF file are required." });
      return;
    }

    const currentCourse = await Course.findById(courseId);
    if (!currentCourse) {
      if (file.path && fs.existsSync(file.path)) {
        try { fs.unlinkSync(file.path); } catch (e) {}
      }
      res.status(404).json({ message: "Course blueprint was not found." });
      return;
    }

    const uploadResult = await uploadToStorage(file, "raw");

    const newNote = await Note.create({
      courseId,
      title,
      pdfUrl: uploadResult.url,
      secure_url: uploadResult.url,
      public_id: uploadResult.publicId,
      publicId: uploadResult.publicId,
      category: category || currentCourse.category || "General Notes",
      createdAt: new Date().toISOString()
    });

    const io = req.app.get("io");
    if (io) {
      io.emit("courses:updated");
    }

    res.status(201).json(newNote);
  } catch (error: any) {
    console.error("Notes upload malfunction:", error);
    if (file && file.path && fs.existsSync(file.path)) {
      try { fs.unlinkSync(file.path); } catch (e) {}
    }
    res.status(500).json({ message: "System error: could not upload notes." });
  }
};

// Quiz creations
export const createQuiz = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { courseId, title, description, questions } = req.body;

    if (!courseId || !title || !questions || !Array.isArray(questions)) {
      res.status(400).json({ message: "Missing courseId, title, or valid questions formatted list." });
      return;
    }

    const currentCourse = await Course.findById(courseId);
    if (!currentCourse) {
      res.status(404).json({ message: "Course not found." });
      return;
    }

    // Format questions
    const validatedQuestions = questions.map((q: any, index: number) => {
      if (!q.text || !Array.isArray(q.options) || typeof q.answerIndex !== "number") {
        throw new Error(`Invalid schema layout structural format inside question index ${index}.`);
      }
      return {
        _id: q._id || `q-${Date.now()}-${index}`,
        text: q.text,
        options: q.options,
        answerIndex: q.answerIndex
      };
    });

    const newQuiz = await Quiz.create({
      courseId,
      title,
      description: description || "",
      questions: validatedQuestions,
      createdAt: new Date().toISOString()
    });

    const io = req.app.get("io");
    if (io) {
      io.emit("courses:updated");
    }

    res.status(201).json(newQuiz);
  } catch (error: any) {
    console.error("Quiz building error:", error);
    res.status(500).json({ message: error.message || "Failed to create new quiz assessment." });
  }
};

// Quiz submission
export const submitQuizResult = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { quizId, answers } = req.body; // answers is an array or object mapping questionId -> answerIndex
    if (!quizId || !answers) {
      res.status(400).json({ message: "Quiz ID and user answers mapping are required." });
      return;
    }

    const quiz = await Quiz.findById(quizId);
    if (!quiz) {
      res.status(404).json({ message: "Active quiz test not found." });
      return;
    }

    if (!req.user) {
      res.status(401).json({ message: "Unauthenticated user credentials." });
      return;
    }

    // Let's count correct responses
    let correctCount = 0;
    const totalQuestions = quiz.questions.length;

    quiz.questions.forEach((q: any) => {
      const studentChoice = answers[q._id];
      if (studentChoice !== undefined && Number(studentChoice) === q.answerIndex) {
        correctCount++;
      }
    });

    const percentage = totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 100) : 0;

    // Record the high score row
    const studentId = req.user.id;
    const studentName = req.user.name;

    // Check if the student already took this quiz and scored higher
    const queryFilter = { quizId, studentId };
    const previousScore = await Score.findOne(queryFilter);

    let recordedScore;
    if (previousScore) {
      // Keep user's best score
      if (correctCount > previousScore.score) {
        recordedScore = await Score.findByIdAndUpdate(previousScore._id, {
          score: correctCount,
          totalQuestions,
          percentage,
          completedAt: new Date().toISOString()
        });
      } else {
        recordedScore = previousScore;
      }
    } else {
      recordedScore = await Score.create({
        quizId,
        courseId: quiz.courseId,
        studentId,
        studentName,
        score: correctCount,
        totalQuestions,
        percentage,
        completedAt: new Date().toISOString()
      });
    }

    const io = req.app.get("io");
    if (io) {
      io.emit("scoreboard:updated");
      io.emit("courses:updated");
    }

    res.json({
      score: correctCount,
      totalQuestions,
      percentage,
      recordedScore
    });
  } catch (error) {
    console.error("Error submitting quiz results:", error);
    res.status(500).json({ message: "Submission failed due to system exception." });
  }
};

// General scoreboard standings
export const getScoreboard = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const scores = await Score.find();
    const students = await User.find({ role: "student" });

    // Build unique aggregated points of top active student learners
    // To present high fidelity stats: gather total correct answers, total quiz count, and average accuracy%
    const leaderBoardMap: { [studentId: string]: { studentName: string; totalPoints: number; quizzesTaken: number; totalAccuracySum: number } } = {};

    scores.forEach((s: any) => {
      if (!leaderBoardMap[s.studentId]) {
        leaderBoardMap[s.studentId] = {
          studentName: s.studentName,
          totalPoints: 0,
          quizzesTaken: 0,
          totalAccuracySum: 0
        };
      }
      leaderBoardMap[s.studentId].totalPoints += s.score;
      leaderBoardMap[s.studentId].quizzesTaken += 1;
      leaderBoardMap[s.studentId].totalAccuracySum += s.percentage;
    });

    // Populate missing registered students with 0 points to feel highly complete
    students.forEach((stdObj: any) => {
      if (!leaderBoardMap[stdObj._id]) {
        leaderBoardMap[stdObj._id] = {
          studentName: stdObj.name,
          totalPoints: 0,
          quizzesTaken: 0,
          totalAccuracySum: 0
        };
      }
    });

    // Generate ranked list
    const rankedList = Object.keys(leaderBoardMap)
      .map(id => {
        const item = leaderBoardMap[id];
        return {
          studentId: id,
          studentName: item.studentName,
          totalPoints: item.totalPoints,
          quizzesTaken: item.quizzesTaken,
          avgAccuracy: item.quizzesTaken > 0 ? Math.round(item.totalAccuracySum / item.quizzesTaken) : 0
        };
      })
      .sort((a, b) => b.totalPoints - a.totalPoints || b.avgAccuracy - a.avgAccuracy);

    // Apply ranking keys
    const finalStandings = rankedList.map((st, idx) => ({
      ...st,
      rank: idx + 1
    }));

    res.json({
      standings: finalStandings,
      recentScores: scores.slice(-15).reverse() // Include dynamic breakdown logs
    });
  } catch (error) {
    console.error("Error aggregating scoreboard:", error);
    res.status(500).json({ message: "Could not generate scoreboard tallies." });
  }
};
