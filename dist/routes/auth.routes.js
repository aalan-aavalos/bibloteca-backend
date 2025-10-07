"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const auth_controller_1 = require("../controllers/auth.controller");
class AuthRoutes {
    constructor() {
        this.controller = new auth_controller_1.AuthController();
        this.router = express_1.default.Router();
        this.routes();
    }
    routes() {
        this.router.post("/", this.controller.login);
    }
    getRouter() {
        return this.router;
    }
}
exports.default = new AuthRoutes().getRouter();
