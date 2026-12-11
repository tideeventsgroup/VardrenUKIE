/** Quote cells and prevent spreadsheet software from interpreting user content as formulas. */
export function csvCell(value:unknown):string{
  let text=String(value??"");
  if(/^[\u0000-\u0020]*[=+@-]/.test(text)||/^[\t\r\n]/.test(text))text="'"+text;
  return '"'+text.replaceAll('"','""')+'"';
}
export function toCsv(rows:unknown[][]):string{return "\ufeff"+rows.map((row)=>row.map(csvCell).join(",")).join("\r\n");}
