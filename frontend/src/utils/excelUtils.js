import * as XLSX from "xlsx";


export const exportToExcel = (data, fileName = "export", sheetName = "Sheet1") => {
    if (!data || data.length === 0) {
        return;
    }
    
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.json_to_sheet(data);
    
    const keys = Object.keys(data[0] || {});
    const wscols = keys.map(key => {
        let maxLen = key.length;
        data.forEach(row => {
            const val = row[key] !== null && row[key] !== undefined ? String(row[key]) : "";
            if (val.length > maxLen) {
                maxLen = val.length;
            }
        });
        return { wch: Math.min(maxLen + 2, 50) };
    });
    ws["!cols"] = wscols;

    XLSX.utils.book_append_sheet(wb, ws, sheetName);

    XLSX.writeFile(wb, `${fileName}.xlsx`);
};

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

export const importFromExcel = (file) => {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();

        reader.onload = (e) => {
            try {
                const data = new Uint8Array(e.target.result);
                const wb = XLSX.read(data, { type: "array" });
                const sheetName = wb.SheetNames[0];
                const ws = wb.Sheets[sheetName];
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
