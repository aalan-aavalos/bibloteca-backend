"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.Database = void 0;
// src/config/db.ts
const mongoose_1 = __importDefault(require("mongoose"));
const dotenv_1 = __importDefault(require("dotenv"));
dotenv_1.default.config();
const MONGO_URI = process.env.MONGO_URI || "mongodb://localhost:27017/biblioteca";
class Database {
    constructor(uri = MONGO_URI) {
        this.uri = uri;
    }
    async connect() {
        try {
            await mongoose_1.default.connect(this.uri);
            console.log("✅ MongoDB connected");
        }
        catch (error) {
            console.error("❌ MongoDB connection error:", error);
            throw error;
        }
    }
}
exports.Database = Database;
