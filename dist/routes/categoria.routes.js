"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const categoria_controller_1 = require("../controllers/categoria.controller");
class CategoriaRoutes {
    constructor() {
        this.controller = new categoria_controller_1.CategoriaController();
        this.router = express_1.default.Router();
        this.routes();
    }
    routes() {
        this.router.get("/", this.controller.getCategoria);
        this.router.post("/", this.controller.createCategoria);
        this.router.put("/:id", this.controller.updateCategoria);
        this.router.delete("/:id", this.controller.deleteCategoria);
    }
    getRouter() {
        return this.router;
    }
}
exports.default = new CategoriaRoutes().getRouter();
