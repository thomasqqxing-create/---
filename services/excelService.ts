import * as XLSX from 'xlsx';
import { Participant, Winner } from '../types';

export const parseExcel = (file: File): Promise<Participant[]> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = e.target?.result;
        const workbook = XLSX.read(data, { type: 'binary' });
        const sheetName = workbook.SheetNames[0];
        const sheet = workbook.Sheets[sheetName];
        const json = XLSX.utils.sheet_to_json(sheet) as any[];

        const participants: Participant[] = json.map((row, index) => ({
          id: row['ID'] ? String(row['ID']) : `auto-${Date.now()}-${index}`,
          name: row['Name'] || row['姓名'] || 'Unknown',
          department: row['Department'] || row['部门'] || '',
        })).filter(p => p.name !== 'Unknown');

        resolve(participants);
      } catch (err) {
        reject(err);
      }
    };
    reader.onerror = (err) => reject(err);
    reader.readAsBinaryString(file);
  });
};

export const exportWinners = (winners: Winner[]) => {
  const ws = XLSX.utils.json_to_sheet(winners.map(w => ({
    ID: w.id,
    Name: w.name,
    Department: w.department,
    Prize: w.prizeLevel,
    Time: new Date(w.wonAt).toLocaleString()
  })));
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Winners");
  XLSX.writeFile(wb, `Lottery_Results_${new Date().toISOString().slice(0,10)}.xlsx`);
};