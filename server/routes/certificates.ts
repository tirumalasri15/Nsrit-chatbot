import { Router } from "express";
import { getSupabaseAdmin, requireAuth, type AuthenticatedRequest } from "../supabaseAdmin.js";

export function createCertificatesAndServicesRouter(): Router {
  const router = Router();

  // Public certificate serial verification from real Postgres certificates table
  router.get("/certificates/verify", async (req, res) => {
    const rawCert = typeof req.query.cert === "string" ? req.query.cert.trim().toUpperCase() : "";
    if (!rawCert) {
      return res.status(400).json({ error: "Certificate serial number (cert) is required." });
    }

    const supabase = getSupabaseAdmin();
    if (!supabase) {
      return res.status(503).json({ error: "Database service unavailable." });
    }

    const { data: cert, error } = await supabase
      .from("certificates")
      .select("*")
      .eq("certificate_no", rawCert)
      .maybeSingle();

    if (error) {
      return res.status(500).json({ error: error.message });
    }
    if (!cert) {
      return res.status(404).json({ error: "Certificate serial number not found." });
    }

    return res.json({
      certificate: {
        id: cert.id,
        certificateNumber: cert.certificate_no,
        serviceType: cert.type,
        studentName: cert.holder_name,
        rollNumber: cert.roll_number,
        course: cert.course || "B.Tech",
        branch: cert.branch || "Engineering",
        regulation: cert.regulation || "NR20",
        yearOfPassing: cert.year_of_passing || new Date(cert.issued_at).getFullYear().toString(),
        cgpa: Number(cert.cgpa || 0),
        division: cert.division || "FIRST CLASS",
        issueDate: new Date(cert.issued_at).toLocaleDateString("en-GB", {
          day: "2-digit",
          month: "long",
          year: "numeric",
        }),
        isValid: cert.status === "valid",
        signedBy: cert.signed_by || "Controller of Examinations, NSRIT",
        remarks: cert.remarks || undefined,
      },
    });
  });

  // Update certificate validity status (COE ONLY)
  router.patch("/certificates/:certificateNo/status", requireAuth(["coe"]), async (req, res) => {
    const authReq = req as AuthenticatedRequest;
    const profile = authReq.userProfile!;
    const supabase = getSupabaseAdmin()!;
    const certNo = req.params.certificateNo.trim().toUpperCase();
    const status = req.body?.status;

    if (status !== "valid" && status !== "revoked") {
      return res.status(400).json({ error: "status must be 'valid' or 'revoked'." });
    }

    const { data, error } = await supabase
      .from("certificates")
      .update({ status })
      .eq("certificate_no", certNo)
      .select("*")
      .maybeSingle();

    if (error) {
      return res.status(500).json({ error: error.message });
    }
    if (!data) {
      return res.status(404).json({ error: "Certificate not found." });
    }

    await supabase.from("audit_log").insert({
      actor_id: profile.id,
      actor_name: profile.full_name,
      action: status === "revoked" ? "Certificate Revoked" : "Certificate Revalidated",
      target_id: certNo,
      metadata: { role: "coe", rollNumber: data.roll_number },
    });

    return res.json({ certificate: data });
  });

  // Update service fees / configuration (COE ONLY)
  router.patch("/services/:code", requireAuth(["coe"]), async (req, res) => {
    const authReq = req as AuthenticatedRequest;
    const profile = authReq.userProfile!;
    const supabase = getSupabaseAdmin()!;
    const code = req.params.code.trim();

    const updates: Record<string, any> = {};
    if (req.body?.fee !== undefined && Number.isFinite(Number(req.body.fee))) {
      updates.fee = Number(req.body.fee);
    }
    if (typeof req.body?.active === "boolean") {
      updates.active = req.body.active;
    }
    if (typeof req.body?.description === "string") {
      updates.description = req.body.description.trim();
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({ error: "No valid service updates provided." });
    }

    const { data, error } = await supabase
      .from("services")
      .update(updates)
      .eq("code", code)
      .select("*")
      .maybeSingle();

    if (error) {
      return res.status(500).json({ error: error.message });
    }
    if (!data) {
      return res.status(404).json({ error: "Service not found." });
    }

    await supabase.from("audit_log").insert({
      actor_id: profile.id,
      actor_name: profile.full_name,
      action: "Service Fee Updated",
      target_id: code,
      metadata: { role: "coe", remarks: JSON.stringify(updates) },
    });

    return res.json({ service: data });
  });

  return router;
}
