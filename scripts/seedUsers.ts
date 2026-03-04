import 'dotenv/config';
import mongoose from 'mongoose';
import { User } from '../src/models/User';

const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/ticket-db';

const seedUsers = [
  { name: 'Admin User', email: 'admin@ticket.com', password: 'admin123' },
  { name: 'Deepak Sharma', email: 'deepak@ticket.com', password: 'deepak123' },
];

async function run(): Promise<void> {
  try {
    await mongoose.connect(MONGO_URI);
    const existing = await User.countDocuments();
    if (existing > 0) {
      console.log('Users already exist. Clear collection first if you want to re-seed.');
      process.exit(0);
      return;
    }
    await Promise.all(seedUsers.map((u) => User.create(u)));
    console.log('Seeded', seedUsers.length, 'users.');
  } catch (err) {
    console.error('Seed failed:', (err as Error).message);
    process.exit(1);
  } finally {
    await mongoose.disconnect();
  }
}

run();
