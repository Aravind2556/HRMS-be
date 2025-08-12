const mongoose = require('mongoose');

const IncentiveSchema = new mongoose.Schema({
  id: { type: Number, required: true },
  Incentive: { type: String, required: true }
}, {
  timestamps: true
});

module.exports = mongoose.model("IncentiveModel", IncentiveSchema);