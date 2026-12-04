import express from "express";
import {
  checkAuth,
  login,
  signup,
  updateProfile,
} from "../controllers/Usercontroller.js";
import { protectRoute } from "../middlewere/auth.js";

const userRouter = express.Router();

userRouter.post("/signup", signup);
userRouter.post("/login", login);
userRouter.get("/check", protectRoute, checkAuth);
userRouter.put("/update-profile", protectRoute, updateProfile);

export default userRouter;
