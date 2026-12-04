import User from "../models/User.js";
import { generateToken } from "../lib/utils.js";
import cloudinary, { isCloudinaryConfigured } from "../lib/cloudinary.js";

export const signup = async (req, res) => {
  const { fullName, email, password, bio = "" } = req.body ?? {};

  if (
    typeof fullName !== "string" ||
    !fullName.trim() ||
    typeof email !== "string" ||
    !email.trim() ||
    typeof password !== "string" ||
    password.length < 6 ||
    typeof bio !== "string"
  ) {
    return res.status(400).json({
      success: false,
      message: "Full name, email, and a password of at least 6 characters are required",
    });
  }

  try {
    const normalizedEmail = email.trim().toLowerCase();
    const existingUser = await User.findOne({ email: normalizedEmail });

    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: "Account already exists",
      });
    }

    const user = await User.create({
      fullName: fullName.trim(),
      email: normalizedEmail,
      password,
      bio,
    });
    const token = generateToken(user._id);

    return res.status(201).json({
      success: true,
      message: "Account created successfully",
      userData: {
        id: user._id,
        fullName: user.fullName,
        email: user.email,
        profilePic: user.profilePic,
        bio: user.bio,
      },
      token,
    });
  } catch (error) {
    if (error?.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "Account already exists",
      });
    }

    console.error("Signup failed:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to create account",
    });
  }
};

export const login = async (req, res) => {
  const { email, password } = req.body ?? {};

  if (
    typeof email !== "string" ||
    !email.trim() ||
    typeof password !== "string" ||
    !password
  ) {
    return res.status(400).json({
      success: false,
      message: "Email and password are required",
    });
  }

  try {
    const user = await User.findOne({
      email: email.trim().toLowerCase(),
    }).select("+password");

    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({
        success: false,
        message: "Invalid credentials",
      });
    }

    const token = generateToken(user._id);

    return res.status(200).json({
      success: true,
      message: "Logged in successfully",
      userData: {
        id: user._id,
        fullName: user.fullName,
        email: user.email,
        profilePic: user.profilePic,
        bio: user.bio,
      },
      token,
    });
  } catch (error) {
    console.error("Login failed:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to log in",
    });
  }
};

export const checkAuth = (req, res) => {
  if (!req.user) {
    return res.status(401).json({
      success: false,
      message: "Authentication required",
    });
  }

  return res.status(200).json({
    success: true,
    user: {
      id: req.user._id,
      fullName: req.user.fullName,
      email: req.user.email,
      profilePic: req.user.profilePic,
      bio: req.user.bio,
    },
  });
};

export const updateProfile = async (req, res) => {
  const { profilePic, bio, fullName } = req.body ?? {};
  const updates = {};
  let profilePicWarning;
  let profilePicStoredInDatabase = false;

  if (typeof fullName === "string") {
    const normalizedFullName = fullName.trim();
    if (!normalizedFullName) {
      return res.status(400).json({
        success: false,
        message: "Full name cannot be empty",
      });
    }
    updates.fullName = normalizedFullName;
  }

  if (typeof bio === "string") {
    updates.bio = bio;
  }

  try {
    if (profilePic !== undefined) {
      if (typeof profilePic !== "string" || !profilePic.trim()) {
        return res.status(400).json({
          success: false,
          message: "Profile picture must be a valid image",
        });
      }

      if (!isCloudinaryConfigured()) {
        console.warn(
          "Cloudinary is not configured; attempting to store the profile picture in MongoDB",
        );
        if (
          /^data:image\/(?:jpeg|png|webp);base64,/i.test(profilePic) &&
          profilePic.length <= 512 * 1024
        ) {
          updates.profilePic = profilePic;
          profilePicStoredInDatabase = true;
        } else {
          profilePicWarning =
            "Profile details saved, but the profile picture could not be stored. Configure Cloudinary or use an image under 512 KB.";
        }
      } else {
        try {
          const upload = await cloudinary.uploader.upload(profilePic, {
            folder: "chat-app/profile-pictures",
            resource_type: "image",
          });
          updates.profilePic = upload.secure_url;
        } catch (error) {
          console.error("Profile picture upload failed:", error);
          if (
            /^data:image\/(?:jpeg|png|webp);base64,/i.test(profilePic) &&
            profilePic.length <= 512 * 1024
          ) {
            updates.profilePic = profilePic;
            profilePicStoredInDatabase = true;
          } else {
            profilePicWarning =
              "Profile details saved, but the profile picture could not be stored. Verify Cloudinary credentials or use an image under 512 KB.";
          }
        }
      }
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({
        success: false,
        message: "No profile updates provided",
      });
    }

    const updatedUser = await User.findByIdAndUpdate(
      req.user._id,
      updates,
      { new: true, runValidators: true },
    );

    if (!updatedUser) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    return res.status(200).json({
      success: true,
      user: {
        id: updatedUser._id,
        fullName: updatedUser.fullName,
        email: updatedUser.email,
        profilePic: updatedUser.profilePic,
        bio: updatedUser.bio,
      },
      message: profilePicWarning ||
        (profilePicStoredInDatabase
          ? "Profile updated successfully. Profile picture saved in MongoDB."
          : "Profile updated successfully"),
      ...(profilePicWarning ? { warning: profilePicWarning } : {}),
    });
  } catch (error) {
    console.error("Profile update failed:", error);

    if (error?.http_code === 400 || error?.http_code === 401) {
      return res.status(400).json({
        success: false,
        message: "Unable to upload the profile picture",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Unable to update profile",
    });
  }
};