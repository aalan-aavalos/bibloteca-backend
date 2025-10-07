"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Editorial = void 0;
const mongoose_1 = require("mongoose");
const EditorialSchema = new mongoose_1.Schema({
    nombre: {
        type: String,
        required: [true, "El nombre del autor es obligatorio"],
        trim: true,
        maxlength: [100, "El nombre no puede exceder los 100 caracteres"],
    },
    pais: {
        type: String,
        required: [true, "El pais es obligatoria"],
        maxlength: [50, "El pais no puede exceder los 50 caracteres"],
    },
    fundacion: {
        type: Date,
    },
});
exports.Editorial = (0, mongoose_1.model)("Editorial", EditorialSchema);
