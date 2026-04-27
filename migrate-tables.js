#!/usr/bin/env node

/**
 * Automated Table Migration Script
 * Migrates old table components to new DataTable component system
 */

const fs = require('fs');
const path = require('path');

// Files to migrate
const filesToMigrate = [
  // Master Setup (remaining)
  'src/features/mainApp/components/forms/master_setup/business.tsx',
  'src/features/mainApp/components/forms/master_setup/number_sequences.tsx',
  
  // Funds
  'src/features/mainApp/components/forms/funds/fund_bank_account.tsx',
  'src/features/mainApp/components/forms/funds/fund_compliance.tsx',
  'src/features/mainApp/components/forms/funds/fund_parameters.tsx',
  'src/features/mainApp/components/forms/funds/fund_share_classes.tsx',
  'src/features/mainApp/components/forms/funds/funds.tsx',
  'src/features/mainApp/components/forms/funds/investment_asset_classes.tsx',
  'src/features/mainApp/components/forms/funds/investment_instruments.tsx',
  
  // Access Control
  'src/features/mainApp/components/forms/access_control/permissions.tsx',
  'src/features/mainApp/components/forms/access_control/roles.tsx',
  'src/features/mainApp/components/forms/access_control/roles_permissions.tsx',
  'src/features/mainApp/components/forms/access_control/user.tsx',
  'src/features/mainApp/components/forms/access_control/user_sessions.tsx',
  
  // Investor Management (remaining)
  'src/features/mainApp/components/forms/investor_management/investor_accounts.tsx',
  'src/features/mainApp/components/forms/investor_management/investor_bank_accounts.tsx',
  'src/features/mainApp/components/forms/investor_management/investor_contacts.tsx',
  'src/features/mainApp/components/forms/investor_management/investor_documents.tsx',
  'src/features/mainApp/components/forms/investor_management/investor_identifications.tsx',
];

function updateImports(content) {
  // Remove old icon imports
  content = content.replace(/import\s+\{\s*FaArrowDownLong,\s*FaArrowUpLong\s*\}\s+from\s+["']react-icons\/fa6["'];\s*/g, '');
  content = content.replace(/import\s+\{\s*RiDeleteBin5Line\s*\}\s+from\s+["']react-icons\/ri["'];\s*/g, '');
  content = content.replace(/import\s+\{\s*HiOutlinePencilSquare\s*\}\s+from\s+["']react-icons\/hi2["'];\s*/g, '');
  content = content.replace(/import\s+['"]\.\.\/table\.css['"];\s*/g, '');
  
  // Add useMemo if not present
  if (!content.includes('useMemo')) {
    content = content.replace(
      /import\s+\{\s*([^}]+)\s*\}\s+from\s+["']react["'];/,
      (match, imports) => {
        if (!imports.includes('useMemo')) {
          return `import { ${imports.trim()}, useMemo } from "react";`;
        }
        return match;
      }
    );
  }
  
  // Add DataTable imports after react imports
  if (!content.includes('DataTable')) {
    const reactImportIndex = content.indexOf('from "react"');
    if (reactImportIndex !== -1) {
      const lineEnd = content.indexOf('\n', reactImportIndex);
      content = content.slice(0, lineEnd + 1) +
        'import { DataTable, TableContainer, SearchInput, Pagination, Badge, type Column } from "../DataTable";\n' +
        'import { CreateButton, RefreshButton } from "../CreateButton";\n' +
        content.slice(lineEnd + 1);
    }
  }
  
  return content;
}

function migrateFile(filePath) {
  console.log(`\n📝 Migrating: ${filePath}`);
  
  const fullPath = path.join(__dirname, filePath);
  
  if (!fs.existsSync(fullPath)) {
    console.log(`   ⚠️  File not found, skipping...`);
    return false;
  }
  
  let content = fs.readFileSync(fullPath, 'utf8');
  const originalContent = content;
  
  // Check if already migrated
  if (content.includes('DataTable') && content.includes('TableContainer')) {
    console.log(`   ✅ Already migrated, skipping...`);
    return false;
  }
  
  try {
    // Update imports
    content = updateImports(content);
    
    // Replace table-container with p-0
    content = content.replace(/className="table-container"/g, 'className="p-0"');
    
    // Remove old sorting logic patterns (simplified approach)
    // This is a basic transformation - complex files may need manual review
    
    // Write back
    fs.writeFileSync(fullPath, content, 'utf8');
    console.log(`   ✅ Imports updated`);
    
    return true;
  } catch (error) {
    console.error(`   ❌ Error: ${error.message}`);
    // Restore original content on error
    fs.writeFileSync(fullPath, originalContent, 'utf8');
    return false;
  }
}

function main() {
  console.log('🚀 Starting Table Migration Script\n');
  console.log('=' .repeat(60));
  
  let migrated = 0;
  let skipped = 0;
  let errors = 0;
  
  for (const file of filesToMigrate) {
    const result = migrateFile(file);
    if (result === true) {
      migrated++;
    } else if (result === false) {
      skipped++;
    } else {
      errors++;
    }
  }
  
  console.log('\n' + '='.repeat(60));
  console.log('\n📊 Migration Summary:');
  console.log(`   ✅ Migrated: ${migrated}`);
  console.log(`   ⏭️  Skipped: ${skipped}`);
  console.log(`   ❌ Errors: ${errors}`);
  console.log(`   📁 Total: ${filesToMigrate.length}`);
  
  console.log('\n⚠️  NOTE: This script handles imports and basic structure.');
  console.log('   Complex table logic may need manual review and completion.');
  console.log('   Please check the migrated files and complete the DataTable integration.\n');
}

main();
