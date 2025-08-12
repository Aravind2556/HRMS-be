const Express = require('express');
const cors = require('cors');
const Mongoose = require('mongoose');
const upload  = require("./middleware/upload");
const Session = require('express-session');
const AuthRouter = require('./routes/AuthRouter');
const EmployeeRouter = require('./routes/CreateEmployee')
const DepartmentRouter = require('./routes/CreateJobs')
const salaryProcessingRouter = require('./routes/SalaryProcessing/ProcessingSalary')
const SalarySlipRouter = require('./routes/SalarySlip/SalarySlip')
const PricingRouter = require('./routes/PricingOfferRouter')
const MongoDbSession = require('connect-mongodb-session')(Session);
const path = require('path');
require('dotenv').config();

const app = Express();
const port = process.env.Port || 4000; 


app.use(Express.static('public'))
app.use(Express.json({ limit: '500mb' }));
app.use(Express.urlencoded({ extended: true, limit: '500mb' }));

app.use('/uploads', Express.static(path.join(__dirname, 'uploads')));
app.set('trust proxy' ,1 )

// CORS setup (if you're using frontend from different origin)
app.use(cors({
    origin: ['http://localhost:3000', 'http://localhost:3001', 'https://san-hrms.vercel.app', 'http://192.168.0.43:3000', 'https://1l7nsnc7-3000.inc1.devtunnels.ms', 'http://192.168.84.98:3000', 'https://5cft2b2h-3000.inc1.devtunnels.ms','https://f1bw9grv-3000.inc1.devtunnels.ms'],
  credentials: true
}));

app.listen(port, () => {
    console.log(`Server is running on port ${port}`); 
})

Mongoose.connect(process.env.MongoDBURI)
.then(()=>{
    console.log('MongoDB connected succesfully!');
})
.catch((err)=>{
    console.log("Error in connecting to MongoDB:",err);
})

const store = new MongoDbSession({
    uri: process.env.MongoDBURI,
    collection: 'sessions'
})

app.use(Session({
    secret: process.env.SessionKey,
    resave: false,
    saveUninitialized: false,
    store: store,
    cookie: {
        secure: true,
        httpOnly: false,
        sameSite: 'none'
    }
}))

app.use(AuthRouter)
app.use(EmployeeRouter)
app.use(DepartmentRouter)
app.use(salaryProcessingRouter)
app.use(SalarySlipRouter)
app.use(PricingRouter)



