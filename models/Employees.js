const mongoose = require('mongoose');
const { Schema } = mongoose;

const employeeSchema = new Schema({
  // Personal Details
  newEmployeeId: { type: String, unique: true, sparse: true },
  firstName: { type: String, trim: true },
  middleName: { type: String, trim: true },
  lastName: { type: String, trim: true },
  displayName: { type: String, trim: true },
  gender: { type: String },
  dob: { type: Date },

  // Contact Information
  personalEmail: { type: String, required: true, unique: true, lowercase: true, trim: true },
  professionalEmail: { type: String, lowercase: true, trim: true },
  mobile: { type: String, trim: true },
  alternativeMobile: { type: String, trim: true },

  // Address Details
  doorno: { type: String },
  streetno: { type: String },
  addline1: { type: String },
  addline2: { type: String },
  hometown: { type: String },
  state: { type: String, trim: true },
  district: { type: String, trim: true },
  zip: { type: String, trim: true },

  // Identification
  idProofType: { type: String, trim: true },
  idNumber: { type: String, trim: true },
  nationality: { type: String },

  // Employment Details
  dateOfJoining: { type: Date },
  reginDate: { type: Date },
  workType: { type: String },
  employmentType: { type: String },
  department: { type: String, trim: true },
  jobTitle: { type: String, trim: true },
  jobLocation: { type: String, trim: true },
  reportingManager: { type: String },
  probationaryPeriod: { type: String },
  noticePeriod: { type: String },

  // Compensation & Bank Details
  salaryType: { type: String },
  SalaryIncrementHistory: [
    {
      incrementAmount: { type: Number, min: 0 },    // Annual increment
      previousPay: { type: Number, min: 0 },
      revisedPay: { type: Number, min: 0 },
      percentage: { type: Number, min: 0 },
      reason: { type: String },
      date: { type: Date, default: Date.now },
      id: { type: Number },
      hike: { type: Boolean, default: true }
    }
  ],
  annualSalaryPay: { type: Number, min: 0 },
  UANnumber: { type: String },
  ESInumber: { type: String },
  EPFnumber: { type: String },
  panNumber: { type: String },
  salaryEffectiveFrom: { type: String },

  // salaryEffectiveFrom: { type: Date },
  bankName: { type: String, trim: true },
  bankbranch: { type: String, trim: true },
  ifscCode: { type: String, trim: true },
  accountNumber: { type: String, trim: true },
  accountholdername: { type: String, trim: true },

  // File paths for uploaded documents
  profilePicPath: [{ type: String }],
  idProofPicPath: [{ type: String }],
  bankBookpicPath: [{ type: String }],
  panCardPicPath: [{ type: String }],
  multipleDocumnets : [{type : String}],

  exitProcessingFormate: [
    {
      dateOfResignation: { type: Date },
      noticePeriod: { type: Number, default: 0 },
      dateOfJoining: { type: Date },
      probationStatus: { type: String },
      finalLastWorkingDay: { type: Date },
      overrideDate: { type: Date },
      endProbationDate : {type : Date},
      reasonForLeaving: { type: String },
      exitClosed: { type: Boolean, default: false },
      exitProcessing: { type: Boolean, default: false },
      followingDates: [
        {
          followUpLabel: { type: String },
          date: { type: Date },
          isClosed: { type: Boolean, default: false },
        }
      ],
      resignationAcceptanceDoc: { type: String }, 
      approvedAttendanceDoc: { type: String },
      NOCDoc : {type : String},
      document1 : {type : String},
      document2 : {type : String},
      document3 : {type : String}     
    }
  ],
  reJoiningHistory: [
    {
      reJoiningDate: { type: Date },  
      reJoiningReason: { type: String },
      reJoiningStatus: { type: Boolean, default: false }, 
      reJoiningManager: { type: String }, 
      reJoiningApprovalDate: { type: Date },
      reJoiningClosed: { type: Boolean, default: false },
    }
  ],
  isActive: { type: Boolean, default: true },
  isExitinProcess : {type: Boolean , default : false},
  isFinalSettlement : {type : Boolean , default : false},
  isRejoining: { type: Boolean, default: false },
}, {
  timestamps: true
});


// employeeSchema.pre('save', async function (next) {
//   if (this.isNew && !this.newEmployeeId) {
//     const latestEmployee = await mongoose.model('SAN-Employee')
//       .findOne({ newEmployeeId: { $regex: /^SAN-\d{4}$/ } })
//       .sort({ newEmployeeId: -1 });

//     if (latestEmployee) {
//       const lastId = parseInt(latestEmployee.newEmployeeId.split('-')[1], 10);
//       const nextId = lastId + 1;
//       this.newEmployeeId = `SAN-${String(nextId).padStart(4, '0')}`;
//     } else {
//       this.newEmployeeId = 'SAN-0001'; // First employee
//     }
//   }
//   next();
// });



employeeSchema.pre('save', async function (next) {
  // ✅ Only generate if NOT manually provided
  if (this.isNew && !this.newEmployeeId) {
    // Find highest existing ID (active or inactive both included)
    const all = await mongoose.model('SAN-Employee')
      .find({ newEmployeeId: { $regex: /^SAN-\d{4}$/ } })
      .select('newEmployeeId');

    const allIds = all.map(e => parseInt(e.newEmployeeId.split('-')[1], 10));
    const maxId = allIds.length > 0 ? Math.max(...allIds) : 0;

    const nextId = maxId + 1;
    this.newEmployeeId = `SAN-${String(nextId).padStart(4, '0')}`;
  }

  next();
});




module.exports = mongoose.model('SAN-Employee', employeeSchema);
