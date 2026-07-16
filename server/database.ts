import fs from "fs";
import path from "path";

// Ensure data folder exists
const DATA_DIR = path.join(process.cwd(), "server-data");
const DB_FILE = path.join(DATA_DIR, "db.json");

if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

interface DBState {
  users: any[];
  courses: any[];
  videos: any[];
  notes: any[];
  quizzes: any[];
  scores: any[];
  messages: any[];
  categories: any[];
}

const defaultState: DBState = {
  users: [],
  courses: [],
  videos: [],
  notes: [],
  quizzes: [],
  scores: [],
  messages: [],
  categories: [
    { _id: "cat-4", name: "Database Systems" },
    { _id: "cat-5", name: "General Studies" }
  ]
};

// Seed initial courses if empty
const seedCourses: any[] = [];

class DatabaseConnection {
  private state: DBState = { ...defaultState };

  constructor() {
    this.load();
  }

  private load() {
    try {
      if (fs.existsSync(DB_FILE)) {
        const fileContent = fs.readFileSync(DB_FILE, "utf-8");
        this.state = JSON.parse(fileContent);
        // Ensure all collections exist
        for (const key of Object.keys(defaultState) as Array<keyof DBState>) {
          if (!this.state[key]) {
            this.state[key] = [];
          }
        }
      } else {
        this.state = { ...defaultState };
        this.state.courses = [...seedCourses];
        this.save();
      }
    } catch (e) {
      console.error("Local database load error, running with empty structure:", e);
      this.state = { ...defaultState, courses: [...seedCourses] };
    }
  }

  public save() {
    try {
      fs.writeFileSync(DB_FILE, JSON.stringify(this.state, null, 2), "utf-8");
    } catch (e) {
      console.error("Database save error:", e);
    }
  }

  public getCollection(name: keyof DBState): any[] {
    return this.state[name] || [];
  }

  public setCollection(name: keyof DBState, records: any[]) {
    this.state[name] = records;
    this.save();
  }
}

const dbConn = new DatabaseConnection();

export class MockMongoModel<T extends { _id: string }> {
  private collectionName: keyof DBState;

  constructor(collectionName: keyof DBState) {
    this.collectionName = collectionName;
  }

  private getRecords(): T[] {
    return dbConn.getCollection(this.collectionName) as T[];
  }

  private setRecords(records: T[]) {
    dbConn.setCollection(this.collectionName, records);
  }

  async find(filter: Partial<T> = {}): Promise<T[]> {
    const list = this.getRecords();
    return list.filter((item: any) => {
      for (const key in filter) {
        if (filter[key] !== undefined && item[key] !== filter[key]) {
          return false;
        }
      }
      return true;
    });
  }

  async findOne(filter: Partial<T>): Promise<T | null> {
    const list = this.getRecords();
    const found = list.find((item: any) => {
      for (const key in filter) {
        if (filter[key] !== undefined && item[key] !== filter[key]) {
          return false;
        }
      }
      return true;
    });
    return found || null;
  }

  async findById(id: string): Promise<T | null> {
    const list = this.getRecords();
    const found = list.find(item => item._id === id);
    return found || null;
  }

  async create(doc: Omit<T, "_id"> & Partial<Pick<T, "_id">>): Promise<T> {
    const records = this.getRecords();
    const newId = doc._id || Math.random().toString(36).substring(2, 11);
    const newRecord = { ...doc, _id: newId } as unknown as T;
    records.push(newRecord);
    this.setRecords(records);
    return newRecord;
  }

  async findByIdAndUpdate(id: string, updates: Partial<T>): Promise<T | null> {
    const records = this.getRecords();
    const idx = records.findIndex(item => item._id === id);
    if (idx === -1) return null;
    const updated = { ...records[idx], ...updates };
    records[idx] = updated;
    this.setRecords(records);
    return updated;
  }

  async findOneAndUpdate(filter: Partial<T>, updates: Partial<T>): Promise<T | null> {
    const records = this.getRecords();
    const idx = records.findIndex((item: any) => {
      for (const key in filter) {
        if (filter[key] !== undefined && item[key] !== filter[key]) {
          return false;
        }
      }
      return true;
    });
    if (idx === -1) return null;
    const updated = { ...records[idx], ...updates };
    records[idx] = updated;
    this.setRecords(records);
    return updated;
  }

  async deleteOne(filter: Partial<T>): Promise<{ deletedCount: number }> {
    const records = this.getRecords();
    const idx = records.findIndex((item: any) => {
      for (const key in filter) {
        if (filter[key] !== undefined && item[key] !== filter[key]) {
          return false;
        }
      }
      return true;
    });
    if (idx === -1) {
      return { deletedCount: 0 };
    }
    records.splice(idx, 1);
    this.setRecords(records);
    return { deletedCount: 1 };
  }

  async deleteMany(filter: Partial<T>): Promise<{ deletedCount: number }> {
    const records = this.getRecords();
    const initialLength = records.length;
    const remaining = records.filter((item: any) => {
      for (const key in filter) {
        if (filter[key] !== undefined && item[key] !== filter[key]) {
          return true; // keep
        }
      }
      return false; // delete
    });
    this.setRecords(remaining);
    return { deletedCount: initialLength - remaining.length };
  }

  async findByIdAndDelete(id: string): Promise<T | null> {
    const records = this.getRecords();
    const idx = records.findIndex(item => item._id === id);
    if (idx === -1) return null;
    const deleted = records[idx];
    records.splice(idx, 1);
    this.setRecords(records);
    return deleted;
  }
}

// Collections models mapping
export const User = new MockMongoModel<any>("users");
export const Course = new MockMongoModel<any>("courses");
export const Video = new MockMongoModel<any>("videos");
export const Note = new MockMongoModel<any>("notes");
export const Quiz = new MockMongoModel<any>("quizzes");
export const Score = new MockMongoModel<any>("scores");
export const Message = new MockMongoModel<any>("messages");
export const Category = new MockMongoModel<any>("categories");
