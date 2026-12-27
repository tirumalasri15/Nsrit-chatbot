import { Router } from "express";
import crypto from "crypto";
import {
  DOCUMENTS_BUCKET,
  ensureStorageBuckets,
  getSupabaseAdmin,
  requireAuth,
  type AuthenticatedRequest,
  type ProfileRow,
} from "../supabaseAdmin.js";
import { parseSingleUpload, sanitizeFileName } from "../uploadMiddleware.js";
import { dispatchNotifications } from "../notifications.js";

type DbAppStatus =
  | "submitted"
  | "resubmitted"
  | "under_verification"
  | "correction_requested"
  | "college_approved"
  | "processing"
  | "forwarded"
  | "ready"
  | "issued"
  | "rejected";

type UiAppStatus =
  | "Submitted"
  | "Under Verification"
  | "Documents Required"
  | "Approved"
  | "Processing"
  | "Ready"
  | "Completed"
  | "Rejected";

const DB_TO_UI_STATUS: Record<DbAppStatus, UiAppStatus> = {
  submitted: "Submitted",
  resubmitted: "Under Verification",
  under_verification: "Under Verification",
  correction_requested: "Documents Required",
  college_approved: "Approved",
  processing: "Processing",
  forwarded: "Processing",
  ready: "Ready",
  issued: "Completed",
  rejected: "Rejected",
};

const UI_TO_DB_STATUS: Record<string, DbAppStatus> = {
  Submitted: "submitted",
  "Under Verification": "under_verification",
  "Documents Required": "correction_requested",
  Approved: "college_approved",
  Processing: "processing",
  Ready: "ready",
  Completed: "issued",
  Rejected: "rejected",
  submitted: "submitted",
  resubmitted: "resubmitted",
  under_verification: "under_verification",
  correction_requested: "correction_requested",
  college_approved: "college_approved",
  processing: "processing",
  forwarded: "forwarded",
  ready: "ready",
  issued: "issued",
  rejected: "rejected",
};

function formatFileSize(bytes: number | null | undefined): string {
  if (!bytes || bytes <= 0) return "0 KB";
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function mapCertificateRow(c: any) {
  return {
    id: c.id,
    certificateNumber: c.certificate_no,
    serviceType: c.type,
    studentName: c.holder_name,
    rollNumber: c.roll_number,
    course: c.course || "B.Tech",
    branch: c.branch || "Engineering",
    regulation: c.regulation || "NR20",
    yearOfPassing: c.year_of_passing || new Date(c.issued_at).getFullYear().toString(),
    cgpa: Number(c.cgpa || 0),
    division: c.division || "FIRST CLASS",
    issueDate: new Date(c.issued_at).toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "long",
      year: "numeric",
    }),
    isValid: c.status === "valid",
    signedBy: c.signed_by || "Controller of Examinations, NSRIT",
    remarks: c.remarks || undefined,
  };
}

function buildApplicationPayload(
  app: any,
  studentProfile: any,
  rosterRow: any,
  serviceRow: any,
  docs: any[],
  events: any[],
  certRow: any
) {
  const details = app.details || {};
  const branchName = details.branch || rosterRow?.branch_code || studentProfile?.branch_code || "Engineering";
  const rollNumber = details.rollNumber || studentProfile?.roll_number || rosterRow?.roll_number || "UNASSIGNED";
  const studentName = details.studentName || studentProfile?.full_name || rosterRow?.full_name || "NSRIT Student";

  const mappedDocs = docs.map((d) => {
    const versions = (d.document_versions || []).sort((a: any, b: any) => b.version - a.version);
    const latest = versions[0];
    const ext = latest?.file_name?.split(".").pop()?.toLowerCase() || "pdf";
    return {
      id: latest?.id || d.id,
      docId: d.id,
      docKey: d.doc_key,
      name: latest?.file_name || d.label,
      size: formatFileSize(latest?.size_bytes),
      type: ext === "png" || ext === "jpg" || ext === "jpeg" ? "jpg" : "pdf",
      fileUrl: latest ? `/api/applications/${app.id}/documents/${latest.id}/url` : undefined,
      uploadedAt: latest?.created_at || app.created_at,
      status:
        latest?.review_status === "approved"
          ? "verified"
          : latest?.review_status === "changes_requested"
          ? "rejected"
          : "uploaded",
      rejectionReason: latest?.review_note || undefined,
      label: d.label,
      version: latest?.version || 1,
    };
  });

  const timeline = (events || [])
    .slice()
    .sort((a: any, b: any) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime())
    .map((e: any) => ({
      status: DB_TO_UI_STATUS[(e.action as DbAppStatus)] || (e.action as UiAppStatus) || "Submitted",
      title: e.action,
      description: e.note || "",
      timestamp: e.created_at,
      actor: e.actor_name,
    }));

  return {
    id: app.id,
    studentId: app.student_id,
    studentName,
    rollNumber,
    branch: branchName,
    year: details.year || (rosterRow?.batch ? `Batch ${rosterRow.batch}` : "Current Student"),
    regulation: details.regulation || "NR20",
    serviceId: details.serviceId || app.service_code,
    serviceName: details.serviceName || serviceRow?.name || app.service_code,
    serviceCode: app.service_code,
    submittedAt: app.created_at,
    updatedAt: app.updated_at,
    status: DB_TO_UI_STATUS[app.status as DbAppStatus] || "Submitted",
    rawStatus: app.status,
    documents: mappedDocs,
    remarks: app.remarks || details.remarks || undefined,
    assignedTo: app.assigned_to || "Examination Cell Scrutiny Team",
    certificateNumber: app.certificate_number || certRow?.certificate_no || undefined,
    deliveryMode: app.delivery_mode === "post" ? "Speed Post / Courier" : "In-Person Collection",
    deliveryAddress: app.delivery_address || details.deliveryAddress || undefined,
    purpose: app.purpose || details.purpose || "",
    extraDetails: details,
    timeline,
    payment: app.payment && Object.keys(app.payment).length > 0
      ? app.payment
      : {
          amount: Number(serviceRow?.fee || 0),
          status: "Paid",
          reference: `TXN-${app.id}`,
          date: app.created_at.slice(0, 10),
        },
    certificateDetails: certRow
      ? {
          certificateId: certRow.certificate_no,
          issueDate: new Date(certRow.issued_at).toLocaleDateString("en-GB", {
            day: "2-digit",
            month: "long",
            year: "numeric",
          }),
          qrCodeText: `${process.env.APP_URL || ""}/verify?cert=${encodeURIComponent(certRow.certificate_no)}`,
          division: certRow.division || "FIRST CLASS",
          cgpa: Number(certRow.cgpa || details.cgpa || 0),
        }
      : undefined,
  };
}

async function hydrateApplications(
  supabase: ReturnType<typeof getSupabaseAdmin> & object,
  apps: any[]
) {
  if (!apps || apps.length === 0) return [];
  const appIds = apps.map((a) => a.id);
  const studentIds = Array.from(new Set(apps.map((a) => a.student_id)));
  const serviceCodes = Array.from(new Set(apps.map((a) => a.service_code)));

  const [
    { data: profiles },
    { data: services },
    { data: docs },
    { data: events },
    { data: certs },
  ] = await Promise.all([
    supabase.from("profiles").select("id, full_name, email, roll_number, branch_code, phone").in("id", studentIds),
    supabase.from("services").select("code, name, fee, category, description").in("code", serviceCodes),
    supabase
      .from("application_documents")
      .select("id, application_id, doc_key, label, document_versions(*)")
      .in("application_id", appIds),
    supabase.from("application_events").select("*").in("application_id", appIds),
    supabase.from("certificates").select("*").in("application_id", appIds),
  ]);

  const rollNumbers = Array.from(
    new Set((profiles || []).map((p: any) => p.roll_number).filter(Boolean))
  );
  const { data: rosterRows } = rollNumbers.length > 0
    ? await supabase
        .from("student_roster")
        .select("roll_number, full_name, branch_code, batch, status")
        .in("roll_number", rollNumbers)
    : { data: [] };

  const profileMap = new Map((profiles || []).map((p: any) => [p.id, p]));
  const rosterMap = new Map((rosterRows || []).map((r: any) => [r.roll_number, r]));
  const serviceMap = new Map((services || []).map((s: any) => [s.code, s]));
  const certMap = new Map((certs || []).map((c: any) => [c.application_id, c]));

  const docsMap = new Map<string, any[]>();
  for (const d of docs || []) {
    const list = docsMap.get(d.application_id) || [];
    list.push(d);
    docsMap.set(d.application_id, list);
  }

  const eventsMap = new Map<string, any[]>();
  for (const e of events || []) {
    const list = eventsMap.get(e.application_id) || [];
    list.push(e);
    eventsMap.set(e.application_id, list);
  }

  return apps.map((app) => {
    const prof = profileMap.get(app.student_id);
    const roster = prof?.roll_number ? rosterMap.get(prof.roll_number) : undefined;
    const svc = serviceMap.get(app.service_code);
    return buildApplicationPayload(
      app,
      prof,
      roster,
      svc,
      docsMap.get(app.id) || [],
      eventsMap.get(app.id) || [],
      certMap.get(app.id)
    );
  });
}

async function generateApplicationId(supabase: ReturnType<typeof getSupabaseAdmin> & object): Promise<string> {
  const year = new Date().getFullYear();
  const { count } = await supabase
    .from("applications")
    .select("*", { count: "exact", head: true });
  const seq = String((count || 0) + 1).padStart(5, "0");
  const rand = crypto.randomBytes(2).toString("hex").toUpperCase();
  return `NSR-${year}-${seq}-${rand}`;
}

export function createApplicationsRouter(): Router {
  const router = Router();

  // Role-scoped bootstrap payload (applications, services, branches, certificates, roster for staff/coe)
  router.get("/portal/bootstrap", requireAuth(), async (req, res) => {
    const authReq = req as AuthenticatedRequest;
    const profile = authReq.userProfile!;
    const supabase = getSupabaseAdmin()!;

    try {
      const [{ data: branches }, { data: services }, { data: serviceDocs }, { data: serviceFields }] =
        await Promise.all([
          supabase.from("branches").select("*").order("code"),
          supabase.from("services").select("*").order("code"),
          supabase.from("service_documents").select("*"),
          supabase.from("service_fields").select("*").order("sort_order"),
        ]);

      let appsQuery = supabase
        .from("applications")
        .select("*")
        .order("updated_at", { ascending: false });
      if (profile.role === "student") {
        appsQuery = appsQuery.eq("student_id", profile.id);
      }

      const { data: rawApps, error: appsErr } = await appsQuery;
      if (appsErr) {
        return res.status(500).json({ error: appsErr.message });
      }

      const applications = await hydrateApplications(supabase, rawApps || []);

      // Certificates scoped by role
      let certsQuery = supabase.from("certificates").select("*").order("issued_at", { ascending: false });
      if (profile.role === "student") {
        certsQuery = profile.roll_number
          ? certsQuery.eq("roll_number", profile.roll_number)
          : certsQuery.eq("roll_number", "__NONE__");
      }
      const { data: rawCerts } = await certsQuery;
      const certificates = (rawCerts || []).map(mapCertificateRow);

      // Students list & audit logs ONLY exposed to Staff and CoE (never to students!)
      let students: any[] = [];
      let auditLogs: any[] = [];

      if (profile.role === "staff" || profile.role === "coe") {
        const [{ data: roster }, { data: studentProfiles }, { data: logs }] = await Promise.all([
          supabase.from("student_roster").select("*").order("roll_number").limit(600),
          supabase.from("profiles").select("*").eq("role", "student"),
          supabase.from("audit_log").select("*").order("created_at", { ascending: false }).limit(200),
        ]);

        const profByRoll = new Map((studentProfiles || []).map((p: any) => [p.roll_number, p]));
        students = (roster || []).map((r: any) => {
          const linked = profByRoll.get(r.roll_number);
          return {
            id: linked?.id || r.roll_number,
            rollNumber: r.roll_number,
            name: linked?.full_name || r.full_name,
            fatherName: "Not Recorded",
            dob: "Not Recorded",
            gender: "Not Specified",
            branch: r.branch_code || "Engineering",
            branchCode: r.branch_code || "GEN",
            year: r.batch ? `Batch ${r.batch}` : "Current Student",
            regulation: "NR20",
            college: "Nadimpalli Satyanarayana Raju Institute of Technology",
            email: linked?.email || "",
            phone: linked?.phone || "",
            cgpa: 0,
            admissionYear: r.batch ? r.batch.split("-")[0] || "" : "",
            completionYear: r.batch ? r.batch.split("-")[1] || "" : "",
            address: "Visakhapatnam, Andhra Pradesh",
            section: "-",
            batch: r.batch || "",
            status: r.status || "active",
            registered: Boolean(linked),
          };
        });

        auditLogs = (logs || []).map((l: any) => ({
          id: l.id,
          adminName: l.actor_name,
          adminRole: l.metadata?.role || "Examination Cell",
          action: l.action,
          requestId: l.target_id || "-",
          studentRoll: l.metadata?.rollNumber || "-",
          timestamp: l.created_at,
          remarks: l.metadata?.remarks || "",
        }));
      }

      // Attach fields & docs onto services catalog
      const svcDocsMap = new Map<string, any[]>();
      for (const sd of serviceDocs || []) {
        const list = svcDocsMap.get(sd.service_code) || [];
        list.push(sd);
        svcDocsMap.set(sd.service_code, list);
      }
      const svcFieldsMap = new Map<string, any[]>();
      for (const sf of serviceFields || []) {
        const list = svcFieldsMap.get(sf.service_code) || [];
        list.push(sf);
        svcFieldsMap.set(sf.service_code, list);
      }

      const enrichedServices = (services || []).map((s: any) => ({
        ...s,
        documents: svcDocsMap.get(s.code) || [],
        fields: svcFieldsMap.get(s.code) || [],
      }));

      return res.json({
        branches: branches || [],
        services: enrichedServices,
        applications,
        certificates,
        students,
        auditLogs,
      });
    } catch (err: any) {
      return res.status(500).json({ error: err?.message || "Failed to load portal data." });
    }
  });

  // Create a new application (STUDENT ONLY)
  router.post("/applications", requireAuth(["student"]), async (req, res) => {
    const authReq = req as AuthenticatedRequest;
    const profile = authReq.userProfile!;
    const supabase = getSupabaseAdmin()!;

    const serviceCode = typeof req.body?.serviceCode === "string" ? req.body.serviceCode.trim() : "";
    const deliveryMode = req.body?.deliveryMode === "post" ? "post" : "collection";
    const deliveryAddress =
      typeof req.body?.deliveryAddress === "string" ? req.body.deliveryAddress.trim() : "";
    const purpose = typeof req.body?.purpose === "string" ? req.body.purpose.trim() : "";
    const details = req.body?.details && typeof req.body.details === "object" ? req.body.details : {};

    if (!serviceCode) {
      return res.status(400).json({ error: "serviceCode is required." });
    }
    if (!purpose) {
      return res.status(400).json({ error: "Application purpose is required." });
    }

    try {
      const { data: svc, error: svcErr } = await supabase
        .from("services")
        .select("*")
        .eq("code", serviceCode)
        .eq("active", true)
        .maybeSingle();

      if (svcErr || !svc) {
        return res.status(404).json({ error: "Requested service is not found or inactive." });
      }

      const appId = await generateApplicationId(supabase);
      const transcriptSets = Number(details.transcriptSets || 1);
      const amount =
        svc.code === "NSRIT-TR" && Number.isFinite(transcriptSets) && transcriptSets > 0
          ? Number(svc.fee) * transcriptSets
          : Number(svc.fee);

      const payment = {
        amount,
        status: "Paid",
        reference: `TXN-NSRIT-${Date.now().toString().slice(-6)}`,
        date: new Date().toISOString().slice(0, 10),
      };

      const { data: created, error: createErr } = await supabase
        .from("applications")
        .insert({
          id: appId,
          student_id: profile.id,
          service_code: svc.code,
          status: "submitted",
          details: {
            ...details,
            studentName: profile.full_name,
            rollNumber: profile.roll_number,
            branch: profile.branch_code,
            serviceName: svc.name,
            purpose,
          },
          delivery_mode: deliveryMode,
          delivery_address:
            deliveryMode === "post" ? deliveryAddress : "Room 104 Counter, NSRIT Campus",
          purpose,
          assigned_to: "Examination Cell Scrutiny Team",
          payment,
          remarks: "Application submitted online and queued for document verification.",
        })
        .select("*")
        .single();

      if (createErr || !created) {
        return res.status(400).json({ error: createErr?.message || "Failed to create application." });
      }

      await supabase.from("application_events").insert({
        application_id: created.id,
        actor_id: profile.id,
        actor_name: `Student (${profile.full_name})`,
        action: "Submitted",
        note: `Submitted ${svc.name} application (${payment.reference}).`,
      });

      await supabase.from("audit_log").insert({
        actor_id: profile.id,
        actor_name: profile.full_name,
        action: "Application Submitted",
        target_id: created.id,
        metadata: { rollNumber: profile.roll_number, role: "student", remarks: svc.name },
      });

      // Notify submitting student + staff queue
      await Promise.all([
        dispatchNotifications(supabase, {
          title: `Application Submitted (${created.id})`,
          message: `Your ${svc.name} application has been received and queued for verification.`,
          link: "/student",
          type: "success",
          category: "application",
          referenceType: "application",
          referenceId: created.id,
          audience: { type: "users", userIds: [profile.id] },
          dedupeKeyPrefix: `app:${created.id}:submitted`,
          sendPush: true,
          sendEmail: false,
        }),
        dispatchNotifications(supabase, {
          title: `New Application for Verification: ${created.id}`,
          message: `${profile.full_name} (${profile.roll_number || "Student"}) submitted ${svc.name}.`,
          link: "/staff",
          type: "info",
          category: "application",
          referenceType: "application",
          referenceId: created.id,
          audience: { type: "all_staff" },
          dedupeKeyPrefix: `staff:${created.id}:submitted`,
          sendPush: true,
          sendEmail: false,
        }),
      ]);

      const [hydrated] = await hydrateApplications(supabase, [created]);
      return res.status(201).json({ application: hydrated });
    } catch (err: any) {
      return res.status(500).json({ error: err?.message || "Failed to create application." });
    }
  });

  // Upload document to an application (STRICT OWNERSHIP CHECK: only owning student)
  router.post(
    "/applications/:id/documents",
    requireAuth(["student"]),
    parseSingleUpload("file"),
    async (req, res) => {
      const authReq = req as AuthenticatedRequest;
      const profile = authReq.userProfile!;
      const supabase = getSupabaseAdmin()!;
      const { id } = req.params;

      if (!req.file) {
        return res.status(400).json({ error: "Document file is required." });
      }

      const label =
        typeof req.body?.label === "string" && req.body.label.trim()
          ? req.body.label.trim()
          : "Supporting Document";
      const docKey =
        typeof req.body?.docKey === "string" && req.body.docKey.trim()
          ? req.body.docKey.trim().toLowerCase().replace(/[^a-z0-9_-]+/g, "_")
          : label.toLowerCase().replace(/[^a-z0-9_-]+/g, "_").slice(0, 64);

      try {
        const { data: app } = await supabase
          .from("applications")
          .select("*")
          .eq("id", id)
          .maybeSingle();

        if (!app) {
          return res.status(404).json({ error: "Application not found." });
        }
        if (app.student_id !== profile.id) {
          return res.status(403).json({ error: "Forbidden: you do not own this application." });
        }

        await ensureStorageBuckets(supabase);

        // Find or create application_documents row
        let { data: appDoc } = await supabase
          .from("application_documents")
          .select("*")
          .eq("application_id", app.id)
          .eq("doc_key", docKey)
          .maybeSingle();

        if (!appDoc) {
          const { data: newDoc, error: docErr } = await supabase
            .from("application_documents")
            .insert({
              application_id: app.id,
              doc_key: docKey,
              label,
            })
            .select("*")
            .single();
          if (docErr || !newDoc) {
            return res.status(500).json({ error: docErr?.message || "Failed to register document." });
          }
          appDoc = newDoc;
        }

        const { data: existingVersions } = await supabase
          .from("document_versions")
          .select("version")
          .eq("application_document_id", appDoc.id)
          .order("version", { ascending: false })
          .limit(1);

        const nextVersion = (existingVersions?.[0]?.version || 0) + 1;
        const cleanName = sanitizeFileName(req.file.originalname);
        const storagePath = `${profile.id}/${app.id}/${docKey}/v${nextVersion}_${Date.now()}_${cleanName}`;

        const { error: uploadErr } = await supabase.storage
          .from(DOCUMENTS_BUCKET)
          .upload(storagePath, req.file.buffer, {
            contentType: req.file.mimetype,
            upsert: false,
          });

        if (uploadErr) {
          return res.status(500).json({ error: `Storage upload failed: ${uploadErr.message}` });
        }

        const { data: versionRow, error: verErr } = await supabase
          .from("document_versions")
          .insert({
            application_document_id: appDoc.id,
            version: nextVersion,
            storage_path: storagePath,
            file_name: req.file.originalname,
            mime_type: req.file.mimetype,
            size_bytes: req.file.size,
            review_status: "pending",
          })
          .select("*")
          .single();

        if (verErr || !versionRow) {
          return res.status(500).json({ error: verErr?.message || "Failed to save document metadata." });
        }

        // If resubmitting after correction request, advance status -> resubmitted
        if (app.status === "correction_requested") {
          await supabase
            .from("applications")
            .update({
              status: "resubmitted",
              remarks: "Student uploaded corrected supporting document.",
            })
            .eq("id", app.id);

          await supabase.from("application_events").insert({
            application_id: app.id,
            actor_id: profile.id,
            actor_name: `Student (${profile.full_name})`,
            action: "Documents Resubmitted",
            note: `Uploaded replacement "${req.file.originalname}" (${label}).`,
          });

          await dispatchNotifications(supabase, {
            title: `Documents Resubmitted: ${app.id}`,
            message: `${profile.full_name} uploaded "${req.file.originalname}" for re-verification.`,
            link: "/staff",
            type: "info",
            category: "document",
            referenceType: "application",
            referenceId: app.id,
            audience: { type: "all_staff" },
            dedupeKeyPrefix: `app:${app.id}:resubmitted:v${versionRow.id}`,
            sendPush: true,
          });
        } else {
          await supabase.from("application_events").insert({
            application_id: app.id,
            actor_id: profile.id,
            actor_name: `Student (${profile.full_name})`,
            action: "Document Uploaded",
            note: `Uploaded "${req.file.originalname}" for ${label}.`,
          });
        }

        const { data: refreshedApp } = await supabase
          .from("applications")
          .select("*")
          .eq("id", app.id)
          .single();
        const [hydrated] = await hydrateApplications(supabase, [refreshedApp]);

        return res.status(201).json({
          documentVersion: versionRow,
          application: hydrated,
        });
      } catch (err: any) {
        return res.status(500).json({ error: err?.message || "Document upload failed." });
      }
    }
  );

  // Get short-lived signed URL for an uploaded document (PREVENTS IDOR!)
  router.get("/applications/:id/documents/:versionId/url", requireAuth(), async (req, res) => {
    const authReq = req as AuthenticatedRequest;
    const profile = authReq.userProfile!;
    const supabase = getSupabaseAdmin()!;
    const { id, versionId } = req.params;

    const { data: app } = await supabase
      .from("applications")
      .select("id, student_id")
      .eq("id", id)
      .maybeSingle();

    if (!app) {
      return res.status(404).json({ error: "Application not found." });
    }

    // Strict ownership / role check
    const isAllowed =
      profile.role === "staff" ||
      profile.role === "coe" ||
      (profile.role === "student" && app.student_id === profile.id);

    if (!isAllowed) {
      return res.status(403).json({
        error: "Forbidden: you do not have permission to view this document.",
      });
    }

    const { data: versionRow } = await supabase
      .from("document_versions")
      .select("id, storage_path, file_name, mime_type, application_documents!inner(application_id)")
      .eq("id", versionId)
      .eq("application_documents.application_id", id)
      .maybeSingle();

    if (!versionRow) {
      return res.status(404).json({ error: "Document version not found." });
    }

    const { data: signed, error: signErr } = await supabase.storage
      .from(DOCUMENTS_BUCKET)
      .createSignedUrl(versionRow.storage_path, 300, {
        download: req.query.download === "1" ? versionRow.file_name : false,
      });

    if (signErr || !signed?.signedUrl) {
      return res.status(500).json({ error: signErr?.message || "Unable to sign document URL." });
    }

    return res.json({
      signedUrl: signed.signedUrl,
      fileName: versionRow.file_name,
      mimeType: versionRow.mime_type,
    });
  });

  // Verify or reject a document version (STAFF or COE ONLY)
  router.patch(
    "/applications/:id/documents/:versionId",
    requireAuth(["staff", "coe"]),
    async (req, res) => {
      const authReq = req as AuthenticatedRequest;
      const profile = authReq.userProfile!;
      const supabase = getSupabaseAdmin()!;
      const { id, versionId } = req.params;

      const reviewStatus = req.body?.reviewStatus;
      const reviewNote = typeof req.body?.reviewNote === "string" ? req.body.reviewNote.trim() : "";

      if (!["approved", "changes_requested"].includes(reviewStatus)) {
        return res.status(400).json({ error: "reviewStatus must be 'approved' or 'changes_requested'." });
      }

      const { data: app } = await supabase
        .from("applications")
        .select("*")
        .eq("id", id)
        .maybeSingle();

      if (!app) {
        return res.status(404).json({ error: "Application not found." });
      }

      const { data: updatedVer, error: verErr } = await supabase
        .from("document_versions")
        .update({
          review_status: reviewStatus,
          review_note: reviewNote || null,
          reviewed_by: profile.id,
        })
        .eq("id", versionId)
        .select("*, application_documents!inner(application_id, label)")
        .eq("application_documents.application_id", id)
        .maybeSingle();

      if (verErr || !updatedVer) {
        return res.status(404).json({ error: verErr?.message || "Document version not found." });
      }

      const docLabel = (updatedVer as any).application_documents?.label || updatedVer.file_name;

      await supabase.from("application_events").insert({
        application_id: app.id,
        actor_id: profile.id,
        actor_name: `${profile.full_name} (${profile.role.toUpperCase()})`,
        action:
          reviewStatus === "approved"
            ? `Document Verified: ${docLabel}`
            : `Document Rejected: ${docLabel}`,
        note: reviewNote || (reviewStatus === "approved" ? "Document verified." : "Clarification requested."),
      });

      await supabase.from("audit_log").insert({
        actor_id: profile.id,
        actor_name: profile.full_name,
        action: reviewStatus === "approved" ? "Document Verified" : "Document Rejected",
        target_id: app.id,
        metadata: { role: profile.role, remarks: `${docLabel}: ${reviewNote}` },
      });

      // Notify student immediately of document outcome
      await dispatchNotifications(supabase, {
        title:
          reviewStatus === "approved"
            ? `Document Verified (${app.id})`
            : `Document Rejected (${app.id})`,
        message:
          reviewStatus === "approved"
            ? `Your "${docLabel}" document was verified by ${profile.full_name}.`
            : `Your "${docLabel}" document needs correction: ${reviewNote || "Please upload a clearer scan."}`,
        link: "/student",
        type: reviewStatus === "approved" ? "success" : "warning",
        category: "document",
        referenceType: "application",
        referenceId: app.id,
        audience: { type: "users", userIds: [app.student_id] },
        dedupeKeyPrefix: `doc:${versionId}:${reviewStatus}:${Date.now()}`,
        sendPush: true,
        sendEmail: reviewStatus === "changes_requested",
      });

      const { data: refreshed } = await supabase.from("applications").select("*").eq("id", app.id).single();
      const [hydrated] = await hydrateApplications(supabase, [refreshed]);

      return res.json({ application: hydrated });
    }
  );

  // Update application workflow status (STAFF limited; COE full control including certificate issuance)
  router.patch("/applications/:id/status", requireAuth(["staff", "coe"]), async (req, res) => {
    const authReq = req as AuthenticatedRequest;
    const profile = authReq.userProfile!;
    const supabase = getSupabaseAdmin()!;
    const { id } = req.params;

    const rawNextStatus = typeof req.body?.status === "string" ? req.body.status.trim() : "";
    const nextDbStatus = UI_TO_DB_STATUS[rawNextStatus];
    const remarks = typeof req.body?.remarks === "string" ? req.body.remarks.trim() : "";

    if (!nextDbStatus) {
      return res.status(400).json({ error: "Invalid application status." });
    }

    // Staff cannot perform final issuance (`issued` / `ready` / `processing` beyond verification/approval/forwarding)
    if (profile.role === "staff") {
      const staffAllowed: DbAppStatus[] = [
        "under_verification",
        "correction_requested",
        "college_approved",
        "forwarded",
        "rejected",
      ];
      if (!staffAllowed.includes(nextDbStatus)) {
        return res.status(403).json({
          error: "Only the Controller of Examinations (CoE) can move applications to Ready or Issued status.",
        });
      }
    }

    const { data: app } = await supabase
      .from("applications")
      .select("*")
      .eq("id", id)
      .maybeSingle();

    if (!app) {
      return res.status(404).json({ error: "Application not found." });
    }

    let issuedCertNo = app.certificate_number || null;

    // Issue a cryptographically chained certificate record when COE marks ready or issued
    if (profile.role === "coe" && (nextDbStatus === "ready" || nextDbStatus === "issued") && !issuedCertNo) {
      const { data: studentProf } = await supabase
        .from("profiles")
        .select("full_name, roll_number, branch_code")
        .eq("id", app.student_id)
        .maybeSingle();
      const { data: svc } = await supabase
        .from("services")
        .select("name, code")
        .eq("code", app.service_code)
        .maybeSingle();

      const shortCode = (svc?.code || app.service_code || "CERT").replace(/^NSRIT-/, "");
      const year = new Date().getFullYear();
      const serial = String(Math.floor(100000 + Math.random() * 900000));
      issuedCertNo = `NSRIT-${shortCode}-${year}-${serial}`;

      const { data: prevCert } = await supabase
        .from("certificates")
        .select("hash")
        .order("issued_at", { ascending: false })
        .limit(1)
        .maybeSingle<{ hash: string }>();

      const prevHash = prevCert?.hash || null;
      const hashInput = `${issuedCertNo}|${app.id}|${studentProf?.roll_number || ""}|${prevHash || "GENESIS"}`;
      const hash = crypto.createHash("sha256").update(hashInput).digest("hex");

      const { error: certErr } = await supabase.from("certificates").insert({
        certificate_no: issuedCertNo,
        application_id: app.id,
        type: svc?.name || app.details?.serviceName || app.service_code,
        holder_name: studentProf?.full_name || app.details?.studentName || "NSRIT Student",
        roll_number: studentProf?.roll_number || app.details?.rollNumber || "UNASSIGNED",
        status: "valid",
        prev_hash: prevHash,
        hash,
        course: "B.Tech",
        branch: app.details?.branch || studentProf?.branch_code || "Engineering",
        regulation: app.details?.regulation || "NR20",
        year_of_passing: String(year),
        cgpa: Number(app.details?.cgpa || 0),
        division: "FIRST CLASS",
        signed_by: `${profile.full_name} (Controller of Examinations)`,
        remarks: remarks || "Verified and issued digitally by NSRIT Examination Cell.",
      });

      if (certErr) {
        return res.status(500).json({ error: `Failed to issue certificate: ${certErr.message}` });
      }
    }

    const { data: updated, error: updateErr } = await supabase
      .from("applications")
      .update({
        status: nextDbStatus,
        remarks: remarks || app.remarks,
        certificate_number: issuedCertNo,
        assigned_to: profile.full_name,
      })
      .eq("id", id)
      .select("*")
      .single();

    if (updateErr || !updated) {
      return res.status(400).json({
        error: updateErr?.message || "Illegal or failed application status update.",
      });
    }

    const uiStatus = DB_TO_UI_STATUS[nextDbStatus];

    await supabase.from("application_events").insert({
      application_id: updated.id,
      actor_id: profile.id,
      actor_name: `${profile.full_name} (${profile.role.toUpperCase()})`,
      action: uiStatus,
      note: remarks || `Status updated to ${uiStatus}.`,
    });

    await supabase.from("audit_log").insert({
      actor_id: profile.id,
      actor_name: profile.full_name,
      action: `Status -> ${uiStatus}`,
      target_id: updated.id,
      metadata: {
        role: profile.role,
        rollNumber: updated.details?.rollNumber || "-",
        remarks: remarks || uiStatus,
      },
    });

    // Notify student according to milestone
    const notifTitleMap: Partial<Record<DbAppStatus, string>> = {
      under_verification: `Application Under Verification (${updated.id})`,
      correction_requested: `Action Required: Resubmit Documents (${updated.id})`,
      college_approved: `Application Approved (${updated.id})`,
      processing: `Certificate Processing (${updated.id})`,
      forwarded: `Application Forwarded to CoE (${updated.id})`,
      ready: `Certificate Ready for Collection (${updated.id})`,
      issued: `Certificate Issued & Completed (${updated.id})`,
      rejected: `Application Rejected (${updated.id})`,
    };

    const notifType: "info" | "success" | "warning" | "danger" =
      nextDbStatus === "rejected"
        ? "danger"
        : nextDbStatus === "correction_requested"
        ? "warning"
        : nextDbStatus === "college_approved" || nextDbStatus === "ready" || nextDbStatus === "issued"
        ? "success"
        : "info";

    await dispatchNotifications(supabase, {
      title: notifTitleMap[nextDbStatus] || `Application Update (${updated.id})`,
      message:
        remarks ||
        (issuedCertNo
          ? `Your credential ${issuedCertNo} is ${uiStatus.toLowerCase()}.`
          : `Application status updated to ${uiStatus}.`),
      link: "/student",
      type: notifType,
      category: nextDbStatus === "ready" || nextDbStatus === "issued" ? "certificate" : "application",
      referenceType: "application",
      referenceId: updated.id,
      audience: { type: "users", userIds: [updated.student_id] },
      dedupeKeyPrefix: `app:${updated.id}:${nextDbStatus}:${Date.now()}`,
      sendPush: true,
      sendEmail: ["college_approved", "ready", "issued", "rejected", "correction_requested"].includes(nextDbStatus),
    });

    const [hydrated] = await hydrateApplications(supabase, [updated]);
    return res.json({ application: hydrated });
  });

  return router;
}
