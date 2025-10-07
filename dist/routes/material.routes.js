"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const material_controller_1 = require("../controllers/material.controller");
class MaterialRoutes {
    constructor() {
        this.controller = new material_controller_1.MaterialController();
        this.router = express_1.default.Router();
        this.routes();
    }
    routes() {
        this.router.get("/", this.controller.getMateriales);
        this.router.get("/mas-prestados", this.controller.getMaterialesMasPrestados);
        this.router.get("/:id", this.controller.getMaterialById);
        this.router.post("/", this.controller.createMaterial);
        this.router.put("/:id", this.controller.updateMaterial);
        this.router.delete("/:id", this.controller.deleteMaterial);
    }
    getRouter() {
        return this.router;
    }
}
exports.default = new MaterialRoutes().getRouter();
