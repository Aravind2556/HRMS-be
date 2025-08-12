const Express = require('express')
const isAuth = require('../middleware/isAuth')
const DepartmentModel = require('../models/Departmet')
const DepartmentAndSupTitleModel = require('../models/Department And SupTitles')
const IncentiveModel = require('../models/Incentive')
const DeductionModel = require('../models/Deduction')
const RevisedModel = require('../models/RevisedReason')
const JobLoactionModel = require('../models/CreateJobLocation')
const LeavingReasonModel = require('../models/LeavingReason')
const ReJoinReasonModel = require('../models/RejoinReason')

const DepartmentRouter = Express.Router()

DepartmentRouter.post('/Create-Department', async (req, res) => {
    try {
        const { department } = req.body
        const lastDept = await DepartmentModel.findOne().sort({ id: -1 });
        const newId = lastDept ? lastDept.id + 1 : 1;
        if (department) {
            const isDepartment = await DepartmentModel.findOne({ department: department })
            if (isDepartment) {
                return res.send({ success: false, message: "the department already exits" })
            }

            const createDepartMent = new DepartmentModel({
                id: newId,
                department: department
            })
            const isSAVE = await createDepartMent.save()
            if (isSAVE) {
                return res.send({ success: true, message: "Department created successfully!" })
            }
            else {
                return res.send({ success: false, message: "failed to create department! please try again later" })
            }
        }
        else {
            return res.send({ success: false, message: "All field is required please try again later" })
        }
    }
    catch (err) {
        console.error("Error in Create Department:", err);
        return res.status(500).json({
            success: false,
            message: "Trouble in  Create Department! Please contact admin."
        })
    }
})

DepartmentRouter.get('/fetch-Department', async (req, res) => {
    try {
        const isFetchDepartment = await DepartmentModel.find({})
        if (isFetchDepartment) {
            return res.send({ success: true, department: isFetchDepartment })
        }
        else {
            return res.send({ success: false, message: "Department can not find please try again!" })
        }
    }
    catch (err) {
        console.error("Error in fetch Department:", err);
        return res.status(500).json({
            success: false,
            message: "Trouble in  fetch Department! Please contact admin."
        })
    }
})

DepartmentRouter.put('/Update-Department/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const { department } = req.body;
        const updated = await DepartmentModel.findByIdAndUpdate(id, { department }, { new: true });
        res.json({ message: 'Department updated successfully', data: updated });
    } catch (error) {
        res.status(500).json({ message: 'Error updating department', error });
    }
});

DepartmentRouter.post('/Create-Title', async (req, res) => {
    try {
        const { title, department } = req.body
        console.log("department and title", department, title)
        const lastDept = await DepartmentAndSupTitleModel.findOne().sort({ id: -1 });
        const newId = lastDept ? lastDept.id + 1 : 1;

        const departments = await DepartmentModel.findOne({ id: Number(department) })

        if (!departments) {
            return res.send({ success: false, message: "Department is not exist" })
        }

        const createNewDepartmentAndSupTitle = new DepartmentAndSupTitleModel({
            id: newId,
            department: departments._id,
            title: title
        })
        const isSave = await createNewDepartmentAndSupTitle.save()
        if (isSave) {
            return res.send({ success: true, message: "Department and Title created Successfully" })
        }
        else {
            return res.send({ success: false, message: "failed to create department and subTitle! please try again later" })
        }



    }
    catch (err) {
        console.error("Error in Create Title:", err);
        return res.status(500).json({
            success: false,
            message: "Trouble in Create Title! Please contact admin."
        })
    }
})

DepartmentRouter.get('/fetch-Department-And-SubTitle', async (req, res) => {
    try {

        const isDepartmentAndTitle = await DepartmentAndSupTitleModel.find({}).populate('department')
        if (isDepartmentAndTitle) {
            return res.send({ success: true, departmentAndSubTitle: isDepartmentAndTitle })
        }
        else {
            return res.send({ success: false, message: "can not find please try again!" })
        }
    }
    catch (err) {
        console.error("Error in fetch Department And Sub Title:", err);
        return res.status(500).json({
            success: false,
            message: "Trouble in fetch Department And Sub Title! Please contact admin."
        })
    }
})

DepartmentRouter.put('/update-department-sub-title/:departmentID', isAuth, async (req, res) => {
    try {
        const { departmentID } = req.params;
        const { title } = req.body;

        console.log("id", departmentID)
        console.log("titles", title)

        if (!title || !Array.isArray(title)) {
            return res.status(400).json({
                success: false,
                message: "Title list is required and must be an array.",
            });
        }

        const department = await DepartmentAndSupTitleModel.findOne({ department: departmentID });

        if (!department) {
            return res.status(404).json({
                success: false,
                message: "Department not found.",
            });
        }

        department.title = title;
        await department.save();

        return res.status(200).json({
            success: true,
            message: "Titles updated successfully.",
            data: department,
        });
    } catch (err) {
        console.error("Error updating department titles:", err);
        return res.status(500).json({
            success: false,
            message: "Internal server error.",
        });
    }
});

DepartmentRouter.post('/Create-Incentive', async (req, res) => {
    try {
        const { incentive } = req.body
        console.log("incentive", incentive)
        const lastDept = await IncentiveModel.findOne().sort({ id: -1 });
        const newId = lastDept ? lastDept.id + 1 : 1;
        if (incentive) {
            const isIncentive = await IncentiveModel.findOne({ Incentive: incentive })
            if (isIncentive) {
                return res.send({ success: false, message: "the Incetive already exits" })
            }

            const createIncentive = new IncentiveModel({
                id: newId,
                Incentive: incentive
            })
            const isSAVE = await createIncentive.save()
            if (isSAVE) {
                return res.send({ success: true, message: "Incentive created successfully!" })
            }
            else {
                return res.send({ success: false, message: "failed to create Incentive! please try again later" })
            }
        }
        else {
            return res.send({ success: false, message: "All field is required please try again later" })
        }
    }
    catch (err) {
        console.error("Error in Create Incentive:", err);
        return res.status(500).json({
            success: false,
            message: "Trouble in  Create Incentive! Please contact admin."
        })
    }
})

DepartmentRouter.get('/fetch-Incentive', async (req, res) => {
    try {
        const isFetchIncetive = await IncentiveModel.find({})
        if (isFetchIncetive) {
            return res.send({ success: true, incentive: isFetchIncetive })
        }
        else {
            return res.send({ success: false, message: "Incetive can not find please try again!" })
        }
    }
    catch (err) {
        console.error("Error in fetch Incetive:", err);
        return res.status(500).json({
            success: false,
            message: "Trouble in  fetch Incetive! Please contact admin."
        })
    }
})

DepartmentRouter.put('/Update-Incentive/:id', async (req, res) => {
    try {
        const id = Number(req.params.id)
        const { incentive } = req.body;
        if (!incentive) {
            return res.status(400).json({ success: false, message: 'Invalid Incentive ID or Incentive' });
        }

        const isIncetiveId = await IncentiveModel.findOne({ id: Number(id) })
        if (isIncetiveId) {
            const updateIncetive = await IncentiveModel.updateOne({ id: Number(id) }, { $set: { Incentive: incentive } })
            if (updateIncetive) {
                return res.send({ success: true, message: "Incentive updated sucessfully" })
            }
            else {
                return res.send({ success: false, message: "failed to updated incentive please try again later" })
            }

        }
        else {

            return res.send({ success: false, message: "All field are reqired please try again later!" })

        }

    } catch (error) {
        console.error('Error updating incentive:', error);
        res.status(500).json({ success: false, message: 'Trouble in  updating Incetive! Please contact admin.' });
    }
});

DepartmentRouter.delete('/delete-Incentive/:id', async (req, res) => {
    try {
        const id = Number(req.params.id)
        console.log("id",id)
        if (id) {
            const isFindIncetiveID = await IncentiveModel.findOne({ id: id })
            if (isFindIncetiveID) {
                const deleteIncentive = await IncentiveModel.deleteOne({ id: isFindIncetiveID.id })
                if (deleteIncentive) {
                    return res.send({ success: true, message: "Incentive deleted succssfully" })
                }
                else {
                    return res.send({ success: false, message: "Failed to incenive pleasetry again later!" })
                }
            }
            else {
                return res.send({ success: false, message: "Incentive data can not find please try again later!" })
            }

        }
        else {
            return res.send({ success: false, message: "All required field is required please try agin later!" })
        }

    }
    catch (error) {
        console.error('Error delete incentive:', error);
        res.status(500).json({ success: false, message: 'Trouble in delete Incetive! Please contact admin.' });
    }
})

DepartmentRouter.post('/Create-Deduction', async (req, res) => {
    try {
        const { deduction } = req.body
        const lastDept = await DeductionModel.findOne().sort({ id: -1 });
        const newId = lastDept ? lastDept.id + 1 : 1;
        if (deduction) {
            const isDeduction = await DeductionModel.findOne({ Deduction: deduction })
            if (isDeduction) {
                return res.send({ success: false, message: "the Deduction already exits" })
            }

            const createDeduction = new DeductionModel({
                id: newId,
                Deduction: deduction
            })
            const isSAVE = await createDeduction.save()
            if (isSAVE) {
                return res.send({ success: true, message: "Deduction created successfully!" })
            }
            else {
                return res.send({ success: false, message: "failed to create Incentive! please try again later" })
            }
        }
        else {
            return res.send({ success: false, message: "All field is required please try again later" })
        }
    }
    catch (err) {
        console.error("Error in Create Deduction:", err);
        return res.status(500).json({
            success: false,
            message: "Trouble in  Create Deduction! Please contact admin."
        })
    }
})

DepartmentRouter.get('/fetch-Deduction', async (req, res) => {
    try {
        const isFetchDeduction = await DeductionModel.find({})
        if (isFetchDeduction) {
            return res.send({ success: true, deduction: isFetchDeduction })
        }
        else {
            return res.send({ success: false, message: "Deduction can not find please try again!" })
        }
    }
    catch (err) {
        console.error("Error in fetch Deduction:", err);
        return res.status(500).json({
            success: false,
            message: "Trouble in  fetch Deduction! Please contact admin."
        })
    }
})

DepartmentRouter.put('/Update-Deduction/:id', async (req, res) => {
    try {
        const id = Number(req.params.id)
        const { deduction } = req.body;
        if (!deduction) {
            return res.status(400).json({ success: false, message: 'Invalid deduction ID or deduction' });
        }

        const isDeductionID = await DeductionModel.findOne({ id: Number(id) })
        if (isDeductionID) {
            const updateDeduction = await DeductionModel.updateOne({ id: Number(id) }, { $set: { Deduction: deduction } })
            if (updateDeduction) {
                return res.send({ success: true, message: "Deduction updated sucessfully" })
            }
            else {
                return res.send({ success: false, message: "failed to Deduction incentive please try again later" })
            }

        }
        else {

            return res.send({ success: false, message: "All field are reqired please try again later!" })

        }

    } catch (error) {
        console.error('Error updating Deduction:', error);
        res.status(500).json({ success: false, message: 'Trouble in  updating Deduction! Please contact admin.' });
    }
});

DepartmentRouter.delete('/delete-Deduction/:id', async (req, res) => {
    try {

        const id = Number(req.params.id)
        if (id) {
            const isFindDeductionID = await DeductionModel.findOne({ id: id })
            if (isFindDeductionID) {
                const deleteDesuction = await DeductionModel.deleteOne({ id: isFindDeductionID.id })
                if (deleteDesuction) {
                    return res.send({ success: true, message: "Deduction deleted succssfully" })
                }
                else {
                    return res.send({ success: false, message: "Failed to deduction pleasetry again later!" })
                }
            }
            else {
                return res.send({ success: false, message: "Deduction data can not find please try again later!" })
            }

        }
        else {
            return res.send({ success: false, message: "All required field is required please try agin later!" })
        }

    }
    catch (error) {
        console.error('Error delete Deduction:', error);
        res.status(500).json({ success: false, message: 'Trouble in delete Deduction! Please contact admin.' });
    }
})

DepartmentRouter.delete('/delete-department', async (req, res) => {
    try {
        const id = Number(req.query.id);

        if (isNaN(id)) {
            return res.status(400).send({ success: false, message: "ID not provided" });
        }

        const findDepartment = await DepartmentModel.findOne({ id: id });

        if (!findDepartment) {
            return res.status(404).send({ success: false, message: "Department not found" });
        }

        const deleteDepartment = await DepartmentModel.deleteOne({ id: findDepartment.id });

        if (deleteDepartment) {
            return res.send({ success: true, message: "Department deleted successfully" });
        } else {
            return res.send({ success: false, message: "Failed to delete department" });
        }

    } catch (err) {
        console.error('Delete error:', err);
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

DepartmentRouter.delete('/delete-designation', async (req, res) => {
    try {
        const id = Number(req.query.id);

        if (isNaN(id)) {
            return res.status(400).send({ success: false, message: "ID not provided" });
        }

        const findDesignation = await DepartmentAndSupTitleModel.findOne({ id: id });

        if (!findDesignation) {
            return res.status(404).send({ success: false, message: "designation not found" });
        }

        const deleteDesignation = await DepartmentAndSupTitleModel.deleteOne({ id: findDesignation.id });

        if (deleteDesignation) {
            return res.send({ success: true, message: "designation deleted successfully" });
        } else {
            return res.send({ success: false, message: "Failed to delete designation" });
        }

    } catch (err) {
        console.error('Delete error:', err);
        res.status(500).json({ success: false, message: 'Server error' });
    }
});


DepartmentRouter.post('/Create-Revised-Reason', async (req, res) => {
    try {
        const { revisedReason } = req.body
        const lastRevs = await RevisedModel.findOne().sort({ id: -1 });
        const newId = lastRevs ? lastRevs.id + 1 : 1;
        console.log("department", revisedReason)
        if (revisedReason) {
            const isRevised = await RevisedModel.findOne({ revisedReason: revisedReason })
            if (isRevised) {
                return res.send({ success: false, message: "The revised reason already exits" })
            }

            const createRevised = new RevisedModel({
                id: newId,
                revisedReason: revisedReason
            })
            const isSAVE = await createRevised.save()
            if (isSAVE) {
                return res.send({ success: true, message: "Revised reason created successfully!" })
            }
            else {
                return res.send({ success: false, message: "failed to create revised reason! please try again later" })
            }
        }
        else {
            return res.send({ success: false, message: "All field is required please try again later" })
        }
    }
    catch (err) {
        console.error("Error in Create revised reason:", err);
        return res.status(500).json({
            success: false,
            message: "Trouble in  Create revised reason! Please contact admin."
        })
    }
})

DepartmentRouter.get('/fetch-Revised-Reason', async (req, res) => {
    try {

        const isRevised = await RevisedModel.find({})
        if (isRevised) {
            return res.send({ success: true, revisedReason: isRevised })
        }
        else {
            return res.send({ success: false, message: "can not find please try again!" })
        }
    }
    catch (err) {
        console.error("Error in fetch revised reason", err);
        return res.status(500).json({
            success: false,
            message: "Trouble in fetch revised reason! Please contact admin."
        })
    }
})


DepartmentRouter.delete('/delete-revisedReason', async (req, res) => {
    try {
        const id = Number(req.query.id);

        if (isNaN(id)) {
            return res.status(400).send({ success: false, message: "ID not provided" });
        }

        const findRevisedReason = await RevisedModel.findOne({ id: id });

        if (!findRevisedReason) {
            return res.status(404).send({ success: false, message: "Revised reason not found" });
        }

        const deleteRevisedReason = await RevisedModel.deleteOne({ id: findRevisedReason.id });

        if (deleteRevisedReason) {
            return res.send({ success: true, message: "Revised reason deleted successfully" });
        } else {
            return res.send({ success: false, message: "Failed to delete revised reason" });
        }

    } catch (err) {
        console.log('Error occurred while attempting to delete the record:', err);
        return res.json({success: false,message: 'An unexpected server error occurred while deleting the record. Please try again later or contact support if the issue persists.',            
        });
    }    
});

DepartmentRouter.put('/update-revisedReason/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const { revisedReason } = req.body;
        const updated = await RevisedModel.findByIdAndUpdate(id, { revisedReason }, { new: true });
        return res.json({ message: 'Revised reason updated successfully', data: updated });
    } catch (err) {
        console.log('Error occurred while attempting to Updated the record:', err);
        return res.json({
            success: false, message: 'An unexpected server error occurred while updated the record. Please try again later or contact support if the issue persists.'}) 
        }  
    
});

DepartmentRouter.post('/create-location',isAuth, async (req,res)=>{
    try{

        const { jobLocation } = req.body
        const lastDept = await JobLoactionModel.findOne().sort({ id: -1 });
        const newId = lastDept ? lastDept.id + 1 : 1;
        if (jobLocation) {
            const isJobLoaction = await JobLoactionModel.findOne({ jobLocation: jobLocation })
            if (isJobLoaction) {
                return res.send({ success: false, message: "The JobLoaction already exits" })
            }
            const createJobLocation = new JobLoactionModel({
                id: newId,
                jobLocation: jobLocation
            })
            const isSAVE = await createJobLocation.save()
            if (isSAVE) {
                return res.send({ success: true, message: "JobLoaction created successfully!" })
            }
            else {
                return res.send({ success: false, message: "failed to create JobLoaction! please try again later" })
            }
        }
        else {
            return res.send({ success: false, message: "All field is required please try again later" })
        }

    }
    catch(err){ 
        console.error("Error creating job location:", err);
        return res.json({ message: "Server error" });
    }
})

DepartmentRouter.get('/fetch-JobLocation',isAuth, async (req, res) => {
    try {
        const isJobLoaction = await JobLoactionModel.find({})
        if (isJobLoaction) {
            return res.send({ success: true, jobLocation: isJobLoaction })
        }
        else {
            return res.send({ success: false, message: "JobLocation can not find please try again!" })
        }
    }
    catch (err) {
        console.error("Error in fetch JobLocation:", err);
        return res.status(500).json({
            success: false,
            message: "Trouble in  fetch JobLocation! Please contact admin."
        })
    }
})

DepartmentRouter.delete('/delete-location/:id', isAuth, async (req, res) => {
    try {
        const id = Number(req.params.id)
        if (id) {
            const isFindJobLoactionID = await JobLoactionModel.findOne({ id: id })
            if (isFindJobLoactionID) {
                const deleteJobLoaction = await JobLoactionModel.deleteOne({ id: isFindJobLoactionID.id })
                if (deleteJobLoaction) {
                    return res.send({ success: true, message: "Job Location deleted succssfully" })
                }
                else {
                    return res.send({ success: false, message: "Failed to Job Location pleasetry again later!" })
                }
            }
            else {
                return res.send({ success: false, message: "Job Location data can not find please try again later!" })
            }

        }
        else {
            return res.send({ success: false, message: "All required field is required please try agin later!" })
        }

    }
    catch (error) {
        console.error('Error delete Job Location:', error);
        res.status(500).json({ success: false, message: 'Trouble in delete Job Location! Please contact admin.' });
    }
})

DepartmentRouter.post('/create-leavingReason', isAuth, async (req, res) => {
    try {
        const { leavingData } = req.body
        console.log("leavinfData",leavingData)
        const lastDept = await LeavingReasonModel.findOne().sort({ id: -1 });
        const newId = lastDept ? lastDept.id + 1 : 1;
        if (leavingData) {
            const isleavingId = await LeavingReasonModel.findOne({ id : newId })
            if (isleavingId) {
                return res.send({ success: false, message: "This is already exits" })
            }
            const createLeavingReason = new LeavingReasonModel({
                id: newId,
                leavingReason : leavingData
            })
            const isSAVE = await createLeavingReason.save()
            if (isSAVE) {
                return res.send({ success: true, message: "leaving reason created successfully!" })
            }
            else {
                return res.send({ success: false, message: "failed to create leaving reason! please try again later" })
            }
        }
        else {
            return res.send({ success: false, message: "All field is required please try again later" })
        }

    }
    catch (err) {
        console.error("Error creating leaving reason:", err);
        return res.json({ message: "Server error" });
    }
})

DepartmentRouter.get('/fetch-leavingReason', isAuth, async (req, res) => {
    try {
        const isLeavingReason = await LeavingReasonModel.find({})
        if (isLeavingReason) {
            return res.send({ success: true, leavingReason: isLeavingReason })
        }
        else {
            return res.send({ success: false, message: "Leaving reason can not find please try again!" })
        }
    }
    catch (err) {
        console.error("Error in fetch leaving reason:", err);
        return res.status(500).json({
            success: false,
            message: "Trouble in  fetch leaving reason! Please contact admin."
        })
    }
})

DepartmentRouter.delete('/delete-leavingReason/:id', async (req, res) => {
    try {

        const id = Number(req.params.id)
        if (id) {
            const isFindLeaving = await LeavingReasonModel.findOne({ id: id })
            if (isFindLeaving) {
                const deleteLeaving = await LeavingReasonModel.deleteOne({ id: isFindLeaving.id })
                if (deleteLeaving) {
                    return res.send({ success: true, message: "Leaving reason deleted succssfully" })
                }
                else {
                    return res.send({ success: false, message: "Failed to Leaving reason pleasetry again later!" })
                }
            }
            else {
                return res.send({ success: false, message: "Leaving reason data can not find please try again later!" })
            }

        }
        else {
            return res.send({ success: false, message: "All required field is required please try agin later!" })
        }
    }
    catch (error) {
        console.error('Error delete leaving reason:', error);
        res.status(500).json({ success: false, message: 'Trouble in delete leaving reason! Please contact admin.' });
    }
})

DepartmentRouter.post('/create-reJoinReason', isAuth, async (req, res) => {
    try {
        const { reJoinData } = req.body
        console.log("leavinfData", reJoinData)
        const lastDept = await ReJoinReasonModel.findOne().sort({ id: -1 });
        const newId = lastDept ? lastDept.id + 1 : 1;
        if (reJoinData) {
            const isrejoinId = await ReJoinReasonModel.findOne({ id: newId })
            if (isrejoinId) {
                return res.send({ success: false, message: "This is already exits" })
            }
            const createReJoinReason = new ReJoinReasonModel({
                id: newId,
                reJoinReason: reJoinData
            })
            const isSAVE = await createReJoinReason.save()
            if (isSAVE) {
                return res.send({ success: true, message: "Re-join reason created successfully!" })
            }
            else {
                return res.send({ success: false, message: "failed to create re-join reason! please try again later" })
            }
        }
        else {
            return res.send({ success: false, message: "All field is required please try again later" })
        }

    }
    catch (err) {
        console.error("Error creating re-join reason:", err);
        return res.json({ message: "Server error" });
    }
}) 





DepartmentRouter.get('/fetch-rejoin-reason', isAuth, async (req, res) => {
    try {
        const isReJoinReason = await ReJoinReasonModel.find({})
        if (isReJoinReason) {
            return res.send({ success: true, reJoinReason: isReJoinReason })
        }
        else {
            return res.send({ success: false, message: "Re-Join reason can not find please try again!" })
        }
    }
    catch (err) {
        console.error("Error in fetch Re-Join reason:", err);
        return res.status(500).json({
            success: false,
            message: "Trouble in  fetch Re-Join reason! Please contact admin."
        })
    }
})



DepartmentRouter.delete('/delete-reJoinReason/:id', async (req, res) => { 
    try {
        const id = Number(req.params.id)
        if (id) {
            const isFindReJoin = await ReJoinReasonModel.findOne({ id: id })
            if (isFindReJoin) {
                const deleteReJoin = await ReJoinReasonModel.deleteOne({ id: isFindReJoin.id })
                if (deleteReJoin) {
                    return res.send({ success: true, message: "Re-Join reason deleted succssfully" })
                }
                else {
                    return res.send({ success: false, message: "Failed to Re-Join reason please try again later!" })
                }
            }
            else {
                return res.send({ success: false, message: "Leaving Re-Join data can not find please try again later!" })
            }
        }
        else {
            return res.send({ success: false, message: "All required field is required please try agin later!" })
        }
    }
    catch (error) {
        console.error('Error delete Re-Join reason:', error);
        res.status(500).json({ success: false, message: 'Trouble in delete Re-Join reason! Please contact admin.' });
    }
})
  

module.exports = DepartmentRouter