"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
// src/App.ts
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const morgan_1 = __importDefault(require("morgan"));
const swagger_ui_express_1 = __importDefault(require("swagger-ui-express"));
// ⚠️ Requiere "resolveJsonModule": true y "esModuleInterop": true en tsconfig.json
const swagger_json_1 = __importDefault(require("../swagger.json"));
const material_routes_1 = __importDefault(require("./routes/material.routes"));
const usuario_routes_1 = __importDefault(require("./routes/usuario.routes"));
const prestamo_routes_1 = __importDefault(require("./routes/prestamo.routes"));
const auth_routes_1 = __importDefault(require("./routes/auth.routes"));
const autor_routes_1 = __importDefault(require("./routes/autor.routes"));
const categoria_routes_1 = __importDefault(require("./routes/categoria.routes"));
const editorial_routes_1 = __importDefault(require("./routes/editorial.routes"));
class App {
    constructor() {
        this.app = (0, express_1.default)();
        this.config();
        this.routes();
    }
    config() {
        this.app.use((0, cors_1.default)());
        this.app.use((0, morgan_1.default)("dev"));
        this.app.use(express_1.default.json());
    }
    routes() {
        // Rutas de la API
        this.app.use("/api/auth", auth_routes_1.default);
        this.app.use("/api/autores", autor_routes_1.default);
        this.app.use("/api/categorias", categoria_routes_1.default);
        this.app.use("/api/editoriales", editorial_routes_1.default);
        this.app.use("/api/materiales", material_routes_1.default);
        this.app.use("/api/usuarios", usuario_routes_1.default);
        this.app.use("/api/prestamos", prestamo_routes_1.default);
        // Swagger UI (http://localhost:3000/api-docs)
        this.app.use("/api-docs", swagger_ui_express_1.default.serve, swagger_ui_express_1.default.setup(swagger_json_1.default));
    }
    static getApp() {
        return new App().app;
    }
}
exports.default = App;
