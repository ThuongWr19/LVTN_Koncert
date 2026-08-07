import * as XLSX from "xlsx";

/**
 * Export a JSON array to an Excel file
 * @param {Array} data - Array of objects to export
 * @param {String} fileName - Name of the output file (without extension)
 * @param {String} sheetName - Name of the sheet
 */
export const exportToExcel = (data, fileName = "export", sheetName = "Sheet1") => {
    if (!data || data.length === 0) {
        return;
    }
    
    // 1. Tạo workbook mới
    const wb = XLSX.utils.book_new();
    // 2. Chuyển đổi mảng JSON thành sheet
    const ws = XLSX.utils.json_to_sheet(data);
    
    // Tự động điều chỉnh độ rộng cột dựa trên nội dung lớn nhất
    const keys = Object.keys(data[0] || {});
    const wscols = keys.map(key => {
        let maxLen = key.length;
        data.forEach(row => {
            const val = row[key] !== null && row[key] !== undefined ? String(row[key]) : "";
            if (val.length > maxLen) {
                maxLen = val.length;
            }
        });
        return { wch: Math.min(maxLen + 2, 50) }; // Capped at 50 to avoid excessively wide columns
    });
    ws["!cols"] = wscols;

    // 3. Thêm sheet vào workbook
    XLSX.utils.book_append_sheet(wb, ws, sheetName);
    // 4. Ghi file và tải xuống
    XLSX.writeFile(wb, `${fileName}.xlsx`);
};

/**
 * Export multiple sheets to a single Excel file
 * @param {Array} sheetsData - Array of objects: [{ sheetName: "name", data: [objects] }]
 * @param {String} fileName - Name of the output file (without extension)
 */
export const exportMultipleSheetsToExcel = (sheetsData, fileName = "export") => {
    if (!sheetsData || sheetsData.length === 0) return;
    
    const wb = XLSX.utils.book_new();
    
    sheetsData.forEach(sheet => {
        if (!sheet.data || sheet.data.length === 0) return;
        const ws = XLSX.utils.json_to_sheet(sheet.data);
        
        const keys = Object.keys(sheet.data[0] || {});
        const wscols = keys.map(key => {
            let maxLen = key.length;
            sheet.data.forEach(row => {
                const val = row[key] !== null && row[key] !== undefined ? String(row[key]) : "";
                if (val.length > maxLen) {
                    maxLen = val.length;
                }
            });
            return { wch: Math.min(maxLen + 2, 50) };
        });
        ws["!cols"] = wscols;
        
        XLSX.utils.book_append_sheet(wb, ws, sheet.sheetName || "Sheet");
    });
    
    XLSX.writeFile(wb, `${fileName}.xlsx`);
};

/**
 * Import data from an Excel file
 * @param {File} file - The Excel file from input type="file"
 * @returns {Promise<Array>} Promise resolving to an array of objects
 */
export const importFromExcel = (file) => {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();

        reader.onload = (e) => {
            try {
                const data = new Uint8Array(e.target.result);
                const wb = XLSX.read(data, { type: "array" });
                
                // Đọc sheet đầu tiên
                const sheetName = wb.SheetNames[0];
                const ws = wb.Sheets[sheetName];
                
                // Chuyển sheet thành mảng JSON
                const jsonData = XLSX.utils.sheet_to_json(ws);
                resolve(jsonData);
            } catch (error) {
                reject(error);
            }
        };

        reader.onerror = (error) => {
            reject(error);
        };

        reader.readAsArrayBuffer(file);
    });
};
