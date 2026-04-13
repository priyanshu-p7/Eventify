const mongoose = require('mongoose');
const dotenv = require('dotenv');
dotenv.config();

const Event = require('./models/Event');
const User = require('./models/User');

const run = async () => {
  await mongoose.connect(process.env.MONGO_URI);
  console.log('Connected DB');
  
  // 1. Approve all events so they appear in Explore
  const result = await Event.updateMany({}, { isApproved: true });
  console.log(`Approved ${result.modifiedCount} events!`);

  // 2. Make the first user an Admin so they can test the Admin Dashboard
  const firstUser = await User.findOne();
  if (firstUser) {
    firstUser.role = 'admin';
    await firstUser.save();
    console.log(`Made user ${firstUser.email} an Admin! Log in with this account to see the /admin dashboard.`);
  }

  process.exit(0);
};

run().catch(console.error);
