"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Categoria = void 0;
const mongoose_1 = require("mongoose");
const CategoriaSchema = new mongoose_1.Schema({
    nombre: {
        type: String,
        required: [true, "El nombre del autor es obligatorio"],
        trim: true,
        maxlength: [100, "El nombre no puede exceder los 100 caracteres"],
    },
    descripcion: {
        type: String,
        required: [true, "La descripcion es obligatoria"],
        maxlength: [100, "La descripcion no puede exceder los 100 caracteres"],
    }
});
exports.Categoria = (0, mongoose_1.model)("Categoria", CategoriaSchema);
