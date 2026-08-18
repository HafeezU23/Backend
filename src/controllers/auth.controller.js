const UserModel = require("../models/user.model");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");
const resend = require("../services/mail.service");

const { validationResult } = require("express-validator");
const BlacklistModel = require("../models/blacklist.model");

async function registerUserController(req, res) {
  const { firstname, lastname, username, email, password, confirmpassword } =
    req.body;

  const error = validationResult(req);

  if (!error.isEmpty()) {
    return res.status(400).json({ error: error.array() });
  }

  const isUserAlreadyExists = await UserModel.findOne({
    $or: [{ username }, { email }],
  });

  if (isUserAlreadyExists) {
    return res
      .status(409)
      .json({ message: "Username or email already exists" });
  }

  if (password !== confirmpassword) {
    return res.status(400).json({ message: "passwords did not match" });
  }

  const hashPassword = await bcrypt.hash(password, 10);

  const verificationToken = crypto.randomBytes(32).toString("hex");
  const verificationTokenExpire = Date.now() + 15 * 60 * 1000;

  try {
    const newUser = await UserModel.create({
      firstname,
      lastname,
      username,
      email,
      password: hashPassword,
      isVerified: false,
      verificationToken: verificationToken,
      verificationTokenExpire: verificationTokenExpire,
    });

    const SERVER_URL =
      process.env.SERVER_URL || `http://localhost:${process.env.PORT || 4242}`;
    const verifyLink = `${SERVER_URL}/api/auth/verify-email?token=${verificationToken}`;

    //in future use CLIENT_URL when frontend fully developed

    const { error: resendError } = await resend.emails.send({
      from: "noreply <onboarding@resend.dev>",
      to: newUser.email,
      subject: "Verify Your Email Address",
      html: `
    <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background-color: #f4f4f5; padding: 40px 20px; margin: 0;">
    <table cellpadding="0" cellspacing="0" border="0" width="100%" style="max-width: 600px; margin: 0 auto; background-color: #ffffff; border-radius: 12px; box-shadow: 0 4px 10px rgba(0, 0, 0, 0.05); overflow: hidden;">
        <tr>
            <td style="padding: 40px 30px; text-align: center; background-color: #4F46E5;">
                <h1 style="color: #ffffff; margin: 0; font-size: 28px; font-weight: bold tracking-wide;">LexiSound</h1>
            </td>
        </tr>
        <tr>
            <td style="padding: 40px 30px;">
                <h2 style="color: #1f2937; font-size: 22px; margin-top: 0; margin-bottom: 20px;">Verify Your Email Address</h2>
                <p style="color: #4b5563; font-size: 16px; line-height: 1.6; margin-bottom: 30px;">
                    Hi <strong>${firstname}</strong>,<br><br>
                    Welcome to LexiSound! We are thrilled to have you. To complete your registration and secure your account, please verify your email address by clicking the button below.
                </p>
                <div style="text-align: center; margin-bottom: 30px;">
                    <a href="${verifyLink}" style="background-color: #4F46E5; color: #ffffff; text-decoration: none; padding: 14px 32px; border-radius: 8px; font-size: 16px; font-weight: bold; display: inline-block;">
                        Verify My Account
                    </a>
                </div>
                <p style="color: #6b7280; font-size: 14px; line-height: 1.5; margin-bottom: 0;">
                    <em>Note: This link will expire in 15 mins.</em><br>
                    If the button doesn't work, copy and paste this link into your browser:<br>
                    <a href="${verifyLink}" style="color: #4F46E5; word-break: break-all;">${verifyLink}</a>
                </p>
            </td>
        </tr>
        <tr>
            <td style="background-color: #f9fafb; padding: 20px; text-align: center; border-top: 1px solid #e5e7eb;">
                <p style="color: #9ca3af; font-size: 12px; margin: 0;">
                    If you didn't create an account with LexiSound, you can safely ignore this email.
                </p>
            </td>
        </tr>
    </table>
</div>
`,
    });

    if (resendError) {
      await UserModel.findByIdAndDelete(newUser._id);
      return res
        .status(500)
        .json({ message: `Unexpected Error occurs, Sign Up again ` });
    }

    return res.status(201).json({ message: "account created successfully" });
  } catch (error) {
    return res
      .status(500)
      .json({ message: `Error creating user ${error.message}` });
  }
}

async function verifyEmailController(req, res) {
  const token = req.query.token || req.body.token;

  if (!token) {
    return res.status(400).json({ message: "Invalid Verification Request" });
  }

  try {
    const user = await UserModel.findOne({
      verificationToken: token,
      verificationTokenExpire: { $gt: Date.now() },
    });

    if (!user) {
      return res
        .status(400)
        .json({ message: "Invalid Request or Link has expired" });
    }

    user.isVerified = true;
    user.verificationToken = undefined;
    user.verificationTokenExpire = undefined;
    await user.save();

    return res
      .status(200)
      .json({ message: "Email verified successfully! You can login" });
  } catch (error) {
    return res
      .status(500)
      .json({ message: `Email Verification Failed ${error.message}` });
  }
}

async function resendEmailVerificationController(req, res) {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ message: "All fields are required" });
  }

  try {
    const user = await UserModel.findOne({ email });

    if (!user) {
      return res
        .status(404)
        .json({ message: "Account not found. Try Signing Up" });
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      return res.status(401).json({ message: "Entered Invalid Credidentials" });
    }

    if (user.isVerified) {
      return res
        .status(400)
        .json({ message: "User Already verified, You can login in directly" });
    }

    const newVerificationToken = crypto.randomBytes(32).toString("hex");
    const newVerificationTokenExpiry = Date.now() + 15 * 60 * 1000;

    user.verificationToken = newVerificationToken;
    user.verificationTokenExpire = newVerificationTokenExpiry;
    await user.save();

    const SERVER_URL =
      process.env.SERVER_URL || `http://localhost:${process.env.PORT || 4242}`;
    const verifyLink = `${SERVER_URL}/api/auth/verify-email?token=${newVerificationToken}`;

    const { error: resendError } = await resend.emails.send({
      from: "LexiSound <onboarding@resend.dev>", // Update to your custom domain later
      to: [email],
      subject: "New Verification Link - LexiSound",
      html: `
                <h2>Hello, ${user.firstname}!</h2>
                <p>You requested a new verification link. Please click the button below to verify your account.</p>
                <div style="text-align: center; margin: 30px 0;">
                    <a href="${verifyLink}" style="background-color: #4F46E5; color: #ffffff; text-decoration: none; padding: 14px 32px; border-radius: 8px; font-weight: bold;">
                        Verify My Account
                    </a>
                </div>
                <p><strong>This link will expire in exactly 15 minutes.</strong></p>
            `,
    });

    if (resendError) {
      return res.status(500).json({
        message:
          "Failed to send new verification email. Please try again later.",
      });
    }

    res.status(200).json({
      message: "A new verification link has been sent to your email.",
    });
  } catch (error) {
    res
      .status(500)
      .json({ message: `Error resending verification: ${error.message}` });
  }
}

async function loginUserController(req, res) {
  const { username, password } = req.body;

  if (!username || !password) {
    return res.status(400).json({ message: "All fields are required" });
  }

  try {
    const user = await UserModel.findOne({ username });

    if (!user) {
      return res.status(401).json({ message: "Invalid username or password" });
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);

    if (!isPasswordValid) {
      return res.status(401).json({ message: "Invalid username or password" });
    }

    if (!user.isVerified) {
      return res.status(403).json({ message: "Email not verified" });
    }

    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, {
      expiresIn: "15m",
    });

    res.cookie("token", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 15 * 60 * 1000,
    });

    return res.status(200).json({ message: "Login Successfull" });
  } catch (error) {
    return res
      .status(500)
      .json({ message: `Error while logging in ${error.message}` });
  }
}

async function logoutUserController(req, res) {
  const token = req.cookies.token;

  if (!token) {
    return res.status(401).json({ message: "No token found" });
  }

  try {
    const isBlacklisted = await BlacklistModel.findOne({ token });

    if (isBlacklisted) {
      return res.status(400).json({ message: "User Already Logout" });
    }

    await BlacklistModel.create({ token: token });

    res.clearCookie(token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
    });

    return res.status(200).json({ message: "user logout successfully" });
  } catch (error) {
    return res
      .status(500)
      .json({ message: `server error while logout : ${error.message}` });
  }
}

async function getCurrentUserController(req, res) {
  const user = await UserModel.findById(req.user.id);

  return res.status(200).json({
    message: "successfull",
    user: {
      id: user._id,
      firstname: user.firstname,
      lastname: user.lastname,
      username: user.username,
      email: user.email,
    },
  });
}

async function forgetPasswordEmailController(req, res) {
  const { email } = req.body;

  if (!email) {
    return res.status(400).json({ message: "Email is required" });
  }

  try {
    const user = await UserModel.findOne({ email: email });

    if (!user) {
      return res.status(404).json({
        message: "Check your inbox, if email exists you will find a reset link",
      });
    }

    const resetPasswordToken = crypto.randomBytes(32).toString("hex");
    const resetPasswordTime = Date.now() + 15 * 60 * 1000;

    user.resetPasswordToken = resetPasswordToken;
    user.resetPasswordExpire = resetPasswordTime;
    await user.save();

    // const CLIENT_URL = process.env.CLIENT_URL;
    const resetLink = `${process.env.SERVER_URL}/forget-password?token=${resetPasswordToken}`;

    const { error: ResendError } = await resend.emails.send({
      from: "Lexisound <onboarding@resend.dev>",
      to: user.email,
      subject: "Password Reset Link",
      html: `
      <div style="font-family: Arial, sans-serif; padding: 20px;">
            <h2>Password Reset Request</h2>
            <p>Hi ${user.firstname},</p>
            <p>You requested a password reset. Click the button below to choose a new password:</p>
            <a href="${resetLink}" style="background-color: #4F46E5; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px; display: inline-block; margin-top: 10px;">Reset Password</a>
            <p style="margin-top: 20px; font-size: 12px; color: gray;">If you did not request this, please ignore this email. This link expires in 15 minutes.</p>
        </div>
      `,
    });

    if (ResendError) {
      user.resetPasswordToken = undefined;
      user.resetPasswordExpire = undefined;
      await user.save();
      return res.status(500).json({ message: "failed to send resent Link" });
    }

    return res.status(200).json({ message: "Reset password Link has send" });
  } catch (error) {
    return res.status(500).json({ message: `Error: ${error.message}` });
  }
}

async function forgetPasswordController(req, res) {
  const { token, password, confirmpassword } = req.body;

  if (password !== confirmpassword) {
    return res.status(400).json({ message: "passwords donot match" });
  }

  try {
    const user = await UserModel.findOne({
      resetPasswordToken: token,
      resetPasswordExpire: { $gt: Date.now() },
    });

    if (!user) {
      return res
        .status(400)
        .json({ message: "Link has expired please request again" });
    }

    const hashPassword = await bcrypt.hash(password, 10);

    user.password = hashPassword;
    user.resetPasswordToken = undefined;
    user.resetPasswordExpire = undefined;
    await user.save();

    return res
      .status(200)
      .json({ message: "Password reset Successfully, You can login again!" });
  } catch (error) {
    res.status(500).json({
      message: `Error: ${error.message}`,
    });
  }
}

module.exports = {
  registerUserController,
  verifyEmailController,
  resendEmailVerificationController,
  loginUserController,
  logoutUserController,
  getCurrentUserController,
  forgetPasswordEmailController,
  forgetPasswordController,
};
