"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const prestamo_controller_1 = require("../controllers/prestamo.controller");
class UsuarioRoutes {
    constructor() {
        this.controller = new prestamo_controller_1.PrestamoController();
        this.router = express_1.default.Router();
        this.routes();
    }
    routes() {
        this.router.get("/", this.controller.getPrestamos);
        this.router.get("/retrasados", this.controller.getPrestamosRetrasados);
        this.router.get("/:id", this.controller.getPrestamoById);
        this.router.post("/", this.controller.createPrestamo);
        this.router.post("/devolucion", this.controller.registrarDevolucion);
    }
    getRouter() {
        return this.router;
    }
}
exports.default = new UsuarioRoutes().getRouter();
