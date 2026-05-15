const Employee = require('../models/Employee');
const User = require('../models/User');
const { AppError } = require('../middleware/errorMiddleware');

const getAllEmployees = async (req, res, next) => {
  try {
    const employees = await Employee.find();
    res.status(200).json(employees);
  } catch (error) {
    next(new AppError(error.message, 500));
  }
};

const createEmployee = async (req, res, next) => {
  try {
    const employee = await Employee.create(req.body);
    res.status(201).json(employee);
  } catch (error) {
    next(new AppError(error.message, 400));
  }
};

const markAttendance = async (req, res, next) => {
  const { id } = req.params;
  const { status } = req.body;

  try {
    const requester = await User.findOne({ uid: req.user.uid });
    if (!requester) return next(new AppError('User not found', 404));

    const employee = await Employee.findById(id);
    if (!employee) return next(new AppError('Employee not found', 404));

    const canManageAny = ['Admin', 'HR'].includes(requester.role);
    const isOwnRecord = requester.profileId && requester.profileId.toString() === id;
    if (!canManageAny && !isOwnRecord) {
      return next(new AppError('Not authorized to mark attendance for this employee', 403));
    }

    const today = new Date();
    const alreadyMarkedToday = employee.attendance.some((entry) => {
      const date = new Date(entry.date);
      return (
        date.getDate() === today.getDate() &&
        date.getMonth() === today.getMonth() &&
        date.getFullYear() === today.getFullYear()
      );
    });
    if (alreadyMarkedToday) {
      return next(new AppError('Attendance already marked for today', 400));
    }

    employee.attendance.push({ date: new Date(), status });
    await employee.save();

    res.status(200).json(employee);
  } catch (error) {
    next(new AppError(error.message, 500));
  }
};

const addPerformance = async (req, res, next) => {
  const { id } = req.params;
  const { metric, score, feedback } = req.body;

  try {
    const employee = await Employee.findById(id);
    if (!employee) return next(new AppError('Employee not found', 404));

    employee.performance.push({
      metric,
      score,
      feedback
    });

    await employee.save();
    res.status(200).json(employee);
  } catch (error) {
    next(new AppError(error.message, 500));
  }
};

const getStats = async (req, res, next) => {
  try {
    const totalEmployees = await Employee.countDocuments();
    const departmentDistribution = await Employee.aggregate([
      { $group: { _id: '$department', count: { $sum: 1 } } }
    ]);
    
    res.status(200).json({
      totalEmployees,
      departmentDistribution
    });
  } catch (error) {
    next(new AppError(error.message, 500));
  }
};

const updateEmployee = async (req, res, next) => {
  const { id } = req.params;
  const allowedFields = ['name', 'email', 'department', 'role', 'phone', 'location', 'about'];
  const updates = {};
  allowedFields.forEach((field) => {
    if (req.body[field] !== undefined) {
      updates[field] = req.body[field];
    }
  });

  try {
    const employee = await Employee.findByIdAndUpdate(id, updates, { new: true, runValidators: true });
    if (!employee) return next(new AppError('Employee not found', 404));
    res.status(200).json(employee);
  } catch (error) {
    next(new AppError(error.message, 400));
  }
};

const deleteEmployee = async (req, res, next) => {
  const { id } = req.params;

  try {
    const employee = await Employee.findByIdAndDelete(id);
    if (!employee) return next(new AppError('Employee not found', 404));
    await User.updateOne({ profileId: id }, { $unset: { profileId: 1 } });
    res.status(200).json({ message: 'Employee deleted successfully' });
  } catch (error) {
    next(new AppError(error.message, 500));
  }
};

const getMyProfile = async (req, res, next) => {
  try {
    const user = await User.findOne({ uid: req.user.uid }).populate('profileId');
    if (!user) return next(new AppError('User not found', 404));
    if (!user.profileId) return next(new AppError('Employee profile not linked', 404));
    res.status(200).json(user.profileId);
  } catch (error) {
    next(new AppError(error.message, 500));
  }
};

const updateMyProfile = async (req, res, next) => {
  const allowedFields = ['name', 'phone', 'location', 'about'];
  const updates = {};
  allowedFields.forEach((field) => {
    if (req.body[field] !== undefined) {
      updates[field] = req.body[field];
    }
  });

  try {
    const user = await User.findOne({ uid: req.user.uid });
    if (!user || !user.profileId) return next(new AppError('Employee profile not linked', 404));

    const employee = await Employee.findByIdAndUpdate(
      user.profileId,
      updates,
      { new: true, runValidators: true }
    );
    if (!employee) return next(new AppError('Employee not found', 404));
    res.status(200).json(employee);
  } catch (error) {
    next(new AppError(error.message, 400));
  }
};

module.exports = {
  getAllEmployees,
  createEmployee,
  updateEmployee,
  deleteEmployee,
  markAttendance,
  addPerformance,
  getStats,
  getMyProfile,
  updateMyProfile
};
