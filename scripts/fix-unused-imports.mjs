/**
 * Phase 2: Fix remaining unused imports in multi-line import blocks.
 * Also handles: prefixing unused args with _, fixing catch vars, etc.
 */
import { readFileSync, writeFileSync } from 'fs';
import { execSync } from 'child_process';

const lintOutput = execSync('npm run lint 2>&1 || true', { encoding: 'utf-8', maxBuffer: 2 * 1024 * 1024 });

const lines = lintOutput.split('\n');
let currentFile = null;
const fileEdits = new Map();

for (const line of lines) {
  const fm = line.match(/^\.\/(src\/.+)$/);
  if (fm) { currentFile = fm[1]; continue; }
  if (!currentFile) continue;
  
  // Unused import/var
  const um = line.match(/^\s*(\d+):(\d+)\s+Error:\s+'(\w+)'\s+is\s+(defined but never used|assigned a value but never used)/);
  if (um) {
    if (!fileEdits.has(currentFile)) fileEdits.set(currentFile, []);
    fileEdits.get(currentFile).push({
      line: parseInt(um[1]),
      col: parseInt(um[2]),
      name: um[3],
      assigned: um[4].includes('assigned')
    });
  }
  
  // Unused arg: 'err' is defined but never used
  // Unused destructured: 'isDeleting' is assigned a value but never used. Allowed unused elements of array destructuring
  const dm = line.match(/^\s*(\d+):(\d+)\s+Error:\s+'(\w+)'\s+is\s+defined but never used\.\s+Allowed unused args/);
  if (dm) {
    if (!fileEdits.has(currentFile)) fileEdits.set(currentFile, []);
    fileEdits.get(currentFile).push({
      line: parseInt(dm[1]),
      col: parseInt(dm[2]),
      name: dm[3],
      isArg: true
    });
  }
}

console.log(`Processing ${fileEdits.size} files...`);

for (const [file, edits] of fileEdits) {
  let content = readFileSync(file, 'utf-8');
  const srcLines = content.split('\n');
  let changed = false;
  
  // Process edits sorted by line desc
  edits.sort((a, b) => b.line - a.line);
  
  for (const edit of edits) {
    const lineIdx = edit.line - 1;
    const line = srcLines[lineIdx];
    if (!line) continue;
    
    if (edit.isArg || edit.assigned) {
      // Prefix with _ if not already prefixed
      if (!edit.name.startsWith('_')) {
        // For array destructuring like [isDeleting, setIsDeleting]
        const newLine = line.replace(new RegExp(`\\b${edit.name}\\b`), `_${edit.name}`);
        if (newLine !== line) {
          srcLines[lineIdx] = newLine;
          changed = true;
          console.log(`  ${file}:${edit.line} → _${edit.name}`);
        }
      }
      continue;
    }
    
    // Import removal - check if this is part of a multi-line import
    // Strategy: find the full import block, remove the identifier, clean up
    
    // Check if line contains the import name
    if (line.includes(edit.name)) {
      let newLine = line;
      
      // Pattern: "  VarName," or "  VarName, " (standalone on a line in multi-line import)
      if (new RegExp(`^\\s*${edit.name}\\s*,?\\s*$`).test(line)) {
        srcLines.splice(lineIdx, 1);
        changed = true;
        console.log(`  ${file}:${edit.line} removed line (${edit.name})`);
        continue;
      }
      
      // Pattern: in a line with other imports "  A, VarName, B,"
      newLine = newLine.replace(new RegExp(`\\s*${edit.name}\\s*,`), '');
      if (newLine === line) {
        newLine = line.replace(new RegExp(`,\\s*${edit.name}`), '');
      }
      
      if (newLine !== line) {
        // Clean up "import {  } from" case
        if (/\{\s*\}/.test(newLine)) {
          srcLines.splice(lineIdx, 1);
          console.log(`  ${file}:${edit.line} removed empty import`);
        } else {
          srcLines[lineIdx] = newLine;
          console.log(`  ${file}:${edit.line} removed '${edit.name}'`);
        }
        changed = true;
      }
    }
  }
  
  if (changed) {
    writeFileSync(file, srcLines.join('\n'));
  }
}

console.log('\n✅ Phase 2 complete.');
