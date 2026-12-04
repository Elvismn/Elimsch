const mongoose = require('mongoose');
const crypto = require('crypto');

const assignmentSchema = new mongoose.Schema(
  {
    routeId: { type: mongoose.Schema.Types.ObjectId, ref: 'Route', required: true },
    stopId: { type: mongoose.Schema.Types.ObjectId, required: true },
  },
  { _id: false }
);

const studentSchema = new mongoose.Schema(
  {
    firstName: { type: String, required: true, trim: true },
    lastName: { type: String, required: true, trim: true },
    parentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Parent', required: true }, 
    amAssignment: { type: assignmentSchema, default: null },
    pmAssignment: { type: assignmentSchema, default: null },
    qrCodeIdentifier: { type: String, unique: true, sparse: true },
    gradeOrClass: { type: String, trim: true },
    deletedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

studentSchema.pre('save', async function () {
  if (!this.qrCodeIdentifier) {
    this.qrCodeIdentifier = `STU-${crypto.randomBytes(6).toString('hex').toUpperCase()}`;
  }
  if (!this.amAssignment && !this.pmAssignment) {
    throw new Error('Student must have at least one assignment (AM or PM)');
  }
});

studentSchema.index({ 'amAssignment.routeId': 1 });
studentSchema.index({ 'pmAssignment.routeId': 1 });
studentSchema.index({ parentId: 1 });

module.exports = mongoose.model('Student', studentSchema);