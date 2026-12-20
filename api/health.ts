export default function handler(_req: any, res: any) {
  return res.status(200).json({
    status: 'ok',
    service: 'NSRIT Examination Management System (EMS)',
    aiConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()),
    runtime: 'vercel-serverless',
    timestamp: new Date().toISOString(),
  });
}
