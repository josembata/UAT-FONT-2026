#!/usr/bin/env python3
"""
Automated Table Migration Script
Migrates old table components to new DataTable component system
"""

import os
import re
import sys
from pathlib import Path

# Files already migrated (skip these)
MIGRATED_FILES = {
    'src/features/mainApp/components/forms/investor_management/investors.tsx',
    'src/features/mainApp/components/forms/account_configuration/investor_statuses.tsx',
    'src/features/mainApp/components/forms/account_configuration/investor_types.tsx',
    'src/features/mainApp/components/forms/account_configuration/kyc_statuses.tsx',
    'src/features/mainApp/components/forms/account_configuration/risk_categories.tsx',
    'src/features/mainApp/components/forms/account_configuration/account_statuses.tsx',
    'src/features/mainApp/components/forms/account_configuration/document_types.tsx',
    'src/features/mainApp/components/forms/account_configuration/identification_types.tsx',
    'src/features/mainApp/components/forms/master_setup/system_modules.tsx',
    'src/features/mainApp/components/forms/master_setup/system_parameters.tsx',
    'src/features/mainApp/components/forms/master_setup/countries.tsx',
    'src/features/mainApp/components/forms/master_setup/currencies.tsx',
}

# Files to migrate
FILES_TO_MIGRATE = [
    # Master Setup (remaining)
    'src/features/mainApp/components/forms/master_setup/business.tsx',
    'src/features/mainApp/components/forms/master_setup/number_sequences.tsx',
    
    # Funds
    'src/features/mainApp/components/forms/funds/fund_bank_account.tsx',
    'src/features/mainApp/components/forms/funds/fund_compliance.tsx',
    'src/features/mainApp/components/forms/funds/fund_parameters.tsx',
    'src/features/mainApp/components/forms/funds/fund_share_classes.tsx',
    'src/features/mainApp/components/forms/funds/funds.tsx',
    'src/features/mainApp/components/forms/funds/investment_asset_classes.tsx',
    'src/features/mainApp/components/forms/funds/investment_instruments.tsx',
    
    # Access Control
    'src/features/mainApp/components/forms/access_control/permissions.tsx',
    'src/features/mainApp/components/forms/access_control/roles.tsx',
    'src/features/mainApp/components/forms/access_control/roles_permissions.tsx',
    'src/features/mainApp/components/forms/access_control/user.tsx',
    'src/features/mainApp/components/forms/access_control/user_sessions.tsx',
    
    # Investor Management (remaining)
    'src/features/mainApp/components/forms/investor_management/investor_accounts.tsx',
    'src/features/mainApp/components/forms/investor_management/investor_bank_accounts.tsx',
    'src/features/mainApp/components/forms/investor_management/investor_contacts.tsx',
    'src/features/mainApp/components/forms/investor_management/investor_documents.tsx',
    'src/features/mainApp/components/forms/investor_management/investor_identifications.tsx',
]

def update_imports(content):
    """Update imports to use new DataTable components"""
    
    # Remove old icon imports
    content = re.sub(r'import\s+\{\s*FaArrowDownLong,\s*FaArrowUpLong\s*\}\s+from\s+["\']react-icons/fa6["\'];\s*\n', '', content)
    content = re.sub(r'import\s+\{\s*RiDeleteBin5Line\s*\}\s+from\s+["\']react-icons/ri["\'];\s*\n', '', content)
    content = re.sub(r'import\s+\{\s*HiOutlinePencilSquare\s*\}\s+from\s+["\']react-icons/hi2["\'];\s*\n', '', content)
    content = re.sub(r'import\s+["\']\.\.\/table\.css["\'];\s*\n', '', content)
    
    # Add useMemo to react imports if not present
    if 'useMemo' not in content:
        content = re.sub(
            r'import\s+\{([^}]+)\}\s+from\s+["\']react["\'];',
            lambda m: f'import {{ {m.group(1).strip()}, useMemo }} from "react";',
            content,
            count=1
        )
    
    # Add DataTable imports if not present
    if 'DataTable' not in content:
        # Find the position after react import
        react_import_match = re.search(r'import\s+\{[^}]+\}\s+from\s+["\']react["\'];\n', content)
        if react_import_match:
            insert_pos = react_import_match.end()
            datatable_imports = 'import { DataTable, TableContainer, SearchInput, Pagination, Badge, type Column } from "../DataTable";\nimport { CreateButton, RefreshButton } from "../CreateButton";\n'
            content = content[:insert_pos] + datatable_imports + content[insert_pos:]
    
    return content

def migrate_file(file_path):
    """Migrate a single file"""
    print(f"\n📝 Processing: {file_path}")
    
    full_path = Path(file_path)
    
    if not full_path.exists():
        print(f"   ⚠️  File not found, skipping...")
        return 'not_found'
    
    # Read file
    with open(full_path, 'r', encoding='utf-8') as f:
        content = f.read()
    
    original_content = content
    
    # Check if already migrated
    if 'DataTable' in content and 'TableContainer' in content and '<DataTable' in content:
        print(f"   ✅ Already migrated, skipping...")
        return 'already_migrated'
    
    try:
        # Step 1: Update imports
        content = update_imports(content)
        
        # Step 2: Replace className="table-container" with className="p-0"
        content = content.replace('className="table-container"', 'className="p-0"')
        
        # Write the updated content
        with open(full_path, 'w', encoding='utf-8') as f:
            f.write(content)
        
        print(f"   ✅ Imports updated and basic structure modified")
        print(f"   ⚠️  Manual completion needed: Update Data function to use DataTable components")
        
        return 'partial'
        
    except Exception as e:
        print(f"   ❌ Error: {str(e)}")
        # Restore original content
        with open(full_path, 'w', encoding='utf-8') as f:
            f.write(original_content)
        return 'error'

def main():
    print('🚀 Starting Table Migration Script')
    print('=' * 70)
    
    # Change to script directory
    script_dir = Path(__file__).parent
    os.chdir(script_dir)
    
    stats = {
        'partial': 0,
        'already_migrated': 0,
        'not_found': 0,
        'error': 0
    }
    
    for file_path in FILES_TO_MIGRATE:
        if file_path in MIGRATED_FILES:
            print(f"\n📝 {file_path}")
            print(f"   ✅ Previously migrated, skipping...")
            stats['already_migrated'] += 1
            continue
        
        result = migrate_file(file_path)
        stats[result] = stats.get(result, 0) + 1
    
    print('\n' + '=' * 70)
    print('\n📊 Migration Summary:')
    print(f"   🔧 Partially migrated (needs completion): {stats.get('partial', 0)}")
    print(f"   ✅ Already migrated: {stats['already_migrated']}")
    print(f"   ⏭️  Not found: {stats['not_found']}")
    print(f"   ❌ Errors: {stats['error']}")
    print(f"   📁 Total files: {len(FILES_TO_MIGRATE)}")
    
    print('\n📝 Next Steps:')
    print('   1. Review the partially migrated files')
    print('   2. Complete the Data function transformation for each file')
    print('   3. Replace old table markup with <DataTable> component')
    print('   4. Add pagination controls')
    print('   5. Test each migrated page\n')

if __name__ == '__main__':
    main()
