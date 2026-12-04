const Student = require('../models/Student');
const Parent = require('../models/Parent');
const Route = require('../models/Route');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { paginate } = require('../utils/paginate');

const validateAssignment = async (assignment) => {
  if (!assignment) return;
  const route = await Route.findOne({ _id: assignment.routeId, deletedAt: null });
  if (!route) throw new ApiError(404, 'Assigned route not found');
  const stopExists = route.stops.some((s) => String(s._id) === String(assignment.stopId));
  if (!stopExists) throw new ApiError(400, 'Assigned stop does not exist on this route');
};

exports.createStudent = asyncHandler(async (req, res) => {
  const { parentId, amAssignment, pmAssignment } = req.body;

  const parent = await Parent.findOne({ _id: parentId, deletedAt: null, isActive: true });
  if (!parent) throw new ApiError(404, 'Parent not found or inactive');

  await validateAssignment(amAssignment);
  await validateAssignment(pmAssignment);

  const student = await Student.create(req.body);
  const populated = await Student.findById(student._id)
    .populate('parentId', 'name phone email relationship')
    .populate('amAssignment.routeId', 'name shiftType')
    .populate('pmAssignment.routeId', 'name shiftType');

  res.status(201).json({
    success: true,
    data: populated,
    message: 'Student created',
    errors: null,
  });
});

exports.listStudents = asyncHandler(async (req, res) => {
  const filter = { deletedAt: null };
  if (req.query.parentId) filter.parentId = req.query.parentId;
  if (req.query.routeId) {
    filter.$or = [
      { 'amAssignment.routeId': req.query.routeId },
      { 'pmAssignment.routeId': req.query.routeId },
    ];
  }
  if (req.query.search) {
    const rx = new RegExp(req.query.search, 'i');
    filter.$and = filter.$and || [];
    filter.$and.push({ $or: [{ firstName: rx }, { lastName: rx }, { qrCodeIdentifier: rx }] });
  }

  const result = await paginate(Student, filter, req, {
    populate: [
      { path: 'parentId', select: 'name phone email relationship' },
      { path: 'amAssignment.routeId', select: 'name shiftType' },
      { path: 'pmAssignment.routeId', select: 'name shiftType' },
    ],
    sort: 'lastName',
  });

  res.status(200).json({
    success: true,
    data: result,
    message: 'Students retrieved',
    errors: null,
  });
});

exports.getStudent = asyncHandler(async (req, res) => {
  const student = await Student.findOne({ _id: req.params.id, deletedAt: null })
    .populate('parentId', 'name phone email relationship address')
    .populate('amAssignment.routeId', 'name shiftType stops')
    .populate('pmAssignment.routeId', 'name shiftType stops');

  if (!student) throw new ApiError(404, 'Student not found');
  res.status(200).json({ success: true, data: student, message: 'Student retrieved', errors: null });
});

exports.updateStudent = asyncHandler(async (req, res) => {
  const student = await Student.findOne({ _id: req.params.id, deletedAt: null });
  if (!student) throw new ApiError(404, 'Student not found');

  if (req.body.parentId) {
    const parent = await Parent.findOne({ _id: req.body.parentId, deletedAt: null, isActive: true });
    if (!parent) throw new ApiError(404, 'Parent not found or inactive');
  }

  if (req.body.amAssignment) await validateAssignment(req.body.amAssignment);
  if (req.body.pmAssignment) await validateAssignment(req.body.pmAssignment);

  Object.assign(student, req.body);
  await student.save();

  const populated = await Student.findById(student._id)
    .populate('parentId', 'name phone email relationship')
    .populate('amAssignment.routeId', 'name shiftType')
    .populate('pmAssignment.routeId', 'name shiftType');

  res.status(200).json({ success: true, data: populated, message: 'Student updated', errors: null });
});

exports.deleteStudent = asyncHandler(async (req, res) => {
  const student = await Student.findOne({ _id: req.params.id, deletedAt: null });
  if (!student) throw new ApiError(404, 'Student not found');

  student.deletedAt = new Date();
  await student.save();
  res.status(200).json({ success: true, data: null, message: 'Student soft-deleted', errors: null });
});