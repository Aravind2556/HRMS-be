// utils/pdfAndMailer.js
const fs = require('fs');
const path = require('path');
const nodemailer = require('nodemailer');
const puppeteer = require('puppeteer');
require('dotenv').config();

const generatePaySlipHTML = (employeeData, month, year, employeeInformation) => {

    const monthNames = {
        1: "January", 2: "February", 3: "March", 4: "April",
        5: "May", 6: "June", 7: "July", 8: "August",
        9: "September", 10: "October", 11: "November", 12: "December"
    };

    const monthName = monthNames[month];

    if (!monthName) {
        throw new Error(`Invalid month number: ${month}`);
    }

    // ✅ Correct: Check if logo file exists first
    const logoPath = path.join(__dirname, '..', '..','..', 'public', 'logo.png');
    if (!fs.existsSync(logoPath)) {
        console.error("Logo image not found at:", logoPath);
        throw new Error("Logo image not found.");
    }

    // ✅ Then read the logo after ensuring it exists
    const logoBase64 = fs.readFileSync(logoPath).toString('base64');
    const logoDataUrl = `data:image/png;base64,${logoBase64}`;


    function convertNumberToWords(amount) {
        const a = [
            '', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven',
            'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen',
            'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'
        ];
        const b = [
            '', '', 'Twenty', 'Thirty', 'Forty', 'Fifty',
            'Sixty', 'Seventy', 'Eighty', 'Ninety'
        ];

        const numToWords = (num) => {
            if ((num = num.toString()).length > 9) return 'Overflow';
            const n = ('000000000' + num).substr(-9).match(/^(\d{2})(\d{2})(\d{2})(\d{1})(\d{2})$/);
            if (!n) return; let str = '';
            str += (n[1] != 0) ? (a[Number(n[1])] || b[n[1][0]] + ' ' + a[n[1][1]]) + ' Crore ' : '';
            str += (n[2] != 0) ? (a[Number(n[2])] || b[n[2][0]] + ' ' + a[n[2][1]]) + ' Lakh ' : '';
            str += (n[3] != 0) ? (a[Number(n[3])] || b[n[3][0]] + ' ' + a[n[3][1]]) + ' Thousand ' : '';
            str += (n[4] != 0) ? (a[Number(n[4])] || b[n[4][0]] + ' ' + a[n[4][1]]) + ' Hundred ' : '';
            str += (n[5] != 0) ? ((str != '') ? 'and ' : '') +
                (a[Number(n[5])] || b[n[5][0]] + ' ' + a[n[5][1]]) + ' ' : '';
            return str.trim();
        };

        return numToWords(amount);
    }

    const amountInWords = convertNumberToWords(Math.round(employeeData.netPay));

    const dateConvert = new Date(employeeData.dateOfJoining);
    const day = dateConvert.getDate().toString().padStart(2, '0');
    const months = (dateConvert.getMonth() + 1).toString().padStart(2, '0');
    const years = dateConvert.getFullYear();
    const formattedDate = `${day}-${months}-${years}`;

    const formatAadhaar = (aadhaar) => {
        return aadhaar?.replace(/(\d{4})(?=\d)/g, '$1 ').trim();
    };

    const formatIndianCurrency = (num) => {
        const truncated = Math.floor(num * 100) / 100;
        return truncated.toLocaleString('en-IN', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        });
      };

    const formatIndianRuees = (num) => {
        return num.toLocaleString('en-IN');
    };

    const deductionRows = (employeeData.deduction || [])
        .map(ded => {
            return `
  <tr> 
    <td class="pl-10">${ded.reason}</td>
    <td class="px-2">:</td>
    <td class="text-right">${ded.amount > 0 ? formatIndianCurrency(ded.amount) : ''}</td>
  </tr>
`;
        })
    .join('');

    const incentiveRows = (employeeData.incentive || [])
        .map(inc => {
            return `
       <tr> 
       <td class="pl-10">${inc.reason}</td>
       <td class="px-2">:</td>
       <td class="text-right">${inc.amount > 0 ? formatIndianCurrency(inc.amount) : ''}</td>
       </tr>
        `;
        })
        .join('');
    
    let finalSettlementBanner = '';
    if (employeeData?.isSettlement) {
        finalSettlementBanner = ''
    }
    else if((employeeInformation?.isFinalSettlement || employeeData?.isprocess)){
        finalSettlementBanner = `
            <div style="
                position: absolute;
                top: 41%;
                left: 50%;
                transform: translate(-50%, -50%) rotate(-30deg);
                z-index: 1000;
                width: 90%;
                text-align: center;
                pointer-events: none;
            ">
                <p style="
                    color: #e3342f;
                    font-size: 48px;
                    font-weight: bold;
                    letter-spacing: 2px;
                    opacity: 0.2;
                    background: none;
                    border: none;
                    text-shadow: 2px 2px 8px #fff;
                ">
                    PROVISIONAL
                </p>
                <p style="
                    color: #e3342f;
                    font-size: 48px;
                    font-weight: bold;
                    letter-spacing: 2px;
                    opacity: 0.2;
                    background: none;
                    border: none;
                    text-shadow: 2px 2px 8px #fff;
                ">
                    FINAL SETTLEMENT
                </p>
            </div>
        `;
        } 
        
    let finalPayslip = '';
    if (!employeeData?.isprocess) {
        finalPayslip = 'Payslip'
    }
    else if (employeeData?.isprocess && !employeeData?.isSettlement){
        finalPayslip = 'Payslip'
    }
    else{
        finalPayslip = 'Full & Final Settlement'
    }

    return `
        <!DOCTYPE html>
        <html lang="en">
        <head>
            <meta charset="UTF-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <title>Payspp - Oct 2024</title>
            <script src="https://cdn.tailwindcss.com"></script>
            <style>
                .label{
                    font-size: 12px;
                }
                .input{
                    font-size: 11.5px;
                }
            </style>
        </head>
        <body class="w-[793.7007874px] h-[1122.519685px] bg-white pl-[96px] pr-[66px] py-[66px] flex gap-8 flex-col font-medium">
           <div>${finalSettlementBanner}</div>
            <!-- PAY SLIP -->
            <p class="font-bold text-[14px] uppercase">${finalPayslip} ${monthName || 'Month'} ${year || 'Year'}</p>

            <!-- SAN ENGINEERING SOLUTIONS --> 
            <div class="flex justify-between items-center">
                
                <div>
                    <p class="font-bold text-[12px] ">SAN ENGINEERING SOLUTIONS</p>
                    <p class="text-[11px] ">No. 29/3, KUBERALAKSHMI TOWERS, 3<sup>rd</sup> FLOOR,<br> OPP TO POST OFFICE, BUNGALOW
                        STREET,<br>PERUNDURAI – 638 052, ERODE DIST., TAMILNADU</p>
                </div>
                <img src=${logoDataUrl} class="h-[80px]" />
            </div>
            <!-- Employee Details -->
            <div>
                <p class=" label text-gray-700">NAME OF EMPLOYEE : <span class=" font-bold text-black uppercase">${employeeData.
            payslipHolderName || 'Employee_Name'}</span></p>
                <hr class="my-2 border-black">

                <div class="grid">

                    <div class="grid grid-cols-4 gap-4 pl-2 text-sm">
                        <div>
                            <p class="text-gray-700 label">Employee ID </p>
                            <p class="font-semibold text-black input uppercase">${employeeData.employeeId || 'Emp ID'}</p>
                        </div>

                        <div>
                            <p class="text-gray-700 label">Date of Joined</p>
                            <p class="font-semibold text-black input">${formattedDate || 'DOJ'}</p>
                        </div>
                        <div>
                            <p class="text-gray-700 label">Department</p>
                            <p class="font-semibold text-black input">${employeeData.department || 'Department_Name'}</p>
                        </div>
                        <div>
                            <p class="text-gray-700 label">Job Title </p>
                            <p class="font-semibold text-black input">${employeeData.designation || 'Designation'}</p>
                        </div>


                    </div>
                    <hr class="my-2 border-black ">


                    <div class="grid grid-cols-4 gap-4 pl-2">
                        <div>
                            <p class="text-gray-700 label">Payment Mode</p>
                            <p class="font-semibold text-black input">${'Bank'}</p>
                        </div>

                        <div>
                            <p class="text-gray-700 label">Name of the Bank </p>
                            <p class="font-semibold text-black input">${employeeData.bankName || 'Bank_Name'}</p>
                        </div>
                        <div>
                            <p class="text-gray-700 label">Bank IFSC</p>
                            <p class="font-semibold text-black input uppercase">${employeeData.ifscCode || 'IFSCcode'}</p>
                        </div>
                        <div>
                            <p class="text-gray-700 label">Bank Account No.</p>
                            <p class="font-semibold text-black input">${employeeData.accountNumber || 'Account_Number'}</p>
                        </div>
                    </div>
                    <hr class="my-2 border-black ">

                    <div class="grid grid-cols-4 pl-2 gap-4">
                        <div>
                            <p class="text-gray-700 label">UAN Number</p>
                            <p class="font-semibold text-black input">${employeeData.uanNumber || '-'}</p>
                        </div>

                        <div>
                            <p class="text-gray-700 label">ESIC Number</p>
                            <p class="font-semibold text-black input">${employeeData.esiNumber || '-'}</p>
                        </div>
                        <div>
                            <p class="text-gray-700 label">PAN Number</p>
                            <p class="font-semibold text-black input uppercase">${employeeData.panNumber || '-'}</p>
                        </div>
                        <div>
                            <p class="text-gray-700 label">Aadhaar Number</p>
                            <p class="font-semibold text-black input">${employeeData.aadharNumber ? formatAadhaar(employeeData.aadharNumber) : '-'}</p>
                        </div>
                    </div>
                </div>
                <hr class="my-2 border-black">

            </div>

            <!-- SALARY DETAILS -->
            <div>
                
                <p class="text-xs font-bold">SALARY DETAILS</p>

                <hr class="my-2  border-black">
                <div class="grid grid-cols-4 pl-2 gap-4">
                    <div>
                        <p class="text-gray-700 label">Actual Payable Days </p>
                        <p class="font-semibold text-black input pl-11">${employeeData.daysInMonth || 'Days'}</p>
                    </div>
                    <div>
                        <p class="text-gray-700 label text-center">Total Working Days</p>
                        <p class="font-semibold text-black input text-center">${employeeData.daysInMonth || 'Days'}</p>
                    </div>
                    <div>
                        <p class="text-gray-700 label text-center">Loss of Pay Days</p>
                        <p class="font-semibold text-black input text-center">${employeeData.entryLop ?? 'LOP'}</p>
                    </div>
                    <div>
                        <p class="text-gray-700 label text-center">Days Payable</p>
                        <p class="font-semibold text-black input text-center">${employeeData.totalWorkDays || 'Days'}</p>
                    </div>

                </div>

                <hr class="my-2  border-black">

                <div class="flex gap-20 items-start pl-2 my-3 text-[12px]">
                    <!-- Earnings -->
                    <table>
                        <tr>
                            <td colspan="2"><h1 class="font-bold">EARNINGS</h1></td>
                        </tr>
                        <tr>
                            <td class="pl-10">Basic</td>
                            <td class="px-2">:</td>
                            <td class="text-right">${formatIndianCurrency(employeeData.basicPay || 0.00)}</td>
                        </tr>
                        <tr>
                            <td class="pl-10">HRA</td>
                            <td class="px-2">:</td>
                            <td class="text-right">${formatIndianCurrency(employeeData.hraPay || 0.00)}</td>
                        </tr>
                        <tr>
                            <td class="pl-10">Conveyance Allowance</td>
                            <td class="px-2">:</td>
                            <td class="text-right">${formatIndianCurrency(employeeData.conveyancePay || 0.00)}</td>
                        </tr>

                        ${incentiveRows}
                        <tr>
                            <td>Total Earnings ( A )</td>
                            <td class="px-2">:</td>
                            <td class="input font-bold text-right">${formatIndianCurrency(employeeData.grossA || 0.00)}</td>
                        </tr>
                    </table>
                
                    <table>
                        <!-- contribution -->
                        <tr>
                            <td colspan="2"><h1 class="font-bold">CONTRIBUTION</h1></td>
                        </tr>
                        <tr>
                            <td class="pl-10">EPF Employee</td>
                            <td class="px-2">:</td>
                            <td class="text-right">${formatIndianCurrency(employeeData.epf || 0.00)}</td>
                        </tr>
                        <tr>
                            <td class="pl-10">ESI Employee</td>
                            <td class="px-2">:</td>
                            <td class="text-right">${formatIndianCurrency(employeeData.esi || 0.00)}</td>
                        </tr>
                        <tr>
                            <td>&nbsp;</td>
                        </tr>
                        <tr>
                            <td>Total Contribution ( B )</td>
                            <td class="px-2">:</td>
                            <td class="input font-bold text-right">${formatIndianCurrency(employeeData.grossB || 0.00)}</td>
                        </tr>
                        <tr>
                            <td>&nbsp;</td>
                        </tr>
                        <!-- taxes & contribution -->
                        <tr>
                            <td colspan="2"><h1 class="font-bold">TAXES & DEDUCTIONS</h1></td>
                        </tr>
                        <tr>
                            <td class="pl-10">TDS</td>
                            <td class="px-2">:</td>
                            <td class="text-right">${formatIndianCurrency(employeeData.tds || 0.00)}</td>
                        </tr>
                        <tr>
                            <td class="pl-10">Professional Tax</td>
                            <td class="px-2">:</td>
                            <td class="text-right">${formatIndianCurrency(employeeData.pt || 0.00)}</td>
                        </tr>

                        ${deductionRows}
                        <tr>
                            <td class="pl-10">Other Deductions</td>
                            <td class="px-2">:</td>
                            <td class="text-right">0.00</td>
                        </tr>
                        <tr>
                            <td>Total Taxes & Deductions ( C )</td>
                            <td class="px-2">:</td>
                            <td class="input font-bold text-right">${formatIndianCurrency(employeeData.grossC || 0.00)}</td>
                        </tr>
                        <tr>
                            <td>LOP Deducted</td>
                            <td class="px-2">:</td>
                            <td class="input text-right">${formatIndianCurrency(employeeData.lossAmount || 0.00)}</td>
                        </tr>
                    </table>

                </div>

                <div class="bg-gray-200 w-full p-5 mt-4 text-[14px]">
                    <div class="flex gap-2 mb-2">
                        <p class="">Net Salary Payable ( A – B – C ) : </p>
                        <p class="font-bold">INR ${formatIndianRuees(Math.round(employeeData.netPay || 0))}</p>
                    </div>
                    <div class="flex gap-2">
                        <p class=""> Net Salary in Words : </p>
                        <p class="font-bold">Rupees ${(amountInWords || 0)} only</p>
                    </div>
                </div>
            </div>


            <!--Note :  -->
            <div class="flex gap-10 text-[13px]">
                <p>Note :</p>
                <ol class="list-decimal text-gray-700 font-medium">
                    <li> All amount displayed in this pay-slip are INR.</li>
                    <li>This is computer generated statement, does not require signature</li>
                    <li>HR Help Desk – <a href="tel:+917418969679">+91 74189 69679</a></li>
                </ol>
            </div>
        </body>

        </html>
    `;
};

const generatePDF = async (htmlContent, pdfPath) => {
    const browser = await puppeteer.launch({ headless: true });
    const page = await browser.newPage();
    await page.setContent(htmlContent, { waitUntil: 'networkidle0' });

    const pdfBuffer = await page.pdf({ format: 'A4', printBackground: true });

    fs.writeFileSync(pdfPath, pdfBuffer); // ✅ Save PDF to file path

    await browser.close();
};
  

const sendEmailWithAttachment = async (to, pdfPath, employeeId, month, year, name, personalEmail) => {
    const transporter = nodemailer.createTransport({
        service: 'gmail',
        auth: {
            user: process.env.SMTP_EMAIL,
            pass: process.env.SMTP_PASSWORD // Use app password 
        }
    });


    const monthNames = {
        1: "January", 2: "February", 3: "March", 4: "April",
        5: "May", 6: "June", 7: "July", 8: "August",
        9: "September", 10: "October", 11: "November", 12: "December"
    };
    const monthName = monthNames[month];

    

    const htmlTemplate = `
    <!DOCTYPE html>
    <html lang="en">
      <head>
        <meta charset="UTF-8" />
        <meta name="viewport" content="width=device-width,initial-scale=1.0" />
        <title>Payslip for ${to}</title>
        <style>
          body {
            margin: 0;
            padding: 0;
            font-family: Arial, sans-serif;
            background-color: #ffffff;
            color: #333333;
          }
          .header {
            padding: 20px;
            text-align: center;
            color: #1B4D99;
          }
          .header img {
            height: 60px;
            margin-bottom: 10px;
          }
          .header h1 {
            margin: 0;
            font-size: 24px;
          }
          .content {
            padding: 20px;
          }
          .content p {
            line-height: 1.6;
          }
          .content ul {
            margin: 10px 0;
            padding-left: 20px;
          }
          .footer {
            background-color: #0081C6;
            padding: 10px;
            text-align: center;
            color: #ffffff;
            font-size: 14px;
          }
          .footer p {
            margin: 5px 0;
          }
          .note {
            font-size: 0.85em;
            color: #555555;
            margin-top: 30px;
          }
        </style>
      </head>
      <body>
        <div class="header">
          <!-- Reference embedded image by its CID -->
          <img src="cid:san-logo" alt="SAN Engineering Solutions" />
          <h1>Payslip for ${monthName}-${year}</h1>
        </div>
        <div class="content">
          <p>Dear ${name},</p>
          <p>
            Please find enclosed your payslip for the month of <strong>${monthName}-${year}</strong>.
            We suggest that you save it in your personal records for any future reference.
          </p>
          <p><strong>Important:</strong></p>
          <ul>
            <li>Please ensure that you check the entries in your payslip.</li>
            <li>
              For any queries or concerns, you may approach your HR Manager
              or Payroll Admin.
            </li>
          </ul>
          <p>Regards,<br/>SAN Engineering Solutions</p>
          <p class="note">
            This email was generated from the SAN Payroll Portal.
          </p>
        </div>
        <div class="footer">
          <p>&copy; SAN Engineering Solutions</p>
        </div>
      </body>
    </html>
    `;
  

    await transporter.sendMail({
        from: '"SAN Engineering Solutions" <your_email@gmail.com>',
        to,
        subject: `Payslip for ${monthName}-${year}`,
        text: `Payslip for ${to}\n\nDear ${name}, \n\nPlease find enclosed your payslip for the month of ${monthName}-${year}. We suggest that you save it for future reference.\n\nImportant: \n - Check entries in your payslip.\n - For queries, approach HR or Payroll Admin.\n\nRegards, \nSAN Engineering Solutions\n\n(This email was generated from the SAN Payroll Portal.)`,
        html : htmlTemplate,
        attachments: [
            {
                filename: `${employeeId}-${month}-${year}-Payslip.pdf`,
                path: pdfPath
            },
            {
               filename : 'logo.png',
               path :  path.join(__dirname, '..', '..', '..', 'public', 'logo.png'),
               cid: 'san-logo'
            }
        ]
    });
};


const generatePDFBuffer = async (htmlContent) => {
    const browser = await puppeteer.launch({
        headless: true,
        args: ['--no-sandbox', '--disable-setuid-sandbox']
    });

    const page = await browser.newPage();
    await page.setContent(htmlContent, { waitUntil: 'networkidle0' });

    const pdfBuffer = await page.pdf({ format: 'A4', printBackground: true});

    await browser.close();
    return pdfBuffer;
  };



module.exports = {
    generatePaySlipHTML,
    generatePDF,
    sendEmailWithAttachment,
    generatePDFBuffer
};
