const mongoose = require('mongoose')

const RevisedSchema = new mongoose.Schema({
  id: { type: Number, required: true },
    revisedReason: { type: String, required: true }
}, {
  timestamps: true
});

module.exports = mongoose.model("RevisedReason", RevisedSchema);