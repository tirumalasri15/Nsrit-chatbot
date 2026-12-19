import 'dotenv/config';
import { createClient } from '@supabase/supabase-js';
import { UPLOADED_STUDENTS } from '../src/data/uploadedStudents';
import { NSRIT_SERVICES } from '../src/data/servicesData';

interface BranchRow {
  code: string;
  name: string;
}

interface RosterRow {
  roll_number: string;
  full_name: string;
  branch_code: string | null;
  batch: string | null;
  status: string;
}

interface ServiceRow {
  code: string;
  name: string;
  category: string;
  fee: number;
  active: boolean;
  description: string;
}

interface ServiceFieldRow {
  service_code: string;
  key: string;
  label: string;
  type: string;
  required: boolean;
  sort_order: number;
}

interface ServiceDocumentRow {
  service_code: string;
  doc_key: string;
  label: string;
  required: boolean;
}

function slugifyKey(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 64);
}

const SERVICE_SPECIFIC_FIELDS: Record<
  string,
  Array<Omit<ServiceFieldRow, 'service_code'>>
> = {
  'NSRIT-SGM': [
    { key: 'semester', label: 'Academic Semester', type: 'select', required: true, sort_order: 1 },
    { key: 'exam_type', label: 'Examination Session', type: 'select', required: true, sort_order: 2 },
  ],
  'NSRIT-DSGM': [
    { key: 'semester', label: 'Academic Semester', type: 'select', required: true, sort_order: 1 },
    { key: 'exam_type', label: 'Examination Session', type: 'select', required: true, sort_order: 2 },
  ],
  'NSRIT-MMC': [
    { key: 'semester', label: 'Academic Semester', type: 'select', required: true, sort_order: 1 },
    { key: 'exam_type', label: 'Examination Session', type: 'select', required: true, sort_order: 2 },
  ],
  'NSRIT-TR': [
    { key: 'transcript_sets', label: 'Number of Sealed Sets', type: 'number', required: true, sort_order: 1 },
    { key: 'transcript_agency', label: 'Evaluation Agency / Reference', type: 'text', required: false, sort_order: 2 },
  ],
};

async function main() {
  const supabaseUrl = process.env.SUPABASE_URL?.trim();
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

  if (!supabaseUrl || !serviceRoleKey) {
    const missing = [
      !supabaseUrl ? 'SUPABASE_URL' : null,
      !serviceRoleKey ? 'SUPABASE_SERVICE_ROLE_KEY' : null,
    ]
      .filter(Boolean)
      .join(', ');
    console.error(`Missing required environment variable(s) in .env: ${missing}`);
    process.exit(1);
  }

  const supabase = createClient(supabaseUrl, serviceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });

  // 1. Seed branches from src/data/uploadedStudents.ts
  const branchMap = new Map<string, BranchRow>();
  for (const student of UPLOADED_STUDENTS) {
    const code = student.branchCode?.trim();
    const name = student.branch?.trim();
    if (code && name && !branchMap.has(code)) {
      branchMap.set(code, { code, name });
    }
  }
  const branchRows = Array.from(branchMap.values());

  if (branchRows.length > 0) {
    const { error } = await supabase
      .from('branches')
      .upsert(branchRows, { onConflict: 'code' });
    if (error) {
      throw new Error(`Failed to upsert branches: ${error.message}`);
    }
  }

  // 2. Seed student_roster in batches of 500 (excluding emails, phones, passwords)
  const rosterMap = new Map<string, RosterRow>();
  let skippedMissingRoll = 0;

  for (const student of UPLOADED_STUDENTS) {
    const roll = student.rollNumber?.trim().toUpperCase();
    if (!roll) {
      skippedMissingRoll++;
      continue;
    }

    const batch =
      student.batch?.trim() ||
      (student.admissionYear && student.completionYear
        ? `${student.admissionYear}-${student.completionYear}`
        : null);

    rosterMap.set(roll, {
      roll_number: roll,
      full_name: student.name?.trim() || '',
      branch_code: student.branchCode?.trim() || null,
      batch,
      status: (student.status?.trim() || 'active').toLowerCase(),
    });
  }

  const rosterRows = Array.from(rosterMap.values());
  const batchSize = 500;
  for (let i = 0; i < rosterRows.length; i += batchSize) {
    const chunk = rosterRows.slice(i, i + batchSize);
    const { error } = await supabase
      .from('student_roster')
      .upsert(chunk, { onConflict: 'roll_number' });
    if (error) {
      throw new Error(`Failed to upsert student_roster batch starting at ${i}: ${error.message}`);
    }
  }
  console.log(`student_roster rows skipped (missing roll number): ${skippedMissingRoll}`);

  // 3. Seed services, service_fields, and service_documents from src/data/servicesData.ts
  const serviceRows: ServiceRow[] = NSRIT_SERVICES.map((svc) => ({
    code: svc.code,
    name: svc.name,
    category: svc.category,
    fee: svc.fee,
    active: true,
    description: svc.description,
  }));

  if (serviceRows.length > 0) {
    const { error } = await supabase
      .from('services')
      .upsert(serviceRows, { onConflict: 'code' });
    if (error) {
      throw new Error(`Failed to upsert services: ${error.message}`);
    }
  }

  const fieldRows: ServiceFieldRow[] = [];
  const documentRows: ServiceDocumentRow[] = [];

  for (const svc of NSRIT_SERVICES) {
    const dynamicFields = (
      svc as unknown as {
        fields?: Array<{
          key: string;
          label: string;
          type: string;
          required?: boolean;
          sortOrder?: number;
        }>;
      }
    ).fields;

    if (Array.isArray(dynamicFields) && dynamicFields.length > 0) {
      dynamicFields.forEach((f, idx) => {
        if (f.key && f.label) {
          fieldRows.push({
            service_code: svc.code,
            key: f.key,
            label: f.label,
            type: f.type || 'text',
            required: Boolean(f.required),
            sort_order: f.sortOrder ?? idx + 1,
          });
        }
      });
    } else if (SERVICE_SPECIFIC_FIELDS[svc.code]) {
      for (const f of SERVICE_SPECIFIC_FIELDS[svc.code]) {
        fieldRows.push({
          service_code: svc.code,
          ...f,
        });
      }
    }

    if (Array.isArray(svc.requiredDocuments) && svc.requiredDocuments.length > 0) {
      const seenDocKeys = new Set<string>();
      for (const docLabel of svc.requiredDocuments) {
        const label = docLabel.trim();
        if (!label) continue;
        let docKey = slugifyKey(label);
        if (!docKey || seenDocKeys.has(docKey)) {
          docKey = `${docKey || 'doc'}_${seenDocKeys.size + 1}`;
        }
        seenDocKeys.add(docKey);
        documentRows.push({
          service_code: svc.code,
          doc_key: docKey,
          label,
          required: true,
        });
      }
    }
  }

  if (fieldRows.length > 0) {
    const { error } = await supabase
      .from('service_fields')
      .upsert(fieldRows, { onConflict: 'service_code,key' });
    if (error) {
      throw new Error(`Failed to upsert service_fields: ${error.message}`);
    }
  }

  if (documentRows.length > 0) {
    const { error } = await supabase
      .from('service_documents')
      .upsert(documentRows, { onConflict: 'service_code,doc_key' });
    if (error) {
      throw new Error(`Failed to upsert service_documents: ${error.message}`);
    }
  }

  // 4. Print final table row counts
  const targetTables = [
    'branches',
    'student_roster',
    'services',
    'service_fields',
    'service_documents',
  ] as const;

  console.log('\nRow counts:');
  for (const table of targetTables) {
    const { count, error } = await supabase
      .from(table)
      .select('*', { count: 'exact', head: true });
    if (error) {
      throw new Error(`Failed to count ${table}: ${error.message}`);
    }
    console.log(`- ${table}: ${count ?? 0}`);
  }
}

main().catch((err) => {
  console.error('Seed failed:', err instanceof Error ? err.message : err);
  process.exit(1);
});
