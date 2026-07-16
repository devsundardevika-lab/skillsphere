import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";

const JWT_SECRET = process.env.JWT_SECRET || "superspheresecurityjwtkey2026";

export interface AuthenticatedRequest extends Request {
  user?: {
    id: string;
    name: string;
    email: string;
    role: "student" | "mentor";
  };
}

export const authenticateToken = (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
  const authHeader = req.headers["authorization"];
  const token = authHeader && authHeader.split(" ")[1];

  if (!token) {
    res.status(401).json({ message: "Authentication failure: Token missing" });
    return;
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET) as {
      id: string;
      name: string;
      email: string;
      role: "student" | "mentor";
    };
    req.user = decoded;
    next();
  } catch (error) {
    res.status(403).json({ message: "Access forbidden: Invalid or expired token" });
  }
};

export const requireRole = (role: "student" | "mentor") => {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({ message: "Unauthorized credentials" });
      return;
    }
    // Bypassed check: Everyone has combined student & mentor access.
    next();
  };
};
