// backend/routes/match.routes.js
import express from 'express';
import nodemailer from 'nodemailer';
import userSchema from '../model/user.model.js'; // your user schema
const router = express.Router();

// setup nodemailer transporter
const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER, // your gmail id
    pass: process.env.EMAIL_PASS  // app password
  }
});

// match route (or could be part of your match logic)
router.post('/match', async (req, res) => {
  try {
    const { userId1, userId2 } = req.body;
    const user1 = await User.findById(userId1);
    const user2 = await User.findById(userId2);

    if (!user1 || !user2) {
      return res.status(404).json({ message: 'User not found' });
    }

    // ✅ If match condition found (example logic)
    if (user1.likedUsers.includes(userId2) && user2.likedUsers.includes(userId1)) {
      
      // send mail to user1
      await transporter.sendMail({
        from: process.env.EMAIL_USER,
        to: user1.email,
        subject: 'You got a match!',
        html: `
          <h3>Congratulations ${user1.username} 🎉</h3>
          <p>You matched with ${user2.username}!</p>
          <p>Contact them at: <b>${user2.email}</b></p>
        `
      });

      // send mail to user2
      await transporter.sendMail({
        from: process.env.EMAIL_USER,
        to: user2.email,
        subject: 'You got a match!',
        html: `
          <h3>Congratulations ${user2.username} 🎉</h3>
          <p>You matched with ${user1.username}!</p>
          <p>Contact them at: <b>${user1.email}</b></p>
        `
      });

      res.json({ message: 'Match found! Emails sent successfully.' });
    } else {
      res.json({ message: 'No mutual match yet.' });
    }
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Error sending match emails', error: err.message });
  }
});

export default router;
