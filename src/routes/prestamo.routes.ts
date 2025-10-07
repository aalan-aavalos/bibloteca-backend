import express from "express";
import { PrestamoController } from "../controllers/prestamo.controller";

class UsuarioRoutes {
  private router: express.Router;
  private controller = new PrestamoController();

  constructor() {
    this.router = express.Router();
    this.routes();
  }

  private routes() {
    this.router.get("/", this.controller.getPrestamos);
    this.router.get("/retrasados", this.controller.getPrestamosRetrasados);
    this.router.get("/:id", this.controller.getPrestamoById);
    this.router.post("/", this.controller.createPrestamo);
    this.router.post("/devolucion", this.controller.registrarDevolucion);
  }

  public getRouter(): express.Router {
    return this.router;
  }
}

export default new UsuarioRoutes().getRouter();
