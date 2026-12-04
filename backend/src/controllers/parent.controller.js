const Parent = require('../models/Parent');
const Student = require('../models/Student');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { paginate } = require('../utils/paginate');

exports.createParent = asyncHandler(async (req, res) => {
  const parent = await Parent.create(req.body);
  res.status(201).json({
    success: true,
    data: parent,
    message: 'Parent created',
    errors: null,
  });
});

exports.listParents = asyncHandler(async (req, res) => {
  const filter = { deletedAt: null };
  if (req.query.isActive !== undefined) filter.isActive = req.query.isActive === 'true';
  if (req.query.search) {
    const rx = new RegExp(req.query.search, 'i');
    filter.$or = [{ name: rx }, { phone: rx }, { email: rx }];
  }

  const result = await paginate(Parent, filter, req);
  res.status(200).json({
    success: true,
    data: result,
    message: 'Parents retrieved',
    errors: null,
  });
});

exports.getParent = asyncHandler(async (req, res) => {
  const parent = await Parent.findOne({ _id: req.params.id, deletedAt: null });
  if (!parent) throw new ApiError(404, 'Parent not found');

  const children = await Student.find({ parentId: parent._id, deletedAt: null })
    .select('firstName lastName gradeOrClass amAssignment pmAssignment qrCodeIdentifier')
    .populate('amAssignment.routeId', 'name shiftType')
    .populate('pmAssignment.routeId', 'name shiftType');

  res.status(200).json({
    success: true,
    data: { ...parent.toObject(), children },
    message: 'Parent retrieved',
    errors: null,
  });
});

exports.updateParent = asyncHandler(async (req, res) => {
  const parent = await Parent.findOneAndUpdate(
    { _id: req.params.id, deletedAt: null },
    req.body,
    { new: true, runValidators: true }
  );
  if (!parent) throw new ApiError(404, 'Parent not found');
  res.status(200).json({
    success: true,
    data: parent,
    message: 'Parent updated',
    errors: null,
  });
});

exports.deleteParent = asyncHandler(async (req, res) => {
  const parent = await Parent.findOne({ _id: req.params.id, deletedAt: null });
  if (!parent) throw new ApiError(404, 'Parent not found');

  const childCount = await Student.countDocuments({ parentId: parent._id, deletedAt: null });
  if (childCount > 0) {
    throw new ApiError(
      400,
      `Cannot delete parent: ${childCount} active student(s) still linked. Reassign or delete the students first.`
    );
  }

  parent.deletedAt = new Date();
  parent.isActive = false;
  await parent.save();

  res.status(200).json({
    success: true,
    data: null,
    message: 'Parent soft-deleted',
    errors: null,
  });
});