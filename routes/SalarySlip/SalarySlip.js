const fs = require('fs');
const path = require('path');
const Express = require('express');
const SalaryProcessingModel = require('../../models/SalaryCalculation/ProcessingSalaery');
const EmployeeModel = require('../../models/Employees');
const {
    generatePaySlipHTML,
    generatePDF,
    sendEmailWithAttachment,
    generatePDFBuffer
} = require('./utils/PdfMailer');

const SalarySlipRouter = Express.Router();

// ✅ Send Mail Endpoint
SalarySlipRouter.post('/send-mail', async (req, res) => {
    try {
        const { payload } = req.body;
        console.log("respned daata", payload);

        if (!payload || !payload.month || !payload.year || !Array.isArray(payload.ids) || payload.ids.length === 0) {
            return res.send({ success: false, message: "Invalid data. Please try again later." });
        }

        const findData = await SalaryProcessingModel.findOne({
            month: payload.month,
            year: payload.year
        });

        if (!findData) {
            return res.send({ success: false, message: "No salary data found for given month/year" });
        }

        const calculationList = findData.Calculation.filter(emp => payload.ids.includes(emp.employeeId));

        for (const employee of calculationList) {
            if (employee.personalEmail) {
                const html = generatePaySlipHTML(employee, payload.month, payload.year);

                // 🔐 Use path to generate safe file path
                const pdfPath = path.join(__dirname, `${employee.payslipHolderName}-${payload.month}-${payload.year}-Payslip.pdf`);
                await generatePDF(html, pdfPath); // This must generate the PDF file

                await sendEmailWithAttachment(
                    employee.personalEmail,
                    pdfPath,
                    employee.employeeId,
                    payload.month,
                    payload.year,
                    employee.payslipHolderName
                );

                // 🧹 Delete file after sending
                if (fs.existsSync(pdfPath)) {
                    fs.unlinkSync(pdfPath);
                }
            } else {
                console.warn(`Missing email for employee: ${employee.employeeId}`);
            }
        }

        return res.send({ success: true, message: "Payslips sent successfully!" });

    } catch (err) {
        console.error('Error in sendEmailPayRoll:', err);
        return res.status(500).json({
            success: false,
            message: 'Failed to send payroll emails. Please contact admin.',
        });
    }
});

// ✅ Download Payslip Endpoint
SalarySlipRouter.post('/download-payslip', async (req, res) => {
    try {
      const { payload } = req.body;
  
      if (!payload || !payload.month || !payload.year || !Array.isArray(payload.ids) || payload.ids.length === 0) {
        return res.status(400).send({ success: false, message: "Invalid data." });
      }
  
      const findData = await SalaryProcessingModel.findOne({
        month: payload.month,
        year: payload.year
      });
  
      if (!findData) {
        return res.status(404).send({ success: false, message: "No salary data found." });
      }

    
  
      const employeeId = payload.ids[0];
      const employeeData = findData.Calculation.find(emp => emp.employeeId === employeeId);

      console.log("employee daata",employeeData)
  
      if (!employeeData) {
        return res.status(404).send({ success: false, message: "Employee not found in calculation." });
      }

      // ✅ Now find the full employee info using newEmployeeId
      const employeeInformation = await EmployeeModel.findOne({ newEmployeeId: employeeId });

      if (!employeeInformation) {
        return res.status(404).send({ success: false, message: "Employee info not found." });
      }
  
      const html = generatePaySlipHTML(employeeData, payload.month, payload.year, employeeInformation);
      const pdfBuffer = await generatePDFBuffer(html);
      
  
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="${employeeId}-${payload.month}-${payload.year}-Payslip.pdf"`);
      res.setHeader('Content-Length', pdfBuffer.length);
  
      return res.end(pdfBuffer); 
    } catch (error) {
      console.error("PDF generation failed:", error);
      return res.status(500).send({ success: false, message: "PDF generation failed." });
    }
  });

module.exports = SalarySlipRouter;
