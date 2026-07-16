import { Response } from "express";
import { Course, Video, Note, Quiz, Category, Score, Message } from "../database";
import { AuthenticatedRequest } from "../middleware/auth";
import { uploadToStorage } from "../cloudinary";

export const getCourses = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const coursesList = await Course.find();
    
    // Dynamically retrieve associated materials metrics so direct cards show active buttons
    const enhancedCourses = await Promise.all(
      coursesList.map(async (course: any) => {
        const videos = await Video.find({ courseId: course._id });
        const notes = await Note.find({ courseId: course._id });
        const quizzes = await Quiz.find({ courseId: course._id });
        return {
          ...course,
          videosCount: videos.length,
          notesCount: notes.length,
          quizzesCount: quizzes.length,
          firstVideoUrl: videos[0]?.videoUrl || null,
          firstVideoTitle: videos[0]?.title || null,
          firstPdfUrl: notes[0]?.pdfUrl || null,
          firstQuizId: quizzes[0]?._id || null
        };
      })
    );
    
    res.json(enhancedCourses);
  } catch (error) {
    console.error("Error retrieving courses list:", error);
    res.status(500).json({ message: "Unable to retrieve courses." });
  }
};

export const publishCourse = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { title, description, category, quizQuestions } = req.body;
    
    if (!title || !description) {
      res.status(400).json({ message: "Course title and description outlines are required." });
      return;
    }

    if (!req.user) {
      res.status(401).json({ message: "Unauthorized login credentials." });
      return;
    }

    // Access uploaded files if any
    const files = req.files as { [fieldname: string]: Express.Multer.File[] } | undefined;
    const thumbnailFile = files?.["thumbnail"]?.[0];
    const videoFile = files?.["video"]?.[0];
    const noteFile = files?.["note"]?.[0];

    // 1. Upload Thumbnail Image
    let thumbnailUrl = "";
    if (thumbnailFile) {
      try {
        const uploadResult = await uploadToStorage(thumbnailFile, "image");
        thumbnailUrl = uploadResult.url;
      } catch (err) {
        console.error("Thumbnail Upload Error: ", err);
      }
    }

    // 2. Create the Course profile
    const newCourse = await Course.create({
      title,
      description,
      category: category || "General Studies",
      mentorId: req.user.id,
      mentorName: req.user.name,
      thumbnail: thumbnailUrl,
      createdAt: new Date().toISOString()
    });

    // 3. Upload and record Video if provided
    if (videoFile) {
      try {
        const uploadResult = await uploadToStorage(videoFile, "video");
        await Video.create({
          courseId: newCourse._id,
          title: `${title} - Introduction Lecture`,
          description: "Core syllabus lecture video",
          videoUrl: uploadResult.url,
          publicId: uploadResult.publicId,
          createdAt: new Date().toISOString()
        });
      } catch (err) {
        console.error("Video Upload Warning: ", err);
      }
    }

    // 4. Upload and record PDF Guide notes if provided
    if (noteFile) {
      try {
        const uploadResult = await uploadToStorage(noteFile, "raw");
        await Note.create({
          courseId: newCourse._id,
          title: `${title} - PDF Syllabus Document`,
          pdfUrl: uploadResult.url,
          category: "General Notes",
          createdAt: new Date().toISOString()
        });
      } catch (err) {
        console.error("PDF Upload Warning: ", err);
      }
    }

    // 5. Structure questions lists and record Quiz if provided
    if (quizQuestions) {
      try {
        const parsed = JSON.parse(quizQuestions);
        if (Array.isArray(parsed) && parsed.length > 0) {
          const validatedQuestions = parsed.map((q: any, i: number) => ({
            _id: q._id || `q-${Date.now()}-${i}`,
            text: q.text || "Assessment Checklist Question",
            options: q.options || ["", "", "", ""],
            answerIndex: typeof q.answerIndex === "number" ? q.answerIndex : 0
          }));

          await Quiz.create({
            courseId: newCourse._id,
            title: `${title} - Module Performance Check`,
            description: `Auto-scored MCQ evaluation sheet for class: ${title}`,
            questions: validatedQuestions,
            createdAt: new Date().toISOString()
          });
        }
      } catch (err) {
        console.error("Quiz building validation warning: ", err);
      }
    }

    const io = req.app.get("io");
    if (io) {
      io.emit("courses:updated");
    }

    res.status(201).json(newCourse);
  } catch (error) {
    console.error("Error publishing full course package:", error);
    res.status(500).json({ message: "Inability to process backend upload and registration sequence." });
  }
};

export const createCourse = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { title, description, category } = req.body;
    if (!title || !description || !category) {
      res.status(400).json({ message: "Title, description, and category are required." });
      return;
    }

    if (!req.user) {
      res.status(401).json({ message: "Unauthorized credentials" });
      return;
    }

    const newCourse = await Course.create({
      title,
      description,
      category,
      mentorId: req.user.id,
      mentorName: req.user.name,
      createdAt: new Date().toISOString()
    });

    const io = req.app.get("io");
    if (io) {
      io.emit("courses:updated");
    }

    res.status(201).json(newCourse);
  } catch (error) {
    console.error("Error creating course:", error);
    res.status(500).json({ message: "Failed to create new course." });
  }
};

export const getCourseDetails = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { courseId } = req.params;
    const currentCourse = await Course.findById(courseId);

    if (!currentCourse) {
      res.status(404).json({ message: "Course program not found." });
      return;
    }

    // Retrieve sub-materials
    const videosList = await Video.find({ courseId });
    const notesList = await Note.find({ courseId });
    const quizzesList = await Quiz.find({ courseId });

    res.json({
      course: currentCourse,
      videos: videosList,
      notes: notesList,
      quizzes: quizzesList
    });
  } catch (error) {
    console.error("Error loading course details:", error);
    res.status(500).json({ message: "Failed to assemble course details material." });
  }
};

export const deleteCourse = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { courseId } = req.params;
    const currentCourse = await Course.findById(courseId);

    if (!currentCourse) {
      res.status(404).json({ message: "Course not found." });
      return;
    }

    if (!req.user || currentCourse.mentorId !== req.user.id) {
      res.status(403).json({ message: "Permission denied to mutate this course blueprint." });
      return;
    }

    // Cascade deletion of all documents linked to this courseId
    await Course.findByIdAndDelete(courseId);
    await Video.deleteMany({ courseId });
    await Note.deleteMany({ courseId });
    await Quiz.deleteMany({ courseId });
    await Score.deleteMany({ courseId });
    await Message.deleteMany({ room: courseId });

    const io = req.app.get("io");
    if (io) {
      io.emit("courses:updated");
    }

    res.json({ message: "Course successfully removed." });
  } catch (error) {
    console.error("Error deleting course:", error);
    res.status(500).json({ message: "Could not remove specified course listing." });
  }
};

export const getCategories = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const list = await Category.find();
    res.json(list);
  } catch (e) {
    console.error("Error fetching categories:", e);
    res.status(500).json({ message: "Could not fetch categories." });
  }
};

export const createCategory = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { name } = req.body;
    if (!name || !name.trim()) {
      res.status(400).json({ message: "Category tag name is required." });
      return;
    }

    const trimmedName = name.trim();
    const existing = await Category.find();
    const duplicate = existing.find(
      (c: any) => c.name.trim().toLowerCase() === trimmedName.toLowerCase()
    );

    if (duplicate) {
      res.status(400).json({ message: "Category tag already exists!" });
      return;
    }

    const newCategory = await Category.create({
      name: trimmedName
    });

    const io = req.app.get("io");
    if (io) {
      io.emit("courses:updated");
    }

    res.status(201).json(newCategory);
  } catch (e) {
    console.error("Error creating category:", e);
    res.status(500).json({ message: "Failed to create category tag." });
  }
};
