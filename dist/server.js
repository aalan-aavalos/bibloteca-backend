"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const dotenv_1 = __importDefault(require("dotenv"));
const app_1 = __importDefault(require("./app"));
const db_1 = require("./config/db");
dotenv_1.default.config();
class Server {
    constructor() {
        this.app = app_1.default.getApp();
        this.port = process.env.PORT || 5000;
        this.db = new db_1.Database();
    }
    async start() {
        try {
            await this.db.connect(); // Conectar a MongoDB
            this.app.listen(this.port, () => {
                console.log(`🚀 Server running on http://localhost:${this.port}`);
            });
        }
        catch (error) {
            console.error("❌ Error initializing the server:", error);
            process.exit(1);
        }
    }
}
const server = new Server();
server.start();
