const Express = require('express')
const isAuth = require('../middleware/isAuth')
const EmployeeModel = require('../models/Employees')
const upload = require("../middleware/upload");
const SalaryModel = require('../models/SalaryCalculation/ProcessingSalaery');
const multer = require("multer");
const XLSX = require("xlsx");
const fs = require('fs'); 
const path = require('path');
const salaryProcessingModel = require('../models/SalaryCalculation/ProcessingSalaery');
const sharp = require('sharp');

const EmployeeRouter = Express.Router()

const storage = multer.memoryStorage();
const uploads = multer({ storage });

// // Delete file utility
// const deleteFileIfExists = (filePath) => {
//   try {
//     if (filePath && fs.existsSync(filePath)) {
//       fs.unlinkSync(filePath);
//       console.log(`🗑️ Deleted file: ${filePath}`);
//     } else {
//       console.warn(`⚠️ File not found (already deleted or wrong path): ${filePath}`);
//     }
//   } catch (err) {
//     console.error(`❌ Failed to delete file: ${filePath}`, err.message);
//   }
// };

const compressImage = async (inputPath) => {
  const ext = path.extname(inputPath);
  const outputPath = inputPath.replace(ext, `-compressed${ext}`);
  try {
    await sharp(inputPath)
      .resize({ width: 800 })
      .jpeg({ quality: 70 })
      .toFile(outputPath);

    fs.unlinkSync(inputPath); // Delete original
    return outputPath;
  } catch (err) {
    console.error('Compression error:', err);
    return null;
  }
};

// successfully
EmployeeRouter.post("/Create-Employee",upload.fields([
      { name: "profilePic", maxCount: 1 },
      { name: "idProofPic", maxCount: 1 },
      { name: "bankBook", maxCount: 1 },
      { name: "panCard", maxCount: 1 },
    ]),
    async (req, res) => {
      try {

        if (!req.files) {
          return res.status(400).json({ error: 'No files uploaded' });
        }

  // Destructure body
        const {
          firstName, middleName, nationality, lastName, displayName, gender, dob, personalEmail, professionalEmail,
          mobile, alternativeMobile, doorno, streetno, addline1, addline2, hometown, state, zip, district,
          idProofType, idNumber, dateOfJoining, workType, employmentType, department, jobTitle, jobLocation,
          probationaryPeriod, noticePeriod, salaryType, annualSalaryPay, UANnumber, ESInumber, EPFnumber,
          panNumber, bankName, bankbranch, ifscCode, accountNumber, accountholdername, reportingManager

        } = req.body;

        console.log("Employee Data", {
          firstName,
          middleName,
          nationality,
          lastName,
          displayName,
          gender,
          dob,
          personalEmail,
          professionalEmail,
          mobile,
          alternativeMobile,
          doorno,
          streetno,
          addline1,
          addline2,
          hometown,
          state,
          zip,
          district,
          idProofType,
          idNumber,
          dateOfJoining,
          workType,
          employmentType,
          department,
          jobTitle,
          jobLocation,
          probationaryPeriod,
          noticePeriod,
          salaryType,
          annualSalaryPay,
          UANnumber,
          ESInumber,
          EPFnumber,
          panNumber,
          bankName,
          bankbranch,
          ifscCode,
          accountNumber,
          accountholdername,
          reportingManager
        });
        
  
        // Grab files (arrays) and pull out the first File object
        const profilePicFile   = req.files.profilePic?.[0]?.filename || '';
        const idProofPicFile = req.files.idProofPic?.[0]?.filename || '';
        const bankBookpicfile = req.files.bankBook?.[0]?.filename || ''
        const panCardPicfile = req.files.panCard?.[0]?.filename || ''
       
  
        // Validate that *all* required fields are present:
        if (!nationality ||  !firstName ||  !lastName || !displayName || !gender || !dob || !personalEmail|| !professionalEmail ||     !mobile
          || !alternativeMobile || !doorno||!streetno||!addline1||
          !addline2||!hometown||!state||!zip||!district||!idProofType||!idNumber||
          !dateOfJoining || !workType || !employmentType || !department || !jobTitle || !jobLocation || !reportingManager || 
            !probationaryPeriod||!noticePeriod||!salaryType||!annualSalaryPay||!UANnumber||!ESInumber||
          !EPFnumber || !panNumber || !bankName || !bankbranch||!ifscCode||!accountNumber||!accountholdername

        ) {
          return res
            .status(400)
            .json({ success: false, message: "All required fields must be provided." });
        }
  
        // Prevent duplicate personalEmail
        const existing = await EmployeeModel.findOne({ personalEmail });
        if (existing) {
          return res
            .status(409)
            .json({ success: false, message: "An employee with this personal email is already registered. Please try again with a different email." });
        }
  
        // Build your new employee document
        const newEmp = new EmployeeModel({
          firstName,
          middleName,
          lastName,
          displayName,
          gender,
          dob,
          personalEmail,
          professionalEmail,
          mobile,
          alternativeMobile,
          doorno,
          streetno,
          addline1,
          addline2,
          hometown,
          state,
          nationality,
          zip,
          district,
          idProofType,
          idNumber,
          dateOfJoining,
          workType,
          employmentType,
          reportingManager,
          department,
          jobTitle,
          jobLocation,
          probationaryPeriod,
          noticePeriod,
          salaryType,
          annualSalaryPay,
          UANnumber,
          ESInumber,
          EPFnumber,
          panNumber,
          bankName,
          bankbranch,
          ifscCode,
          accountNumber,
          accountholdername,
          salaryEffectiveFrom: dateOfJoining,
          profilePicPath: profilePicFile,
          idProofPicPath: idProofPicFile,
          bankBookpicPath: bankBookpicfile,
          panCardPicPath: panCardPicfile

        });
  
        const saved = await newEmp.save();
        if (saved) {
          return res
            .status(201)
            .json({ success: true, message: "New Employee registered successfully.", employee: saved });
        } else {
          return res.json({ success: false, message:"Can not created please try again later" });
        }
      } catch (err) {
        console.error("Error while registering employee:", err);
        return res.status(500).json({
          success: false,
          message: "Something went wrong while registering the employee. Please try again later."
        });
      }
    }
);
// successfully
EmployeeRouter.get('/fetchEmployeeInformation' , async (req,res)=>{
    try{

      const fetchEmployee = await EmployeeModel.find({})  
        if(fetchEmployee){
            return res.send({success : true , message : "Employee information fetched successfully" , employeeInformation : fetchEmployee})
        } 
        else{
            return res.send({success : false , message : "Employee information can not find please try again!"})
        }
    }
    catch(err){
        console.error("Error in fetch Employee Information:", err);
        return res.status(500).json({
            success: false,
            message: "Trouble in fetch Employee Information! Please contact admin."
        })
    }
})
//successfully
EmployeeRouter.get('/exit-employee', isAuth, async (req, res) => {
  try {
    const fetchEmployee = await EmployeeModel.find({ isActive: false });
    if (fetchEmployee.length > 0) {
      return res.send({ success: true,message: "Employee information fetched successfully",  employeeInformation: fetchEmployee });
    } else {
      return res.send({success: false,message: "No active employees found. Please try again!"});
    }
  }
  catch (err) {
    console.log("Error in fetch Employee Information:", err);
    return res.status(500).json({success: false,message: "Trouble in fetch Employee Information! Please contact admin."})
  }
})
//successfully
EmployeeRouter.put('/Pay-revision', async (req, res) => {
  try {
    const { emplyeeId, reason, incrementAmount, percentage } = req.body;

    if (!emplyeeId || !reason || (!incrementAmount && !percentage)) {
      return res.send({ success: false, message: "Please provide amount or percentage" });
    }

    const findEmployee = await EmployeeModel.findOne({ newEmployeeId: emplyeeId });

    if (!findEmployee || !findEmployee.isActive) {
      return res.send({ success: false, message: "Invalid or inactive employee." });
    }

    const previousPay = findEmployee.annualSalaryPay || 0;
    let finalIncrementAmount = 0;
    let finalPercentage = 0;
    let revisedPay = 0;

    // CASE 1: If amount is given, calculate percentage
    if (incrementAmount && !percentage) {
      finalIncrementAmount = incrementAmount;
      finalPercentage = (incrementAmount / previousPay) * 100;
    }

    // CASE 2: If percentage is given, calculate amount
    else if (percentage && !incrementAmount) {
      finalPercentage = percentage;
      finalIncrementAmount = (previousPay * percentage) / 100;
    }

    // CASE 3: Both are given
    else if (percentage && incrementAmount) {
      finalIncrementAmount = incrementAmount;
      finalPercentage = percentage;
    }

    revisedPay = previousPay + finalIncrementAmount;

    // Update employee record
    findEmployee.annualSalaryPay = revisedPay;

    findEmployee.SalaryIncrementHistory.push({
      incrementAmount: Number(finalIncrementAmount),
      previousPay: Number(previousPay),
      revisedPay: Number(revisedPay),
      percentage: Number(finalPercentage),
      reason,
      id: findEmployee.SalaryIncrementHistory.length + 1
    });

    await findEmployee.save();

    return res.send({ success: true, message: "Pay revision updated successfully." });

  } catch (err) {
    console.error("Error in /Pay-revision route:", err.message);
    return res.status(500).json({ message: "Internal server error. Please try again later." });
  }
});
//successfully
EmployeeRouter.post("/upload-employees", uploads.single("excelFile"), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ success: false, message: "No file uploaded" });
    const workbook = XLSX.read(req.file.buffer);
    const sheet = workbook.Sheets[workbook.SheetNames[0]];
    const data = XLSX.utils.sheet_to_json(sheet);

    function parseExcelDate(dateValue) {
      if (!dateValue) return null;

      // Excel Serial Date (e.g., 28625 = 1998-07-21)
      if (typeof dateValue === "number") {
        const excelEpoch = new Date(Date.UTC(1899, 11, 30)); // Excel epoch starts 1899-12-30
        return new Date(excelEpoch.getTime() + dateValue * 86400000); // 86400000 = ms in a day
      }
      // If it's already a Date object
      if (Object.prototype.toString.call(dateValue) === "[object Date]" && !isNaN(dateValue)) {
        return dateValue;
      }
      // If ISO format: YYYY-MM-DD
      if (typeof dateValue === "string" && /^\d{4}-\d{2}-\d{2}/.test(dateValue)) {
        return new Date(dateValue);
      }
      // If string in DD-MM-YYYY or DD/MM/YYYY
      if (typeof dateValue === "string" && /^(\d{2})[\/\-](\d{2})[\/\-](\d{4})$/.test(dateValue)) {
        const [_, day, month, year] = dateValue.match(/^(\d{2})[\/\-](\d{2})[\/\-](\d{4})$/);
        return new Date(`${year}-${month}-${day}`);
      }

      return null;
    }
    
    

    const results = [];

    for (const row of data) {
      console.log("🔍 Raw dateofjoining from Excel:", row.dateofjoining);
      console.log("🧠 Parsed salaryEffectiveFrom:", parseExcelDate(row.dateofjoining));
      try {

        if (!row.personalemail) continue;

        const newEmp = new EmployeeModel({
          newEmployeeId: row.employeeId || "",
          firstName: row.firstname || "",
          middleName: row.middlename || "",
          lastName: row.lastname || "",
          displayName: row.displayName || [row.firstname, row.middlename, row.lastname].filter(Boolean).join(" "),

          dob: parseExcelDate(row.dob),
          gender: row.gender || "",
          professionalEmail: row.professionalemail || "",
          personalEmail: row.personalemail || "",          
          mobile: row.mobile || "",
          alternativeMobile: row.alternativemobile || "",

          nationality: row.nationality || "",
          state: row.state || "",
          doorno: row.doorno || "",
          streetno: row.streetno || "",
          addline1: row.addline1 || "",
          addline2: row.addline2 || "",
          hometown: row.hometown || "",
          zip: row.zip || "",         
          district: row.district || "",
          
          idProofType: row.idprooftype || "",
          idNumber: row.idnumber || "",        
          dateOfJoining: parseExcelDate(row.dateofjoining),
          workType: row.worktype || "",
          employmentType: row.employmenttype || "",
          department: row.department || "",
          jobTitle: row.designation || "",
          jobLocation: row.joblocation || "",
          reportingManager: row.reportingmanager || "",
          probationaryPeriod: row.probationaryperiod || "",
          noticePeriod: row.noticeperiod || "",

          salaryType: row.salarytype?.toLowerCase() === "r" ? "rangeBased" : row.salarytype?.toLowerCase() === "c" ? "consolidatePay" : "",
          annualSalaryPay: Number(row.annualsalaryPay) || 0,
          UANnumber: row.uannumber || "",
          ESInumber: row.esinumber || "",
          EPFnumber: row.epfnumber || "",
          panNumber: row.pannumber || "",
          salaryEffectiveFrom: parseExcelDate(row.dateofjoining),

          bankName: row.bankname || "",
          bankbranch: row.bankbranch || "",
          ifscCode: row.ifsccode || "",
          accountNumber: row.accountnumber || "",
          accountholdername: row.accountholdername || "",
          reginDate: parseExcelDate(row.exitdate),
          
          isActive: row.isActive === "active" ? true : row.isActive === "exit" ? false : true ,
          
        });

        console.log("📦 Saving Employee Object:", newEmp.toObject());

        const saved = await newEmp.save();
        results.push({ name: saved.personalEmail, status: "Inserted" });

      } catch (empErr) {
        results.push({ name: row.personalemail || "Unknown", status: "Failed", error: empErr.message });
      }
    }

    res.json({
      success: true,
      message: "Employee upload completed",
      result: results
    });

  } catch (err) {
    console.error("Upload failed:", err);
    res.status(500).json({ success: false, message: "Server error" });
  }
});
//successfully
EmployeeRouter.get('/edit-employee', async (req, res) => {
  try {
    const empId = req.query.empId;

    if (!empId) {
      return res.status(400).json({ success: false, message: "Employee ID is missing" });
    }

    const employee = await EmployeeModel.findOne({ newEmployeeId: empId });

    if (!employee) {
      return res.status(404).json({ success: false, message: "Employee not found" });
    }

    return res.status(200).json({ success: true, employee });

  } catch (err) {
    console.error("Error in fetch Employee Information:", err);
    return res.status(500).json({
      success: false,
      message: "Trouble in fetch Employee Information! Please contact admin."
    });
  }
});
//successfully
EmployeeRouter.put("/update-Basic-information", async (req, res) => {
  try {
    const { empId, ...updateFields } = req.body;

    console.log("emploid",empId, updateFields )

    if (!empId) {
      return res.status(400).json({ success: false, message: "Employee ID is required" });
    }

    const updated = await EmployeeModel.findOneAndUpdate(
      {newEmployeeId : empId },
      { $set: updateFields },
      { new: true }
    );

    if (!updated) {
      return res.status(404).json({ success: false, message: "Employee not found" });
    }

    res.json({ success: true, message: "Employee basic info updated successfully", updated });
  } catch (err) {
    console.error("❌ Error updating employee info:", err);
    res.status(500).json({ success: false, message: "Server error" });
  }
});
//successfully
EmployeeRouter.put("/update-Employeement-information", async (req, res) => {
  try {
    const { empId, ...updateFields } = req.body;

    console.log("emploid", empId, updateFields)

    if (!empId) {
      return res.status(400).json({ success: false, message: "Employee ID is required" });
    }

    const updated = await EmployeeModel.findOneAndUpdate(
      { newEmployeeId: empId },
      { $set: updateFields },
      { new: true }
    );

    if (!updated) {
      return res.status(404).json({ success: false, message: "Employee not found" });
    }

    res.json({ success: true, message: "Employee employeement information updated successfully", updated });
  } catch (err) {
    console.error("❌ Error updating employeement information:", err);
    res.status(500).json({ success: false, message: "Server error" });
  }
});
//successfully
EmployeeRouter.put("/update-Compensation-information", async (req, res) => {
  try {
    const { empId, ...updateFields } = req.body;

    console.log("emploid", empId, updateFields)

    if (!empId) {
      return res.status(400).json({ success: false, message: "Employee ID is required" });
    }

    const updated = await EmployeeModel.findOneAndUpdate(
      { newEmployeeId: empId },
      { $set: updateFields },
      { new: true }
    );

    if (!updated) {
      return res.status(404).json({ success: false, message: "Employee not found" });
    }

    res.json({ success: true, message: "Employee compensation information updated successfully", updated });
  } catch (err) {
    console.error("❌ Error updating compensation information:", err);
    res.status(500).json({ success: false, message: "Server error" });
  }
});

EmployeeRouter.post('/upload-documents', upload.fields([
  { name: 'photo', maxCount: 1 },
  { name: 'aadhar', maxCount: 1 },
  { name: 'pancard', maxCount: 1 },
  { name: 'documents' }
]), async (req, res) => {
  try {
    const { empId } = req.body;
    const files = req.files;

    if (!empId) return res.status(400).json({ message: 'empId is required' });

    const employee = await EmployeeModel.findOne({ newEmployeeId: empId });
    if (!employee) return res.status(404).json({ message: 'Employee not found' });

    const updateFields = {};

    // 📷 Handle photo, aadhar, pancard (Add new only if compressed)
    if (files.photo) {
      const compressedPath = await compressImage(files.photo[0].path);
      if (compressedPath) {
        updateFields.profilePicPath = [...(employee.profilePicPath || []), compressedPath];
      }
    }

    if (files.aadhar) {
      const compressedPath = await compressImage(files.aadhar[0].path);
      if (compressedPath) {
        updateFields.idProofPicPath = [...(employee.idProofPicPath || []), compressedPath];
      }
    }

    if (files.pancard) {
      const compressedPath = await compressImage(files.pancard[0].path);
      if (compressedPath) {
        updateFields.panCardPicPath = [...(employee.panCardPicPath || []), compressedPath];
      }
    }

    // 📁 Handle documents (multiple)
    if (files.documents && Array.isArray(files.documents)) {
      const compressedPaths = [];

      for (const file of files.documents) {
        const compressedPath = await compressImage(file.path);
        if (compressedPath) {
          compressedPaths.push(compressedPath);
        }
      }

      updateFields.multipleDocumnets = [
        ...(employee.multipleDocumnets || []),
        ...compressedPaths
      ];
    }

    const updated = await EmployeeModel.findOneAndUpdate(
      { newEmployeeId: empId },
      { $set: updateFields },
      { new: true }
    );

    return res.json({
      message: 'Files uploaded and compressed successfully',
      employee: updated,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: 'Server error' });
  }
});


EmployeeRouter.get('/fnf-employee', isAuth, async (req, res) => {
  try {
    const employees = await EmployeeModel.find({
      isActive: true,
      exitProcessingFormate: {
        $elemMatch: {
          exitProcessing: true
        }
      }
    });

    if (employees && employees.length > 0){
      return res.json({
        success: true,
        message: `FNF Employees fetched successfully (Total: ${employees.length})`,
        skippedEmployees: employees
      });
    }
    else{
      return res.json({
        success: false,
        message: "No exit in processing employee",
        
      });
    }

  } catch (err) {
    console.error("Error in fetching FNF employees:", err);
    return res.status(500).json({
      success: false,
      message: "Server error in fetching FNF employee list"
    });
  }
});

EmployeeRouter.put('/uploadBankBook', upload.fields([{ name: 'bankBook', maxCount : 1}]), async (req,res) => {
  try{

    const { employeeId } = req.body;
    const bankBookFile = req.files?.bankBook?.[0]?.filename;
    if (!employeeId || !bankBookFile ){
      return res.send({ success: false, message: "Missing employee ID or bank book file." })
    }

    const employee = await EmployeeModel.findOne({ newEmployeeId: employeeId })
    if(!employee){
      return res.send({ success: false, message: "Employee not found." })
    }

    employee.bankBookpicPath.push(bankBookFile)
    await employee.save()
    return res.send({
      success: true,
      message: "Bank book uploaded successfully"
    });

  }
  catch(err){
    console.error("Error in approve-resignation:", err);
    return res.status(500).json({success: false,message: 'Server error'});
  }
})

EmployeeRouter.put('/update-resignation', upload.fields([
  { name: 'regAss', maxCount: 1 },
  { name: 'appAtt', maxCount: 1 },
  { name: 'noc', maxCount: 1 },
  { name: 'doc1', maxCount: 1 },
  { name: 'doc2', maxCount: 1 },
  { name: 'doc3', maxCount: 1 }
]), async (req, res) => {
  try {
    const { employeeId } = req.body;
    const employee = await EmployeeModel.findOne({ newEmployeeId: employeeId });

    if (!employee) {
      return res.status(404).json({ success: false, message: 'Employee not found' });
    }

    // Prevent update if already closed
    if (employee.exitProcessingFormate?.[0]?.exitClosed) {
      return res.status(400).json({ success: false, message: 'This exit is already closed' });
    }

    // Parse followUpDates if sent as JSON string
    let parsedFollowUpDates = [];
    try {
      parsedFollowUpDates = req.body.followUpDates
        ? JSON.parse(req.body.followUpDates)
        : [];
    } catch (err) {
      console.warn('Invalid followUpDates format:', err.message);
    }

    // Build the updated exit object
const parsedExitData = req.body.exitUpdateFormData
  ? JSON.parse(req.body.exitUpdateFormData)
  : {};

const updatedExit = {
  dateOfResignation: parsedExitData.resignationDate || "",
  noticePeriod: parsedExitData.noticePeriod || "",
  dateOfJoining: parsedExitData.joiningDate || "",
  probationStatus: parsedExitData.probation || "",
  endProbationDate: parsedExitData.endProbationDate || "",
  finalLastWorkingDay: parsedExitData.finalLastWorkingDay || "",
  overrideDate: parsedExitData.overrideDate || "",
  reasonForLeaving: parsedExitData.reasonForLeaving || "",
  followingDates : Array.isArray(parsedExitData.followUpDates) ? parsedExitData.followUpDates : [],
  exitProcessing: true,
  exitClosed: false,
  resignationAcceptanceDoc: req.files?.regAss?.[0]?.filename || '',
  approvedAttendanceDoc: req.files?.appAtt?.[0]?.filename || '',
  NOCDoc: req.files?.noc?.[0]?.filename || '',
  document1: req.files?.doc1?.[0]?.filename || '',
  document2: req.files?.doc2?.[0]?.filename || '',
  document3: req.files?.doc3?.[0]?.filename || '',
};

    console.log("✅ Updated Exit Record:", updatedExit);

    // Save exitProcessingFormate
    if (Array.isArray(employee.exitProcessingFormate) && employee.exitProcessingFormate.length > 0) {
      employee.exitProcessingFormate[0] = updatedExit;
    } else {
      employee.exitProcessingFormate = [updatedExit];
    }
    await employee.save();

    res.status(200).json({
      success: true,
      message: 'Exit details updated successfully and employee marked inactive',
    });

  } catch (err) {
    console.error("❌ Error in approve-resignation:", err);
    return res.status(500).json({
      success: false,
      message: 'Server error',
      
    });
  }
});

EmployeeRouter.put('/approve-resignation', isAuth, async (req, res) => {
  try {
    const { empID } = req.body;
    if (!empID) {
      return res.status(400).json({ success: false,message: 'Employee ID is required'});
    }
    const employee = await EmployeeModel.findOne({ newEmployeeId: empID });
    if (!employee) {
      return res.status(404).json({success: false,message: 'Employee not found' });
    }  
    employee.isFinalSettlement = true;  
   const saveFinalSettlement = await employee.save();
    if (saveFinalSettlement){
      return res.status(200).json({ success: true, message: 'Resignation approved successfully'});
    }else{
      return res.status(200).json({success: false,message: ''});
    }
  } catch (err) {
    console.error("Error in approve-resignation:", err);
    return res.status(500).json({success: false, message: 'Server error' });
  }
});


// EmployeeRouter.get('/exit-processing', isAuth  , async (req,res)=>{
//   try{
//     const fetchEmployee = await EmployeeModel.find({ isActive: true });

//     if (fetchEmployee.length > 0) {
//       return res.send({
//         success: true,
//         message: "Employee information fetched successfully",
//         employeeInformation: fetchEmployee
//       });
//     } else {
//       return res.send({
//         success: false,
//         message: "No active employees found. Please try again!"
//       });
//     }
//   }
//   catch (err) {
//     console.log("Error in fetch Employee Information:", err);
//     return res.status(500).json({
//       success: false,
//       message: "Trouble in fetch Employee Information! Please contact admin."
//     })
//   }
// })

// EmployeeRouter.get('/fetch-exit-processing', isAuth, async (req, res) => {
//   try {
//     const employees = await EmployeeModel.find({
//       exitProcessingFormate: {
//         $elemMatch: { exitProcessing: true }
//       }
//     });
//     if (employees && employees.length > 0) {
//       return res.status(200).json({ success: true, data: employees });
//     } else {
//       return res.status(200).json({ success: false, message: "No exit processing records found", data: [] });
//     }
//   } catch (err) {
//     console.error("Error fetching exit processing employees:", err);
//     res.status(500).json({ success: false, message: "Server error" });
//   }
// });



// EmployeeRouter.get('/active-employee', isAuth, async (req, res) => {
//   try {
//     // 1. Get latest salary info
//     const salaryInfo = await SalaryModel.findOne().sort({ year: -1, month: -1 });
//     if (!salaryInfo) {
//       return res.status(404).json({ success: false, message: "Salary info not found" });
//     }

//     const salaryMonth = parseInt(salaryInfo.month); // 0-based (0 = Jan)
//     const salaryYear = parseInt(salaryInfo.year);

//     // 2. Get all active employees
//     const fetchEmployee = await EmployeeModel.find({ isActive: true });

//     const filteredEmployees = fetchEmployee.filter(emp => {
//       const exitData = emp.exitProcessingFormate || [];

//       // ✅ Case 1: No exit data → Show employee
//       if (exitData.length === 0) return true;

//       // ✅ Case 2: Check exit data logic
//       return exitData.some(item => {
//         const resignationDate = new Date(item.dateOfResignation);
//         const resignationMonth = resignationDate.getMonth();
//         const resignationYear = resignationDate.getFullYear();

//         // 🔍 Is resignation after or equal to salary period?
//         const isResignationAfterOrEqual = (
//           resignationYear > salaryYear ||
//           (resignationYear === salaryYear && resignationMonth >= salaryMonth)
//         );

//         // ❌ Resignation is before salary month
//         if (!isResignationAfterOrEqual) {
//           const followUps = item.followingDates || [];

//           // ✅ Show if ANY followUp is not closed
//           const anyFollowUpOpen = followUps.some(fd => fd.isClosed === false);
//           return anyFollowUpOpen;
//         }

//         // ✅ If resignation is current or future, always show
//         return true;
//       });
//     });

//     return res.json({
//       success: true,
//       message: "Filtered employee list based on resignation & follow-up status",
//       employeeInformation: filteredEmployees
//     });

//   } catch (err) {
//     console.error("Error in fetch Employee Information:", err);
//     return res.status(500).json({
//       success: false,
//       message: "Internal Server Error"
//     });
//   }
// });


// EmployeeRouter.get('/fnf-employee', isAuth, async (req, res) => {
//   try {
//     // 1. Get latest salary info
//     const salaryInfo = await SalaryModel.findOne().sort({ year: -1, month: -1 });
//     if (!salaryInfo) {
//       return res.status(404).json({ success: false, message: "Salary info not found" });
//     }

//     const salaryMonth = parseInt(salaryInfo.month); // 0-based
//     const salaryYear = parseInt(salaryInfo.year);

//     // 2. Get all active employees
//     const fetchEmployee = await EmployeeModel.find({ isActive: true });

//     const skippedEmployees = fetchEmployee.filter(emp => {
//       const exitData = emp.exitProcessingFormate || [];

//       // ❌ Case 1: No exit data → should NOT be skipped
//       if (exitData.length === 0) return false;

//       // ❌ Case 2: Check if they meet skip conditions
//       const shouldBeShown = exitData.some(item => {
//         const resignationDate = new Date(item.dateOfResignation);
//         const resignationMonth = resignationDate.getMonth();
//         const resignationYear = resignationDate.getFullYear();

//         const isResignationAfterOrEqual = (
//           resignationYear > salaryYear ||
//           (resignationYear === salaryYear && resignationMonth >= salaryMonth)
//         );

//         // ❌ if resignation is before salary period
//         if (!isResignationAfterOrEqual) {
//           const followUps = item.followingDates || [];
//           const anyOpenFollowUp = followUps.some(fd => fd.isClosed === false);
//           return anyOpenFollowUp; // ✅ will be shown
//         }

//         // ✅ if resignation month is equal or after salary month
//         return true;
//       });

//       // 🔁 If they do NOT meet show conditions → return as SKIPPED
//       return !shouldBeShown;
//     });

//     return res.json({
//       success: true,
//       message: "Skipped employees (not shown in main list)",
//       skippedEmployees: skippedEmployees
//     });

//   } catch (err) {
//     console.error("Error in fetch Skipped Employees:", err);
//     return res.status(500).json({
//       success: false,
//       message: "Server error in fetching skipped employee list"
//     });
//   }
// });

// Exit And Final settlement employee


EmployeeRouter.get('/finalEmployee', isAuth, async (req, res) => {
  try {
    const empId = req.query.empId; // 👈 from URL param like ?empId=SAN-0001

    if (!empId) {
      return res.status(400).json({
        success: false,
        message: "Employee ID is required",
      });
    }

    const employee = await EmployeeModel.findOne({ newEmployeeId: empId });

    if (!employee) {
      return res.status(404).json({
        success: false,
        message: "Employee not found",
      });
    }

    return res.status(200).json({
      success: true,
      data: employee,
    });

  } catch (err) {
    console.error("Error in fetch Employee Information:", err);
    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
    });
  }
});

EmployeeRouter.get('/fetch-lwd-employees', isAuth, async (req, res) => {
  try {
    // Step 1: Fetch salary month and year
    const latestSalary = await SalaryModel.findOne().sort({ createdAt: -1 });

    if (!latestSalary) {
      return res.status(404).json({ success: false, message: "No salary month/year found" });
    }

    const salaryMonth = latestSalary.month;
    const salaryYear = latestSalary.year;

    const firstDay = new Date(salaryYear, salaryMonth - 1, 1);
    const lastDay = new Date(salaryYear, salaryMonth, 0); // last day of the month

    // Step 2: Fetch matching employees
    const employees = await EmployeeModel.find({
      isActive: true,
      exitProcessingFormate: {
        $elemMatch: {
          exitProcessing: true,
          $or: [
            {
              overrideDate: {
                $gte: firstDay,
                $lte: lastDay
              }
            },
            {
              overrideDate: { $in: [null, undefined, ""] },
              finalLastWorkingDay: {
                $gte: firstDay,
                $lte: lastDay
              }
            }
          ]
        }
      }
    });


    return res.status(200).json({ success: true, data: employees });

  } catch (err) {
    console.error("Error fetching LWD employees:", err);
    res.status(500).json({ success: false, message: "Server Error" });
  }
});



// successfully 
EmployeeRouter.get('/active-employee', isAuth, async (req, res) => {
  try {
    const fetchEmployeeData = await EmployeeModel.find({ isActive: true, isFinalSettlement: false });
    if (fetchEmployeeData) {
      return res.status(200).json({ success: true, employeeInformation: fetchEmployeeData, message: "Active employee data fetched successfully" });
    }
    else {
      return res.status(200).json({ success: false, message: "No active employee data found" });
    }
  } catch (err) {
    console.error("Error in fetch Employee Information:", err);
    return res.status(500).json({ success: false, message: "Internal Server Error while fetching active employees" });
  }
});
// successfully 
EmployeeRouter.delete('/cancel-resignation', isAuth, async (req, res) => {
  try {
    const { employeeID } = req.body;

    if (!employeeID) {
      return res.send({ success: false, message: "Employee ID is required. Please try again later." });
    }
    const isEmployee = await EmployeeModel.findOne({ newEmployeeId: employeeID });
    if (!isEmployee) {
      return res.send({ success: false, message: "Employee not found." });
    }
    const deleteResignation = await EmployeeModel.updateOne(
      { newEmployeeId: employeeID },
      {
        $unset: { exitProcessingFormate: "" }, 
        $set: { isExitinProcess: false }       
      }
    );
    if (deleteResignation){
      return res.send({ success: true, message: "Employee resignation cancelled successfully." });
    }
    else{
      return res.send({ success: false, message: "Employee resignation cancel failed please try again!" });
    }
  } catch (err) {
    console.error("Cancel resignation error:", err);
    return res.status(500).send({ success: false, message: "Something went wrong. Please try again later." });
  }
});
// successfully 
EmployeeRouter.get('/RegularEmployee', isAuth, async (req, res) => {
  try {
    const regularEmployee = await EmployeeModel.find({isActive: true,isFinalSettlement: false,isExitinProcess: false});
    if (regularEmployee && regularEmployee.length > 0) {
      return res.status(200).json({success: true, regularEmployee: regularEmployee, message: "Regular employees fetched successfully."});
    } else {
      return res.status(404).json({ success: false, message: "No regular employees found."});
    }
} catch (err) {
    console.error("Error fetching regular employees:", err);
    return res.status(500).json({success: false,message: "Internal server error. Please try again later."});
  }
});
// successfully 
EmployeeRouter.get('/exitinProcess', isAuth, async (req, res) => {
  try {
    const employees = await EmployeeModel.find({isActive: true, isExitinProcess: true,  isFinalSettlement: { $in: [true, false] }});
    if (employees && employees.length > 0) {
      return res.status(200).json({success: true, exitinProcess : employees, message: "Employees currently in exit process fetched successfully."});
    } else {
      return res.status(404).json({success: false, message: "No employees found in exit process."});
    }
  } catch (err) {
    console.error("Error fetching exit process employees:", err);
    return res.status(500).json({ success: false, message: "Internal server error. Please try again later."});
  }
});
// successfully
EmployeeRouter.post("/applyResignation", isAuth, async (req, res) => {
  try {
    const { exitData } = req.body;

    if (exitData) {

      const {
        employeeID,
        dateOfResignation,
        noticePeriod,
        dateOfJoining,
        probationStatus,
        finalLastWorkingDay,
        endProbationDate,
        overrideDate,
        reasonForLeaving,
        followingDates,
      } = exitData;

      const employee = await EmployeeModel.findOne({ newEmployeeId: employeeID });
      if (!employee) {
        return res.status(404).json({ success: false, message: "No matching employee found. Please verify the employee ID and try again.", });
      }

      const exitFormatObj = {
        dateOfResignation,
        noticePeriod,
        dateOfJoining,
        probationStatus,
        finalLastWorkingDay,
        endProbationDate,
        overrideDate,
        reasonForLeaving,
        followingDates,
        exitStatus: false,
        exitProcessing: true,
        submittedAt: new Date(), // optional timestamp
      };
      // 👇 Push into array instead of updating fields directly
      employee.exitProcessingFormate.push(exitFormatObj);

      employee.isExitinProcess = true

      const resignationSubmit = await employee.save();
      if (resignationSubmit) {
        return res.status(200).json({
          success: true, message: `Resignation for employee ${employee.newEmployeeId} has been submitted successfully.`
        });
      }
      else {
        return res.status(200).json({ success: false, message: "Resignation submission failed. Please try again." });
      }

    } else {
      return res.send({ success: false, message: "No resignation data provided." })
    }
  } catch (err) {
    console.error("Error processing exit:", err);
    return res.status(500).json({ success: false, message: "Server error" });
  }
});

EmployeeRouter.post('/apply-rejoin', isAuth, async (req, res) => {

  try {
    const { employeeId, rejoiningDate, rejoiningApprovalDate, rejoiningReason, rejoiningApprovalManager, month , year } = req.body;
    console.log(employeeId, rejoiningDate, rejoiningApprovalDate, rejoiningReason, rejoiningApprovalManager, month, year)
    if (!employeeId || !rejoiningDate || !rejoiningApprovalDate || !rejoiningReason || !rejoiningApprovalManager || !month || !year) {
      return res.status(400).json({ success: false, message: "All fields are required" });
    }
    const SalaryProcessing = await salaryProcessingModel.find({ month: month, year: year });
    if (SalaryProcessing.length === 0) {
      return res.status(400).json({ success: false, message: "Salary processing not found for the given month and year" });
    }
    if (!SalaryProcessing || !Array.isArray(SalaryProcessing)) {
      return res.status(400).json({
        success: false,
        message: "Salary processing or calculation data not found for the given employee",
      });
    }
    const salaryProcess = SalaryProcessing[0];
    const employeeSalary = salaryProcess.Calculation.find(emp => emp.employeeId === employeeId);  
    if (!employeeSalary) {
      return res.status(404).json({ success: false, message: "Employee salary processing not found for the given employee" });
    }

    let isSettlement ;
    if (salaryProcess.isSettlement === false) {
      isSettlement = true;
    }
    savedSalary = await salaryProcessingModel.updateOne(
      { month: month, year: year, "Calculation.employeeId": employeeId },
      { $set: { "Calculation.$.isSettlement": isSettlement } }
    );

    if (!savedSalary) {
      return res.status(500).json({ success: false, message: "Failed to update salary processing" });
    }

    const employee = await EmployeeModel.findOne({ newEmployeeId: employeeId });
    if (!employee) {
      return res.status(404).json({ success: false, message: "Employee not found" });
    }
    if (employee.isActive && !employee.isExitinProcess && !employee.isFinalSettlement) {
       let isExitinProcess = false
       let isFinalSettlement = false;
      await EmployeeModel.updateOne(
        { newEmployeeId: employeeId },
        { $set: {  isExitinProcess, isFinalSettlement } }
      )
    }
    else {
      // Create re-joining history  
      const reJoiningHistory = {
        reJoiningDate: rejoiningDate,
        reJoiningStatus: true,
        reJoiningManager: rejoiningApprovalManager,
        rejoiningApprovalDate: rejoiningApprovalDate,
        rejoiningReason: rejoiningReason,
        reJoiningClosed: true
      };
      employee.reJoiningHistory.push(reJoiningHistory);
      employee.isActive = true; // Set employee as active
      employee.isExitinProcess = false; // Reset exit process status
      employee.isFinalSettlement = false; // Reset final settlement status
      employee.isRejoining = true; // Set re-joining status
      await employee.save();
      return res.status(200).json({
        success: true,
        message: "Employee re-joined successfully",
        employeeId: employee.newEmployeeId,
        reJoiningHistory
      }); 
    }

  }
  catch (err) {
    console.error("Error in apply-rejoin:", err);
    return res.status(500).json({ success: false, message: "Server error" });
  }
})

// EmployeeRouter.post('/relieved', isAuth, async (req, res) => {
//   try {
//     const { employeeId } = req.body;
//     console.log("employeeId", employeeId);

//     if (!employeeId) {
//       return res.status(400).json({ success: false, message: "employeeId is required" });
//     }

//     // Fetch salary processing data (could be multiple months)
//     const salaryProcessing = await salaryProcessingModel.find({});

//     if (!salaryProcessing || salaryProcessing.length === 0) {
//       return res.status(404).json({ success: false, message: "No salary processing data found" });
//     }

//     // Get the latest salary processing entry (after reversing)
//     const latestSalary = [...salaryProcessing].reverse()[0];

//     // Flatten the Calculation array (if it exists)
//     const allSalaries = latestSalary?.Calculation?.flat() || [];

//     // Check if employee exists in any salary calculation
//     const matchingSalary = allSalaries.find(emp => emp.employeeId === employeeId);

//     if (!matchingSalary) {
//       return res.status(404).json({success: false,message: "Employee not found in salary processing"});
//     }
//     // Update isSettlement = true if needed (example usage shown)
//     matchingSalary.isSettlement = true;

//     // You may need to re-save the salaryProcessingModel if you're editing nested data
//     // Here's how: find the exact month/year document containing this employee and update it
//     const updatedSalary = await salaryProcessingModel.findOneAndUpdate(
//       { "Calculation.employeeId": employeeId },
//       { $set: { "Calculation.$.isSettlement": true } },
//       { new: true }
//     );

//     // Update EmployeeModel (e.g. set isActive = false when relieved)
//     const updatedEmployee = await EmployeeModel.findOneAndUpdate(
//       { newEmployeeId: employeeId },
//       { $set: { isActive: false } },
//       { new: true }
//     );

//     return res.status(200).json({ success: true, message: "Employee relieved successfully", data: { updatedSalary, updatedEmployee } });

//   } catch (err) {
//     console.error("Error in /relieved:", err);
//     return res.status(500).json({ success: false, message: "Server error" });
//   }
// });

EmployeeRouter.post('/relieved', isAuth, async (req, res) => {
  try {
    const { employeeId } = req.body;
    console.log("employeeId", employeeId);

    if (!employeeId) {
      return res.status(400).json({ success: false, message: "employeeId is required" });
    }

    // Fetch all salary processing documents
    const salaryProcessing = await salaryProcessingModel.find({});
    if (!salaryProcessing || salaryProcessing.length === 0) {
      return res.status(404).json({ success: false, message: "No salary processing data found" });
    }

    let updatedSalaryDoc = null;
    let found = false;

    // Reverse loop to get latest first
    for (const doc of [...salaryProcessing].reverse()) {
      // Check if Calculation is an array of arrays
      if (Array.isArray(doc.Calculation)) {
        for (let i = 0; i < doc.Calculation.length; i++) {
          const subArray = doc.Calculation[i];
          if (Array.isArray(subArray)) {
            for (let j = 0; j < subArray.length; j++) {
              if (subArray[j].employeeId === employeeId) {
                subArray[j].isSettlement = true;
                found = true;
                break;
              }
            }
          } else {
            if (subArray.employeeId === employeeId) {
              doc.Calculation[i].isSettlement = true;
              found = true;
              break;
            }
          }
          if (found) break;
        }
      }

      if (found) {
        updatedSalaryDoc = await doc.save(); // Save the modified doc
        break;
      }
    }

    if (!found) {
      return res.status(404).json({ success: false, message: "Employee not found in salary processing" });
    }

    // Update Employee table to mark employee inactive
    const updatedEmployee = await EmployeeModel.findOneAndUpdate(
      { newEmployeeId: employeeId },
      { $set: { isActive: false } },
      { new: true }
    );

    return res.status(200).json({
      success: true,
      message: "Employee relieved and settlement updated successfully",
      data: {
        updatedSalary: updatedSalaryDoc,
        updatedEmployee
      }
    });

  } catch (err) {
    console.error("Error in /relieved:", err);
    return res.status(500).json({ success: false, message: "Server error" });
  }
});


EmployeeRouter.post('/rejoin', isAuth, async (req, res) => {
  try {
    const { payload } = req.body;

    console.log("payload", payload.employeeId, payload.rejoiningDate, payload.rejoiningReason, payload.rejoiningApprovalManager, payload.rejoiningApprovalDate);

    // Check for missing fields
    if (
      !payload.employeeId ||
      !payload.rejoiningDate ||
      !payload.rejoiningReason ||
      !payload.rejoiningApprovalManager ||
      !payload.rejoiningApprovalDate
    ) {
      return res.status(400).json({ success: false, message: "All fields are required. Please try again later." });
    }

    const employee = await EmployeeModel.findOne({ newEmployeeId: payload.employeeId });

    if (!employee) {
      return res.status(404).json({ success: false, message: "Employee ID not found." });
    }

    // Optional: Check if already rejoined
    if (employee.isActive && employee.isRejoining) {
      return res.status(400).json({ success: false, message: "Employee has already rejoined." });
    }

    if (!employee.isActive  && (!!employee.isExitinProcess)  && !!employee.isFinalSettlement ) {
      employee.isActive = true;
      employee.isExitinProcess = false;
      employee.isFinalSettlement = false;
      employee.isRejoining = true;

      employee.reJoiningHistory = employee.reJoiningHistory || [];
      employee.reJoiningHistory.push({
        reJoiningDate: payload.rejoiningDate,
        reJoiningReason: payload.rejoiningReason,
        reJoiningManager: payload.rejoiningApprovalManager,
        reJoiningApprovalDate: payload.rejoiningApprovalDate,
        reJoiningStatus: true,
      });

      await employee.save();

      return res.status(200).json({ success: true, message: "Employee rejoined successfully." });
    } else {
      return res.status(400).json({ success: false, message: "Employee is not eligible for rejoining." });
    }
  } catch (err) {
    console.error("Error in /rejoin:", err);
    return res.status(500).json({ success: false, message: "Server error occurred." });
  }
});





module.exports = EmployeeRouter
  














