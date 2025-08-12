const mongoose = require('mongoose')

const JobLoactionSchema = new mongoose.Schema({
  id: { type: Number, required: true },
  jobLocation: { type: String, required: true }
}, {
  timestamps: true
});

module.exports = mongoose.model("JobLocation", JobLoactionSchema)