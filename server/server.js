import express from "express";
import "dotenv/config";
import "./lib/cloudinary.js";
import cors from "cors";
import http from "http";
import { connectDB } from "./lib/db.js";
import { initializeSocket } from "./lib/socket.js";
import userRouter from "./routes/userRoutes.js";
import messageRouter from "./routes/messageRoutes.js";

// Create Express app and HTTP server
const app = express();
const server = http.createServer(app);
initializeSocket(server);

// Middleware setup
app.use(express.json({ limit: "4mb" }));
app.use(cors());
app.use("/api/auth", userRouter);
app.use("/api/messages", messageRouter);

app.get("/api/status", (req, res) => {
  res.send("Server is live");
});

await connectDB();

if (process.env.NODE_ENV !== "production") {
  const PORT = process.env.PORT || 5000;

  server.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
  });
}

export default server;