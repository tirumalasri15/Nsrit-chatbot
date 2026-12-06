import React from 'react';
import {
  User,
  GraduationCap,
  Building,
  Mail,
  Phone,
  Calendar,
  ShieldCheck,
  Award,
  CheckCircle2,
  FileText,
} from 'lucide-react';
import { StudentProfile } from '../../types';

interface StudentProfileViewProps {
  student: StudentProfile;
}

export const StudentProfileView: React.FC<StudentProfileViewProps> = ({ student }) => {
  return (
    <div className="space-y-6 pb-16">
      {/* Header */}
      <div>
        <h1 className="text-xl sm:text-2xl font-black text-slate-900 font-display tracking-tight">
          Student Academic Profile
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
          Autonomous Institutional Master Record from the Examination Cell
        </p>
      </div>

      {/* Main Profile Card */}
      <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden">
        {/* Banner */}
        <div className="h-28 bg-gradient-to-r from-blue-900 via-blue-950 to-indigo-950 relative">
          <div className="absolute inset-0 opacity-10 bg-[radial-gradient(#38bdf8_1px,transparent_1px)] [background-size:12px_12px]" />
        </div>

        {/* Profile Content */}
        <div className="px-6 sm:px-8 pb-8 pt-0 relative">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between -mt-12 mb-6 gap-4">
            <div className="flex items-end gap-4">
              <div className="w-24 h-24 rounded-3xl bg-blue-600 border-4 border-white shadow-lg text-white font-black text-3xl flex items-center justify-center font-display">
                {student.name.charAt(0)}
              </div>
              <div className="mb-1">
                <div className="flex items-center gap-2">
                  <h2 className="text-xl font-black text-slate-900 font-display">{student.name}</h2>
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-mono font-bold bg-blue-100 text-blue-800">
                    {student.rollNumber}
                  </span>
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  B.Tech {student.branch} • Regulation: {student.regulation}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <span className="px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 flex items-center gap-1.5 border border-emerald-200">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                <span>Active Autonomous Record</span>
              </span>
            </div>
          </div>

          {/* Academic Information Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 text-xs pt-4 border-t border-slate-100">
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/60">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
                Father's Name
              </span>
              <span className="font-bold text-slate-800 text-sm block">{student.fatherName}</span>
            </div>

            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/60">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
                Date of Birth (SSC Record)
              </span>
              <span className="font-bold text-slate-800 font-mono text-sm block">{student.dob}</span>
            </div>

            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/60">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
                Gender
              </span>
              <span className="font-bold text-slate-800 text-sm block">{student.gender}</span>
            </div>

            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/60">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
                Department / Branch
              </span>
              <span className="font-bold text-slate-800 text-sm block">{student.branch}</span>
            </div>

            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/60">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
                Semester & Regulation
              </span>
              <span className="font-bold text-slate-800 text-sm block">
                {student.year} • {student.regulation}
              </span>
            </div>

            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/60">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
                Cumulative CGPA
              </span>
              <span className="font-black text-blue-700 font-mono text-base block">
                {student.cgpa.toFixed(2)} / 10.0
              </span>
            </div>

            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/60">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
                Contact Phone
              </span>
              <span className="font-medium text-slate-800 text-sm block">{student.phone}</span>
            </div>

            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/60">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
                Institutional Email
              </span>
              <span className="font-mono text-blue-700 text-sm block truncate">{student.email}</span>
            </div>

            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/60">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
                Tenure Batch
              </span>
              <span className="font-mono text-slate-800 text-sm block">
                {student.admissionYear} - {student.completionYear}
              </span>
            </div>

            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/60 sm:col-span-2 lg:col-span-3">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
                Postal / Dispatch Address
              </span>
              <span className="font-medium text-slate-800 text-xs block">{student.address}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
