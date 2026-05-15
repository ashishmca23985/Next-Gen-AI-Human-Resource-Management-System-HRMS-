const Payroll = require('../models/Payroll');
const Employee = require('../models/Employee');
const User = require('../models/User');
const PDFDocument = require('pdfkit');
const { AppError } = require('../middleware/errorMiddleware');

const buildPayslipPdf = (doc, payroll, employee) => {
  const formattedMonth = payroll.month;
  doc.fontSize(20).fillColor('#0f172a').text('Pay Slip', { align: 'center' });
  doc.moveDown();

  doc.fontSize(12).fillColor('#334155').text(`Employee Name: ${employee.name}`);
  doc.text(`Employee Email: ${employee.email}`);
  doc.text(`Department: ${employee.department}`);
  doc.text(`Role: ${employee.role}`);
  doc.text(`Month: ${formattedMonth}`);
  doc.moveDown();

  doc.fillColor('#0f172a').fontSize(14).text('Earnings', { underline: true });
  doc.moveDown(0.5);
  doc.fontSize(12).fillColor('#334155');
  doc.text(`Base Salary: ₹${payroll.baseSalary.toFixed(2)}`);
  doc.text(`HRA: ₹${payroll.hra.toFixed(2)}`);
  doc.text(`Bonus: ₹${payroll.bonus.toFixed(2)}`);
  doc.moveDown();

  doc.fillColor('#0f172a').fontSize(14).text('Deductions', { underline: true });
  doc.moveDown(0.5);
  doc.fontSize(12).fillColor('#334155');
  doc.text(`Tax Deduction: ₹${payroll.taxDeduction.toFixed(2)}`);
  doc.text(`Other Deductions: ₹${payroll.otherDeductions.toFixed(2)}`);
  doc.moveDown();

  doc.fillColor('#0f172a').fontSize(14).text('Net Pay', { underline: true });
  doc.moveDown(0.5);
  doc.fontSize(14).fillColor('#0f7d37').text(`₹${payroll.netSalary.toFixed(2)}`);
  doc.moveDown();

  if (payroll.notes) {
    doc.fillColor('#0f172a').fontSize(12).text('Notes:', { underline: true });
    doc.moveDown(0.5);
    doc.fontSize(11).fillColor('#475569').text(payroll.notes);
  }
};

const validateMonth = (month) => {
  return typeof month === 'string' && /^\d{4}-\d{2}$/.test(month);
};

const createPayroll = async (req, res, next) => {
  const { employeeId, month, baseSalary, hra = 0, bonus = 0, taxDeduction = 0, otherDeductions = 0, notes = '' } = req.body;

  if (!employeeId || !month || !validateMonth(month)) {
    return next(new AppError('employeeId and valid month (YYYY-MM) are required', 400));
  }

  const numericBase = Number(baseSalary);
  const numericHra = Number(hra);
  const numericBonus = Number(bonus);
  const numericTax = Number(taxDeduction);
  const numericOther = Number(otherDeductions);

  if (Number.isNaN(numericBase) || numericBase < 0) {
    return next(new AppError('Base salary must be a valid number', 400));
  }

  try {
    const employee = await Employee.findById(employeeId);
    if (!employee) {
      return next(new AppError('Employee not found', 404));
    }

    const grossSalary = numericBase + numericHra + numericBonus;
    const totalDeductions = numericTax + numericOther;
    const netSalary = Math.max(0, grossSalary - totalDeductions);

    const creator = await User.findOne({ uid: req.user.uid });
    const payroll = await Payroll.create({
      employeeId,
      month,
      baseSalary: numericBase,
      hra: numericHra,
      bonus: numericBonus,
      taxDeduction: numericTax,
      otherDeductions: numericOther,
      grossSalary,
      netSalary,
      notes,
      generatedBy: creator ? creator._id : undefined
    });

    res.status(201).json(payroll);
  } catch (error) {
    if (error.code === 11000) {
      return next(new AppError('Payroll record already exists for this employee and month', 400));
    }
    next(new AppError(error.message, 500));
  }
};

const getPayrolls = async (req, res, next) => {
  try {
    const payrolls = await Payroll.find().populate('employeeId');
    res.status(200).json(payrolls);
  } catch (error) {
    next(new AppError(error.message, 500));
  }
};

const getMyPayrolls = async (req, res, next) => {
  try {
    const user = await User.findOne({ uid: req.user.uid });
    if (!user || !user.profileId) {
      return next(new AppError('Employee profile not linked', 404));
    }
    const payrolls = await Payroll.find({ employeeId: user.profileId }).sort('-month');
    res.status(200).json(payrolls);
  } catch (error) {
    next(new AppError(error.message, 500));
  }
};

const getPayslipPdf = async (req, res, next) => {
  const { id } = req.params;

  try {
    const payroll = await Payroll.findById(id).populate('employeeId');
    if (!payroll) {
      return next(new AppError('Payroll record not found', 404));
    }

    const requester = await User.findOne({ uid: req.user.uid });
    if (!requester) {
      return next(new AppError('User not found', 404));
    }

    const isAdminOrHR = ['Admin', 'HR'].includes(requester.role);
    const isOwner = requester.profileId && requester.profileId.toString() === payroll.employeeId._id.toString();

    if (!isAdminOrHR && !isOwner) {
      return next(new AppError('Access denied to this payslip', 403));
    }

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=payslip-${payroll.month}.pdf`);

    const doc = new PDFDocument({ size: 'A4', margin: 50 });
    doc.pipe(res);
    buildPayslipPdf(doc, payroll, payroll.employeeId);
    doc.end();
  } catch (error) {
    next(new AppError(error.message, 500));
  }
};

module.exports = {
  createPayroll,
  getPayrolls,
  getMyPayrolls,
  getPayslipPdf
};
