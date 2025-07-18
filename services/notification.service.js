
const { User, Customer, Technician } = require("../models");
const catchAsync = require("../utils/catchAsync");
const AppError = require("../utils/appError");
const { sendEmail } = require("./email.service");

// Placeholder for sending SMS (e.g., using Twilio)
exports.sendSMS = catchAsync(async (to, message) => {
  console.log(`Sending SMS to ${to}: ${message}`);
  // Implement actual SMS sending logic here (e.g., Twilio API call)
  // const client = require('twilio')(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN);
  // await client.messages.create({
  //   body: message,
  //   from: process.env.TWILIO_PHONE_NUMBER,
  //   to: to,
  // });
});

// Send notification to a user (email and/or SMS)
exports.sendUserNotification = catchAsync(async (userId, subject, message, type = ["email"]) => {
  const user = await User.findByPk(userId);
  if (!user) {
    throw new AppError("User not found for notification", 404);
  }

  if (type.includes("email") && user.email) {
    await sendEmail({
      email: user.email,
      subject: subject,
      message: message,
    });
  }

  if (type.includes("sms") && user.phone) {
    await exports.sendSMS(user.phone, message);
  }
});

// Send notification to a customer
exports.sendCustomerNotification = catchAsync(async (customerId, subject, message, type = ["email"]) => {
  const customer = await Customer.findByPk(customerId);
  if (!customer) {
    throw new AppError("Customer not found for notification", 404);
  }

  if (type.includes("email") && customer.email) {
    await sendEmail({
      email: customer.email,
      subject: subject,
      message: message,
    });
  }

  if (type.includes("sms") && customer.phone) {
    await exports.sendSMS(customer.phone, message);
  }
});

// Send notification to a technician
exports.sendTechnicianNotification = catchAsync(async (technicianId, subject, message, type = ["email"]) => {
  const technician = await Technician.findByPk(technicianId);
  if (!technician) {
    throw new AppError("Technician not found for notification", 404);
  }

  // Technicians are also users, so they have email and phone through User model
  const user = await User.findByPk(technician.user_id);
  if (!user) {
    throw new AppError("User associated with technician not found for notification", 404);
  }

  if (type.includes("email") && user.email) {
    await sendEmail({
      email: user.email,
      subject: subject,
      message: message,
    });
  }

  if (type.includes("sms") && user.phone) {
    await exports.sendSMS(user.phone, message);
  }
});


