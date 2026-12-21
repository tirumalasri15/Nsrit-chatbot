import { NoticeItem, ServiceRequest, StudentProfile } from '../types';
import { NSRIT_SERVICES } from '../data/servicesData.js';

export interface BranchStats {
  branchCode: string;
  branchName: string;
  count: number;
  male: number;
  female: number;
  avgCgpa: number;
  maxCgpa: number;
  minCgpa: number;
  topper: { rollNumber: string; name: string; cgpa: number } | null;
}

export interface StudentSummaryStats {
  total: number;
  male: number;
  female: number;
  avgCgpa: number;
  branches: BranchStats[];
  overallToppers: Array<{ rollNumber: string; name: string; branchCode: string; cgpa: number }>;
}

export function buildStudentSummaryStats(students: StudentProfile[]): StudentSummaryStats {
  const byBranch = new Map<string, StudentProfile[]>();
  let male = 0;
  let female = 0;
  let totalCgpa = 0;

  for (const s of students) {
    const g = (s.gender || '').toLowerCase();
    if (g === 'male' || g === 'm') male++;
    else if (g === 'female' || g === 'f') female++;
    totalCgpa += Number(s.cgpa) || 0;

    const key = s.branchCode || s.branch || 'OTHER';
    const arr = byBranch.get(key) || [];
    arr.push(s);
    byBranch.set(key, arr);
  }

  const branches: BranchStats[] = [];
  for (const [code, list] of byBranch.entries()) {
    let bMale = 0;
    let bFemale = 0;
    let sum = 0;
    let best: StudentProfile | null = null;
    let minCgpa = Infinity;

    for (const s of list) {
      const g = (s.gender || '').toLowerCase();
      if (g === 'male' || g === 'm') bMale++;
      else if (g === 'female' || g === 'f') bFemale++;
      const c = Number(s.cgpa) || 0;
      sum += c;
      if (c < minCgpa) minCgpa = c;
      if (!best || c > best.cgpa) best = s;
    }

    branches.push({
      branchCode: code,
      branchName: list[0]?.branch || code,
      count: list.length,
      male: bMale,
      female: bFemale,
      avgCgpa: list.length ? Number((sum / list.length).toFixed(2)) : 0,
      maxCgpa: best ? best.cgpa : 0,
      minCgpa: minCgpa === Infinity ? 0 : minCgpa,
      topper: best
        ? { rollNumber: best.rollNumber, name: best.name, cgpa: best.cgpa }
        : null,
    });
  }

  const overallToppers = [...students]
    .sort((a, b) => b.cgpa - a.cgpa)
    .slice(0, 10)
    .map((s) => ({
      rollNumber: s.rollNumber,
      name: s.name,
      branchCode: s.branchCode,
      cgpa: s.cgpa,
    }));

  return {
    total: students.length,
    male,
    female,
    avgCgpa: students.length ? Number((totalCgpa / students.length).toFixed(2)) : 0,
    branches,
    overallToppers,
  };
}

export function formatFullCircularsText(notices: NoticeItem[]): string {
  return notices
    .map((n, idx) => {
      const lines: string[] = [
        `### Circular ${idx + 1}: [${n.date}] (${n.tag}) ${n.title}`,
        `- **Description:** ${n.description}`,
      ];
      if (n.issuedBy) lines.push(`- **Issued By:** ${n.issuedBy}`);
      if (n.academicYear) lines.push(`- **Academic Year:** ${n.academicYear}`);
      if (n.regulation) lines.push(`- **Regulation:** ${n.regulation}`);
      if (n.batch) lines.push(`- **Target Batch:** ${n.batch}`);
      if (n.examSchedule) lines.push(`- **Tentative Schedule:** ${n.examSchedule}`);
      if (n.examFeeSummary) lines.push(`- **Exam Fee Summary:** ${n.examFeeSummary}`);
      if (n.feeStructure && n.feeStructure.length > 0) {
        lines.push(
          `- **Registration Fee & Deadlines:** ${n.feeStructure
            .map((f) => `${f.label}: Last Date ${f.lastDate} (${f.amount})`)
            .join(' | ')}`
        );
      }
      if (n.medicalEmergencyFine) {
        lines.push(`- **Medical Emergency Rule:** ${n.medicalEmergencyFine}`);
      }
      if (n.instructions && n.instructions.length > 0) {
        lines.push(
          `- **Instructions to Students:**\n  ${n.instructions
            .map((inst, i) => `${i + 1}. ${inst}`)
            .join('\n  ')}`
        );
      }
      if (n.copyTo && n.copyTo.length > 0) {
        lines.push(`- **Copy To:** ${n.copyTo.join(', ')}`);
      }
      return lines.join('\n');
    })
    .join('\n\n');
}

export function formatCompactStudentsTable(students: StudentProfile[]): string {
  const header = 'ROLL_NO|NAME|BRANCH|YEAR|BATCH|GENDER|CGPA|EMAIL|PHONE|STATUS';
  const rows = students.map((s) =>
    [
      s.rollNumber,
      s.name,
      s.branchCode,
      s.year,
      s.batch || `${s.admissionYear}-${s.completionYear}`,
      s.gender,
      s.cgpa.toFixed(2),
      s.email,
      s.phone,
      s.status || 'ACTIVE',
    ].join('|')
  );
  return [header, ...rows].join('\n');
}

function formatConciseCircularsText(notices: NoticeItem[]): string {
  const compact = notices.length > 2;
  return notices
    .map((n) => {
      const shortTitle = n.title
        .replace(/^Semester End Examination\s*/i, '')
        .replace(/^Supplementary Examination Notification:\s*/i, 'Supplementary: ')
        .replace(/\s*AY \d{4}-\d{2,4}/gi, '')
        .trim();
      const lines: string[] = [`### ${shortTitle} (${n.date})`];
      const meta = [n.regulation?.replace(/\s*\([^)]*\)/g, ''), n.batch?.replace(/\s*\([^)]*\)/g, '')]
        .filter(Boolean)
        .join(' • ');
      if (meta) lines.push(`- **Batch:** ${meta}`);
      if (!compact && n.examSchedule) {
        lines.push(`- **Exam:** ${n.examSchedule.replace(/\s*\([^)]*\)\s*/g, '').trim()}`);
      }
      if (n.feeStructure && n.feeStructure.length > 0) {
        const fees = n.feeStructure
          .map((f) => {
            const shortLabel = f.label
              .replace(/Without Late Fee/i, 'Regular')
              .replace(/With Late Fee of /i, '+');
            return `${shortLabel}: **${f.amount.replace(/\s*\{[^}]*\}/g, '').replace(/\s*\([^)]*\)/g, '')}** (${f.lastDate})`;
          })
          .join(' | ');
        lines.push(`- **Fees:** ${fees}`);
      } else if (n.examFeeSummary) {
        lines.push(`- **Fee:** **${n.examFeeSummary}**`);
      }
      if (!compact && n.medicalEmergencyFine) {
        lines.push(`- **Medical Emergency:** Rs. 5000/- fine (2 days prior)`);
      }
      if (!compact && n.instructions && n.instructions.length > 0) {
        const keyInst = n.instructions.find((inst) =>
          /10th|aadhar|photo|google form|mentor|hall ticket/i.test(inst)
        );
        if (keyInst) {
          lines.push(`- **Note:** ${keyInst}`);
        }
      }
      return lines.join('\n');
    })
    .join('\n\n');
}

function formatStudentCard(s: StudentProfile): string {
  return [
    `**${s.name}** (\`${s.rollNumber}\`)`,
    `- **Branch & Batch:** ${s.branchCode} • ${s.year} (${s.batch || `${s.admissionYear}-${s.completionYear}`}, ${s.regulation})`,
    `- **CGPA:** **${s.cgpa.toFixed(2)}** • **Gender:** ${s.gender} • **Status:** ${s.status || 'ACTIVE'}`,
    `- **Contact:** ${s.email} • ${s.phone}`,
  ].join('\n');
}

function extractBranchFilter(queryLower: string): string | null {
  const aliases: Array<[RegExp, string]> = [
    [/\b(honors|honours)\b/, 'HONORS'],
    [/\b(minors)\b/, 'MINORS'],
    [/\b(csm|ai\s*&\s*ml|aiml)\b/, 'CSM'],
    [/\b(csd|data\s*science)\b/, 'CSD'],
    [/\b(cse|computer\s*science)\b/, 'CSE'],
    [/\b(ece|electronics\s*(?:&|and)\s*communication)\b/, 'ECE'],
    [/\b(eee|electrical)\b/, 'EEE'],
    [/\b(ce|civil)\b/, 'CE'],
    [/\b(me|mech|mechanical)\b/, 'ME'],
    [/\b(it|information\s*technology)\b/, 'IT'],
    [/\b(ai&ds|aids)\b/, 'AI&DS'],
  ];
  for (const [regex, code] of aliases) {
    if (regex.test(queryLower)) return code;
  }
  return null;
}

export function answerQueryDeterministically(
  userText: string,
  notices: NoticeItem[],
  students: StudentProfile[],
  loggedInStudent?: StudentProfile | null,
  loggedInRequests: ServiceRequest[] = []
): string {
  const query = (userText || '').trim();
  const qLower = query.toLowerCase();

  // 1. Direct Roll Number lookup (e.g. 22NU1A0560, 23NU5A0103, 21NU1A04B1, 22L31A0501)
  const rollMatches = query.match(/\b\d{2}[A-Za-z0-9]{4}\d{2}[A-Za-z0-9]{2}\b/g);
  if (rollMatches && rollMatches.length > 0) {
    const found: StudentProfile[] = [];
    for (const rawRoll of rollMatches) {
      const s = students.find((st) => st.rollNumber.toLowerCase() === rawRoll.toLowerCase());
      if (s) found.push(s);
    }
    if (found.length > 0) {
      return `Here ${found.length === 1 ? 'is the student record' : `are the ${found.length} matching student records`} from the NSRIT database:\n\n${found
        .map(formatStudentCard)
        .join('\n\n')}`;
    }
    return `No student record found in the database for roll number **${rollMatches.join(', ').toUpperCase()}**.`;
  }

  // 2. Phone number or Email lookup
  const phoneMatch = query.match(/\b[6-9]\d{9}\b/);
  if (phoneMatch) {
    const matches = students.filter((s) => s.phone.replace(/\D/g, '').includes(phoneMatch[0]));
    if (matches.length > 0) {
      return `Found ${matches.length} student record(s) matching phone **${phoneMatch[0]}**:\n\n${matches
        .map(formatStudentCard)
        .join('\n\n')}`;
    }
  }
  const emailMatch = query.match(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+[,.\s]?[A-Za-z]{2,}/);
  if (emailMatch) {
    const targetEmail = emailMatch[0].toLowerCase().trim();
    const matches = students.filter((s) => s.email.toLowerCase().includes(targetEmail));
    if (matches.length > 0) {
      return `Found ${matches.length} student record(s) matching email **${emailMatch[0]}**:\n\n${matches
        .map(formatStudentCard)
        .join('\n\n')}`;
    }
  }

  // 3. Specific Certificate / Service lookup (before circulars so "PC fee" doesn't match circular keywords)
  const serviceMatchers: Array<[RegExp, string]> = [
    [/\b(duplicate\s*pc|lost\s*pc)\b/, 'duplicate_pc'],
    [/\b(duplicate\s*cmm|lost\s*cmm)\b/, 'duplicate_cmm'],
    [/\b(duplicate\s*(?:grade\s*)?memo|duplicate\s*sgm)\b/, 'duplicate_sgm'],
    [/\b(memo\s*correction|marks\s*correction)\b/, 'memo_correction'],
    [/\b(cert(?:ificate)?\s*correction|name\s*correction|dob\s*correction)\b/, 'cert_correction'],
    [/\b(provisional|pc)\b/, 'pc'],
    [/\b(cmm|consolidated)\b/, 'cmm'],
    [/\b(semester\s*grade\s*memo|sgm|grade\s*memo)\b/, 'sgm'],
    [/\b(migration)\b/, 'migration'],
    [/\b(transcript|wes|foreign)\b/, 'transcript'],
    [/\b(bonafide)\b/, 'bonafide'],
    [/\b(original\s*degree|convocation|\bod\b)\b/, 'original_degree'],
    [/\b(medium\s*of\s*instruction|rank\s*certificate|other\s*service)\b/, 'other_services'],
  ];

  for (const [regex, svcId] of serviceMatchers) {
    if (regex.test(qLower)) {
      const svc = NSRIT_SERVICES.find((s) => s.id === svcId);
      if (svc) {
        const docs = svc.requiredDocuments.slice(0, 3).join(', ');
        return `### ${svc.name} (\`${svc.code}\`)\n- **Fee:** **₹${svc.fee}** • **Time:** ${svc.estimatedTime}\n- **Required Docs:** ${docs}\n- **Eligibility:** ${svc.eligibility}\n- Apply via **Apply for Service**.`;
      }
    }
  }

  // 4. Circulars / Exam Notifications queries
  const isCircularTopic =
    qLower.includes('circular') ||
    qLower.includes('notice') ||
    qLower.includes('notification') ||
    qLower.includes('announcement') ||
    qLower.includes('exam') ||
    qLower.includes('semester') ||
    qLower.includes('sem') ||
    qLower.includes('ar23') ||
    qLower.includes('ar20') ||
    qLower.includes('supplementary') ||
    qLower.includes('regular') ||
    qLower.includes('late fee') ||
    qLower.includes('last date') ||
    qLower.includes('deadline') ||
    qLower.includes('medical emergency') ||
    qLower.includes('hall ticket') ||
    qLower.includes('csp') ||
    qLower.includes('revaluation') ||
    qLower.includes('timetable');

  if (isCircularTopic) {
    // Filter relevant circulars if user asked about a specific one
    const asksFifth = qLower.includes('5th') || qLower.includes('fifth') || qLower.includes('v sem');
    const asksSeventh = qLower.includes('7th') || qLower.includes('seventh') || qLower.includes('vii sem');

    let matchedNotices = notices.filter((n) => {
      const hay = `${n.title} ${n.description} ${n.regulation || ''} ${n.batch || ''} ${n.tag} ${n.examSchedule || ''}`.toLowerCase();
      if (asksFifth && !asksSeventh && !hay.includes('fifth')) return false;
      if (asksSeventh && !asksFifth && !hay.includes('seventh')) return false;

      if ((asksFifth || qLower.includes('2024')) && hay.includes('fifth')) {
        return true;
      }
      if (asksSeventh && hay.includes('seventh')) {
        if (qLower.includes('readmitted') && !hay.includes('readmitted')) return false;
        if (qLower.includes('supplementary') && !hay.includes('supplementary')) return false;
        if (qLower.includes('regular') && !qLower.includes('supplementary') && !hay.includes('regular')) return false;
        if (qLower.includes('ar23') && !hay.includes('ar23')) return false;
        if (qLower.includes('ar20') && !hay.includes('ar20')) return false;
        if (qLower.includes('2022') && !hay.includes('2022')) return false;
        if ((qLower.includes('2020') || qLower.includes('2021')) && !hay.includes('2020') && !hay.includes('2021')) return false;
        return true;
      }
      if (qLower.includes('readmitted') && hay.includes('readmitted')) return true;
      if (qLower.includes('supplementary') && hay.includes('supplementary')) return true;
      if (qLower.includes('ar23') && hay.includes('ar23')) return true;
      if (qLower.includes('ar20') && hay.includes('ar20')) return true;
      if (qLower.includes('csp') && hay.includes('csp')) return true;
      return false;
    });

    if (matchedNotices.length === 0) {
      matchedNotices = notices.slice(0, 4);
    }

    return `${formatConciseCircularsText(
      matchedNotices
    )}\n\n*Exam Cell: Room 104 • examcell@nsrit.edu.in*`;
  }

  // 4. Student Statistics, Toppers, CGPA Filters, Branch Lists
  const branchCode = extractBranchFilter(qLower);
  const targetStudents = branchCode
    ? students.filter((s) => s.branchCode.toUpperCase() === branchCode)
    : students;

  // CGPA threshold queries (e.g. "cgpa above 9", "cgpa > 8.5", "below 7")
  const cgpaAboveMatch = qLower.match(/(?:cgpa|gpa)?\s*(?:above|greater than|over|more than|>=|>)\s*(\d+(?:\.\d+)?)/);
  const cgpaBelowMatch = qLower.match(/(?:cgpa|gpa)?\s*(?:below|less than|under|<=|<)\s*(\d+(?:\.\d+)?)/);
  if (cgpaAboveMatch) {
    const threshold = parseFloat(cgpaAboveMatch[1]);
    const list = targetStudents
      .filter((s) => s.cgpa >= threshold)
      .sort((a, b) => b.cgpa - a.cgpa);
    const label = branchCode ? `${branchCode} students` : 'students';
    if (list.length === 0) {
      return `No ${label} found with CGPA >= ${threshold}.`;
    }
    const preview = list
      .slice(0, 5)
      .map((s, i) => `${i + 1}. **${s.name}** (\`${s.rollNumber}\` • ${s.branchCode}) — **${s.cgpa.toFixed(2)}**`)
      .join('\n');
    const extra = list.length > 5 ? `\n\n*Showing top 5 of ${list.length} students.*` : '';
    return `### **${list.length}** ${label} with CGPA >= **${threshold}**\n\n${preview}${extra}`;
  }

  if (cgpaBelowMatch) {
    const threshold = parseFloat(cgpaBelowMatch[1]);
    const list = targetStudents
      .filter((s) => s.cgpa < threshold)
      .sort((a, b) => a.cgpa - b.cgpa);
    const label = branchCode ? `${branchCode} students` : 'students';
    if (list.length === 0) {
      return `No ${label} found with CGPA < ${threshold}.`;
    }
    const preview = list
      .slice(0, 5)
      .map((s, i) => `${i + 1}. **${s.name}** (\`${s.rollNumber}\` • ${s.branchCode}) — **${s.cgpa.toFixed(2)}**`)
      .join('\n');
    const extra = list.length > 5 ? `\n\n*Showing first 5 of ${list.length} students.*` : '';
    return `### **${list.length}** ${label} with CGPA < **${threshold}**\n\n${preview}${extra}`;
  }

  // Toppers / Highest / Lowest CGPA
  if (
    qLower.includes('topper') ||
    qLower.includes('highest cgpa') ||
    qLower.includes('top cgpa') ||
    qLower.includes('rank') ||
    qLower.includes('best cgpa') ||
    qLower.includes('top ')
  ) {
    const countMatch = qLower.match(/\btop\s+(\d+)\b/);
    const limit = countMatch ? Math.min(parseInt(countMatch[1], 10), 15) : 5;
    const sorted = [...targetStudents].sort((a, b) => b.cgpa - a.cgpa).slice(0, limit);
    const stats = buildStudentSummaryStats(targetStudents);
    const label = branchCode ? `${branchCode}` : 'Overall';
    return `### **${label} Top ${sorted.length} (${stats.total} Students • Avg ${stats.avgCgpa})**\n\n${sorted
      .map(
        (s, i) =>
          `${i + 1}. **${s.name}** (\`${s.rollNumber}\` • ${s.branchCode}) — **${s.cgpa.toFixed(2)}**`
      )
      .join('\n')}`;
  }

  if (qLower.includes('lowest cgpa') || qLower.includes('minimum cgpa')) {
    const sorted = [...targetStudents].sort((a, b) => a.cgpa - b.cgpa).slice(0, 5);
    const label = branchCode ? `${branchCode}` : 'Overall';
    return `### **${label} Lowest 5 CGPA**\n\n${sorted
      .map(
        (s, i) =>
          `${i + 1}. **${s.name}** (\`${s.rollNumber}\` • ${s.branchCode}) — **${s.cgpa.toFixed(2)}**`
      )
      .join('\n')}`;
  }

  // Student counts / summaries / branch lists
  if (
    qLower.includes('how many student') ||
    qLower.includes('total student') ||
    qLower.includes('student count') ||
    qLower.includes('branch wise') ||
    qLower.includes('branch-wise') ||
    qLower.includes('summary') ||
    qLower.includes('average cgpa') ||
    (branchCode && (qLower.includes('list') || qLower.includes('student') || qLower.includes('all') || qLower.includes('who')))
  ) {
    const stats = buildStudentSummaryStats(targetStudents);
    if (branchCode) {
      const b = stats.branches[0];
      if (!b) return `No students found for branch **${branchCode}**.`;
      const preview = targetStudents
        .slice(0, 8)
        .map((s, i) => `${i + 1}. **${s.name}** (\`${s.rollNumber}\`) — **${s.cgpa.toFixed(2)}**`)
        .join('\n');
      const more = targetStudents.length > 8 ? `\n\n*Showing 8 of ${targetStudents.length} ${branchCode} students.*` : '';
      return `### **${b.branchCode} Summary (${b.count} Students)**\n\n- **Gender:** ${b.male}M / ${b.female}F • **Avg CGPA:** ${b.avgCgpa}\n- **Topper:** **${b.topper?.name}** (\`${b.topper?.rollNumber}\`) — **${b.maxCgpa}**\n\n${preview}${more}`;
    }

    const branchLines = stats.branches
      .map(
        (b) =>
          `- **${b.branchCode}:** **${b.count}** (${b.male}M/${b.female}F) • Avg **${b.avgCgpa}** • Top: **${b.topper?.name}** (${b.topper?.cgpa})`
      )
      .join('\n');

    return `### **Student Summary (${stats.total} Total • Avg ${stats.avgCgpa})**\n\n- **Gender:** ${stats.male} Male, ${stats.female} Female\n${branchLines}`;
  }

  // 5. Name search across students (strip common question words and match tokens)
  const stopWords = new Set([
    'who', 'is', 'what', 'are', 'the', 'tell', 'me', 'about', 'details', 'detail',
    'of', 'for', 'student', 'students', 'find', 'search', 'get', 'show', 'give',
    'cgpa', 'phone', 'number', 'email', 'mail', 'contact', 'branch', 'roll', 'status',
    'please', 'can', 'you', 'check', 'record', 'profile', 'info', 'information', 'in',
  ]);
  const tokens = qLower
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length >= 3 && !stopWords.has(t));

  if (tokens.length > 0) {
    const scored = students
      .map((s) => {
        const nameLower = s.name.toLowerCase();
        const hits = tokens.filter((t) => nameLower.includes(t)).length;
        return { student: s, hits };
      })
      .filter((x) => x.hits > 0)
      .sort((a, b) => b.hits - a.hits || b.student.cgpa - a.student.cgpa);

    if (scored.length > 0 && scored[0].hits >= Math.min(2, tokens.length)) {
      const bestHits = scored[0].hits;
      const topMatches = scored.filter((x) => x.hits === bestHits).slice(0, 3).map((x) => x.student);
      return `${topMatches.map(formatStudentCard).join('\n\n')}`;
    }
  }

  // 6. Status & Contact fallback
  if (qLower.includes('status') || qLower.includes('my request') || qLower.includes('track')) {
    if (loggedInRequests.length > 0) {
      const list = loggedInRequests
        .slice(0, 5)
        .map((r) => `- **${r.serviceName}** (\`${r.id}\`): **${r.status}**`)
        .join('\n');
      return `### Active Requests\n${list}`;
    }
    return `No active requests found${loggedInStudent ? ` for \`${loggedInStudent.rollNumber}\`` : ''}. Apply via **Apply for Service**.`;
  }

  if (
    qLower.includes('location') ||
    qLower.includes('contact') ||
    qLower.includes('timing') ||
    qLower.includes('room') ||
    qLower.includes('where')
  ) {
    return `### Examination Cell Contact\n- **Location:** Room 104, Administrative Block, NSRIT\n- **Timings:** Mon–Sat, 9:30 AM–4:30 PM (Lunch 1–2 PM)\n- **Email:** examcell@nsrit.edu.in`;
  }

  return `Ask me about:\n- **Students:** roll no (\`22NU1A0560\`), name, toppers, or CGPA filters\n- **Circulars:** exam dates, fees, deadlines, documents\n- **Certificates:** PC, CMM, Transcripts, or request status`;
}
