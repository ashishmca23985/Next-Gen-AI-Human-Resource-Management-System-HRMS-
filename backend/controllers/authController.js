const User = require('../models/User');
const admin = require('../config/firebase');
const { AppError } = require('../middleware/errorMiddleware');

const registerUser = async (req, res, next) => {
  const { role } = req.body;
  const { uid, email } = req.user;

  try {
    // Check if user exists in DB
    let user = await User.findOne({ uid });
    if (user) {
      return res.status(200).json(user);
    }

    // Set custom claims in Firebase
    await admin.auth().setCustomUserClaims(uid, { role });

    const Employee = require('../models/Employee');
    let employee = await Employee.findOne({ email });
    if (!employee && role === 'Employee') {
      // Auto-create a minimal employee profile so employee dashboard features work immediately.
      employee = await Employee.create({
        name: email.split('@')[0] || 'Employee',
        email,
        department: 'Unassigned',
        role: 'Employee'
      });
    }

    // Create user in MongoDB
    user = await User.create({
      uid,
      email,
      role,
      profileId: employee ? employee._id : undefined
    });

    if (employee) {
      employee.userId = user._id;
      await employee.save();
    }

    res.status(201).json(user);
  } catch (error) {
    console.error('Registration Error Details:', error);
    next(new AppError(error.message, 400));
  }
};

const getMe = async (req, res, next) => {
  try {
    const Employee = require('../models/Employee');
    let user = await User.findOne({ uid: req.user.uid }).populate('profileId');
    if (!user) {
      return next(new AppError('User not found', 404));
    }

    if (!user.profileId && user.role === 'Employee') {
      let employee = await Employee.findOne({ email: user.email });
      if (!employee) {
        employee = await Employee.create({
          name: user.email.split('@')[0] || 'Employee',
          email: user.email,
          department: 'Unassigned',
          role: 'Employee'
        });
      }
      user.profileId = employee._id;
      await user.save();
      user = await User.findById(user._id).populate('profileId');
    }

    res.status(200).json(user);
  } catch (error) {
    next(new AppError(error.message, 500));
  }
};

module.exports = { registerUser, getMe };
