const mongoose = require('mongoose');

const DepartmentSchema = new mongoose.Schema({
  id: { type: Number, required: true },
  department: { type: String, required: true }
}, {
  timestamps: true
});

module.exports = mongoose.model("DepartmentModel", DepartmentSchema);
