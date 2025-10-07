"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.UsuarioController = void 0;
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const Usuario_1 = require("../models/Usuario");
class UsuarioController {
    constructor() {
        this.saltRounds = 10;
        this.getUsuarios = async (req, res) => {
            try {
                const usuarios = await Usuario_1.Usuario.find().select("-clave");
                res.json(usuarios);
            }
            catch (error) {
                res.status(500).json({ message: "Error al obtener los usuarios", error });
            }
        };
        this.getUsuarioById = async (req, res) => {
            try {
                const usuario = await Usuario_1.Usuario.findById(req.params.id).select("-clave");
                if (!usuario) {
                    res.status(404).json({ message: "Usuario no encontrado" });
                    return;
                }
                res.json(usuario);
            }
            catch (error) {
                res.status(500).json({ message: "Error al obtener el usuario", error });
            }
        };
        this.createUsuario = async (req, res) => {
            try {
                const { clave, ...usuarioData } = req.body;
                // Encriptar contraseña
                const hashedPassword = await bcryptjs_1.default.hash(clave, this.saltRounds);
                const newUsuario = new Usuario_1.Usuario({
                    ...usuarioData,
                    clave: hashedPassword,
                });
                const usuarioSaved = await newUsuario.save();
                // No retornar la contraseña
                const usuarioToReturn = usuarioSaved.toObject();
                res.status(201).json(usuarioToReturn);
            }
            catch (error) {
                res.status(500).json({ message: "Error al crear el usuario", error });
            }
        };
        this.updateUsuario = async (req, res) => {
            try {
                const { clave, ...updateData } = req.body;
                const update = updateData;
                if (clave) {
                    update.clave = await bcryptjs_1.default.hash(clave, this.saltRounds);
                }
                const usuarioUpdated = await Usuario_1.Usuario.findByIdAndUpdate(req.params.id, update, { new: true }).select("-clave");
                if (!usuarioUpdated) {
                    res.status(404).json({ message: "Usuario no encontrado" });
                    return;
                }
                res.json(usuarioUpdated);
            }
            catch (error) {
                res
                    .status(500)
                    .json({ message: "Error al actualizar el usuario", error });
            }
        };
        this.deleteUsuario = async (req, res) => {
            try {
                const usuario = await Usuario_1.Usuario.findByIdAndDelete(req.params.id).select("-clave");
                if (!usuario) {
                    res.status(404).json({ message: "Usuario no encontrado" });
                    return;
                }
                res.json({ message: "Usuario eliminado correctamente" });
            }
            catch (error) {
                res.status(500).json({ message: "Error al eliminar el usuario", error });
            }
        };
        this.getPrestamosByUsuario = async (req, res) => {
            try {
                // Implementar lógica para obtener préstamos de un usuario
                // Esto debería consultar la colección de préstamos
                res
                    .status(501)
                    .json({ message: `Por implementar, id de usuario ${req.params.id}` });
            }
            catch (error) {
                res
                    .status(500)
                    .json({ message: "Error al obtener préstamos del usuario", error });
            }
        };
    }
}
exports.UsuarioController = UsuarioController;
