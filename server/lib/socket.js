import { Server } from "socket.io";
import jwt from "jsonwebtoken";

let io;
const userSocketIds = new Map();

export const initializeSocket = (httpServer) => {
  io = new Server(httpServer, {
    cors: {
      origin: process.env.CLIENT_URL || "http://localhost:5173",
    },
  });

  io.use((socket, next) => {
    const token = socket.handshake.auth?.token;
    const secret = process.env.JWT_SECRET;

    if (!token || !secret) {
      return next(new Error("Authentication required"));
    }

    try {
      const decoded = jwt.verify(token, secret);
      if (
        typeof decoded === "string" ||
        typeof decoded.userId !== "string"
      ) {
        return next(new Error("Invalid authentication token"));
      }

      socket.data.userId = String(decoded.userId);
      return next();
    } catch {
      return next(new Error("Invalid or expired authentication token"));
    }
  });

  io.on("connection", (socket) => {
    const userId = socket.data.userId;
    const socketIds = userSocketIds.get(userId) || new Set();
    socketIds.add(socket.id);
    userSocketIds.set(userId, socketIds);
    io.emit("getOnlineUsers", Array.from(userSocketIds.keys()));

    socket.on("requestOnlineUsers", () => {
      socket.emit("getOnlineUsers", Array.from(userSocketIds.keys()));
    });

    socket.on("disconnect", () => {
      const activeSocketIds = userSocketIds.get(userId);
      activeSocketIds?.delete(socket.id);
      if (activeSocketIds?.size === 0) {
        userSocketIds.delete(userId);
      }
      io.emit("getOnlineUsers", Array.from(userSocketIds.keys()));
    });
  });

  return io;
};

export const emitToUser = (userId, event, payload) => {
  const socketIds = userSocketIds.get(String(userId));
  if (socketIds) {
    for (const socketId of socketIds) {
      io.to(socketId).emit(event, payload);
    }
  }
};
