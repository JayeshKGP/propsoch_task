import { Router } from "express";
import expenseController from "../controllers/expense.controller";
import authMiddleware from "../middlewares/auth.middleware";

const expenseRoutes = Router();

expenseRoutes.post("/expense", authMiddleware, expenseController.add);
expenseRoutes.get("/expense/:id", authMiddleware, expenseController.get);
expenseRoutes.put("/expense/:id", authMiddleware, expenseController.update);
expenseRoutes.delete("/expense/:id", authMiddleware, expenseController.delete);

export { expenseRoutes };
