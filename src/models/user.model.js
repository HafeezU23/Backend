const mongoose = require("mongoose");

const userSchema = new mongoose.Schema({
  firstname: {
    type: String,
    required: true,
  },
  lastname: {
    type: String,
    required: true,
  },
  username: {
    type: String,
    required: true,
    unique: [true, "this username already taken"],
  },
  email: {
    type: String,
    unique: [true, "email already taken"],
    required: true,
  },
  password: {
    type: String,
    required: true,
  },
  isVerified: {
    type: Boolean,
    default: false,
  },
  verificationToken: {
    type: String,
    required: false,
  },
  verificationTokenExpire: {
    type: Date,
    required: false,
  },
  resetPasswordToken:{
    type: String,
    required: false
  },
  resetPasswordExpire: {
    type: Date,
    required: false
  }
});

const UserModel = mongoose.model("user", userSchema);
module.exports = UserModel;
