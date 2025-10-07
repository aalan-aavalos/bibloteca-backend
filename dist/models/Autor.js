"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Autor = void 0;
const mongoose_1 = require("mongoose");
const AutorSchema = new mongoose_1.Schema({
    nombre: {
        type: String,
        required: [true, "El nombre del autor es obligatorio"],
        trim: true,
        maxlength: [100, "El nombre no puede exceder los 100 caracteres"],
    },
    biografia: {
        type: String,
        required: [true, "La biografía es obligatoria"],
        maxlength: [2000, "La biografía no puede exceder los 2000 caracteres"],
    },
    foto: {
        type: String,
        default: "https://upload.wikimedia.org/wikipedia/commons/a/ac/Default_pfp.jpg"
    },
});
exports.Autor = (0, mongoose_1.model)("Autor", AutorSchema);
