"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Prestamo = void 0;
const mongoose_1 = require("mongoose");
const Usuario_1 = require("./Usuario");
const Material_1 = require("./Material");
const PrestamoSchema = new mongoose_1.Schema({
    usuarioId: {
        type: mongoose_1.Schema.Types.ObjectId,
        ref: "Usuario",
        required: [true, "El ID de usuario es obligatorio"],
        validate: {
            validator: async (value) => {
                const usuario = await Usuario_1.Usuario.findById(value);
                return usuario !== null;
            },
            message: "El usuario especificado no existe",
        },
    },
    usuarioNombre: {
        type: String,
        required: [true, "El nombre de usuario es obligatorio"],
        trim: true,
    },
    materialId: {
        type: mongoose_1.Schema.Types.ObjectId,
        ref: "Material",
        required: [true, "El ID de material es obligatorio"],
        validate: {
            validator: async (value) => {
                const material = await Material_1.Material.findById(value);
                return material !== null;
            },
            message: "El material especificado no existe",
        },
    },
    materialTitulo: {
        type: String,
        required: [true, "El título del material es obligatorio"],
        trim: true,
    },
    materialTipo: {
        type: String,
        enum: {
            values: ["libro", "revista"],
            message: 'El tipo de material debe ser "libro" o "revista"',
        },
        required: [true, "El tipo de material es obligatorio"],
    },
    fechaPrestamo: {
        type: Date,
        default: Date.now,
        immutable: true, // No se puede modificar después de creado
    },
    fechaDevolucionEsperada: {
        type: Date,
        required: [true, "La fecha de devolución esperada es obligatoria"],
        validate: {
            validator: function (value) {
                // La fecha de devolución debe ser posterior a la fecha de préstamo
                return value > this.fechaPrestamo;
            },
            message: "La fecha de devolución debe ser posterior a la fecha de préstamo",
        },
    },
    fechaDevolucionReal: {
        type: Date,
        validate: {
            validator: function (value) {
                if (!value)
                    return true; // Opcional
                return value >= this.fechaPrestamo;
            },
            message: "La fecha de devolución real no puede ser anterior a la fecha de préstamo",
        },
    },
    estado: {
        type: String,
        enum: {
            values: ["activo", "devuelto", "retrasado", "perdido"],
            message: "Estado no válido",
        },
        default: "activo",
    },
    multa: {
        type: Number,
        min: [0, "La multa no puede ser negativa"],
        default: 0,
    },
    diasRetraso: {
        type: Number,
        min: [0, "Los días de retraso no pueden ser negativos"],
        default: 0,
    },
    observaciones: {
        type: String,
        trim: true,
        maxlength: [
            500,
            "Las observaciones no pueden exceder los 500 caracteres",
        ],
    },
    condicionDevolucion: {
        type: String,
        enum: {
            values: ["excelente", "buena", "regular", "mala", "perdido"],
            message: "Condición de devolución no válida",
        },
    },
}, {
    timestamps: true, // Agrega createdAt y updatedAt automáticamente
    toJSON: { virtuals: true }, // Incluye virtuals al convertir a JSON
    toObject: { virtuals: true }, // Incluye virtuals al convertir a objeto
});
// Índices para mejorar el rendimiento de las consultas frecuentes
PrestamoSchema.index({ usuarioId: 1, estado: 1 });
PrestamoSchema.index({ materialId: 1, estado: 1 });
PrestamoSchema.index({ fechaDevolucionEsperada: 1 });
PrestamoSchema.index({ estado: 1 });
// Virtual para calcular si el préstamo está retrasado
PrestamoSchema.virtual("estaRetrasado").get(function () {
    if (this.estado === "devuelto")
        return false;
    return this.fechaDevolucionEsperada < new Date();
});
// Middleware para actualizar el estado a "retrasado" si corresponde
PrestamoSchema.pre("save", function (next) {
    if (this.isModified("estado") &&
        this.estado === "activo" &&
        this.fechaDevolucionEsperada < new Date()) {
        this.estado = "retrasado";
    }
    next();
});
// Método estático para calcular la multa
PrestamoSchema.statics.calcularMulta = function (fechaDevolucionEsperada, fechaDevolucionReal, multaPorDia = 50) {
    if (fechaDevolucionReal <= fechaDevolucionEsperada) {
        return { diasRetraso: 0, multa: 0 };
    }
    const diffTime = fechaDevolucionReal.getTime() - fechaDevolucionEsperada.getTime();
    const diasRetraso = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    const multa = diasRetraso * multaPorDia;
    return { diasRetraso, multa };
};
// Método de instancia para registrar devolución
PrestamoSchema.methods.registrarDevolucion = async function (condicion, observaciones) {
    this.fechaDevolucionReal = new Date();
    this.condicionDevolucion = condicion;
    this.observaciones = observaciones || this.observaciones;
    if (this.fechaDevolucionReal > this.fechaDevolucionEsperada) {
        const { diasRetraso, multa } = this.constructor.calcularMulta(this.fechaDevolucionEsperada, this.fechaDevolucionReal);
        this.diasRetraso = diasRetraso;
        this.multa = multa;
    }
    this.estado = "devuelto";
    return this.save();
};
exports.Prestamo = (0, mongoose_1.model)("Prestamo", PrestamoSchema);
