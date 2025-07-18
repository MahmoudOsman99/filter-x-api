
const nodemailer = require("nodemailer");
const catchAsync = require("../utils/catchAsync");

const transporter = nodemailer.createTransport({
  host: process.env.EMAIL_HOST,
  port: process.env.EMAIL_PORT,
  auth: {
    user: process.env.EMAIL_USERNAME,
    pass: process.env.EMAIL_PASSWORD,
  },
});

exports.sendEmail = catchAsync(async (options) => {
  const mailOptions = {
    from: "Filter-X <noreply@filterx.com>",
    to: options.email,
    subject: options.subject,
    html: options.message,
  };

  await transporter.sendMail(mailOptions);
});


