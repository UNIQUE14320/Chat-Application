import Message from "../models/Message.js";
import User from "../models/User.js";
import cloudinary, { isCloudinaryConfigured } from "../lib/cloudinary.js";
import { emitToUser } from "../lib/socket.js";

const MAX_STORED_IMAGE_LENGTH = 512 * 1024;
const isImageDataUrl = (value) =>
  typeof value === "string" &&
  /^data:image\/(?:jpeg|png|webp);base64,/i.test(value);

export const getUsersForSidebar = async (req, res) => {
  try {
    const userId = req.user._id;
    const filteredUsers = await User.find({ _id: { $ne: userId } }).select("-password");

    const unseenMessages = {};
    await Promise.all(
      filteredUsers.map(async (user) => {
        const messages = await Message.find({
          senderId: user._id,
          receiverId: userId,
          seen: false,
        }).select("_id");

        if (messages.length > 0) {
          unseenMessages[user._id] = messages.length;
        }
      }),
    );

    return res.status(200).json({
      success: true,
      users: filteredUsers,
      unseenMessages,
    });
  } catch (error) {
    console.error("Unable to load sidebar users:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to load users",
    });
  }
};

export const getMessages = async (req, res) => {
  try {
    const selectedUserId = req.params.id;
    const myId = req.user._id;

    const messages = await Message.find({
      $or: [
        { senderId: myId, receiverId: selectedUserId },
        { senderId: selectedUserId, receiverId: myId },
      ],
    }).sort({ createdAt: 1 });

    await Message.updateMany(
      { senderId: selectedUserId, receiverId: myId, seen: false },
      { seen: true },
    );

    return res.status(200).json({ success: true, messages });
  } catch (error) {
    console.error("Unable to load messages:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to load messages",
    });
  }
};

export const markMessageAsSeen = async (req, res) => {
  try {
    const message = await Message.findOneAndUpdate(
      {
        _id: req.params.id,
        receiverId: req.user._id,
      },
      { seen: true },
      { new: true },
    );

    if (!message) {
      return res.status(404).json({
        success: false,
        message: "Message not found",
      });
    }

    return res.status(200).json({ success: true });
  } catch (error) {
    console.error("Unable to mark message as seen:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to update message",
    });
  }
};

export const sendMessage = async (req, res) => {
  try {
    const { text, image } = req.body ?? {};
    const receiverId = req.params.id;
    const senderId = req.user._id;

    if (
      (typeof text !== "string" || !text.trim()) &&
      (typeof image !== "string" || !image.trim())
    ) {
      return res.status(400).json({
        success: false,
        message: "Text or image is required",
      });
    }

    let imageUrl = "";
    if (typeof image === "string" && image.trim()) {
      if (!isImageDataUrl(image)) {
        return res.status(400).json({
          success: false,
          message: "Message image must be a valid PNG, JPEG, or WebP image",
        });
      }

      const canStoreInDatabase = image.length <= MAX_STORED_IMAGE_LENGTH;

      if (isCloudinaryConfigured()) {
        try {
          const upload = await cloudinary.uploader.upload(image, {
            folder: "chat-app/messages",
            resource_type: "image",
          });
          imageUrl = upload.secure_url;
        } catch (error) {
          console.error("Message image upload failed:", error);
          if (!canStoreInDatabase) {
            return res.status(502).json({
              success: false,
              message:
                "Image upload failed. Verify Cloudinary permissions or choose a smaller image.",
            });
          }
          imageUrl = image;
        }
      } else if (canStoreInDatabase) {
        imageUrl = image;
      } else {
        return res.status(413).json({
          success: false,
          message: "Image is too large to store. Choose a smaller image.",
        });
      }
    }

    const message = await Message.create({
      senderId,
      receiverId,
      text: typeof text === "string" ? text.trim() : "",
      image: imageUrl,
    });

    emitToUser(receiverId, "newMessage", message);

    return res.status(201).json({ success: true, message });
  } catch (error) {
    console.error("Unable to send message:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to send message",
    });
  }
};