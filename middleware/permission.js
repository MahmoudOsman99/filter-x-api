const { permissions } = require("../config/roles");
const AppError = require("../utils/appError");

exports.restrictTo = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user || !req.user.role) {
      return next(new AppError("You are not logged in to perform this action.", 403));
    }

    if (!allowedRoles.includes(req.user.role)) {
      return next(new AppError("You do not have permission to perform this action.", 403));
    }

    next();
  };
};

exports.checkPermission = (requiredPermission) => {
  return (req, res, next) => {
    if (!req.user || !req.user.role) {
      return next(new AppError("You are not logged in to perform this action.", 403));
    }

    const userPermissions = permissions[req.user.role];
    if (!userPermissions || !userPermissions.includes(requiredPermission)) {
      return next(new AppError("You do not have the necessary permissions to perform this action.", 403));
    }

    next();
  };
};


