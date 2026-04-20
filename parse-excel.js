const XLSX = require('xlsx');
const fs = require('fs');

const excelFilePath = '2025-08-30【安徽仁洁智能科技有限公司PLM项目】项目计划 V2.2(1).xlsx';

try {
    console.log('开始解析Excel文件...');
    
    // 读取Excel文件
    const workbook = XLSX.readFile(excelFilePath);
    
    // 获取所有工作表名称
    console.log('工作表名称:', workbook.SheetNames);
    
    // 遍历所有工作表
    workbook.SheetNames.forEach(sheetName => {
        console.log(`\n=== 工作表: ${sheetName} ===`);
        
        const worksheet = workbook.Sheets[sheetName];
        
        // 将工作表转换为JSON数据
        const jsonData = XLSX.utils.sheet_to_json(worksheet);
        
        console.log(`数据行数: ${jsonData.length}`);
        
        if (jsonData.length > 0) {
            // 输出第一行数据，查看列名和数据格式
            console.log('\n第一行数据:');
            console.log(JSON.stringify(jsonData[0], null, 2));
            
            // 输出所有列名
            console.log('\n列名:');
            console.log(Object.keys(jsonData[0]));
            
            // 输出所有数据
            console.log('\n所有数据:');
            console.log(JSON.stringify(jsonData, null, 2));
        } else {
            console.log('该工作表没有数据');
        }
    });
    
    console.log('\n解析完成！');
    
} catch (error) {
    console.error('解析Excel文件时出错:', error);
}