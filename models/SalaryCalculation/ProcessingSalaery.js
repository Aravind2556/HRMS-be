const mongoose = require('mongoose');

const salaryProcessingSchema = new mongoose.Schema({
    id: { type: Number, default: true },
    date: { type: Date, default: Date.now },
    month: { type: Number }, 
    year: { type: Number },
    lopConfirmation : {type : Boolean , default : false},
    incentiveConfirmation : {type : Boolean , default : false},
    deductionConfirmation : {type : Boolean, default : false},
    overrideConfirmation : {type : Boolean , default : false},
    newJoinerConfirmation : {type : Boolean , dafault : false},
    exitConfirmation : {type : Boolean , dafault : false},
    isClosed : {type : Boolean , default : false},
    newJoiner: [
        {
            employeeId: { type: String }
        }
    ],
    exitEmployee: [
        {
            employeeId: { type: String }
        }
    ],
    Calculation: [
        {
            employeeId: { type: String },      
            annualSalaryPay: { type: Number },       
            monthlySalary: { type: Number },       
            perDaySalary: { type: Number },
            lossAmount: { type: Number },      
            entryLop: { type: Number },         
            payableSalary: { type: Number },
            daysInMonth : {type : Number},
            totalWorkDays: { type: Number },    
            basicPay: { type: Number },   
            hraPay: { type: Number },   
            conveyancePay: { type: Number },     
            tds: { type: Number },     
            esi: { type: Number },   
            epf: { type: Number },    
            pt: { type: Number },
            grossA:{type : Number},
            grossa: {type : Number},
            grossB : {type : Number},
            grossAA: { type: Number },
            netPay1: { type: Number },
            TotalAmountInc : {type : Number},
            TotalAmountDed : {type : Number},
            salaryType : {type : String},
            department : {type : String},
            destination: { type: String },
            jobLocation: { type: String },
            epfNumber: { type: String },
            esiNumber: { type: String },
            panNumber: { type: String },
            accountNumber: { type: String },
            ifscCode: { type: String },
            bankholderName: { type: String },
            aadharNumber: { type: String },
            personalEmail: { type: String },
            payslipHolderName: { type: String },
            netPay : {type : Number},
            grossC : {type : Number},
            dateOfJoining: { type: Date },
            designation : {type : String},
            bankName : {type : String},
            uanNumber : {type : Number},
            isprocess : {type: Boolean , default : false},
            isSettlement : {type : Boolean , default : false},
            isConfromProcess : {type : Boolean , default : false},
            incentive: [
                {
                    amount: { type: Number, default: 0 },
                    reason: { type: String, default: '' }
                }
            ],
            totalIncentive: { type: Number, default: 0 },
            finalSalaryWithIncentive: { type: Number, default: 0 },

            deduction: [
                {
                    amount: { type: Number, default: 0 },
                    reason: { type: String, default: '' }
                }
            ],
            totalDeduction: { type: Number, default: 0 },
            netPayAfterDeduction: { type: Number, default: 0 },
            override : [
                {
                    amount: { type: Number, default: 0 },
                    reason: { type: String, default: '' }  
                }
            ],
            totalOverride : {type : Number},

        }
    ]
});

salaryProcessingSchema.pre('save', function (next) {
    if (!this.id) {
        // Assign max existing id + 1, or start at 1
        this.constructor.find()
            .sort({ id: -1 })
            .limit(1)
            .then(lastDoc => {
                const lastId = lastDoc.length > 0 ? lastDoc[0].id : 0;
                this.id = lastId + 1;
                next();
            })
            .catch(err => next(err));
    } else {
        next();
    }
});

const salaryProcessingModel = mongoose.model('salaryProcessing', salaryProcessingSchema);

module.exports = salaryProcessingModel;














