const XLSX = require('xlsx');
const path = require('path');

const filePath = path.join(__dirname, '../2025-08-30【安徽仁洁智能科技有限公司PLM项目】项目计划 V2.2(1).xlsx');

try {
    const workbook = XLSX.readFile(filePath);
    const sheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[sheetName];
    const jsonData = XLSX.utils.sheet_to_json(worksheet);
    
    console.log('Sheet Name:', sheetName);
    console.log('Columns:', Object.keys(jsonData[0] || {}));
    console.log('First 3 rows:');
    console.log(JSON.stringify(jsonData.slice(0, 3), null, 2));
} catch (error) {
    console.error('Error reading Excel file:', error);
}