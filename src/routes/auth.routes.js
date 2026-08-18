const express = require("express");
const authController = require("../controllers/auth.controller");
const authMiddleware = require("../middlewares/auth.middleware");
const authRouter = express.Router();
const { body } = require("express-validator");

authRouter.post(
  "/register",
  [
    body("firstname")
      .trim()
      .isLength({ min: 2 })
      .withMessage("First name should be at least 2 character long"),
    body("lastname")
      .trim()
      .isLength({ min: 2 })
      .withMessage("Last name should be at least 2 character long"),
    body("username")
      .trim()
      .isLength({ min: 2 })
      .withMessage("Username must be at least 2 characters"),
    body("email")
      .trim()
      .isEmail()
      .withMessage("Please enter a valid email")
      .isLength({ min: 13 }),
    body("password")
      .trim()
      .isLength({ min: 8 })
      .withMessage("Password must be at least 8 characters"),
    body("confirmpassword")
      .trim()
      .notEmpty()
      .withMessage("Confirm password is required"),
  ],
  authController.registerUserController,
);

authRouter.get("/verify-email", authController.verifyEmailController);

authRouter.get(
  "/verify-request",
  authController.resendEmailVerificationController,
);

authRouter.post("/login", authController.loginUserController);

authRouter.post("/logout", authController.logoutUserController);

authRouter.get("/ping", authMiddleware, (req, res) => {
  return res.status(200).json({ message: "session has extended" });
});

authRouter.get(
  "/get-current-user",
  authMiddleware,
  authController.getCurrentUserController,
);

authRouter.get("/forget-email", authController.forgetPasswordEmailController);

authRouter.post("/reset-password", authController.forgetPasswordController);

module.exports = authRouter;
