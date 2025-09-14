
const { User } = require("../models");
const factory = require("./handlerFactory");
const catchAsync = require("../utils/catchAsync");
const AppError = require("../utils/appError");
const bcrypt = require("bcryptjs");

exports.getAllUsers = factory.getAll(User, { attributes: { exclude: ['password_hash'] }});
exports.getUser = factory.getOne(User, { attributes: { exclude: ['password_hash'] }});

exports.createUser = catchAsync(async (req, res, next) => {
  const { username, email, password, full_name, phone, role, governorate_id } = req.body;

  if (!username || !email || !password || !full_name || !role) {
    return next(new AppError("Please provide all required fields to create a user.", 400));
  }
  if( password.length < 6 ){
    return next( AppError ("Please input a valid password!", 400));
  }

  const hashedPassword = await bcrypt.hash(password, 12);

  const newUser = await User.create({
    username,
    email,
    password_hash: hashedPassword,
    full_name,
    phone,
    role,
    governorate_id,
  });

  // Remove password from output
  newUser.password_hash = undefined;

  res.status(201).json({
    status: "success",
    data: {
      user: newUser,
    },
  });
});

exports.updateUser = catchAsync(async (req, res, next) => {
  const { password, ...rest } = req.body;

  if (password) {
    rest.password_hash = await bcrypt.hash(password, 12);
  }

  const [updatedRows] = await User.update(rest, {
    where: { id: req.params.id },
  });

  if (updatedRows === 0) {
    return next(new AppError("No user found with that ID", 404));
  }

  const updatedUser = await User.findByPk(req.params.id);
  updatedUser.password_hash = undefined; // Remove password from output

  res.status(200).json({
    status: "success",
    data: {
      user: updatedUser,
    },
  });
});

exports.deleteUser = factory.deleteOne(User);

// Get current user profile
exports.getMe = catchAsync(async (req, res, next) => {
  const user = await User.findByPk(req.user.id, {
    attributes: { exclude: ['password_hash'] }
  });

  if (!user) {
    return next(new AppError("User not found", 404));
  }

  // user.password_hash = undefined;

  res.status(200).json({
    status: "success",
    data: {
      user
    }
  });
});


