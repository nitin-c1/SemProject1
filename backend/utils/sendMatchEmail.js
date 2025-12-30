import nodemailer from "nodemailer";

const transporter = nodemailer.createTransport({
  host: process.env.EMAIL_HOST, // smtp.gmail.com
  port: process.env.EMAIL_PORT, // 587
  secure: false,
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS
  }
});

// 🔴 VERY IMPORTANT (verify connection)
transporter.verify((error, success) => {
  if (error) {
    console.error("❌ Email server error:", error);
  } else {
    console.log("✅ Email server ready");
  }
});

const sendMatchEmail = async (toUser, otherUser, myItem, otherItem) => {
  console.log("📨 Sending email to:", toUser.email);

  const mailOptions = {
    from: process.env.FROM_EMAIL,
    to: toUser.email,
    subject: "🎉 Match Found for Your Item!",
    html: `
      <h2>Match Found!</h2>

      <h3>Your Item</h3>
      <p><b>Title:</b> ${myItem.title}</p>
      <p><b>Description:</b> ${myItem.description}</p>
      <p><b>Location:</b> ${myItem.location}</p>

      <hr/>

      <h3>Matched Item</h3>
      <p><b>Title:</b> ${otherItem.title}</p>
      <p><b>Description:</b> ${otherItem.description}</p>
      <p><b>Location:</b> ${otherItem.location}</p>

      <hr/>

      <h3>Contact Details</h3>
      <p><b>Email:</b> ${otherUser.email}</p>

      <p>Please contact each other to recover the item.</p>
    `
  };

  await transporter.sendMail(mailOptions);

  console.log("✅ Mail sent to:", toUser.email);
};

export default sendMatchEmail;
