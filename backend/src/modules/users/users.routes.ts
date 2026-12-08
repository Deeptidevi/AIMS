import { Router } from "express";
import { requireAuth, requirePermission } from "../../middleware/auth.js";
import * as usersController from "./users.controller.js";

export const usersRouter = Router();

usersRouter.use(requireAuth);

usersRouter.get("/", requirePermission("users", "read"), usersController.getUsers);
usersRouter.get("/roles", requirePermission("roles", "read"), usersController.getRoles);
