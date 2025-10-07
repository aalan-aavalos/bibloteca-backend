"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const autor_controller_1 = require("../controllers/autor.controller");
class AutorRoutes {
    constructor() {
        this.controller = new autor_controller_1.AutorController();
        this.router = express_1.default.Router();
        this.routes();
    }
    routes() {
        this.router.get("/", this.controller.getAutor);
        this.router.post("/", this.controller.createAutor);
        this.router.put("/:id", this.controller.updateAutor);
        this.router.delete("/:id", this.controller.deleteAutor);
    }
    getRouter() {
        return this.router;
    }
}
exports.default = new AutorRoutes().getRouter();
