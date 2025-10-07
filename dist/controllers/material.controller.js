"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.MaterialController = void 0;
const Material_1 = require("../models/Material");
class MaterialController {
    async getMateriales(req, res) {
        try {
            // Filtros opcionales
            const { tipo, categoria, disponibilidad, titulo } = req.query;
            const filter = {};
            if (tipo)
                filter.tipo = tipo;
            if (categoria)
                filter.categoria = categoria;
            if (titulo)
                filter.titulo = { $regex: titulo, $options: "i" };
            if (disponibilidad === "disponible") {
                filter.ejemplaresDisponibles = { $gt: 0 };
            }
            else if (disponibilidad === "agotado") {
                filter.ejemplaresDisponibles = 0;
            }
            const materiales = await Material_1.Material.find(filter);
            res.json(materiales);
        }
        catch (error) {
            res
                .status(500)
                .json({ message: "Error al obtener los materiales", error });
        }
    }
    async createMaterial(req, res) {
        try {
            const materialData = req.body;
            // Validar que los ejemplares disponibles no sean mayores que los totales
            if (materialData.ejemplaresDisponibles > materialData.ejemplaresTotal) {
                res.status(400).json({
                    message: "Los ejemplares disponibles no pueden ser mayores que los totales",
                });
                return;
            }
            const newMaterial = new Material_1.Material(materialData);
            const materialSaved = await newMaterial.save();
            res.status(201).json(materialSaved);
        }
        catch (error) {
            res.status(500).json({ message: "Error al crear el material", error });
        }
    }
    async getMaterialById(req, res) {
        try {
            const material = await Material_1.Material.findById(req.params.id);
            if (!material) {
                res.status(404).json({ message: "Material no encontrado" });
                return;
            }
            res.json(material);
        }
        catch (error) {
            res.status(500).json({ message: "Error al obtener el material", error });
        }
    }
    async updateMaterial(req, res) {
        try {
            const updateData = req.body;
            // Validar ejemplares si vienen en el update
            if (updateData.ejemplaresDisponibles !== undefined &&
                updateData.ejemplaresTotal !== undefined &&
                updateData.ejemplaresDisponibles > updateData.ejemplaresTotal) {
                res.status(400).json({
                    message: "Los ejemplares disponibles no pueden ser mayores que los totales",
                });
                return;
            }
            const materialUpdated = await Material_1.Material.findByIdAndUpdate(req.params.id, updateData, { new: true });
            if (!materialUpdated) {
                res.status(404).json({ message: "Material no encontrado" });
                return;
            }
            res.json(materialUpdated);
        }
        catch (error) {
            res
                .status(500)
                .json({ message: "Error al actualizar el material", error });
        }
    }
    async deleteMaterial(req, res) {
        try {
            const material = await Material_1.Material.findByIdAndDelete(req.params.id);
            if (!material) {
                res.status(404).json({ message: "Material no encontrado" });
                return;
            }
            res.json({ message: "Material eliminado correctamente" });
        }
        catch (error) {
            res.status(500).json({ message: "Error al eliminar el material", error });
        }
    }
    async getMaterialesMasPrestados(req, res) {
        try {
            // Esta lógica debería consultar la colección de préstamos
            // Por ahora devolvemos materiales con más ejemplares prestados
            const materiales = await Material_1.Material.find()
                .sort({ ejemplaresPrestados: -1 })
                .limit(10);
            res.json(materiales);
        }
        catch (error) {
            res
                .status(500)
                .json({ message: "Error al obtener materiales más prestados", error });
        }
    }
}
exports.MaterialController = MaterialController;
