import React from 'react';
import { ShieldCheck } from 'lucide-react';
import { StudentProfile } from '../../types';

interface StudentProfileViewProps {
  student: StudentProfile;
}

export const StudentProfileView: React.FC<StudentProfileViewProps> = ({ student }) => {
  const fields = [
    { label: "Father's Name", value: student.fatherName },
    { label: 'Date of Birth (SSC Record)', value: student.dob, mono: true },
    { label: 'Gender', value: student.gender },
    { label: 'Department / Branch', value: student.branch },
    { label: 'Year & Regulation', value: `${student.year} • ${student.regulation}` },
    { label: 'Cumulative CGPA', value: `${student.cgpa.toFixed(2)} / 10.0`, mono: true, highlight: true },
    { label: 'Phone Number', value: student.phone, mono: true },
    { label: 'Institutional Email', value: student.email, mono: true },
    { label: 'Academic Batch', value: `${student.admissionYear}–${student.completionYear}`, mono: true },
  ];

  return (
    <div className="space-y-6 pb-10">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold text-[#1E3A5F] tracking-tight">
          Student Profile
        </h1>
        <p className="text-xs sm:text-sm text-[#64748B] mt-0.5">
          Institutional academic master record maintained by the Examination Cell.
        </p>
      </div>

      <div className="bg-white rounded-xl border border-[#E5EAF1] shadow-[0_1px_2px_rgba(30,58,95,0.04)] overflow-hidden">
        {/* Clean Navy Header Strip */}
        <div className="h-20 bg-[#1E3A5F]" />

        <div className="px-6 sm:px-8 pb-8 relative">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between -mt-10 mb-6 gap-4">
            <div className="flex items-end gap-4 min-w-0">
              {student.avatarUrl ? (
                <img
                  src={student.avatarUrl}
                  alt={student.name}
                  className="w-20 h-20 rounded-xl object-cover border-4 border-white shadow-sm bg-white shrink-0"
                />
              ) : (
                <div className="w-20 h-20 rounded-xl bg-[#3156A5] border-4 border-white shadow-sm text-white font-bold text-2xl flex items-center justify-center shrink-0">
                  {student.name.charAt(0)}
                </div>
              )}

              <div className="mb-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-lg sm:text-xl font-bold text-[#1E3A5F] truncate">
                    {student.name}
                  </h2>
                  <span className="px-2 py-0.5 rounded bg-[#3156A5]/10 text-[#3156A5] font-mono text-xs font-semibold">
                    {student.rollNumber}
                  </span>
                </div>
                <p className="text-xs text-[#64748B] mt-0.5">
                  {student.branch} • Regulation {student.regulation}
                </p>
              </div>
            </div>

            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#16845B]/10 text-[#16845B] border border-[#16845B]/20 self-start sm:self-auto">
              <ShieldCheck className="w-4 h-4" />
              <span>{student.status || 'Active Record'}</span>
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 pt-5 border-t border-[#E5EAF1]">
            {fields.map((field) => (
              <div
                key={field.label}
                className="p-4 rounded-lg bg-[#F5F7FB] border border-[#E5EAF1]"
              >
                <span className="text-[10px] font-semibold uppercase tracking-wider text-[#64748B] block mb-1">
                  {field.label}
                </span>
                <span
                  className={`text-sm font-semibold block truncate ${
                    field.mono ? 'font-mono' : ''
                  } ${field.highlight ? 'text-[#3156A5]' : 'text-[#1F2937]'}`}
                >
                  {field.value}
                </span>
              </div>
            ))}

            <div className="p-4 rounded-lg bg-[#F5F7FB] border border-[#E5EAF1] sm:col-span-2 lg:col-span-3">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-[#64748B] block mb-1">
                Postal / Dispatch Address
              </span>
              <span className="text-xs font-medium text-[#1F2937]">{student.address}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
