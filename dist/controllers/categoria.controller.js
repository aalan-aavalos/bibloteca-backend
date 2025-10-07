"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CategoriaController = void 0;
const Catergoria_1 = require("../models/Catergoria");
class CategoriaController {
    constructor() {
        this.getCategoria = async (req, res) => {
            try {
                const categorias = await Catergoria_1.Categoria.find().select("-clave");
                res.json(categorias);
            }
            catch (error) {
                res.status(500).json({ message: "Error al obtener los categorias", error });
            }
        };
        this.createCategoria = async (req, res) => {
            try {
                const { ...categoriaData } = req.body;
                const newCategoria = new Catergoria_1.Categoria({
                    ...categoriaData,
                });
                const categoria = await newCategoria.save();
                res.status(201).json(categoria);
            }
            catch (error) {
                res.status(500).json({ message: "Error al crear el categoria", error });
            }
        };
        this.updateCategoria = async (req, res) => {
            try {
                const { ...updateData } = req.body;
                const update = updateData;
                const categoriaUpdated = await Catergoria_1.Categoria.findByIdAndUpdate(req.params.id, update, { new: true }).select("-clave");
                if (!categoriaUpdated) {
                    res.status(404).json({ message: "Categoria no encontrado" });
                    return;
                }
                res.json(categoriaUpdated);
            }
            catch (error) {
                res
                    .status(500)
                    .json({ message: "Error al actualizar el categoria", error });
            }
        };
        this.deleteCategoria = async (req, res) => {
            try {
                const categoria = await Catergoria_1.Categoria.findByIdAndDelete(req.params.id).select("-clave");
                if (!categoria) {
                    res.status(404).json({ message: "Categoria no encontrado" });
                    return;
                }
                res.json({ message: "Categoria eliminado correctamente" });
            }
            catch (error) {
                res.status(500).json({ message: "Error al eliminar el categoria", error });
            }
        };
    }
}
exports.CategoriaController = CategoriaController;
