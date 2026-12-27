import http from "node:http";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createApiApp } from "../serverApp.js";
import { setSupabaseAdminOverride } from "../server/supabaseAdmin.js";
import { sanitizeFileName, validateUploadedFile } from "../server/uploadMiddleware.js";
import { dispatchNotifications, processScheduledNotifications } from "../server/notifications.js";
import {
  invalidateChatKnowledgeCache,
  loadScopedChatKnowledge,
  selectDocumentChunksForPrompt,
} from "../server/chatContext.js";
import {
  extractSourcesAndBody,
  normalizeLatexAndFormatting,
} from "../src/utils/chatFormatter.js";

/**
 * In-memory stateful Supabase query double used to verify real Express middleware,
 * authorization, IDOR protection, circular visibility, notification targeting/dedupe,
 * scheduling, and file validation without mutating live DB data.
 */
function createInMemorySupabase() {
  const profiles: any[] = [
    {
      id: "stu-a",
      full_name: "Student A",
      email: "studenta@nsrit.edu.in",
      role: "student",
      roll_number: "22NU1A0101",
      branch_code: "CSE",
      phone: "9999999991",
      active: true,
      created_at: "2026-01-01T00:00:00Z",
      updated_at: "2026-01-01T00:00:00Z",
    },
    {
      id: "stu-b",
      full_name: "Student B",
      email: "studentb@nsrit.edu.in",
      role: "student",
      roll_number: "22NU1A0102",
      branch_code: "ECE",
      phone: "9999999992",
      active: true,
      created_at: "2026-01-01T00:00:00Z",
      updated_at: "2026-01-01T00:00:00Z",
    },
    {
      id: "stf-1",
      full_name: "Staff Officer",
      email: "staff@nsrit.edu.in",
      role: "staff",
      roll_number: null,
      branch_code: null,
      phone: null,
      active: true,
      created_at: "2026-01-01T00:00:00Z",
      updated_at: "2026-01-01T00:00:00Z",
    },
    {
      id: "coe-1",
      full_name: "Controller of Examinations",
      email: "coe@nsrit.edu.in",
      role: "coe",
      roll_number: null,
      branch_code: null,
      phone: null,
      active: true,
      created_at: "2026-01-01T00:00:00Z",
      updated_at: "2026-01-01T00:00:00Z",
    },
  ];

  const tables: Record<string, any[]> = {
    branches: [
      { code: "CSE", name: "Computer Science & Engineering" },
      { code: "ECE", name: "Electronics & Communication Engineering" },
    ],
    profiles,
    student_roster: [
      { roll_number: "22NU1A0101", full_name: "Student A", branch_code: "CSE", batch: "2022-2026", status: "active" },
      { roll_number: "22NU1A0102", full_name: "Student B", branch_code: "ECE", batch: "2022-2026", status: "active" },
    ],
    services: [
      { code: "NSRIT-PC", name: "Provisional Certificate (PC)", category: "Degrees & Certificates", fee: 350, active: true, description: "PC" },
    ],
    service_documents: [],
    service_fields: [],
    applications: [],
    application_documents: [],
    document_versions: [],
    application_events: [],
    certificates: [],
    announcements: [],
    circular_reads: [],
    documents_text: [],
    chat_conversations: [],
    chat_messages: [],
    notifications: [],
    push_subscriptions: [],
    notification_deliveries: [],
    audit_log: [],
  };

  let idCounter = 1;
  const nextId = () => `id-${idCounter++}`;

  function buildQuery(table: string) {
    const state: {
      op: "select" | "insert" | "update" | "upsert" | "delete";
      payload: any;
      upsertConflict?: string;
      filters: Array<(row: any) => boolean>;
      orderBys: Array<{ col: string; asc: boolean }>;
      limitCount?: number;
      head?: boolean;
      singleMode?: "single" | "maybeSingle";
    } = {
      op: "select",
      payload: null,
      filters: [],
      orderBys: [],
    };

    const execute = (): { data: any; error: any; count?: number } => {
      const list = tables[table] || (tables[table] = []);

      if (state.op === "insert" || state.op === "upsert") {
        const items = Array.isArray(state.payload) ? state.payload : [state.payload];
        const inserted = items.map((item) => {
          const copy = {
            id: item.id || nextId(),
            created_at: item.created_at || new Date().toISOString(),
            updated_at: item.updated_at || new Date().toISOString(),
            ...item,
          };
          if (state.op === "upsert" && state.upsertConflict) {
            const keys = state.upsertConflict.split(",");
            const existingIdx = list.findIndex((r) => keys.every((k) => r[k] === copy[k]));
            if (existingIdx >= 0) {
              list[existingIdx] = { ...list[existingIdx], ...copy };
              return list[existingIdx];
            }
          }
          list.push(copy);
          return copy;
        });

        const out = state.singleMode ? inserted[0] || null : inserted;
        return { data: out, error: null };
      }

      if (state.op === "update") {
        const matched: any[] = [];
        for (let i = 0; i < list.length; i++) {
          let rowForFilter = list[i];
          if (table === "document_versions") {
            rowForFilter = {
              ...list[i],
              application_documents: tables.application_documents.find(
                (d) => d.id === list[i].application_document_id
              ),
            };
          }
          if (state.filters.every((fn) => fn(rowForFilter))) {
            const updatedRow = {
              ...list[i],
              ...state.payload,
              updated_at: new Date().toISOString(),
            };
            list[i] = updatedRow;
            matched.push(
              table === "document_versions"
                ? { ...rowForFilter, ...updatedRow }
                : { ...updatedRow }
            );
          }
        }
        const out = state.singleMode ? matched[0] || null : matched;
        return { data: out, error: null };
      }

      if (state.op === "delete") {
        const remaining: any[] = [];
        const removed: any[] = [];
        for (const row of list) {
          if (state.filters.every((fn) => fn(row))) removed.push(row);
          else remaining.push(row);
        }
        tables[table] = remaining;
        return { data: state.singleMode ? removed[0] || null : removed, error: null };
      }

      // select
      let rows = list.map((r) => ({ ...r }));
      if (table === "application_documents") {
        rows = rows.map((d) => ({
          ...d,
          document_versions: tables.document_versions.filter(
            (v) => v.application_document_id === d.id
          ),
        }));
      }
      if (table === "document_versions") {
        rows = rows.map((v) => ({
          ...v,
          application_documents: tables.application_documents.find(
            (d) => d.id === v.application_document_id
          ),
        }));
      }
      if (table === "circular_reads") {
        rows = rows.map((r) => ({
          ...r,
          profiles: profiles.find((p) => p.id === r.user_id) || null,
        }));
      }
      rows = rows.filter((row) => state.filters.every((fn) => fn(row)));

      for (const ord of state.orderBys) {
        rows = [...rows].sort((a, b) => {
          const av = a[ord.col];
          const bv = b[ord.col];
          if (av === bv) return 0;
          if (av === undefined || av === null) return 1;
          if (bv === undefined || bv === null) return -1;
          return (av > bv ? 1 : -1) * (ord.asc ? 1 : -1);
        });
      }
      const totalCount = rows.length;
      if (state.limitCount !== undefined) rows = rows.slice(0, state.limitCount);

      if (state.head) return { data: null, error: null, count: totalCount };
      if (state.singleMode) return { data: rows[0] || null, error: null };
      return { data: rows, error: null, count: totalCount };
    };

    const chain: any = {
      select(_cols?: string, opts?: { count?: string; head?: boolean }) {
        if (opts?.head) state.head = true;
        return chain;
      },
      insert(payload: any) {
        state.op = "insert";
        state.payload = payload;
        return chain;
      },
      update(payload: any) {
        state.op = "update";
        state.payload = payload;
        return chain;
      },
      upsert(payload: any, opts?: { onConflict?: string }) {
        state.op = "upsert";
        state.payload = payload;
        state.upsertConflict = opts?.onConflict;
        return chain;
      },
      delete() {
        state.op = "delete";
        return chain;
      },
      eq(col: string, val: any) {
        const parts = col.split(".");
        state.filters.push((r) => {
          let cur = r;
          for (const p of parts) cur = cur?.[p];
          return cur === val;
        });
        return chain;
      },
      in(col: string, vals: any[]) {
        state.filters.push((r) => vals.includes(r[col]));
        return chain;
      },
      not(col: string, op: string, val: any) {
        if (op === "is" && val === null) {
          state.filters.push((r) => r[col] !== null && r[col] !== undefined);
        }
        return chain;
      },
      lte(col: string, val: any) {
        state.filters.push((r) => r[col] && r[col] <= val);
        return chain;
      },
      order(col: string, opts?: { ascending?: boolean }) {
        state.orderBys.push({ col, asc: opts?.ascending !== false });
        return chain;
      },
      limit(n: number) {
        state.limitCount = n;
        return chain;
      },
      returns() {
        return chain;
      },
      single() {
        state.singleMode = "single";
        return Promise.resolve(execute());
      },
      maybeSingle() {
        state.singleMode = "maybeSingle";
        return Promise.resolve(execute());
      },
      then(resolve: any, reject: any) {
        return Promise.resolve(execute()).then(resolve, reject);
      },
    };
    return chain;
  }

  const storedFiles = new Map<string, Buffer>();

  return {
    tables,
    storedFiles,
    auth: {
      async getUser(token: string) {
        const map: Record<string, string> = {
          "tok-stu-a": "stu-a",
          "tok-stu-b": "stu-b",
          "tok-staff": "stf-1",
          "tok-coe": "coe-1",
        };
        const uid = map[token];
        if (!uid) return { data: { user: null }, error: new Error("Invalid token") };
        return { data: { user: { id: uid } }, error: null };
      },
    },
    storage: {
      async listBuckets() {
        return { data: [{ name: "ems-documents" }, { name: "ems-circulars" }], error: null };
      },
      async updateBucket() {
        return { data: {}, error: null };
      },
      async createBucket() {
        return { data: {}, error: null };
      },
      from(bucket: string) {
        return {
          async upload(path: string, buf: Buffer) {
            storedFiles.set(`${bucket}/${path}`, buf);
            return { data: { path }, error: null };
          },
          async createSignedUrl(path: string) {
            return {
              data: { signedUrl: `https://signed.example.local/${bucket}/${path}` },
              error: null,
            };
          },
          async remove(paths: string[]) {
            for (const p of paths) storedFiles.delete(`${bucket}/${p}`);
            return { data: paths, error: null };
          },
        };
      },
    },
    from(table: string) {
      return buildQuery(table);
    },
  };
}

describe("NSRIT EMS Portal API, Security, Circulars & Notifications", () => {
  let server: http.Server;
  let baseUrl: string;
  let mockDb: ReturnType<typeof createInMemorySupabase>;

  beforeAll(async () => {
    const app = createApiApp();
    server = http.createServer(app);
    await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
    const addr = server.address() as { port: number };
    baseUrl = `http://127.0.0.1:${addr.port}`;
  });

  beforeEach(() => {
    invalidateChatKnowledgeCache();
    mockDb = createInMemorySupabase();
    setSupabaseAdminOverride(mockDb as any);
  });

  afterAll(async () => {
    setSupabaseAdminOverride(null);
    await new Promise<void>((resolve) => server.close(() => resolve()));
  });

  it("blocks unauthenticated requests on protected endpoints", async () => {
    const r1 = await fetch(`${baseUrl}/api/portal/bootstrap`);
    expect(r1.status).toBe(401);
    const r2 = await fetch(`${baseUrl}/api/notifications`);
    expect(r2.status).toBe(401);
    const r3 = await fetch(`${baseUrl}/api/circulars`);
    expect(r3.status).toBe(401);
  });

  it("validates upload filename sanitization and file constraints", () => {
    expect(sanitizeFileName("../../evil file?.pdf")).toBe("evil_file_.pdf");
    expect(
      validateUploadedFile({
        originalname: "malware.exe",
        mimetype: "application/x-msdownload",
        size: 100,
      } as any)
    ).toContain("Unsupported");
    expect(
      validateUploadedFile({
        originalname: "big.pdf",
        mimetype: "application/pdf",
        size: 5 * 1024 * 1024,
      } as any)
    ).toContain("4 MB");
    expect(
      validateUploadedFile({
        originalname: "memo.pdf",
        mimetype: "application/pdf",
        size: 1024,
      } as any)
    ).toBeNull();
  });

  it("prevents IDOR: Student A uploads document, Student B cannot access it, Staff verifies and notifies Student A", async () => {
    // 1. Student A creates application
    const createRes = await fetch(`${baseUrl}/api/applications`, {
      method: "POST",
      headers: {
        Authorization: "Bearer tok-stu-a",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        serviceCode: "NSRIT-PC",
        deliveryMode: "collection",
        purpose: "Placement",
      }),
    });
    expect(createRes.status).toBe(201);
    const { application } = await createRes.json();
    expect(application.studentId).toBe("stu-a");

    // 2. Student A uploads PDF document
    const fd = new FormData();
    fd.append("file", new Blob(["%PDF-1.4 fake"], { type: "application/pdf" }), "memo.pdf");
    fd.append("label", "Semester Memos");
    fd.append("docKey", "semester_memos");

    const upRes = await fetch(`${baseUrl}/api/applications/${application.id}/documents`, {
      method: "POST",
      headers: { Authorization: "Bearer tok-stu-a" },
      body: fd,
    });
    expect(upRes.status).toBe(201);
    const upData = await upRes.json();
    const versionId = upData.documentVersion.id;

    // 3. Student A can view signed URL
    const ownUrlRes = await fetch(
      `${baseUrl}/api/applications/${application.id}/documents/${versionId}/url`,
      { headers: { Authorization: "Bearer tok-stu-a" } }
    );
    expect(ownUrlRes.status).toBe(200);
    const ownUrlJson = await ownUrlRes.json();
    expect(ownUrlJson.signedUrl).toContain("ems-documents");

    // 4. Student B CANNOT access Student A's document or bootstrap Student A's applications (IDOR check)
    const idorUrlRes = await fetch(
      `${baseUrl}/api/applications/${application.id}/documents/${versionId}/url`,
      { headers: { Authorization: "Bearer tok-stu-b" } }
    );
    expect(idorUrlRes.status).toBe(403);

    const bBoot = await fetch(`${baseUrl}/api/portal/bootstrap`, {
      headers: { Authorization: "Bearer tok-stu-b" },
    }).then((r) => r.json());
    expect(bBoot.applications).toHaveLength(0);
    expect(bBoot.students).toHaveLength(0); // roster hidden from students

    // 5. Student B cannot upload into Student A's application
    const fdB = new FormData();
    fdB.append("file", new Blob(["%PDF-1.4"], { type: "application/pdf" }), "hijack.pdf");
    const idorUp = await fetch(`${baseUrl}/api/applications/${application.id}/documents`, {
      method: "POST",
      headers: { Authorization: "Bearer tok-stu-b" },
      body: fdB,
    });
    expect(idorUp.status).toBe(403);

    // 6. Staff can verify Student A's document -> Student A receives persistent notification
    const verifyRes = await fetch(
      `${baseUrl}/api/applications/${application.id}/documents/${versionId}`,
      {
        method: "PATCH",
        headers: {
          Authorization: "Bearer tok-staff",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ reviewStatus: "approved", reviewNote: "Verified" }),
      }
    );
    expect(verifyRes.status).toBe(200);

    const stuANotifs = await fetch(`${baseUrl}/api/notifications`, {
      headers: { Authorization: "Bearer tok-stu-a" },
    }).then((r) => r.json());
    expect(stuANotifs.notifications.some((n: any) => n.title.includes("Document Verified"))).toBe(true);

    // 7. Staff cannot mark application Issued (CoE-only permission)
    const staffIssueAttempt = await fetch(`${baseUrl}/api/applications/${application.id}/status`, {
      method: "PATCH",
      headers: {
        Authorization: "Bearer tok-staff",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ status: "Completed", remarks: "Attempt" }),
    });
    expect(staffIssueAttempt.status).toBe(403);

    // 8. CoE marks application Ready -> issues verifiable certificate in public registry
    const coeReady = await fetch(`${baseUrl}/api/applications/${application.id}/status`, {
      method: "PATCH",
      headers: {
        Authorization: "Bearer tok-coe",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ status: "Ready", remarks: "Ready at Room 104" }),
    });
    expect(coeReady.status).toBe(200);
    const readyApp = (await coeReady.json()).application;
    expect(readyApp.certificateNumber).toMatch(/^NSRIT-PC-/);

    const verifyCert = await fetch(
      `${baseUrl}/api/certificates/verify?cert=${encodeURIComponent(readyApp.certificateNumber)}`
    );
    expect(verifyCert.status).toBe(200);
    const certJson = await verifyCert.json();
    expect(certJson.certificate.rollNumber).toBe("22NU1A0101");
  });

  it("enforces CoE-only circular management, hides drafts, delivers PDF attachments, and tracks reads", async () => {
    // 1. Student and Staff cannot publish circulars
    const stuForm = new FormData();
    stuForm.append("title", "Fake Circular");
    stuForm.append("body", "Blocked");
    const stuAttempt = await fetch(`${baseUrl}/api/circulars`, {
      method: "POST",
      headers: { Authorization: "Bearer tok-stu-a" },
      body: stuForm,
    });
    expect(stuAttempt.status).toBe(403);

    const staffForm = new FormData();
    staffForm.append("title", "Staff Circular");
    staffForm.append("body", "Blocked");
    const staffAttempt = await fetch(`${baseUrl}/api/circulars`, {
      method: "POST",
      headers: { Authorization: "Bearer tok-staff" },
      body: staffForm,
    });
    expect(staffAttempt.status).toBe(403);

    // 2. CoE creates a DRAFT circular targeting CSE students
    const draftFd = new FormData();
    draftFd.append("title", "CSE Draft Notice");
    draftFd.append("body", "Draft details");
    draftFd.append("target_role", "student");
    draftFd.append("department_code", "CSE");
    draftFd.append("status", "draft");
    draftFd.append("attachment", new Blob(["%PDF-1.4 notice"], { type: "application/pdf" }), "notice.pdf");

    const draftRes = await fetch(`${baseUrl}/api/circulars`, {
      method: "POST",
      headers: { Authorization: "Bearer tok-coe" },
      body: draftFd,
    });
    expect(draftRes.status).toBe(201);
    const { circular } = await draftRes.json();

    // 3. Student A cannot see draft circular or download its attachment
    const listBefore = await fetch(`${baseUrl}/api/circulars`, {
      headers: { Authorization: "Bearer tok-stu-a" },
    }).then((r) => r.json());
    expect(listBefore.circulars).toHaveLength(0);

    const attBefore = await fetch(`${baseUrl}/api/circulars/${circular.id}/attachment`, {
      headers: { Authorization: "Bearer tok-stu-a" },
    });
    expect(attBefore.status).toBe(403);

    // 4. CoE publishes the circular -> only targeted CSE Student A gets notified (ECE Student B does not)
    const pubRes = await fetch(`${baseUrl}/api/circulars/${circular.id}`, {
      method: "PATCH",
      headers: {
        Authorization: "Bearer tok-coe",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ status: "published" }),
    });
    expect(pubRes.status).toBe(200);

    const listStuA = await fetch(`${baseUrl}/api/circulars`, {
      headers: { Authorization: "Bearer tok-stu-a" },
    }).then((r) => r.json());
    expect(listStuA.circulars).toHaveLength(1);

    const listStuB = await fetch(`${baseUrl}/api/circulars`, {
      headers: { Authorization: "Bearer tok-stu-b" },
    }).then((r) => r.json());
    expect(listStuB.circulars).toHaveLength(0); // ECE filtered out!

    // 5. Student A opens PDF & marks circular read -> CoE sees read receipt
    const attAfter = await fetch(`${baseUrl}/api/circulars/${circular.id}/attachment`, {
      headers: { Authorization: "Bearer tok-stu-a" },
    });
    expect(attAfter.status).toBe(200);

    await fetch(`${baseUrl}/api/circulars/${circular.id}/read`, {
      method: "POST",
      headers: { Authorization: "Bearer tok-stu-a" },
    });

    const readersRes = await fetch(`${baseUrl}/api/circulars/${circular.id}/readers`, {
      headers: { Authorization: "Bearer tok-coe" },
    }).then((r) => r.json());
    expect(readersRes.readers).toHaveLength(1);
    expect(readersRes.readers[0].user_id).toBe("stu-a");

    // 6. Verify unread notification count for Student A
    const stuANotifs = await fetch(`${baseUrl}/api/notifications`, {
      headers: { Authorization: "Bearer tok-stu-a" },
    }).then((r) => r.json());
    expect(stuANotifs.unreadCount).toBe(1);

    // 7. Staff circular targeting & CoE DELETE endpoint + RBAC check
    const staffCircFd = new FormData();
    staffCircFd.append("title", "Staff Verification Guidelines");
    staffCircFd.append("body", "Staff-only circular");
    staffCircFd.append("target_role", "staff");
    staffCircFd.append("status", "published");

    const staffCircRes = await fetch(`${baseUrl}/api/circulars`, {
      method: "POST",
      headers: { Authorization: "Bearer tok-coe" },
      body: staffCircFd,
    });
    expect(staffCircRes.status).toBe(201);

    const staffList = await fetch(`${baseUrl}/api/circulars`, {
      headers: { Authorization: "Bearer tok-staff" },
    }).then((r) => r.json());
    expect(staffList.circulars.some((c: any) => c.title === "Staff Verification Guidelines")).toBe(true);

    const staffNotifs = await fetch(`${baseUrl}/api/notifications`, {
      headers: { Authorization: "Bearer tok-staff" },
    }).then((r) => r.json());
    expect(staffNotifs.unreadCount).toBe(1);

    // Staff & Student cannot delete circular (403); CoE can delete (200)
    const staffDel = await fetch(`${baseUrl}/api/circulars/${circular.id}`, {
      method: "DELETE",
      headers: { Authorization: "Bearer tok-staff" },
    });
    expect(staffDel.status).toBe(403);

    const coeDel = await fetch(`${baseUrl}/api/circulars/${circular.id}`, {
      method: "DELETE",
      headers: { Authorization: "Bearer tok-coe" },
    });
    expect(coeDel.status).toBe(200);
  });

  it("prevents duplicate notifications and delivers due scheduled notifications", async () => {
    // 1. Deduplication check
    const first = await dispatchNotifications(mockDb as any, {
      title: "Fee Reminder",
      message: "Pay before Friday",
      audience: { type: "all_students" },
      dedupeKeyPrefix: "fee-2026",
      sendPush: false,
      sendEmail: false,
    });
    expect(first.created).toBe(2);

    const second = await dispatchNotifications(mockDb as any, {
      title: "Fee Reminder",
      message: "Pay before Friday",
      audience: { type: "all_students" },
      dedupeKeyPrefix: "fee-2026",
      sendPush: false,
      sendEmail: false,
    });
    expect(second.created).toBe(0);
    expect(second.skippedDuplicates).toBe(2);

    // 2. Scheduled notification check
    const futureIso = new Date(Date.now() + 60_000).toISOString();
    const sched = await dispatchNotifications(mockDb as any, {
      title: "Scheduled Exam Alert",
      message: "Tomorrow morning 9:30 AM",
      audience: { type: "all_staff" },
      scheduledFor: futureIso,
      sendPush: false,
      sendEmail: false,
    });
    expect(sched.scheduled).toBe(true);
    expect(mockDb.tables.notifications.find((n) => n.title === "Scheduled Exam Alert")?.delivery_status).toBe("scheduled");

    // Simulate scheduled time passing and trigger processor
    const row = mockDb.tables.notifications.find((n) => n.title === "Scheduled Exam Alert");
    row.scheduled_for = new Date(Date.now() - 1000).toISOString();
    const processed = await processScheduledNotifications(mockDb as any);
    expect(processed.processed).toBe(1);
    const updatedSched = mockDb.tables.notifications.find((n) => n.title === "Scheduled Exam Alert");
    expect(updatedSched.delivery_status).toBe("sent");
  });

  it("extracts uploaded document text, enforces role-safe notices, chunks long docs, and caches 30s", async () => {
    // 1. Student cannot upload knowledge files (403)
    const stuFd = new FormData();
    stuFd.append("file", new Blob(["hello"], { type: "text/plain" }), "note.txt");
    const stuUp = await fetch(`${baseUrl}/api/documents/upload`, {
      method: "POST",
      headers: { Authorization: "Bearer tok-stu-a" },
      body: stuFd,
    });
    expect(stuUp.status).toBe(403);

    // 2. Staff can upload TXT file -> stored + text saved in documents_text
    const staffFd = new FormData();
    staffFd.append(
      "file",
      new Blob(["B.Tech IV-I Supplementary Exam Fee is Rs 1200 before 30 Dec 2026."], { type: "text/plain" }),
      "supp-fee.txt"
    );
    staffFd.append("title", "Supplementary Fee Instructions");
    staffFd.append("category", "Fee Notification");
    const staffUp = await fetch(`${baseUrl}/api/documents/upload`, {
      method: "POST",
      headers: { Authorization: "Bearer tok-staff" },
      body: staffFd,
    });
    expect(staffUp.status).toBe(201);
    expect(mockDb.tables.documents_text).toHaveLength(1);
    expect(mockDb.tables.documents_text[0].content).toContain("Rs 1200");

    // 3. Long document (>3200 chars) selects top 5 relevant chunks instead of returning all chunks
    const longFiller = Array.from({ length: 10 }, (_, idx) =>
      `Section ${idx + 1}: General academic calendar schedule and attendance rules for semester ${idx + 1}. `.repeat(6)
    ).join("\n\n");
    const needleSection = "\n\nSection Special: Condonation fee for 65% attendance is Rs 500 payable at Room 104.\n\n";
    const chunks = selectDocumentChunksForPrompt(
      [
        {
          id: "doc-long",
          title: "Long Handbook",
          category: "Rules",
          file_path: "circulars/handbook.txt",
          content: longFiller + needleSection + longFiller,
          uploaded_by: "coe-1",
          target_role: "all",
          created_at: new Date().toISOString(),
        },
      ],
      "What is the condonation fee for attendance?"
    );
    expect(chunks.length).toBe(5);
    expect(chunks.some((c) => c.text.includes("Rs 500"))).toBe(true);

    // 4. Role-safe notice filtering & 30s caching
    mockDb.tables.announcements.push(
      {
        id: "ann-public",
        title: "Public Campus Notice",
        body: "College open on Saturday",
        category: "General",
        target_role: "all",
        department_code: null,
        status: "published",
        publication_date: "2026-12-26T09:00:00Z",
        created_at: "2026-12-26T09:00:00Z",
      },
      {
        id: "ann-cse",
        title: "CSE Lab Schedule",
        body: "CSE labs start Jan 5",
        category: "Schedule",
        target_role: "student",
        department_code: "CSE",
        status: "published",
        publication_date: "2026-12-27T09:00:00Z",
        created_at: "2026-12-27T09:00:00Z",
      },
      {
        id: "ann-staff",
        title: "Staff Scrutiny Roster",
        body: "Confidential duty chart",
        category: "Internal",
        target_role: "staff",
        department_code: null,
        status: "published",
        publication_date: "2026-12-27T10:00:00Z",
        created_at: "2026-12-27T10:00:00Z",
      }
    );

    const pubScope = await loadScopedChatKnowledge(mockDb as any, null, "schedule");
    expect(pubScope.fromCache).toBe(false);
    expect(pubScope.notices.map((n) => n.title)).toEqual(["Public Campus Notice"]);

    // Second call within 30s hits cache; Student A (CSE) sees Public + CSE notices, never Staff notice
    const cseScope = await loadScopedChatKnowledge(
      mockDb as any,
      mockDb.tables.profiles.find((p) => p.id === "stu-a"),
      "schedule"
    );
    expect(cseScope.fromCache).toBe(true);
    expect(cseScope.notices.map((n) => n.title)).toEqual([
      "CSE Lab Schedule",
      "Public Campus Notice",
    ]);

    // 5. Public /api/chat never leaks student personal data even if client sends studentContext
    const origKey = process.env.GEMINI_API_KEY;
    delete process.env.GEMINI_API_KEY;
    try {
      const chatRes = await fetch(`${baseUrl}/api/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: "Tell me CGPA of roll number 22NU1A0501",
          studentContext: { name: "Spoofed", rollNumber: "22NU1A0501" },
        }),
      });
      expect(chatRes.status).toBe(200);
      const chatJson = await chatRes.json();
      expect(chatJson.reply).not.toContain("Spoofed");
    } finally {
      if (origKey !== undefined) process.env.GEMINI_API_KEY = origKey;
    }
  });

  it("saves persistent per-user chat history, supports New Chat, and blocks cross-user access", async () => {
    const origKey = process.env.GEMINI_API_KEY;
    delete process.env.GEMINI_API_KEY;
    // Override UUID generation for chat_conversations so UUID validation passes
    const origInsert = mockDb.from;
    let uuidSeq = 1;
    mockDb.from = ((table: string) => {
      const builder = origInsert(table);
      if (table === "chat_conversations") {
        const origInsertFn = builder.insert.bind(builder);
        builder.insert = (payload: any) => {
          const rows = Array.isArray(payload) ? payload : [payload];
          const withUuid = rows.map((r) => ({
            ...r,
            id: r.id || `00000000-0000-4000-8000-${String(uuidSeq++).padStart(12, "0")}`,
          }));
          return origInsertFn(Array.isArray(payload) ? withUuid : withUuid[0]);
        };
      }
      return builder;
    }) as any;

    try {
      // 1. Unauthenticated requests blocked
      expect((await fetch(`${baseUrl}/api/chat/conversations`)).status).toBe(401);
      expect(
        (await fetch(`${baseUrl}/api/chat/conversations/00000000-0000-4000-8000-000000000001/messages`)).status
      ).toBe(401);

      // 2. First message from Student A auto-creates a conversation with title & saves both turns
      const firstRes = await fetch(`${baseUrl}/api/chat`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer tok-stu-a",
        },
        body: JSON.stringify({
          message: "What is the Provisional Certificate fee?",
          history: [],
        }),
      });
      expect(firstRes.status).toBe(200);
      const firstJson = await firstRes.json();
      expect(firstJson.conversationId).toBeTruthy();
      expect(firstJson.conversation.title).toContain("Provisional Certificate");
      const conv1Id = firstJson.conversationId;

      // 3. Follow-up appends to the SAME conversation
      const followRes = await fetch(`${baseUrl}/api/chat`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer tok-stu-a",
        },
        body: JSON.stringify({
          message: "How long does it take?",
          conversationId: conv1Id,
          history: [{ role: "user", text: "What is the Provisional Certificate fee?" }],
        }),
      });
      expect(followRes.status).toBe(200);
      const followJson = await followRes.json();
      expect(followJson.conversationId).toBe(conv1Id);

      // 4. Starting a New Chat (no conversationId) creates a second conversation without overwriting the first
      const secondRes = await fetch(`${baseUrl}/api/chat`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer tok-stu-a",
        },
        body: JSON.stringify({
          message: "Tell me about Bonafide certificate",
          history: [],
        }),
      });
      expect(secondRes.status).toBe(200);
      const secondJson = await secondRes.json();
      expect(secondJson.conversationId).not.toBe(conv1Id);

      // 5. Student A lists both conversations and reads all 4 messages of conv1
      const listA = await (
        await fetch(`${baseUrl}/api/chat/conversations`, {
          headers: { Authorization: "Bearer tok-stu-a" },
        })
      ).json();
      expect(listA.conversations).toHaveLength(2);

      const msgsA = await (
        await fetch(`${baseUrl}/api/chat/conversations/${conv1Id}/messages`, {
          headers: { Authorization: "Bearer tok-stu-a" },
        })
      ).json();
      expect(msgsA.messages).toHaveLength(4);
      expect(msgsA.messages[0].role).toBe("user");
      expect(msgsA.messages[1].role).toBe("assistant");
      expect(msgsA.messages[2].text).toBe("How long does it take?");

      // 6. Student B CANNOT list, read, or append to Student A's conversations
      const listB = await (
        await fetch(`${baseUrl}/api/chat/conversations`, {
          headers: { Authorization: "Bearer tok-stu-b" },
        })
      ).json();
      expect(listB.conversations).toHaveLength(0);

      const readB = await fetch(`${baseUrl}/api/chat/conversations/${conv1Id}/messages`, {
        headers: { Authorization: "Bearer tok-stu-b" },
      });
      expect(readB.status).toBe(404);

      const appendB = await fetch(`${baseUrl}/api/chat`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer tok-stu-b",
        },
        body: JSON.stringify({
          message: "Trying to hijack Student A chat",
          conversationId: conv1Id,
        }),
      });
      expect(appendB.status).toBe(404);

      // 7. Editing Student A's first message updates it in place, drops stale turns, and updates title
      const firstUserMsgId = msgsA.messages[0].id;
      const editB = await fetch(`${baseUrl}/api/chat`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer tok-stu-b",
        },
        body: JSON.stringify({
          message: "Hijack edit",
          conversationId: conv1Id,
          editMessageId: firstUserMsgId,
        }),
      });
      expect(readB.status).toBe(404);
      expect(editB.status).toBe(404);

      const editRes = await fetch(`${baseUrl}/api/chat`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer tok-stu-a",
        },
        body: JSON.stringify({
          message: "What is the CMM fee?",
          conversationId: conv1Id,
          editMessageId: firstUserMsgId,
          history: [],
        }),
      });
      expect(editRes.status).toBe(200);
      const editJson = await editRes.json();
      expect(editJson.userMessageId).toBe(firstUserMsgId);
      expect(editJson.conversation.title).toContain("CMM fee");

      const afterEdit = await (
        await fetch(`${baseUrl}/api/chat/conversations/${conv1Id}/messages`, {
          headers: { Authorization: "Bearer tok-stu-a" },
        })
      ).json();
      expect(afterEdit.messages).toHaveLength(2);
      expect(afterEdit.messages[0].id).toBe(firstUserMsgId);
      expect(afterEdit.messages[0].role).toBe("user");
      expect(afterEdit.messages[0].text).toBe("What is the CMM fee?");
      expect(afterEdit.messages[1].role).toBe("assistant");
    } finally {
      mockDb.from = origInsert;
      if (origKey !== undefined) process.env.GEMINI_API_KEY = origKey;
    }
  });

  it("normalizes LaTeX/HTML artifacts and preserves normal currency and code spans", () => {
    expect(normalizeLatexAndFormatting("Submit $10^{\\text{th}}$ marks memo")).toBe(
      "Submit 10th marks memo"
    );
    expect(normalizeLatexAndFormatting("Pass requires $\\geq 40\\%$ and $x^2$")).toBe(
      "Pass requires ≥ 40% and x²"
    );
    expect(normalizeLatexAndFormatting("Fee range is $50 to $100.")).toBe(
      "Fee range is $50 to $100."
    );
    expect(normalizeLatexAndFormatting("<sup>1st</sup> draft <br/><b>Note</b>")).toBe(
      "1st draft\nNote"
    );
    expect(normalizeLatexAndFormatting("Use code `10^{th}` verbatim")).toBe(
      "Use code `10^{th}` verbatim"
    );
  });

  it("groups and deduplicates inline citations into a single bottom Sources list", () => {
    const raw = [
      "### Exam Fee Details",
      "- Regular fee is **Rs. 2000/-** *(Source: VII Sem Regular AR23, 03 Oct 2026)*",
      "- Submit photocopy of $10^{\\text{th}}$ memo *(Source: VII Sem Regular AR23, 03 Oct 2026)*",
      "- Supplementary fee is **Rs. 500/-** (Source: VII Sem Supp AR20, 03 Oct 2026; Exam Guidelines, 01 Oct 2026)",
    ].join("\n");

    const { body, sources } = extractSourcesAndBody(raw);
    expect(body).not.toContain("Source:");
    expect(body).toContain("10th memo");
    expect(body).not.toContain("\\text");
    expect(sources).toEqual([
      "VII Sem Regular AR23, 03 Oct 2026",
      "VII Sem Supp AR20, 03 Oct 2026",
      "Exam Guidelines, 01 Oct 2026",
    ]);
  });
});
