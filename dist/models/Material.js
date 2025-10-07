"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Material = void 0;
const mongoose_1 = require("mongoose");
const MaterialSchema = new mongoose_1.Schema({
    tipo: { type: String, enum: ["libro", "revista"], required: true },
    titulo: { type: String, required: true },
    autor: { type: String, required: true },
    codigo: { type: String, required: true, unique: true },
    categoria: { type: String, required: true },
    ejemplaresTotal: { type: Number, required: true, min: 0 },
    ejemplaresDisponibles: { type: Number, required: true, min: 0 },
    fechaPublicacion: { type: Date },
    editorial: { type: String },
    ubicacion: { type: String },
    estado: {
        type: String,
        enum: ["disponible", "prestado", "reparacion", "perdido"],
        default: "disponible",
    },
    imagenPortada: { type: String },
    // Campos específicos para libros
    edicion: { type: String },
    paginas: { type: Number },
    // Campos específicos para revistas
    volumen: { type: Number },
    numero: { type: Number },
    periodicidad: { type: String },
});
exports.Material = (0, mongoose_1.model)("Material", MaterialSchema);
