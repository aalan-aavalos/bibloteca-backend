"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AutorController = void 0;
const Autor_1 = require("../models/Autor");
class AutorController {
    constructor() {
        this.getAutor = async (req, res) => {
            try {
                const autores = await Autor_1.Autor.find().select("-clave");
                res.json(autores);
            }
            catch (error) {
                res.status(500).json({ message: "Error al obtener los autores", error });
            }
        };
        this.createAutor = async (req, res) => {
            try {
                const { ...autorData } = req.body;
                const newAutor = new Autor_1.Autor({
                    ...autorData,
                });
                const autor = await newAutor.save();
                res.status(201).json(autor);
            }
            catch (error) {
                res.status(500).json({ message: "Error al crear el autor", error });
            }
        };
        this.updateAutor = async (req, res) => {
            try {
                const { ...updateData } = req.body;
                const update = updateData;
                const autorUpdated = await Autor_1.Autor.findByIdAndUpdate(req.params.id, update, { new: true }).select("-clave");
                if (!autorUpdated) {
                    res.status(404).json({ message: "Autor no encontrado" });
                    return;
                }
                res.json(autorUpdated);
            }
            catch (error) {
                res
                    .status(500)
                    .json({ message: "Error al actualizar el autor", error });
            }
        };
        this.deleteAutor = async (req, res) => {
            try {
                const autor = await Autor_1.Autor.findByIdAndDelete(req.params.id).select("-clave");
                if (!autor) {
                    res.status(404).json({ message: "Autor no encontrado" });
                    return;
                }
                res.json({ message: "Autor eliminado correctamente" });
            }
            catch (error) {
                res.status(500).json({ message: "Error al eliminar el autor", error });
            }
        };
    }
}
exports.AutorController = AutorController;
