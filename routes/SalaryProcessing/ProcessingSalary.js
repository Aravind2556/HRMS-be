const Express = require('express')
const EmployeeModel = require('../../models/Employees')
const salaryProcessingModel = require('../../models/SalaryCalculation/ProcessingSalaery');
const isAuth = require('../../middleware/isAuth');
const salaryProcessingRouter = Express.Router()

const monthNames = {
    1: "January", 2: "February", 3: "March", 4: "April",
    5: "May", 6: "June", 7: "July", 8: "August",
    9: "September", 10: "October", 11: "November", 12: "December"
};

salaryProcessingRouter.post('/add-incentive', async (req, res) => {
    try {
        const { incentives } = req.body;
        // Step 1: Find latest salary document
        let latestSalary = await salaryProcessingModel.findOne().sort({ createdAt: -1 });
        if (!latestSalary) return res.send({ success: false, message: 'No salary data found.' });

        // Step 2: If current is closed, find/create next month
        if (latestSalary.isClosed) {
            const nextMonth = latestSalary.month === 12 ? 1 : latestSalary.month + 1;
            const nextYear = latestSalary.month === 12 ? latestSalary.year + 1 : latestSalary.year;

            let nextSalaryDoc = await salaryProcessingModel.findOne({ month: nextMonth, year: nextYear });

            if (!nextSalaryDoc) {
                nextSalaryDoc = new salaryProcessingModel({
                    month: nextMonth,
                    year: nextYear,
                    Calculation: [], // optional
                });
            }

            latestSalary = nextSalaryDoc;
        }

        // Step 3: Update incentives
        for (const item of incentives) {
            const empIndex = latestSalary.Calculation.findIndex(e => e.employeeId === item.employeeId);
            if (empIndex !== -1) {
                const emp = latestSalary.Calculation[empIndex];
                emp.incentive = [...(item.incentive || [])];
                const totalDeductionAmount = emp.incentive.reduce((sum, inc) => sum + (inc.amount || 0), 0);
                emp.totalIncentive = totalDeductionAmount;
                emp.netPayAfterDeduction = ((emp.payableSalary || 0) + totalDeductionAmount);
            }
        }

        // ✅ Step 4: Update grossA for all employees
        for (const emp of latestSalary.Calculation) {
            emp.grossA = emp.netPayAfterDeduction || emp.payableSalary || 0;
            emp.TotalAmountInc = emp.netPay1 + emp.totalIncentive 
            emp.TotalAmountDed = emp.TotalAmountInc - emp.totalDeduction
            emp.netPay = Math.round(emp.grossA - emp.grossB -  emp.grossC)
        }

        await latestSalary.save();

        return res.send({
            success: true,
            message: latestSalary.isClosed
                ? 'Salary was closed. Incentives added to next month.'
                : 'Incentives added and final salary updated successfully!',
            updatedData: latestSalary,
        });
    } catch (err) {
        console.error("Error in adding incentive:", err);
        return res.send({ success: false, message: "Something went wrong" });
    }
});

salaryProcessingRouter.post('/add-deduction', async (req, res) => {
    try {
        const { deductions } = req.body;
        // Step 1: Find latest salary document
        let latestSalary = await salaryProcessingModel.findOne().sort({ createdAt: -1 });
        if (!latestSalary) return res.send({ success: false, message: 'No salary data found.' });

        // Step 2: If current is closed, find/create next month
        if (latestSalary.isClosed) {
            const nextMonth = latestSalary.month === 12 ? 1 : latestSalary.month + 1;
            const nextYear = latestSalary.month === 12 ? latestSalary.year + 1 : latestSalary.year;

            let nextSalaryDoc = await salaryProcessingModel.findOne({ month: nextMonth, year: nextYear });

            if (!nextSalaryDoc) {
                nextSalaryDoc = new salaryProcessingModel({
                    month: nextMonth,
                    year: nextYear,
                    Calculation: [], // optional
                });
            }

            latestSalary = nextSalaryDoc;
        }

        // Step 3: Update incentives
        for (const item of deductions) {
            const empIndex = latestSalary.Calculation.findIndex(e => e.employeeId === item.employeeId);
            if (empIndex !== -1) {
                const emp = latestSalary.Calculation[empIndex];
                emp.deduction = [...(item.deduction || [])];
                const totalDeductionAmount = emp.deduction.reduce((sum, inc) => sum + (inc.amount || 0), 0);
                emp.totalDeduction = totalDeductionAmount;
               
            }
        }

        // ✅ Step 4: Update grossA for all employees
        for (const emp of latestSalary.Calculation) {
            emp.grossC = emp.totalDeduction + emp.pt + emp.tds
            emp.TotalAmountDed = emp.TotalAmountInc - emp.totalDeduction
            emp.netPay = Math.round(emp.grossA - emp.grossB - emp.grossC)
            
        }

        await latestSalary.save();

        return res.send({
            success: true,
            message: latestSalary.isClosed
                ? 'Salary was closed. Incentives added to next month.'
                : 'Deduction added and final salary updated successfully!',
            updatedData: latestSalary,
        });
    } catch (err) {
        console.error("Error in adding incentive:", err);
        return res.send({ success: false, message: "Something went wrong" });
    }
});

salaryProcessingRouter.post('/add-override', async (req, res) => {
    try {
        const { overrides } = req.body;

        if (!overrides || !Array.isArray(overrides)) {
            return res.status(400).send({ success: false, message: "Overrides array is required" });
        }

        const disallowedEmployees = [];

        let employeeIdsToProcess = overrides.length > 0
            ? overrides.map(o => o.employeeId)
            : [];

        // If no specific override, apply to all from latest salary doc
        if (employeeIdsToProcess.length === 0) {
            const latestSalaryDoc = await salaryProcessingModel.findOne().sort({ id: -1 });
            if (!latestSalaryDoc) {
                return res.status(404).send({ success: false, message: "No salary processing data found" });
            }
            employeeIdsToProcess = latestSalaryDoc.Calculation.map(c => c.employeeId);
        }

        for (const employeeId of employeeIdsToProcess) {
            const salaryDocs = await salaryProcessingModel.find({ "Calculation.employeeId": employeeId });

            for (const salaryDoc of salaryDocs) {
                const calc = salaryDoc.Calculation.find(c => c.employeeId === employeeId);
                if (!calc) continue;

                const salaryType = calc.salaryType;
                const overrideData = overrides.find(o => o.employeeId === employeeId);
                const override = overrideData ? overrideData.override : [];

                if (salaryType === "rangeBased") {
                    if (override && override.length > 0) {
                        const allowedReasons = ["esi", "epf", "pt"];
                        const filteredOverride = override.filter(o =>
                            allowedReasons.includes(o.reason.toLowerCase())
                        );

                        if (filteredOverride.length === 0) {
                            disallowedEmployees.push(employeeId);
                            continue;
                        }

                        const overrideMap = {};
                        filteredOverride.forEach(o => {
                            overrideMap[o.reason.toLowerCase()] = o.amount;
                        });

                        // Apply override values properly
                        const originalESI = calc.esi || 0;
                        const originalEPF = calc.epf || 0;

                        calc.esi = overrideMap["esi"] !== undefined ? overrideMap["esi"] : originalESI;
                        calc.epf = overrideMap["epf"] !== undefined ? overrideMap["epf"] : originalEPF;
                        calc.pt = overrideMap["pt"] !== undefined ? overrideMap["pt"] : (calc.pt || 0);

                        calc.override = filteredOverride;
                        calc.totalOverride =
                            (overrideMap["esi"] || 0) +
                            (overrideMap["epf"] || 0);

                        // Recalculate
                        const esiValue = calc.esi || 0;
                        const epfValue = calc.epf || 0;
                        calc.grossB = esiValue + epfValue;

                        calc.grossC = (calc.pt || 0) + (calc.totalDeduction || 0) + (calc.tds || 0);
                        calc.netPay = Math.round(calc.grossA || 0) - calc.grossB - calc.grossC;

                        calc.netPay1 = (calc.grossAA || 0) - (calc.grossB || 0) - (calc.grossC || 0)
                        calc.TotalAmountInc = (calc.netPay1 || 0) + (calc.totalIncentive || 0)
                        calc.TotalAmountDed = (calc.TotalAmountInc || 0) - (calc.totalDeduction || 0)
                    } else {
                        // No override: clear existing override
                        calc.override = [];
                        calc.totalOverride = 0;
                        // Still recalculate based on original values
                        const esiValue = calc.esi || 0;
                        const epfValue = calc.epf || 0;
                        calc.grossB = esiValue + epfValue;
                        calc.grossC = (calc.pt || 0) + (calc.totalDeduction || 0) + (calc.tds || 0);
                        calc.netPay = Math.round((calc.grossA || 0) - (calc.grossB || 0) - (calc.grossC || 0));

                        calc.netPay1 = (calc.grossAA || 0) - (calc.grossB || 0) - (calc.grossC || 0)
                        calc.TotalAmountInc = (calc.netPay1 || 0) + (calc.totalIncentive || 0)
                        calc.TotalAmountDed = (calc.TotalAmountInc || 0) - (calc.totalDeduction || 0)
                    }

                } else if (salaryType === "consolidatePay") {
                    if (override && override.length > 0) {
                        const filteredOverride = override.filter(o => o.reason.toLowerCase() === "tds");

                        if (filteredOverride.length === 0) {
                            disallowedEmployees.push(employeeId);
                            continue;
                        }

                        const tdsOverride = filteredOverride.find(o => o.reason.toLowerCase() === "tds");
                        if (tdsOverride) {
                            calc.tds = tdsOverride.amount;
                        }

                        calc.override = filteredOverride;
                        calc.totalOverride = filteredOverride.reduce((sum, o) => sum + o.amount, 0);
                    } else {
                        calc.override = [];
                        calc.totalOverride = 0;
                    }

                    calc.grossC = (calc.pt || 0) + (calc.totalDeduction || 0) + (calc.tds || 0);
                    calc.netPay = Math.round((calc.grossA || 0) - (calc.grossB || 0) - (calc.grossC || 0));

                    console.log("net pay",calc.netPay)
                } else {
                    disallowedEmployees.push(employeeId);
                    continue;
                }

                // Mark subdocument modified
                const index = salaryDoc.Calculation.findIndex(c => c.employeeId === employeeId);
                salaryDoc.markModified(`Calculation.${index}`);
                await salaryDoc.save();
            }
        }

        if (disallowedEmployees.length > 0) {
            return res.status(400).send({
                success: false,
                message: `Override not allowed or invalid reasons for employees: ${[...new Set(disallowedEmployees)].join(", ")}`
            });
        }

        return res.send({ success: true, message: "Overrides updated and netPay calculated successfully" });

    } catch (error) {
        console.error("Error in adding override:", error);
        return res.status(500).send({ success: false, message: "Something went wrong" });
    }
});

salaryProcessingRouter.post('/add-newJoiners', async (req, res) => {
    try {
        const { newJoiners } = req.body;

        if (!newJoiners || !Array.isArray(newJoiners)) {
            return res.status(400).send({ success: false, message: "newJoiners array is required" });
        }

        // Update latest salary processing document (most recent)
        const latestDoc = await salaryProcessingModel.findOne().sort({ id: -1 });

        if (!latestDoc) {
            return res.status(404).send({ success: false, message: "No salary processing document found" });
        }

        // Replace old newJoiner array with the new one
        latestDoc.newJoiner = newJoiners;

        await latestDoc.save();

        return res.send({ success: true, message: "New joiners added successfully", data: latestDoc.newJoiner });
    } catch (error) {
        console.error("Error in adding new joiners:", error);
        return res.status(500).send({ success: false, message: "Something went wrong" });
    }
});

salaryProcessingRouter.post('/add-ExitEmployees', async (req, res) => {
    try {
        const { exitEmployees } = req.body;

        if (!exitEmployees || !Array.isArray(exitEmployees)) {
            return res.status(400).send({ success: false, message: "Exit Employees array is required" });
        }

        // Update latest salary processing document (most recent)
        const latestDoc = await salaryProcessingModel.findOne().sort({ id: -1 });

        if (!latestDoc) {
            return res.status(404).send({ success: false, message: "No salary processing document found" });
        }

        // Replace old newJoiner array with the new one
        latestDoc.exitEmployee = exitEmployees;

        await latestDoc.save();

        return res.send({ success: true, message: "Exit Employee added successfully", data: latestDoc.exitEmployee });
    } catch (error) {
        console.error("Error in adding new joiners:", error);
        return res.status(500).send({ success: false, message: "Something went wrong" });
    }
});

salaryProcessingRouter.post('/complete-calculation', async (req, res) => {
    try {
        // Update latest (or you can pass month/year to target specific)
        const updatedDoc = await salaryProcessingModel.findOneAndUpdate(
            {}, // add filter if needed, like { month: req.body.month, year: req.body.year }
            { $set: { lopConfirmation: true } },
            { new: true, sort: { _id: -1 } } // get latest one
        );

        if (!updatedDoc) {
            return res.status(404).send({ success: false, message: "No salary processing document found" });
        }

        return res.status(200).send({
            success: true,
            message: "Lop confirmation updated successfully",
            data: updatedDoc
        });

    } catch (err) {
        console.error("Error in updated to lop confirmation:", err);
        return res.status(500).send({ success: false, message: "Something went wrong" });
    }
});

salaryProcessingRouter.post('/complete-Incentive', async (req, res) => {
    try {
        // Update latest (or you can pass month/year to target specific)
        const updatedDoc = await salaryProcessingModel.findOneAndUpdate(
            {}, // add filter if needed, like { month: req.body.month, year: req.body.year }
            { $set: { incentiveConfirmation: true } },
            { new: true, sort: { _id: -1 } } // get latest one
        );

        if (!updatedDoc) {
            return res.status(404).send({ success: false, message: "No salary processing document found" });
        }

        return res.status(200).send({
            success: true,
            message: "Incentive confirmation updated successfully",
            data: updatedDoc
        });

    } catch (err) {
        console.error("Error in updated to Incentive confirmation:", err);
        return res.status(500).send({ success: false, message: "Something went wrong" });
    }
});

salaryProcessingRouter.post('/complete-deduction', async (req, res) => {
    try {
        // Update latest (or you can pass month/year to target specific)
        const updatedDoc = await salaryProcessingModel.findOneAndUpdate(
            {}, // add filter if needed, like { month: req.body.month, year: req.body.year }
            { $set: { deductionConfirmation: true } },
            { new: true, sort: { _id: -1 } } // get latest one
        );

        if (!updatedDoc) {
            return res.status(404).send({ success: false, message: "No salary processing document found" });
        }

        return res.status(200).send({
            success: true,
            message: "Deduction confirmation updated successfully",
            data: updatedDoc
        });

    } catch (err) {
        console.error("Error in updated to Deduction confirmation:", err);
        return res.status(500).send({ success: false, message: "Something went wrong" });
    }
});

salaryProcessingRouter.post('/complete-override', async (req, res) => {
    try {
        // Update latest (or you can pass month/year to target specific)
        const updatedDoc = await salaryProcessingModel.findOneAndUpdate(
            {}, // add filter if needed, like { month: req.body.month, year: req.body.year }
            { $set: { overrideConfirmation: true } },
            { new: true, sort: { _id: -1 } } // get latest one
        );

        if (!updatedDoc) {
            return res.status(404).send({ success: false, message: "No salary processing document found" });
        }

        return res.status(200).send({
            success: true,
            message: "Deduction confirmation updated successfully",
            data: updatedDoc
        });

    } catch (err) {
        console.error("Error in updated to Deduction confirmation:", err);
        return res.status(500).send({ success: false, message: "Something went wrong" });
    }
});

salaryProcessingRouter.post('/complete-newJoiners', async (req, res) => {
    try {
        // Update latest (or you can pass month/year to target specific)
        const updatedDoc = await salaryProcessingModel.findOneAndUpdate(
            {}, // add filter if needed, like { month: req.body.month, year: req.body.year }
            { $set: { newJoinerConfirmation: true } },
            { new: true, sort: { _id: -1 } } // get latest one
        );

        if (!updatedDoc) {
            return res.status(404).send({ success: false, message: "No salary processing document found" });
        }

        return res.status(200).send({
            success: true,
            message: "newJoiners confirmation updated successfully",
            data: updatedDoc
        });

    } catch (err) {
        console.error("Error in updated to Deduction confirmation:", err);
        return res.status(500).send({ success: false, message: "Something went wrong" });
    }
});

salaryProcessingRouter.post('/complete-ExitEmployee', async (req, res) => {
    try {
        // Update latest (or you can pass month/year to target specific)
        const updatedDoc = await salaryProcessingModel.findOneAndUpdate(
            {}, // add filter if needed, like { month: req.body.month, year: req.body.year }
            { $set: { exitConfirmation: true } },
            { new: true, sort: { _id: -1 } } // get latest one
        );

        if (!updatedDoc) {
            return res.status(404).send({ success: false, message: "No salary processing document found" });
        }

        return res.status(200).send({
            success: true,
            message: "Exit Employee confirmation updated successfully",
            data: updatedDoc
        });

    } catch (err) {
        console.error("Error in updated to exit employee confirmation:", err);
        return res.status(500).send({ success: false, message: "Something went wrong" });
    }
});

salaryProcessingRouter.post('/complete-Closed', async (req, res) => {
    try {
        // Update latest (or you can pass month/year to target specific)
        const updatedDoc = await salaryProcessingModel.findOneAndUpdate(
            {}, // add filter if needed, like { month: req.body.month, year: req.body.year }
            { $set: { isClosed: true } },
            { new: true, sort: { _id: -1 } } // get latest one
        );

        if (!updatedDoc) {
            return res.status(404).send({ success: false, message: "No salary processing document found" });
        }

        return res.status(200).send({
            success: true,
            message: "Salary for this month is closed.",
            data: updatedDoc
        });

    } catch (err) {
        console.error("Error in updated to exit employee confirmation:", err);
        return res.status(500).send({ success: false, message: "Something went wrong" });
    }
});
  
salaryProcessingRouter.get('/fetch-salary', async (req, res) => {
    try {
        // Try to get the latest salary that is *not closed*
        let findSalary = await salaryProcessingModel
            .findOne({ isClosed: false })
            .sort({ createdAt: -1 });

        // If no open salary found, prepare new salary for current month
        if (!findSalary) {
            const currentDate = new Date();
            const currentMonth = currentDate.getMonth(); // 0-11
            const currentYear = currentDate.getFullYear();

            const existingMonth = await salaryProcessingModel.findOne({
                month: currentMonth,
                year: currentYear
            });

            // If already exists for current month (closed), send message
            if (existingMonth && existingMonth.isClosed) {
                return res.status(403).send({ success: false, message: "Salary for this month is closed." });
            }

            // If not exists, create new salary record
            if (!existingMonth) {
                const newSalary = new salaryProcessingModel({
                    month: currentMonth,
                    year: currentYear,
                    date: currentDate,
                    Calculation: [],
                    isClosed: false
                });

                await newSalary.save();
                findSalary = newSalary;
            } else {
                // If found and not closed, return it
                findSalary = existingMonth;
            }
        }

        return res.status(200).send({
            success: true,
            data: findSalary
        });

    } catch (err) {
        console.log("Error in fetching salary current month:", err);
        return res.status(500).send({ success: false, message: "Something went wrong" });
    }
});

salaryProcessingRouter.get('/fetchAll-salary', async (req, res) => {
    try {
        const fetchSalary = await salaryProcessingModel.find({});
        if (fetchSalary) {
            return res.send({ success: true, data: fetchSalary });
        } else {
            return res.send({ success: false, message: "No salary records found." });
        }
    } catch (err) {
        console.log("Error in fetching salary:", err);
        return res.status(500).send({ success: false, message: "Something went wrong" });
    }
});

salaryProcessingRouter.get('/fetch-salary/:month/:year', async (req, res) => {
    try {
        const { month, year } = req.params;

        if(!month && !year){
            return res.send({success : false , message : "month and year required"})

        }
        const salaryData = await salaryProcessingModel.find({ month, year }).lean();

        if (salaryData.length > 0) {
            res.send({ success: true, data: salaryData });
        } else {
            res.send({ success: false, message: "No salary data found for the selected month and year." });
        }
    } catch (err) {
        console.error("Error fetching salary by month/year:", err);
        res.status(500).send({ success: false, message: "Something went wrong." });
    }
});

salaryProcessingRouter.get('/delete-incentive', async (req, res) => {
    try {
        const { empid } = req.query;

        if (!empid) {
            return res.status(400).send({ success: false, message: "empid is required" });
        }

        console.log("Deleting incentive for empid:", empid);

        // Step 1: Find the document with matching employeeId and isClosed false
        const employeeData = await salaryProcessingModel.findOne({
            "Calculation.employeeId": empid,
            isClosed: false
        });

        if (!employeeData) {
            return res.status(404).send({ success: false, message: "No open data found for this employee" });
        }

        // Step 2: Find the specific Calculation object for that employee
        const empCalc = employeeData.Calculation.find(c => c.employeeId === empid);

        if (!empCalc) {
            return res.status(404).send({ success: false, message: "Employee calculation not found" });
        }

        const totalIncentive = empCalc.totalIncentive || 0;
        const originalGrossA = empCalc.grossA || 0;
        const grossB = empCalc.grossB || 0;
        const grossC = empCalc.grossC || 0;
        const TotalAmountInc = empCalc.TotalAmountInc || 0
        const TotalDedution = empCalc.totalDeduction || 0

        // Step 3: Subtract incentive from grossA and recalculate netPay
        const newGrossA = originalGrossA - totalIncentive;
        const newTotalIncetive = TotalAmountInc - totalIncentive
        const newTotalDedution = newTotalIncetive - TotalDedution
        const newNetPay = Math.round(newGrossA - grossB - grossC);
        

        // Step 4: Update the fields
        const updateResult = await salaryProcessingModel.updateOne(
            {
                "Calculation.employeeId": empid,
                isClosed: false
            },
            {
                $set: {
                    "Calculation.$[elem].incentive": [],
                    "Calculation.$[elem].totalIncentive": 0,
                    "Calculation.$[elem].netPayAfterDeduction": 0,
                    "Calculation.$[elem].grossA": newGrossA,
                    "Calculation.$[elem].netPay": newNetPay,
                    "Calculation.$[elem].netPayAfterDeduction": newNetPay,
                    "Calculation.$[elem].TotalAmountInc": newTotalIncetive ,
                    "Calculation.$[elem].TotalAmountDed": newTotalDedution
                }
            },
            {
                arrayFilters: [{ "elem.employeeId": empid }]
            }
        );

        if (updateResult.modifiedCount === 0) {
            return res.status(404).send({ success: false, message: "No incentive data deleted" });
        }

        return res.send({ success: true, message: "Incentive deleted and salary recalculated successfully" });

    } catch (err) {
        console.error("Error deleting incentive:", err);
        return res.status(500).send({ success: false, message: "Server error while deleting incentive" });
    }
});

salaryProcessingRouter.get('/delete-deduction', async (req, res) => {
    try {
        const { empid } = req.query;

        if (!empid) {
            return res.status(400).send({ success: false, message: "empid is required" });
        }

        console.log("Deleting deduction for empid:", empid);

        // Step 1: Find the document with the employeeId and isClosed false
        const employeeData = await salaryProcessingModel.findOne({
            "Calculation.employeeId": empid,
            isClosed: false
        });

        if (!employeeData) {
            return res.status(404).send({ success: false, message: "No open salary record found for this employee" });
        }

        // Step 2: Get the matching employee's Calculation object
        const empCalc = employeeData.Calculation.find(c => c.employeeId === empid);

        if (!empCalc) {
            return res.status(404).send({ success: false, message: "Employee calculation not found" });
        }

        const totalDeduction = empCalc.totalDeduction || 0;
        const originalGrossC = empCalc.grossC || 0;
        const currentNetPay = empCalc.netPay || 0;
        const currentNetPayAfterDeduction = empCalc.netPayAfterDeduction || 0;
        const TotalAmountDed = empCalc.TotalAmountDed + totalDeduction

        console.log("total amount", TotalAmountDed)

        // Step 3: Reverse deduction effects
        const newGrossC = originalGrossC - totalDeduction;
        const newNetPay = Math.round(currentNetPay + totalDeduction);
        const newNetPayAfterDeduction = currentNetPayAfterDeduction + totalDeduction;

        // Step 4: Update the document
        const updateResult = await salaryProcessingModel.updateOne(
            {
                "Calculation.employeeId": empid,
                isClosed: false
            },
            {
                $set: {
                    "Calculation.$[elem].deduction": [],
                    "Calculation.$[elem].totalDeduction": 0,
                    "Calculation.$[elem].grossC": newGrossC,
                    "Calculation.$[elem].netPay": newNetPay,
                    "Calculation.$[elem].netPayAfterDeduction": newNetPayAfterDeduction ,
                    "Calculation.$[elem].TotalAmountDed": TotalAmountDed
                }
            },
            {
                arrayFilters: [{ "elem.employeeId": empid }]
            }
        );

        if (updateResult.modifiedCount === 0) {
            return res.status(404).send({ success: false, message: "No deduction data deleted" });
        }

        return res.send({ success: true, message: "Deduction deleted and netPay updated successfully" });

    } catch (err) {
        console.error("Error deleting deduction:", err);
        return res.status(500).send({ success: false, message: "Server error while deleting deduction" });
    }
});

salaryProcessingRouter.get('/delete-override' , async (req,res)=>{
    try{

        const { empid } = req.query;

        if (!empid) {
            return res.status(400).send({ success: false, message: "empid is required" });
        }
        console.log("Deleting deduction for empid:", empid);

        // Step 1: Find the document with the employeeId and isClosed false
        const employeeData = await salaryProcessingModel.findOne({
            "Calculation.employeeId": empid,
            isClosed: false
        });

        if (!employeeData) {
            return res.status(404).send({ success: false, message: "No open salary record found for this employee" });
        }

        // Step 2: Get the matching employee's Calculation object
        const empCalc = employeeData.Calculation.find(c => c.employeeId === empid);

        if (!empCalc) {
            return res.status(404).send({ success: false, message: "Employee calculation not found" });
        }

        empCalc.override = [];
        empCalc.totalOverride = 0;

        // Step 4: Recalculate deductions
        let tds = 0, esi = 0, epf = 0, pt = 0;
        let grossB = 0, grossC = 0, netPay = 0;
        let netPay1 = 0
        let TotalAmountInc = 0
        let TotalAmountDed = 0

        const payableSalary = empCalc.payableSalary || 0;
        const monthlySalary = empCalc.monthlySalary || 0;
        const totalDeduction = empCalc.totalDeduction || 0;
        const grossA = empCalc.grossA || 0;
        const grossAA = empCalc.grossAA || 0


        if (empCalc.salaryType === 'rangeBased') {
            const basicPay = payableSalary * 0.77;
            const hraPay = payableSalary * 0.20;
            const conveyancePay = payableSalary * 0.03;

            const epfBase = basicPay + conveyancePay;
            epf = epfBase >= 15000 ? 1800 : epfBase * 0.12;
            esi = payableSalary <= 21000 ? payableSalary * 0.0075 : 0;
            pt = 208;
            tds = 0;

            grossB = epf + esi;
            grossC = pt + totalDeduction + tds;
            netPay = Math.round(grossA - grossB - grossC);

            netPay1 = grossAA - grossB - grossC
            TotalAmountInc = netPay1 + empCalc.totalIncentive
            TotalAmountDed = TotalAmountInc - empCalc.totalDeduction



            // Update fields
            empCalc.esi = esi;
            empCalc.epf = epf;
            empCalc.pt = pt;
            empCalc.tds = tds;
            empCalc.grossB = grossB;
            empCalc.grossC = grossC;
            empCalc.netPay = netPay;

            empCalc.netPay1 = netPay1
            empCalc.TotalAmountInc = TotalAmountInc
            empCalc.TotalAmountDed = TotalAmountDed

            

        } else if (empCalc.salaryType === "consolidatePay") {
            tds = monthlySalary >= 30000 ? payableSalary * 0.10 : 0;
            pt = 0

            empCalc.tds = tds;
            empCalc.grossC = tds + totalDeduction + pt;
            empCalc.netPay = Math.round(grossA - (empCalc.grossB || 0) - empCalc.grossC);

            empCalc.netPay1 = grossAA - empCalc.grossB - empCalc.grossC
            empCalc.TotalAmountInc = empCalc.netPay1 + empCalc.totalIncentive
            empCalc.TotalAmountDed = empCalc.TotalAmountInc - empCalc.totalDeduction
        }


        // Step 5: Mark modified and save
        const index = employeeData.Calculation.findIndex(c => c.employeeId === empid);
        employeeData.markModified(`Calculation.${index}`);
        await employeeData.save();

        return res.send({ success: true, message: "Override deleted and recalculated successfully", data: empCalc });
    }
    catch(err){

        console.log("Error to delete Override",err)
        return res.send({success : false , message : "Error to delete override"})

    }
})

// salaryProcessingRouter.post('/calculate-salary', async (req, res) => {
//     try {
//         const { employees } = req.body;
//         // ✅ Support for single payload
//         if (!Array.isArray(employees) && req.body.empId) {
//             employees = [{
//                 emid: req.body.empId,
//                 entryLop: req.body.lopDays,
//                 month: req.body.month,
//                 year: req.body.year
//             }];
//         }

//         // 🔐 Safety check
//         if (!Array.isArray(employees)) {
//             return res.status(400).send({
//                 success: false,
//                 message: "'employees' should be an array or valid empId payload must be sent."
//             });
//         }

//         const currentDate = new Date();
//         const nextMonth = currentDate.getMonth(); // 0-based
//         const nextYear = currentDate.getFullYear();
//         const daysInMonth = new Date(nextYear, nextMonth, 0).getDate();
//         const existingSalary = await salaryProcessingModel.findOne({
//             month: nextMonth,
//             year: nextYear
//         });

//         if (existingSalary?.isClosed === true) {
//             const monthName = monthNames[existingSalary?.month];
//             return res.send({
//                 success: false,
//                 message: `Salary Processing for ${monthName}-${existingSalary?.year} has already been closed. You cannot process it again. Please use next month's salary processing if needed.`
//             });
//         }

//         const calculationArray = [];
//         const notFound = [];

//         for (const emp of employees) {
//             const empData = await EmployeeModel.findOne({ newEmployeeId: emp.emid });

//             if (empData) {

//                 if (Array.isArray(empData.exitProcessingFormate)) {
//                     empData.exitProcessingFormate.forEach((exit) => {
//                         if (Array.isArray(exit.followingDates)) {
//                             exit.followingDates.forEach((followUp) => {
//                                 const followUpDate = new Date(followUp.date);
//                                 const followUpMonth = followUpDate.getMonth();
//                                 const followUpYear = followUpDate.getFullYear();

//                                 console.log("followUpDate", followUpDate)
//                                 console.log("followUpMonth", followUpMonth)
//                                 console.log("followUpYear", followUpYear)

//                                 const isLastMonth =
//                                     (nextMonth > 0 && followUpMonth === nextMonth - 1 && followUpYear === nextYear) ||
//                                     (nextMonth === 0 && followUpMonth === 11 && followUpYear === nextYear - 1);

//                                 if (isLastMonth && !followUp.isClosed) {
//                                     followUp.isClosed = true;
//                                 } else if (!isLastMonth && followUp.isClosed) {
//                                     followUp.isClosed = false;
//                                 }
//                             });
//                         }
//                     });
//                 }
//                 // ✅ Save entryLop to employee model
//                 empData.entryLop = emp.entryLop || 0;
//                 await empData.save();

//                 let actualWorkDays = daysInMonth;
//                 let isprocess = false;
//                 let isSettlement = false;

//                 if (Array.isArray(empData.exitProcessingFormate)) {
//                     const exitInfo = empData.exitProcessingFormate.find(item => item.exitProcessing === true);

//                     if (exitInfo) {
//                         let exitDate = null;

//                         if (exitInfo.overrideDate) {
//                             exitDate = exitInfo.overrideDate;
//                         } else if (exitInfo.finalLastWorkingDay) {
//                             exitDate = exitInfo.finalLastWorkingDay;
//                         }

//                         if (exitDate) {
//                             const dateStr = exitDate.toISOString(); // Convert to ISO string: "2025-07-11T00:00:00.000Z"
//                             const dateParts = dateStr.split("T")[0].split("-"); // ["2025", "07", "11"]

//                             const exitYear = Number(dateParts[0]);
//                             const exitMonth = Number(dateParts[1]); // 1-based ✅

//                             if (exitMonth === nextMonth && exitYear === nextYear) {
//                                 actualWorkDays = Number(dateParts[2]); // Only up to exit day
//                                 isprocess = true;
//                                 isSettlement = true;
//                             } else {
//                                 actualWorkDays = daysInMonth; // Take full month
//                             }
//                         }
//                     }
//                 }

//                 const lopDays = emp.entryLop || 0;
//                 const payableDays = Math.max(0, actualWorkDays - lopDays);
//                 const annualSalary = empData.annualSalaryPay || 0;
//                 const monthlySalary = annualSalary / 12;
//                 const perDaySalary = monthlySalary / daysInMonth;
//                 const monthlypayable = perDaySalary * actualWorkDays
//                 const actualPerDayPayable = monthlypayable / daysInMonth
//                 const totalWorkDays = daysInMonth - emp.entryLop;
//                 const lossAmount = perDaySalary * lopDays;
//                 const payableSalary = perDaySalary * payableDays;

//                 console.log("lopDays", lopDays)
//                 console.log("payableDays", payableDays)
//                 console.log("annualSalary", annualSalary)
//                 console.log("monthlySalary", monthlySalary)
//                 console.log("perDaySalary", perDaySalary)
//                 console.log("lossAmount", lossAmount)
//                 console.log("payableSalary", payableSalary)
//                 console.log("monthlypayable", monthlypayable)
//                 console.log("payableSalary", payableSalary)

//                 let totalDeduction = 0;
//                 let totalIncentive = 0;
//                 let totalOverride = [];

//                 if (existingSalary && existingSalary?.isClosed === false) {
//                     const existingEmpSalary = existingSalary.Calculation.find(e => e.employeeId === emp.emid);
//                     if (existingEmpSalary) {
//                         totalDeduction = existingEmpSalary.totalDeduction || 0;
//                         totalIncentive = existingEmpSalary.totalIncentive || 0;
//                         totalOverride = existingEmpSalary.override || [];
//                     }
//                 }

//                 let basicPay = 0, hraPay = 0, conveyancePay = 0;
//                 let tds = 0, esi = 0, epf = 0, pt = 0;
//                 let grossA = 0
//                 let grossB = 0
//                 let grossC = 0
//                 let netPay = 0
//                 let netPay1 = 0
//                 let grossAA = 0
//                 let TotalAmountInc = 0
//                 let TotalAmountDed = 0

//                 const checkOverRide = (key) => {
//                     if (
//                         totalOverride.length > 0 &&
//                         Array.isArray(totalOverride) &&
//                         totalOverride.some(item => item.reason.toLowerCase() === key.toLowerCase())
//                     ) {
//                         const fetchOverRideItem = totalOverride.find(item => item.reason.toLowerCase() === key.toLowerCase());
//                         return fetchOverRideItem?.amount || false;
//                     }
//                     return false;
//                 };

//                 if (empData.salaryType === "rangeBased") {
//                     basicPay = payableSalary * 0.77;
//                     hraPay = payableSalary * 0.20;
//                     conveyancePay = payableSalary * 0.03;
//                     grossA = basicPay + hraPay + conveyancePay + totalIncentive
//                     grossAA = basicPay + hraPay + conveyancePay

//                     const epfBase = basicPay + conveyancePay;
//                     epf = checkOverRide('epf') || (epfBase >= 15000 ? 1800 : epfBase * 0.12);
//                     esi = checkOverRide('esi') || (payableSalary <= 21000 ? payableSalary * 0.0075 : 0)
//                     grossB = epf + esi

//                     pt = checkOverRide('pt') || 208;
//                     grossC = tds + pt + totalDeduction;

//                     netPay = Math.round(grossA - grossB - grossC);

//                     netPay1 = grossAA - grossB - grossC
//                     TotalAmountInc = netPay1 + totalIncentive
//                     TotalAmountDed = TotalAmountInc - totalDeduction


//                 } else if (empData.salaryType === "consolidatePay") {
//                     tds = checkOverRide('tds') || (monthlySalary >= 30000 ? (payableSalary * 0.10) : 0);

//                     grossAA = payableSalary

//                     grossA = payableSalary + totalIncentive
//                     grossB = 0
//                     grossC = tds + totalDeduction

//                     netPay = Math.round(grossA - grossB - grossC)

//                     netPay1 = grossAA - grossB - grossC
//                     TotalAmountInc = netPay1 + totalIncentive
//                     TotalAmountDed = TotalAmountInc - totalDeduction

//                 }

//                 calculationArray.push({
//                     employeeId: emp.emid,
//                     annualSalaryPay: annualSalary,
//                     monthlySalary,
//                     perDaySalary,
//                     lossAmount,
//                     entryLop: emp.entryLop,
//                     payableSalary,
//                     daysInMonth,
//                     totalWorkDays,
//                     basicPay,
//                     hraPay,
//                     conveyancePay,
//                     tds,
//                     esi,
//                     epf,
//                     pt,
//                     grossA,
//                     grossB,
//                     grossC,
//                     netPay,
//                     grossAA,
//                     netPay1,
//                     isprocess,
//                     TotalAmountInc,
//                     TotalAmountDed,
//                     salaryType: empData.salaryType,
//                     department: empData.department,
//                     destination: empData.destination,
//                     jobLocation: empData.jobLocation,
//                     epfNumber: empData.EPFnumber,
//                     esiNumber: empData.ESInumber,
//                     panNumber: empData.panNumber,
//                     accountNumber: empData.accountNumber,
//                     ifscCode: empData.ifscCode,
//                     bankName: empData.bankName,
//                     bankholderName: empData.bankholderName,
//                     aadharNumber: empData.idNumber,
//                     uanNumber: empData.UANnumber,
//                     designation: empData.jobTitle,
//                     bankName: empData.bankName,
//                     dateOfJoining: empData.dateOfJoining,
//                     personalEmail: empData.personalEmail,
//                     payslipHolderName: empData.displayName,
//                     dateOfJoining: empData.dateOfJoining,
//                     designation: empData.jobTitle,
//                     bankName: empData.bankName,
//                     uanNumber: empData.UANnumber,
//                     isSettlement,
//                 });
//             } else {
//                 notFound.push(emp.emid);
//             }
//         }

//         if (existingSalary) {
//             for (const newEmp of calculationArray) {
//                 const empIndex = existingSalary.Calculation.findIndex(e => e.employeeId === newEmp.employeeId);

//                 if (empIndex !== -1) {
//                     const oldData = existingSalary.Calculation[empIndex];
//                     existingSalary.Calculation[empIndex] = {
//                         ...newEmp,
//                         incentive: oldData.incentive || [],
//                         deduction: oldData.deduction || [],
//                         override: oldData.override || [],
//                         totalIncentive: oldData.totalIncentive || 0,
//                         totalDeduction: oldData.totalDeduction || 0,
//                         netPayAfterDeduction: oldData.netPayAfterDeduction || newEmp.payableSalary,
//                         netPayAfterDeduction: oldData.netPayAfterDeduction || newEmp.payableSalary
//                     };
//                 } else {
//                     existingSalary.Calculation.push({
//                         ...newEmp,
//                         incentive: [],
//                         deduction: [],
//                         override: [],
//                         totalIncentive: 0,
//                         totalDeduction: 0,
//                         netPayAfterDeduction: newEmp.payableSalary,
//                         netPayAfterDeduction: newEmp.payableSalary
//                     });
//                 }
//             }

//             await existingSalary.save();

//             return res.send({
//                 success: true,
//                 message: 'Salary updated for the target month',
//                 data: existingSalary,
//                 skippedEmployees: notFound
//             });

//         } else {
//             const newSalary = new salaryProcessingModel({
//                 // month: nextMonth,
//                 month: nextMonth + 1,
//                 year: nextYear,
//                 date: currentDate,
//                 Calculation: calculationArray.map(emp => ({
//                     ...emp,
//                     incentive: [],
//                     deduction: [],
//                     override: [],
//                     totalIncentive: 0,
//                     totalDeduction: 0,
//                     netPayAfterDeduction: emp.payableSalary,
//                     netPayAfterDeduction: emp.payableSalary
//                 }))
//             });

//             await newSalary.save();

//             return res.send({
//                 success: true,
//                 message: 'New salary record created for target month',
//                 data: newSalary,
//                 skippedEmployees: notFound
//             });
//         }

//     } catch (err) {
//         console.log("error", err);
//         return res.send({ success: false, message: "Error occurred while processing salary" });
//     }
// });


salaryProcessingRouter.post('/calculate-salary',isAuth, async (req, res) => {
    try {
        const { employees } = req.body;
        // ✅ Support for single payload
        if (!Array.isArray(employees) && req.body.empId) {
            employees = [{
                emid: req.body.empId,
                entryLop: req.body.lopDays,
                month: req.body.month,
                year: req.body.year
            }];
        }

        // 🔐 Safety check
        if (!Array.isArray(employees)) {
            return res.status(400).send({
                success: false,
                message: "'employees' should be an array or valid empId payload must be sent."
            });
        }

        const currentDate = new Date();
        const nextMonth = currentDate.getMonth();    
        // const nextMonth = 9    
        const nextYear = currentDate.getFullYear();
        const daysInMonth = new Date(nextYear, nextMonth, 0).getDate();
        const existingSalary = await salaryProcessingModel.findOne({  
            month: nextMonth,
            year: nextYear
        });

        const isConfromProcess = existingSalary?.Calculation?.every((e) => e.isConfromProcess === true);

        if (existingSalary?.isClosed === true && isConfromProcess) {
            const monthName = monthNames[existingSalary?.month];
            return res.send({
                success: false,
                message: `Salary for ${monthName}-${existingSalary?.year} is already settled and closed.`
            });
        }

        const calculationArray = [];
        const notFound = [];

        for (const emp of employees) {
            const empData = await EmployeeModel.findOne({ newEmployeeId: emp.emid })

            if (empData) {

                // if (Array.isArray(empData.exitProcessingFormate)) {
                //     empData.exitProcessingFormate.forEach((exit) => {
                //         if (Array.isArray(exit.followingDates)) {
                //             exit.followingDates.forEach((followUp) => {
                //                 const followUpDate = new Date(followUp.date);
                //                 const followUpMonth = followUpDate.getMonth();
                //                 const followUpYear = followUpDate.getFullYear();
                //                 const isLastMonth =
                //                     (nextMonth > 0 && followUpMonth === nextMonth - 1 && followUpYear === nextYear) ||
                //                     (nextMonth === 0 && followUpMonth === 11 && followUpYear === nextYear - 1);

                //                 if (isLastMonth && !followUp.isClosed) {
                //                     followUp.isClosed = true; 
                //                 } else if (!isLastMonth && followUp.isClosed) {
                //                     followUp.isClosed = false;
                //                 }
                //             });
                //         }
                //     });
                // }
                if (Array.isArray(empData.exitProcessingFormate) && empData.exitProcessingFormate.length > 0) {
                    const latestExit = [...empData.exitProcessingFormate].reverse()[0]; // avoid mutating original array

                    if (Array.isArray(latestExit.followingDates)) {
                        latestExit.followingDates.forEach((followUp) => {
                            const followUpDate = new Date(followUp.date);
                            const followUpMonth = followUpDate.getMonth();
                            const followUpYear = followUpDate.getFullYear();

                            const isLastMonth =
                                (nextMonth > 0 && followUpMonth === nextMonth - 1 && followUpYear === nextYear) ||
                                (nextMonth === 0 && followUpMonth === 11 && followUpYear === nextYear - 1);

                            if (isLastMonth && !followUp.isClosed) {
                                followUp.isClosed = true;
                            } else if (!isLastMonth && followUp.isClosed) {
                                followUp.isClosed = false;
                            }
                        });
                    }
                }

                // ✅ Save entryLop to employee model
                empData.entryLop = emp.entryLop || 0;
                await empData.save();

                let actualWorkDays = daysInMonth;
                let isprocess = false ;
                let isSettlement = true ;
                let isConfromProcess = true ;

                // if (Array.isArray(empData.exitProcessingFormate)) {
                //     const exitInfo = empData.exitProcessingFormate.find(item => (item.exitProcessing === true || item.exitProcessing === false ));

                //     if (exitInfo) {
                //         let exitDate = null;

                //         if (exitInfo.overrideDate) {
                //             exitDate = exitInfo.overrideDate;
                //         } else if (exitInfo.finalLastWorkingDay) {
                //             exitDate = exitInfo.finalLastWorkingDay;
                //         }

                //         if (exitDate) {
                //             const dateStr = exitDate.toISOString(); // Convert to ISO string: "2025-07-11T00:00:00.000Z"
                //             const dateParts = dateStr.split("T")[0].split("-"); // ["2025", "07", "11"]

                //             const exitYear = Number(dateParts[0]);
                //             const exitMonth = Number(dateParts[1]); // 1-based ✅

                //             if (exitMonth === nextMonth && exitYear === nextYear) {
                //                 actualWorkDays = Number(dateParts[2]); // Only up to exit day
                //                 isprocess = true; 
                //                 isSettlement = false;
                //                 isConfromProcess = false;                               
                //             } 
                //         }
                //     }
                // }

                if (Array.isArray(empData.exitProcessingFormate) && empData.exitProcessingFormate.length > 0) {
                    const latestExit = [...empData.exitProcessingFormate].reverse()[0]; // latest entry

                    if (latestExit && (latestExit.exitProcessing === true || latestExit.exitProcessing === false)) {
                        let exitDate = null;

                        if (latestExit.overrideDate) {
                            exitDate = latestExit.overrideDate;
                        } else if (latestExit.finalLastWorkingDay) {
                            exitDate = latestExit.finalLastWorkingDay;
                        }

                        if (exitDate) {
                            const dateStr = new Date(exitDate).toISOString(); // ISO format
                            const dateParts = dateStr.split("T")[0].split("-"); // ["YYYY", "MM", "DD"]

                            const exitYear = Number(dateParts[0]);
                            const exitMonth = Number(dateParts[1]); // 1-based ✅

                            if (exitMonth === nextMonth && exitYear === nextYear) {
                                actualWorkDays = Number(dateParts[2]); // only day
                                isprocess = true;
                                isSettlement = false;
                                isConfromProcess = false;
                            }
                        }
                    }
                }

                const lopDays = emp.entryLop || 0;
                const payableDays = Math.max(0, actualWorkDays - lopDays);
                const annualSalary = empData.annualSalaryPay || 0;
                const monthlySalary = annualSalary / 12;
                const perDaySalary = monthlySalary / daysInMonth;
                const monthlypayable = perDaySalary * actualWorkDays
                const actualPerDayPayable = monthlypayable / daysInMonth
                const totalWorkDays = daysInMonth - emp.entryLop;
                const lossAmount = perDaySalary * lopDays;
                const payableSalary = perDaySalary * payableDays;

                let totalDeduction = 0;
                let totalIncentive = 0;
                let totalOverride = [];

                if (existingSalary){
                    const existingEmpSalary = existingSalary.Calculation.find(e => e.employeeId === emp.emid);
                    if (existingEmpSalary) {
                        totalDeduction = existingEmpSalary.totalDeduction || 0;
                        totalIncentive = existingEmpSalary.totalIncentive || 0;
                        totalOverride = existingEmpSalary.override || [];
                    }
                }

                let basicPay = 0, hraPay = 0, conveyancePay = 0;
                let tds = 0, esi = 0, epf = 0, pt = 0;
                let grossA = 0
                let grossB = 0
                let grossC = 0
                let netPay = 0
                let netPay1 = 0
                let grossAA = 0
                let TotalAmountInc = 0
                let TotalAmountDed = 0

                const checkOverRide = (key) => {
                    if (
                        totalOverride.length > 0 &&
                        Array.isArray(totalOverride) &&
                        totalOverride.some(item => item.reason.toLowerCase() === key.toLowerCase())
                    ) {
                        const fetchOverRideItem = totalOverride.find(item => item.reason.toLowerCase() === key.toLowerCase());
                        return fetchOverRideItem?.amount || false;
                    }
                    return false;
                };

                if (empData.salaryType === "rangeBased") {
                    basicPay = payableSalary * 0.77;
                    hraPay = payableSalary * 0.20;
                    conveyancePay = payableSalary * 0.03;
                    grossA = basicPay + hraPay + conveyancePay + totalIncentive
                    grossAA = basicPay + hraPay + conveyancePay

                    const epfBase = basicPay + conveyancePay;
                    epf = checkOverRide('epf') || (epfBase >= 15000 ? 1800 : epfBase * 0.12);
                    esi = checkOverRide('esi') || (payableSalary <= 21000 ? payableSalary * 0.0075 : 0)
                    grossB = epf + esi

                    pt = checkOverRide('pt') || 208;
                    grossC = tds + pt + totalDeduction;

                    netPay = Math.round(grossA - grossB - grossC);

                    netPay1 = grossAA - grossB - grossC
                    TotalAmountInc = netPay1 + totalIncentive
                    TotalAmountDed = TotalAmountInc - totalDeduction


                } else if (empData.salaryType === "consolidatePay") {
                    tds = checkOverRide('tds') || (monthlySalary >= 30000 ? (payableSalary * 0.10) : 0);

                    grossAA = payableSalary

                    grossA = payableSalary + totalIncentive
                    grossB = 0
                    grossC = tds + totalDeduction

                    netPay = Math.round(grossA - grossB - grossC)

                    netPay1 = grossAA - grossB - grossC
                    TotalAmountInc = netPay1 + totalIncentive
                    TotalAmountDed = TotalAmountInc - totalDeduction
                }

                calculationArray.push({
                    employeeId: emp.emid,
                    annualSalaryPay: annualSalary,
                    monthlySalary,
                    perDaySalary,
                    lossAmount,
                    entryLop: emp.entryLop,
                    payableSalary,
                    daysInMonth,
                    totalWorkDays : payableDays,
                    basicPay,
                    hraPay,
                    conveyancePay,
                    tds,
                    esi,
                    epf,
                    pt,
                    grossA,
                    grossB,
                    grossC,
                    netPay,
                    grossAA,
                    netPay1,
                    isprocess,
                    TotalAmountInc,
                    TotalAmountDed,
                    salaryType: empData.salaryType,
                    department: empData.department,
                    destination: empData.destination,
                    jobLocation: empData.jobLocation,
                    epfNumber: empData.EPFnumber,
                    esiNumber: empData.ESInumber,
                    panNumber: empData.panNumber,
                    accountNumber: empData.accountNumber,
                    ifscCode: empData.ifscCode,
                    bankName: empData.bankName,
                    bankholderName: empData.bankholderName,
                    aadharNumber: empData.idNumber,
                    uanNumber: empData.UANnumber,
                    designation: empData.jobTitle,
                    bankName: empData.bankName,
                    dateOfJoining: empData.dateOfJoining,
                    personalEmail: empData.personalEmail,
                    payslipHolderName: empData.displayName,
                    dateOfJoining: empData.dateOfJoining,
                    designation: empData.jobTitle,
                    bankName: empData.bankName,
                    uanNumber: empData.UANnumber,
                    isSettlement,
                    isConfromProcess,
                });
            } else {
                notFound.push(emp.emid);
            }
        }

        if (existingSalary) {
            for (const newEmp of calculationArray) {
                const empIndex = existingSalary.Calculation.findIndex(e => e.employeeId === newEmp.employeeId);

                if (empIndex !== -1) {
                    const oldData = existingSalary.Calculation[empIndex];
                    existingSalary.Calculation[empIndex] = {
                        ...newEmp,
                        incentive: oldData.incentive || [],
                        deduction: oldData.deduction || [],
                        override: oldData.override || [],
                        totalIncentive: oldData.totalIncentive || 0,
                        totalDeduction: oldData.totalDeduction || 0,
                        netPayAfterDeduction: oldData.netPayAfterDeduction || newEmp.payableSalary,
                        netPayAfterDeduction: oldData.netPayAfterDeduction || newEmp.payableSalary
                    };
                } else {
                    existingSalary.Calculation.push({
                        ...newEmp,
                        incentive: [],
                        deduction: [],
                        override: [],
                        totalIncentive: 0,
                        totalDeduction: 0,
                        netPayAfterDeduction: newEmp.payableSalary,
                        netPayAfterDeduction: newEmp.payableSalary
                    });
                }
            }

            await existingSalary.save();

            return res.send({
                success: true,
                message: 'Salary updated for the target month',
                data: existingSalary,
                skippedEmployees: notFound
            });

        } else {
            const newSalary = new salaryProcessingModel({
                // month: nextMonth,
                month: nextMonth ,
                year: nextYear,
                date: currentDate,
                Calculation: calculationArray.map(emp => ({
                    ...emp,
                    incentive: [],
                    deduction: [],
                    override: [],
                    totalIncentive: 0,
                    totalDeduction: 0,
                    netPayAfterDeduction: emp.payableSalary,
                    netPayAfterDeduction: emp.payableSalary
                }))
            });

            await newSalary.save();

            return res.send({
                success: true,
                message: 'New salary record created for target month',
                data: newSalary,
                skippedEmployees: notFound
            });
        }

    } catch (err) {
        console.log("error", err);
        return res.send({ success: false, message: "Error occurred while processing salary" });
    }
});

salaryProcessingRouter.get('/fetch-AllSalary',isAuth, async (req, res) => {
    try{
        const fetchData = await salaryProcessingModel.find({})
         if(fetchData && fetchData.length === 0){
            return res.send({success : false , message : "No salary information found"})
        }  
        else{
            return res.send({success : true , message : "Salary information fetched successfully", data : fetchData})
        } 
    }
    catch(err){
        console.log("Error to fetch salary information",err)
        return res.send({success : false , message : "Error to fetch salary information"})
    }
})

salaryProcessingRouter.post(`/confirm-payslip`, isAuth, async (req, res) => {
    try {
        const { employeeId, month, year } = req.body;

        if (!employeeId || !month || !year) {
            return res.send({ success: false, message: "Please provide empid, month and year" });
        }

        // Step 1: Get all salary records for given month/year
        const employeeData = await salaryProcessingModel.find({ month, year });

        if (!employeeData || employeeData.length === 0) {
            return res.send({ success: false, message: "No salary data found for the given month and year" });
        }

        // Step 2: Find the record that contains the employee in its Calculation
        const salaryRecord = employeeData.find(record =>
            Array.isArray(record.Calculation) &&
            record.Calculation.some(c => c.employeeId === employeeId)
        );

        if (!salaryRecord) {
            return res.send({ success: false, message: "Employee not found in the salary data" });
        }

        // Step 3: Get the Calculation object for that employee
        const empCalc = salaryRecord.Calculation.find(c => c.employeeId === employeeId);

        if (!empCalc) {
            return res.send({ success: false, message: "Calculation record not found for this employee" });
        }

        // Step 4: Update & save
        empCalc.isConfromProcess = true;

        const saveConform = await salaryRecord.save();

        if (!saveConform) {
            return res.send({ success: false, message: "Error confirming payslip" });
        }

        return res.send({
            success: true,
            message: "Payslip confirmed successfully",
            data: empCalc
        });

    } catch (err) {
        console.error("Error confirming payslip:", err);
        return res.send({ success: false, message: "Error confirming payslip" });
    }
});



// salaryProcessingRouter.post('/calculate-salary', async (req, res) => {
//     try {
//         const { employees } = req.body;
//         // ✅ Support for single payload
//         if (!Array.isArray(employees) && req.body.empId) {
//             employees = [{
//                 emid: req.body.empId,
//                 entryLop: req.body.lopDays,
//                 month: req.body.month,
//                 year: req.body.year
//             }];
//         }
//         // 🔐 Safety check
//         if (!Array.isArray(employees)) {
//             return res.status(400).send({
//                 success: false,
//                 message: "'employees' should be an array or valid empId payload must be sent."
//             });
//         }
//         const currentDate = new Date();
//         const nextMonth = currentDate.getMonth(); // 0-based
//         const nextYear = currentDate.getFullYear();
//         const daysInMonth = new Date(nextYear, nextMonth, 0).getDate();     
//         const existingSalary = await salaryProcessingModel.findOne({
//             month: nextMonth,
//             year: nextYear
//         });       

//         if (existingSalary?.isClosed === true) {
//             const monthName = monthNames[existingSalary?.month];
//             return res.send({
//                 success: false,
//                 message: `Salary Processing for ${monthName}-${existingSalary?.year} has already been closed. You cannot process it again. Please use next month's salary processing if needed.`
//             });
//         }
          
//         const calculationArray = [];
//         const notFound = [];

//         for (const emp of employees) {
//             const empData = await EmployeeModel.findOne({ newEmployeeId: emp.emid });

//             if (empData) {

//                 if (Array.isArray(empData.exitProcessingFormate)) {
//                     empData.exitProcessingFormate.forEach((exit) => {
//                         if (Array.isArray(exit.followingDates)) {
//                             exit.followingDates.forEach((followUp) => {
//                                 const followUpDate = new Date(followUp.date);
//                                 const followUpMonth = followUpDate.getMonth();
//                                 const followUpYear = followUpDate.getFullYear();

//                                 const isLastMonth =
//                                     (nextMonth > 0 && followUpMonth === nextMonth - 1 && followUpYear === nextYear) ||
//                                     (nextMonth === 0 && followUpMonth === 11 && followUpYear === nextYear - 1);

//                                 if (isLastMonth && !followUp.isClosed) {
//                                     followUp.isClosed = true;
//                                 } else if (!isLastMonth && followUp.isClosed) {
//                                     followUp.isClosed = false;
//                                 }
//                             });
//                         }
//                     });
//                 }
//                 // ✅ Save entryLop to employee model
//                 empData.entryLop = emp.entryLop || 0;
//                 await empData.save();

//                 const annualSalary = empData.annualSalaryPay || 0;
//                 const monthlySalary = annualSalary / 12;
//                 const perDaySalary = monthlySalary / daysInMonth;
//                 const lossAmount = perDaySalary * emp.entryLop;
//                 const payableSalary = monthlySalary - lossAmount;
//                 const totalWorkDays = daysInMonth - emp.entryLop;

//                 let totalDeduction = 0;
//                 let totalIncentive = 0;
//                 let totalOverride = [];
                
//                 if (existingSalary && existingSalary?.isClosed === false) {
//                     const existingEmpSalary = existingSalary.Calculation.find(e => e.employeeId === emp.emid);
//                     if (existingEmpSalary) {
//                         totalDeduction = existingEmpSalary.totalDeduction || 0;
//                         totalIncentive = existingEmpSalary.totalIncentive || 0;
//                         totalOverride = existingEmpSalary.override || [];                        
//                     }
//                 }
    
//                 let basicPay = 0, hraPay = 0, conveyancePay = 0;
//                 let tds = 0, esi = 0, epf = 0, pt = 0;
//                 let grossA = 0
//                 let grossB = 0
//                 let grossC = 0
//                 let netPay = 0
//                 let netPay1 = 0
//                 let grossAA = 0
//                 let TotalAmountInc = 0
//                 let TotalAmountDed = 0

//                 const checkOverRide = (key) => {
//                     if (
//                         totalOverride.length > 0 &&
//                         Array.isArray(totalOverride) &&
//                         totalOverride.some(item => item.reason.toLowerCase() === key.toLowerCase())
//                     ) {
//                         const fetchOverRideItem = totalOverride.find(item => item.reason.toLowerCase() === key.toLowerCase());
//                         return fetchOverRideItem?.amount || false;
//                     }
//                     return false;
//                 };

//                 if (empData.salaryType === "rangeBased") {
//                     basicPay = payableSalary * 0.77;
//                     hraPay = payableSalary * 0.20;
//                     conveyancePay = payableSalary * 0.03;
//                     grossA = basicPay + hraPay + conveyancePay + totalIncentive
//                     grossAA = basicPay + hraPay + conveyancePay

//                     const epfBase = basicPay + conveyancePay;
//                     epf = checkOverRide('epf') || (epfBase >= 15000 ? 1800 : epfBase * 0.12);
//                     esi = checkOverRide('esi') || (payableSalary <= 21000 ? payableSalary * 0.0075 : 0)
//                     grossB = epf + esi 

//                     pt = checkOverRide('pt') || 208;
//                     grossC = tds + pt + totalDeduction;

//                     netPay = Math.round(grossA - grossB - grossC);

//                     netPay1 = grossAA - grossB - grossC
//                     TotalAmountInc = netPay1 + totalIncentive
//                     TotalAmountDed = TotalAmountInc - totalDeduction


//                 } else if (empData.salaryType === "consolidatePay") {
//                     tds = checkOverRide('tds') || (monthlySalary >= 30000 ? (payableSalary * 0.10) : 0);
                    
//                     grossAA = payableSalary

//                     grossA = payableSalary + totalIncentive
//                     grossB = 0
//                     grossC =  tds + totalDeduction

//                     netPay = Math.round(grossA - grossB - grossC)

//                     netPay1 = grossAA - grossB - grossC
//                     TotalAmountInc = netPay1 + totalIncentive
//                     TotalAmountDed = TotalAmountInc - totalDeduction
                    
//                 }

//                 calculationArray.push({
//                     employeeId: emp.emid,
//                     annualSalaryPay: annualSalary,
//                     monthlySalary,
//                     perDaySalary,
//                     lossAmount,
//                     entryLop: emp.entryLop,
//                     payableSalary,
//                     daysInMonth,
//                     totalWorkDays,
//                     basicPay,
//                     hraPay,
//                     conveyancePay,
//                     tds,
//                     esi,
//                     epf,
//                     pt,
//                     grossA,
//                     grossB,
//                     grossC,
//                     netPay,
//                     grossAA,
//                     netPay1,
//                     TotalAmountInc,
//                     TotalAmountDed,
//                     salaryType: empData.salaryType,
//                     department: empData.department,
//                     destination: empData.destination,
//                     jobLocation: empData.jobLocation,
//                     epfNumber: empData.EPFnumber,
//                     esiNumber: empData.ESInumber,
//                     panNumber: empData.panNumber,
//                     accountNumber: empData.accountNumber,
//                     ifscCode: empData.ifscCode,
//                     bankName: empData.bankName,
//                     bankholderName: empData.bankholderName,
//                     aadharNumber: empData.idNumber,
//                     uanNumber: empData.UANnumber,
//                     designation : empData.jobTitle,
//                     bankName : empData.bankName,
//                     dateOfJoining : empData.dateOfJoining,
//                     personalEmail: empData.personalEmail,
//                     payslipHolderName: empData.displayName,
//                     dateOfJoining : empData.dateOfJoining,
//                     designation : empData.jobTitle,
//                     bankName : empData.bankName,
//                     uanNumber: empData.UANnumber
//                  });
//             } else {
//                 notFound.push(emp.emid);
//             }
//         }

//         if (existingSalary) {
//             for (const newEmp of calculationArray) {
//                 const empIndex = existingSalary.Calculation.findIndex(e => e.employeeId === newEmp.employeeId);

//                 if (empIndex !== -1) {
//                     const oldData = existingSalary.Calculation[empIndex];
//                     existingSalary.Calculation[empIndex] = {
//                         ...newEmp,
//                         incentive: oldData.incentive || [],
//                         deduction: oldData.deduction || [],
//                         override: oldData.override || [],
//                         totalIncentive: oldData.totalIncentive || 0,
//                         totalDeduction: oldData.totalDeduction || 0,
//                         netPayAfterDeduction: oldData.netPayAfterDeduction || newEmp.payableSalary,
//                         netPayAfterDeduction: oldData.netPayAfterDeduction || newEmp.payableSalary
//                     };
//                 } else {
//                     existingSalary.Calculation.push({
//                         ...newEmp,
//                         incentive: [],
//                         deduction: [],
//                         override: [],
//                         totalIncentive: 0,
//                         totalDeduction: 0,
//                         netPayAfterDeduction: newEmp.payableSalary,
//                         netPayAfterDeduction: newEmp.payableSalary
//                     });
//                 }
//             }

//             await existingSalary.save();

//             return res.send({
//                 success: true,
//                 message: 'Salary updated for the target month',
//                 data: existingSalary,
//                 skippedEmployees: notFound
//             });

//         } else {
//             const newSalary = new salaryProcessingModel({
//                 // month: nextMonth,
//                 month: nextMonth + 1,
//                 year: nextYear,
//                 date: currentDate,
//                 Calculation: calculationArray.map(emp => ({
//                     ...emp,
//                     incentive: [],
//                     deduction: [],
//                     override: [],
//                     totalIncentive: 0,
//                     totalDeduction: 0,
//                     netPayAfterDeduction: emp.payableSalary,
//                     netPayAfterDeduction: emp.payableSalary
//                 }))
//             });

//             await newSalary.save();

//             return res.send({
//                 success: true,
//                 message: 'New salary record created for target month',
//                 data: newSalary,
//                 skippedEmployees: notFound
//             });
//         }

//     } catch (err) {
//         console.log("error", err);
//         return res.send({ success: false, message: "Error occurred while processing salary" });
//     }
// });


module.exports = salaryProcessingRouter




