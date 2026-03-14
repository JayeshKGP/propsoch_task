import { Router } from "express";
import userController from "../controllers/user.controller";
import authMiddleware from "../middlewares/auth.middleware";

const userRoutes = Router();

userRoutes.get("/user/profile", authMiddleware, userController.profile);
userRoutes.put("/user", authMiddleware, userController.update);
userRoutes.delete("/user/:id", authMiddleware, userController.delete);

export { userRoutes };
