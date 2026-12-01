require('dotenv').config();
const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    type: 'OAuth2',
    user: process.env.EMAIL_USER,
    clientId: process.env.CLIENT_ID,
    clientSecret: process.env.CLIENT_SECRET,
    refreshToken: process.env.REFRESH_TOKEN,
  },
});

// Verify the connection configuration
transporter.verify((error, success) => {
  if (error) {
    console.error('Error connecting to email server:', error);
  } else {
    console.log('Email server is ready to send messages');
  }
});

module.exports = transporter;

// Function to send email
const sendEmail = async (to, subject, text, html) => {
  try {
    const info = await transporter.sendMail({
      from: `"Interest-ing Bank" <${process.env.EMAIL_USER}>`, // sender address
      to, // list of receivers
      subject, // Subject line
      text, // plain text body 
      html, // html body
    });

    console.log('Message sent: %s', info.messageId);
    console.log('Preview URL: %s', nodemailer.getTestMessageUrl(info));
  } catch (error) {
    console.error('Error sending email:', error);
  }
};

// to send user registration email to user
async function sendUserRegistrationMail(userEmail, userName) {
  const subject = 'Welcome to Interest-ing Bank!';
  const text = `Hello ${userName},\n\nThank you for registering with Interest-ing Bank. We're excited to have you on board!\n\nBest regards,\nInterest-ing Bank Team`;
  const html = `<p>Hello ${userName},</p><p>Thank you for registering with <strong>Interest-ing Bank</strong>. We're excited to have you on board!</p><p>Best regards,<br/>Interest-ing Bank Team</p>`;
  await sendEmail(userEmail, subject, text, html);
}

// to send transaction success email to user
async function sendTransactionNotificationMail(userEmail, userName, amount, toAccount) {
  const subject = 'Transaction Notification';
  const text = `Hello ${userName},\n\nA transaction of $${amount} has been made to account ${toAccount}.\n\nBest regards,\nInterest-ing Bank Team`;
  const html = `<p>Hello ${userName},</p><p>A transaction of <strong>$${amount}</strong> to <strong>${toAccount}</strong> has been made.</p><p>Best regards,<br/>Interest-ing Bank Team</p>`;
  await sendEmail(userEmail, subject, text, html);
}
// to send transaction failure email to user
async function sendTransactionfailNotificationMail(userEmail, userName, amount, toAccount) {
  const subject = 'Transaction Failed Notification';
  const text = `Hello ${userName},\n\nYour transaction of $${amount} to account ${toAccount} has failed. Please try again.\n\nBest regards,\nInterest-ing Bank Team`;
  const html = `<p>Hello ${userName},</p><p>Your transaction of <strong>$${amount}</strong> to <strong>${toAccount}</strong> has failed. Please try again.</p><p>Best regards,<br/>Interest-ing Bank Team</p>`;
  await sendEmail(userEmail, subject, text, html);
}

module.exports = {sendUserRegistrationMail, 
  sendTransactionNotificationMail, 
  sendTransactionfailNotificationMail};