import express from "express";
import { AuthController } from "../controllers/auth.controller";
import { AuthControllerSample } from "../controllers/auth_sample.controller";

class MaterialRoutes {
  private router: express.Router;
  private controller = new AuthController();
  private controllerSample = new AuthControllerSample();

  constructor() {
    this.router = express.Router();
    this.routes();
  }
  private routes() {
    this.router.post('/login/step1', this.controllerSample.loginStep1);
    this.router.post('/login/verify-otp', this.controllerSample.verifyLoginOtp);

    this.router.post('/logout', this.controllerSample.logout);

    this.router.post('/forgot-password', this.controllerSample.forgotPassword);
    this.router.post('/reset-password', this.controllerSample.resetPassword);

    this.router.get('/check', this.controllerSample.checkSession);
    this.router.get('/refresh-token', this.controllerSample.refreshToken);

    this.router.post('/register', this.controllerSample.register);
    this.router.post('/send-code', this.controllerSample.sendVerificationCode);
    this.router.post('/verify-email', this.controllerSample.verifyEmail);
    // this.router.post("/", this.controller.login);
    // this.router.post("/logout", this.controller.logout);
    // this.router.post("/refresh", this.controller.refreshToken);
    // this.router.post("/register", this.controller.register)
    // this.router.post("/send-verification-code", this.controller.sendVerificationCode)
    // this.router.post("/verify-email", this.controller.verifyEmail)
  }

  public getRouter(): express.Router {
    return this.router;
  }
}

export default new MaterialRoutes().getRouter();
