"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.EditorialController = void 0;
const Editorial_1 = require("../models/Editorial");
class EditorialController {
    constructor() {
        this.getEditorial = async (req, res) => {
            try {
                const editoriales = await Editorial_1.Editorial.find().select("-clave");
                res.json(editoriales);
            }
            catch (error) {
                res
                    .status(500)
                    .json({ message: "Error al obtener los editoriales", error });
            }
        };
        this.createEditorial = async (req, res) => {
            try {
                const { ...editorialData } = req.body;
                const newEditorial = new Editorial_1.Editorial({
                    ...editorialData,
                });
                const editorial = await newEditorial.save();
                res.status(201).json(editorial);
            }
            catch (error) {
                res.status(500).json({ message: "Error al crear el editorial", error });
            }
        };
        this.updateEditorial = async (req, res) => {
            try {
                const { ...updateData } = req.body;
                const update = updateData;
                const editorialUpdated = await Editorial_1.Editorial.findByIdAndUpdate(req.params.id, update, { new: true }).select("-clave");
                if (!editorialUpdated) {
                    res.status(404).json({ message: "Editorial no encontrado" });
                    return;
                }
                res.json(editorialUpdated);
            }
            catch (error) {
                res
                    .status(500)
                    .json({ message: "Error al actualizar el editorial", error });
            }
        };
        this.deleteEditorial = async (req, res) => {
            try {
                const editorial = await Editorial_1.Editorial.findByIdAndDelete(req.params.id).select("-clave");
                if (!editorial) {
                    res.status(404).json({ message: "Editorial no encontrado" });
                    return;
                }
                res.json({ message: "Editorial eliminado correctamente" });
            }
            catch (error) {
                res
                    .status(500)
                    .json({ message: "Error al eliminar el editorial", error });
            }
        };
    }
}
exports.EditorialController = EditorialController;
