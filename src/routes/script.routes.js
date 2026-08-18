const express = require("express");
const scriptRouter = express.Router();
const ScriptControllers = require("../controllers/script.controller");
const authMiddleware = require("../middlewares/auth.middleware");
const { checkScriptLimit } = require("../middlewares/limit.middleware");

scriptRouter.post(
  "/generate-script",
  authMiddleware,
  checkScriptLimit,
  ScriptControllers.ScriptGenerationController,
);

module.exports = scriptRouter;
