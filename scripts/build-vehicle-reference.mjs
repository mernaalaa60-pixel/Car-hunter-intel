import fs from "node:fs/promises";

const input = "data/reference/makes-models.csv";
const output = "data/reference/makes-models.json";
const csv = await fs.readFile(input, "utf8");

function parseCsv(text) {
  const rows = [];
  let row = [], field = "", quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') { field += '"'; i++; }
      else if (ch === '"') quoted = false;
      else field += ch;
    } else if (ch === '"' && field.length === 0) quoted = true;
    else if (ch === ",") { row.push(field); field = ""; }
    else if (ch === "\n") { row.push(field.replace(/\r$/, "")); rows.push(row); row = []; field = ""; }
    else field += ch;
  }
  if (field.length || row.length) { row.push(field.replace(/\r$/, "")); rows.push(row); }
  return rows;
}

const [header, ...rows] = parseCsv(csv);
const expected = ["make_group", "make", "model", "year_start", "year_end"];
if (JSON.stringify(header) !== JSON.stringify(expected)) {
  throw new Error("Unexpected vehicle taxonomy CSV header: " + header.join(","));
}
const vehicles = rows.filter(r => r.length >= 5 && r[1] && r[2]).map(r => ({
  makeGroup: r[0],
  make: r[1],
  model: r[2],
  yearStart: r[3] ? Number(r[3]) : null,
  yearEnd: r[4] ? Number(r[4]) : null
}));
if (vehicles.length < 1000) throw new Error("Vehicle taxonomy looks incomplete: " + vehicles.length);
await fs.writeFile(output, JSON.stringify(vehicles) + "\n");
console.log("Built " + vehicles.length + " vehicle make/model reference records.");
