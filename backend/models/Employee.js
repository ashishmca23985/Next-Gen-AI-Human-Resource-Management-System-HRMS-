const mongoose = require('mongoose');

const attendanceSchema = new mongoose.Schema({
  date: { type: Date, default: Date.now },
  status: { type: String, enum: ['Present', 'Absent', 'Late'], default: 'Present' }
});

const performanceSchema = new mongoose.Schema({
  metric: { type: String, required: true },
  score: { type: Number, min: 0, max: 100 },
  date: { type: Date, default: Date.now },
  feedback: String
});

const employeeSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  department: { type: String, required: true },
  role: { type: String, required: true },
  phone: { type: String },
  location: { type: String },
  about: { type: String },
  attendance: [attendanceSchema],
  performance: [performanceSchema],
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
}, { timestamps: true });

module.exports = mongoose.model('Employee', employeeSchema);
