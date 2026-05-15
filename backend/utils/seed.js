const mongoose = require('mongoose');
const User = require('../models/User');
const Employee = require('../models/Employee');
require('dotenv').config({ path: '../.env' });

const seedData = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('Connected to DB for seeding...');

    // Clear existing
    await User.deleteMany({});
    await Employee.deleteMany({});

    // Create Sample Employee
    const employee = await Employee.create({
      name: 'John Doe',
      email: 'john@example.com',
      department: 'Engineering',
      role: 'Senior Developer',
      performance: [
        { metric: 'Code Quality', score: 85, feedback: 'Great attention to detail.' },
        { metric: 'Timeliness', score: 90, feedback: 'Always delivers on time.' }
      ]
    });

    console.log('Seed successful!');
    process.exit();
  } catch (error) {
    console.error('Seed failed:', error);
    process.exit(1);
  }
};

seedData();
