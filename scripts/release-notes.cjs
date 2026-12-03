const fs=require("node:fs");
const version=require("../app.json").expo.version;
const lines=fs.readFileSync("CHANGELOG.md","utf8").split(/\r?\n/);
const start=lines.findIndex(line=>line.startsWith("## "+version+" ")||line==="## "+version);
if(start<0)throw Error("Faltan notas de cambios para "+version);
const section=lines.slice(start+1);const end=section.findIndex(line=>/^##\s/.test(line));
const notes=(end<0?section:section.slice(0,end)).join("\n").trim();
if(!notes)throw Error("Notas de cambios vacías");
fs.writeFileSync(process.argv[2],"## Qué cambió — ALFA "+version+"\n\n"+notes+"\n");
