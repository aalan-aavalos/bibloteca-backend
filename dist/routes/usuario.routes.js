"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const usuario_controller_1 = require("../controllers/usuario.controller");
class UsuarioRoutes {
    constructor() {
        this.controller = new usuario_controller_1.UsuarioController();
        this.router = express_1.default.Router();
        this.routes();
    }
    routes() {
        this.router.get("/", this.controller.getUsuarios);
        this.router.get("/:id", this.controller.getUsuarioById);
        this.router.get("/prestamos/:id", this.controller.getPrestamosByUsuario);
        this.router.post("/", this.controller.createUsuario);
        this.router.put("/:id", this.controller.updateUsuario);
        this.router.delete("/:id", this.controller.deleteUsuario);
    }
    getRouter() {
        return this.router;
    }
}
exports.default = new UsuarioRoutes().getRouter();
