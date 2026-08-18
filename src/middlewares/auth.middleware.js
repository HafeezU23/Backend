const BlacklistModel = require("../models/blacklist.model");
const jwt = require("jsonwebtoken");

const authUser = async (req, res, next) => {
  const token = req.cookies.token;

  if (!token) {
    return res
      .status(401)
      .json({ message: "No token provided, access denied" });
  }

  try {
    const Blacklist = await BlacklistModel.findOne({ token });
    if (Blacklist) {
      res.clearCookie("token");
      return res.status(401).json({ message: "Session Expired, Login again" });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    const newToken = jwt.sign({ id: decoded.id }, process.env.JWT_SECRET, {
      expiresIn: "15m",
    });

    res.cookie("token", newToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 15 * 60 * 1000,
    });

    req.user = decoded;

    next();
  } catch (error) {
    res.clearCookie("token");
    return res
      .status(401)
      .json({ message: "Session expired due to inactivity, log in again" });
  }
};

module.exports = authUser;
