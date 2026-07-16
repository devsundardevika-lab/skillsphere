import { Request, Response } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { User } from "../database";

const JWT_SECRET = process.env.JWT_SECRET || "superspheresecurityjwtkey2026";

export const register = async (req: Request, res: Response) => {
  try {
    const { name, email, password, role } = req.body;

    if (!name || !email || !password || !role) {
      res.status(400).json({ message: "All fields (name, email, password, role) are required." });
      return;
    }

    if (role !== "student" && role !== "mentor") {
      res.status(400).json({ message: "Invalid role selection. Choose either student or mentor." });
      return;
    }

    // Check if user already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      res.status(400).json({ message: "An account with this email already exists." });
      return;
    }

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Create user record
    const newUser = await User.create({
      name,
      email,
      password: hashedPassword,
      role
    });

    // Create JWT
    const token = jwt.sign(
      { id: newUser._id, name: newUser.name, email: newUser.email, role: newUser.role },
      JWT_SECRET,
      { expiresIn: "7d" }
    );

    res.status(201).json({
      token,
      user: {
        id: newUser._id,
        name: newUser.name,
        email: newUser.email,
        role: newUser.role
      }
    });
  } catch (error: any) {
    console.error("Registration error:", error);
    res.status(500).json({ message: "Unable to complete registration. Server error." });
  }
};

export const login = async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      res.status(400).json({ message: "Email and password are required fields." });
      return;
    }

    const user = await User.findOne({ email });
    if (!user) {
      res.status(400).json({ message: "Invalid login credentials. User not found." });
      return;
    }

    // Compare passwords
    const isMatched = await bcrypt.compare(password, user.password);
    if (!isMatched) {
      res.status(400).json({ message: "Invalid login credentials. Incorrect password." });
      return;
    }

    // Sign JWT
    const token = jwt.sign(
      { id: user._id, name: user.name, email: user.email, role: user.role },
      JWT_SECRET,
      { expiresIn: "7d" }
    );

    res.json({
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role
      }
    });
  } catch (error: any) {
    console.error("Login internal error:", error);
    res.status(500).json({ message: "Unexpected server difficulty during login." });
  }
};

export const getProfile = async (req: any, res: Response) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) {
      res.status(404).json({ message: "Profile not found." });
      return;
    }
    res.json({
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role
    });
  } catch (error) {
    res.status(500).json({ message: "Error fetching user profile." });
  }
};

export const updateProfile = async (req: any, res: Response) => {
  try {
    const { name, email, password, role } = req.body;
    const userId = req.user.id;

    const user = await User.findById(userId);
    if (!user) {
      res.status(404).json({ message: "User not found." });
      return;
    }

    const updates: any = {};
    if (name) updates.name = name;
    if (role) {
      if (role !== "student" && role !== "mentor") {
        res.status(400).json({ message: "Invalid role selection. Choose either student or mentor." });
        return;
      }
      updates.role = role;
    }

    if (email) {
      const existing = await User.findOne({ email });
      if (existing && existing._id !== userId) {
        res.status(400).json({ message: "An account with this email already exists." });
        return;
      }
      updates.email = email;
    }

    if (password) {
      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash(password, salt);
      updates.password = hashedPassword;
    }

    const updatedUser = await User.findByIdAndUpdate(userId, updates);
    if (!updatedUser) {
      res.status(500).json({ message: "Failed to update profile." });
      return;
    }

    const token = jwt.sign(
      { id: updatedUser._id, name: updatedUser.name, email: updatedUser.email, role: updatedUser.role },
      JWT_SECRET,
      { expiresIn: "7d" }
    );

    res.json({
      token,
      user: {
        id: updatedUser._id,
        name: updatedUser.name,
        email: updatedUser.email,
        role: updatedUser.role
      }
    });
  } catch (error) {
    console.error("Profile update error:", error);
    res.status(500).json({ message: "Error updating user profile." });
  }
};

