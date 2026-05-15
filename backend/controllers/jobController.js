const Job = require('../models/Job');
const User = require('../models/User');
const { AppError } = require('../middleware/errorMiddleware');

const createJob = async (req, res, next) => {
  const { title, department, location, description, status } = req.body;

  try {
    const requester = await User.findOne({ uid: req.user.uid });
    if (!requester) return next(new AppError('User not found', 404));

    const job = await Job.create({
      title,
      department,
      location,
      description,
      status: status || 'Open',
      createdBy: requester._id
    });

    res.status(201).json(job);
  } catch (error) {
    next(new AppError(error.message, 400));
  }
};

const getJobs = async (req, res, next) => {
  try {
    const jobs = await Job.find().sort('-createdAt');
    res.status(200).json(jobs);
  } catch (error) {
    next(new AppError(error.message, 500));
  }
};

module.exports = { createJob, getJobs };
