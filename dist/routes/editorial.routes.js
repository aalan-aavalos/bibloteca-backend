"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const editorial_controller_1 = require("../controllers/editorial.controller");
class EditorialRoutes {
    constructor() {
        this.controller = new editorial_controller_1.EditorialController();
        this.router = express_1.default.Router();
        this.routes();
    }
    routes() {
        this.router.get("/", this.controller.getEditorial);
        this.router.post("/", this.controller.createEditorial);
        this.router.put("/:id", this.controller.updateEditorial);
        this.router.delete("/:id", this.controller.deleteEditorial);
    }
    getRouter() {
        return this.router;
    }
}
exports.default = new EditorialRoutes().getRouter();
