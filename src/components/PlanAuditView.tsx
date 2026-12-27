import { AlertTriangle, CheckCircle2, Info, ArrowRight } from 'lucide-react';
import { useState } from 'react';
import { PLAN_GAP_AUDIT } from '../data/gapAuditAndBundle';
import type { GapAuditItem, WorkspaceTab } from '../types';

interface PlanAuditViewProps {
  onNavigate: (tab: WorkspaceTab) => void;
}

export default function PlanAuditView({ onNavigate }: PlanAuditViewProps) {
  const [severityFilter, setSeverityFilter] = useState<'all' | GapAuditItem['severity']>('all');

  const filteredGaps =
    severityFilter === 'all'
      ? PLAN_GAP_AUDIT
      : PLAN_GAP_AUDIT.filter((g) => g.severity === severityFilter);

  const criticalCount = PLAN_GAP_AUDIT.filter((g) => g.severity === 'critical').length;
  const highCount = PLAN_GAP_AUDIT.filter((g) => g.severity === 'high').length;
  const mediumCount = PLAN_GAP_AUDIT.filter((g) => g.severity === 'medium').length;

  return (
    <div className="space-y-10">
      {/* Compact Answer-First Blueprint Summary */}
      <section className="bg-white border border-slate-200 rounded-lg p-6 md:p-8">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-6 border-b border-slate-200">
          <div className="max-w-3xl space-y-2">
            <p className="text-xs font-medium text-slate-500">
              মূল পরিকল্পনা বিশ্লেষণ · Infinix NOTE Edge (৮ GB RAM, Android 16) · Termux + Web হাইব্রিড
            </p>
            <h1 className="text-2xl md:text-3xl font-bold text-slate-900 tracking-tight text-balance">
              প্রজেক্ট প্ল্যান অডিট, ৮টি চিহ্নিত গ্যাপ ও পূর্ণাঙ্গ উন্নয়ন
            </h1>
            <p className="text-sm md:text-base text-slate-600 leading-relaxed">
              আপনার HTML পরিকল্পনার মূল আর্কিটেকচার (Termux + FastAPI + ৪×৪ Contact Sheet + ২-মিনিটের রিভিউ পজ) মোবাইল হার্ডওয়্যারের জন্য অত্যন্ত বাস্তবসম্মত। তবে সরাসরি কোডে নামলে{' '}
              <span className="font-semibold text-slate-900">৮টি বড় কারিগরি গ্যাপ</span> ভিডিও সিঙ্ক, API কোটা ও বড় ফাইলে এরর তৈরি করত—যেগুলো এখানে সমাধান করে সরাসরি চলমান স্টুডিও এবং Termux বান্ডেল তৈরি করা হয়েছে।
            </p>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('studio')}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E3A8A] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              লাইভ স্টুডিও খুলুন
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* 4-column Key Audit Metrics */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 pt-6">
          <div>
            <div className="text-2xl font-bold text-[#1E3A8A] font-mono tabular-nums">
              {PLAN_GAP_AUDIT.length}টি গ্যাপ
            </div>
            <div className="text-xs text-slate-600 mt-1">
              {criticalCount} Critical · {highCount} High · {mediumCount} Medium সমাধানকৃত
            </div>
          </div>
          <div>
            <div className="text-2xl font-bold text-slate-900 font-mono tabular-nums">
              ±০.০৫ সে.
            </div>
            <div className="text-xs text-slate-600 mt-1">
              Audio-First Segment Lock-এ অডিও-ভিডিও সিঙ্ক নিখুঁত
            </div>
          </div>
          <div>
            <div className="text-2xl font-bold text-slate-900 font-mono tabular-nums">
              &lt; ৬ MB / চাঙ্ক
            </div>
            <div className="text-xs text-slate-600 mt-1">
              Groq Whisper ২৫ MB লিমিট এড়াতে ৩২kbps ২০-মি. সেগমেন্ট
            </div>
          </div>
          <div>
            <div className="text-2xl font-bold text-slate-900 font-mono tabular-nums">
              ৪টি ফাইল
            </div>
            <div className="text-xs text-slate-600 mt-1">
              উন্নত server.py, index.html, requirements.txt ও setup_termux.sh
            </div>
          </div>
        </div>
      </section>

      {/* Upgraded 10-Step Pipeline Architecture */}
      <section className="bg-white border border-slate-200 rounded-lg p-6 md:p-8 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              উন্নত ও গ্যাপ-মুক্ত ১০-ধাপের অটোমেশন পাইপলাইন
            </h2>
            <p className="text-sm text-slate-600">
              আগের ৮ ধাপের সাথে Embedded SRT চেক, Groq চাঙ্কিং, সিরিজ মেমোরি ও Audio-First ক্লিপ সিঙ্ক যুক্ত করা হয়েছে।
            </p>
          </div>
          <span className="text-xs font-mono text-slate-500 whitespace-nowrap">
            1280×720 · libx264 ultrafast · -14 LUFS
          </span>
        </div>

        <div className="overflow-x-auto pt-2">
          <svg
            viewBox="0 0 860 220"
            className="w-full min-w-[680px] h-auto"
            role="img"
            aria-label="উন্নত ১০-ধাপের সিরিজ এক্সপ্লেনার পাইপলাইন"
          >
            <defs>
              <marker
                id="pipe-arrow"
                viewBox="0 0 10 10"
                refX="8"
                refY="5"
                markerWidth="6"
                markerHeight="6"
                orient="auto-start-reverse"
              >
                <path
                  d="M 1 1.5 L 8.5 5 L 1 8.5"
                  fill="none"
                  stroke="#475569"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </marker>
            </defs>

            {/* Row 1 */}
            <rect x="8" y="16" width="148" height="68" rx="6" fill="#F8FAFC" stroke="#CBD5E1" />
            <text x="82" y="42" textAnchor="middle" fontSize="13" fontWeight="600" fill="#0F172A">
              ১. স্টোরেজ ও মেমোরি
            </text>
            <text x="82" y="63" textAnchor="middle" fontSize="11.5" fill="#475569">
              ১.৫ GB+ ফ্রি স্পেস চেক
            </text>

            <line x1="158" y1="50" x2="178" y2="50" stroke="#475569" strokeWidth="1.4" markerEnd="url(#pipe-arrow)" />

            <rect x="182" y="16" width="148" height="68" rx="6" fill="#F8FAFC" stroke="#CBD5E1" />
            <text x="256" y="42" textAnchor="middle" fontSize="13" fontWeight="600" fill="#0F172A">
              ২. স্মার্ট সাবটাইটেল
            </text>
            <text x="256" y="63" textAnchor="middle" fontSize="11.5" fill="#475569">
              Embedded → Groq ২০মি.
            </text>

            <line x1="332" y1="50" x2="352" y2="50" stroke="#475569" strokeWidth="1.4" markerEnd="url(#pipe-arrow)" />

            <rect x="356" y="16" width="148" height="68" rx="6" fill="#F8FAFC" stroke="#CBD5E1" />
            <text x="430" y="42" textAnchor="middle" fontSize="13" fontWeight="600" fill="#0F172A">
              ৩. ৪×৪ Contact Sheet
            </text>
            <text x="430" y="63" textAnchor="middle" fontSize="11.5" fill="#475569">
              ৩২০px ফ্রেম + MM:SS
            </text>

            <line x1="506" y1="50" x2="526" y2="50" stroke="#475569" strokeWidth="1.4" markerEnd="url(#pipe-arrow)" />

            <rect x="530" y="16" width="148" height="68" rx="6" fill="#EFF6FF" stroke="#1D4ED8" strokeWidth="1.4" />
            <text x="604" y="42" textAnchor="middle" fontSize="13" fontWeight="600" fill="#1E3A8A">
              ৪. Gemini Vision
            </text>
            <text x="604" y="63" textAnchor="middle" fontSize="11.5" fill="#1E3A8A">
              RPM Pacer + অ্যাকশন JSON
            </text>

            <line x1="680" y1="50" x2="700" y2="50" stroke="#475569" strokeWidth="1.4" markerEnd="url(#pipe-arrow)" />

            <rect x="704" y="16" width="148" height="68" rx="6" fill="#EFF6FF" stroke="#1D4ED8" strokeWidth="1.4" />
            <text x="778" y="42" textAnchor="middle" fontSize="13" fontWeight="600" fill="#1E3A8A">
              ৫. গ্লসারি ও স্ক্রিপ্ট
            </text>
            <text x="778" y="63" textAnchor="middle" fontSize="11.5" fill="#1E3A8A">
              ২৫/৫০/২৫% + ফোনেটিক
            </text>

            {/* Connector */}
            <path
              d="M 778 86 L 778 112 L 82 112 L 82 132"
              fill="none"
              stroke="#475569"
              strokeWidth="1.4"
              strokeDasharray="4 4"
              markerEnd="url(#pipe-arrow)"
            />

            {/* Row 2 */}
            <rect x="8" y="136" width="148" height="68" rx="6" fill="#FFFFFF" stroke="#0F172A" strokeWidth="1.4" />
            <text x="82" y="162" textAnchor="middle" fontSize="13" fontWeight="600" fill="#0F172A">
              ৬. ২-মি. রিভিউ পজ
            </text>
            <text x="82" y="183" textAnchor="middle" fontSize="11.5" fill="#475569">
              বানান, টাইম ও ক্রপ এডিট
            </text>

            <line x1="158" y1="170" x2="178" y2="170" stroke="#475569" strokeWidth="1.4" markerEnd="url(#pipe-arrow)" />

            <rect x="182" y="136" width="148" height="68" rx="6" fill="#F8FAFC" stroke="#CBD5E1" />
            <text x="256" y="162" textAnchor="middle" fontSize="13" fontWeight="600" fill="#0F172A">
              ৭. আগে TTS ভয়েস
            </text>
            <text x="256" y="183" textAnchor="middle" fontSize="11.5" fill="#475569">
              edge-tts + ffprobe দৈর্ঘ্য
            </text>

            <line x1="332" y1="170" x2="352" y2="170" stroke="#475569" strokeWidth="1.4" markerEnd="url(#pipe-arrow)" />

            <rect x="356" y="136" width="148" height="68" rx="6" fill="#F8FAFC" stroke="#CBD5E1" />
            <text x="430" y="162" textAnchor="middle" fontSize="13" fontWeight="600" fill="#0F172A">
              ৮. Audio-Locked ক্লিপ
            </text>
            <text x="430" y="183" textAnchor="middle" fontSize="11.5" fill="#475569">
              setpts + ৯৪% ক্রপ + 720p
            </text>

            <line x1="506" y1="170" x2="526" y2="170" stroke="#475569" strokeWidth="1.4" markerEnd="url(#pipe-arrow)" />

            <rect x="530" y="136" width="148" height="68" rx="6" fill="#F8FAFC" stroke="#CBD5E1" />
            <text x="604" y="162" textAnchor="middle" fontSize="13" fontWeight="600" fill="#0F172A">
              ৯. পর্ব রেন্ডার + SRT
            </text>
            <text x="604" y="183" textAnchor="middle" fontSize="11.5" fill="#475569">
              -14 LUFS + অটো ক্লিনআপ
            </text>

            <line x1="680" y1="170" x2="700" y2="170" stroke="#475569" strokeWidth="1.4" markerEnd="url(#pipe-arrow)" />

            <rect x="704" y="136" width="148" height="68" rx="6" fill="#F0FDF4" stroke="#16A34A" strokeWidth="1.3" />
            <text x="778" y="162" textAnchor="middle" fontSize="13" fontWeight="600" fill="#166534">
              ১০. সিরিজ মার্জ
            </text>
            <text x="778" y="183" textAnchor="middle" fontSize="11.5" fill="#166534">
              সব পর্ব জোড়া + মেমোরি সেভ
            </text>
          </svg>
        </div>
      </section>

      {/* Interactive Gap Filter & Audit List */}
      <section className="bg-white border border-slate-200 rounded-lg p-6 md:p-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              চিহ্নিত গ্যাপ ও সমাধানের বিস্তারিত তালিকা
            </h2>
            <p className="text-sm text-slate-600">
              প্রতিটি গ্যাপ এবং তার বাস্তব ইঞ্জিনিয়ারিং সমাধান যাচাই করুন
            </p>
          </div>

          <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start">
            {(
              [
                { id: 'all', label: `সব (${PLAN_GAP_AUDIT.length})` },
                { id: 'critical', label: `Critical (${criticalCount})` },
                { id: 'high', label: `High (${highCount})` },
                { id: 'medium', label: `Medium (${mediumCount})` },
              ] as const
            ).map((btn) => (
              <button
                key={btn.id}
                type="button"
                onClick={() => setSeverityFilter(btn.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  severityFilter === btn.id
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {btn.label}
              </button>
            ))}
          </div>
        </div>

        <div className="divide-y divide-slate-200 border-t border-b border-slate-200">
          {filteredGaps.map((item) => (
            <article key={item.id} className="py-5 grid grid-cols-1 lg:grid-cols-12 gap-4">
              <div className="lg:col-span-3 space-y-1">
                <div className="flex items-center gap-2 text-xs font-mono">
                  <span className="font-semibold text-slate-900">{item.id}</span>
                  <span aria-hidden="true" className="text-slate-400">
                    ·
                  </span>
                  {item.severity === 'critical' && (
                    <span className="inline-flex items-center gap-1 text-[#DC2626] font-semibold">
                      <AlertTriangle className="w-3.5 h-3.5" />
                      Critical
                    </span>
                  )}
                  {item.severity === 'high' && (
                    <span className="inline-flex items-center gap-1 text-[#D97706] font-semibold">
                      <AlertTriangle className="w-3.5 h-3.5" />
                      High
                    </span>
                  )}
                  {item.severity === 'medium' && (
                    <span className="inline-flex items-center gap-1 text-[#1D4ED8] font-semibold">
                      <Info className="w-3.5 h-3.5" />
                      Medium
                    </span>
                  )}
                </div>
                <h3 className="text-base font-semibold text-slate-900">{item.area}</h3>
                <p className="text-xs text-[#16A34A] font-medium flex items-center gap-1 pt-0.5">
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                  <span>{item.impact}</span>
                </p>
              </div>

              <div className="lg:col-span-4 text-sm text-slate-600 leading-relaxed">
                <span className="block text-xs font-semibold text-slate-500 mb-1">
                  মূল প্ল্যানের সীমাবদ্ধতা
                </span>
                {item.originalPlanGap}
              </div>

              <div className="lg:col-span-5 text-sm text-slate-800 leading-relaxed bg-slate-50 border border-slate-200 rounded-md p-3.5">
                <span className="block text-xs font-semibold text-[#1E3A8A] mb-1">
                  বাস্তবায়িত সমাধান
                </span>
                {item.engineeringFix}
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Source Compatibility Matrix */}
      <section className="bg-white border border-slate-200 rounded-lg p-6 md:p-8 space-y-4">
        <h2 className="text-lg font-bold text-slate-900">
          ইনপুট সোর্স ও হার্ডওয়্যার সামঞ্জস্যতা
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm min-w-[600px]">
            <thead>
              <tr className="border-b-2 border-slate-900 text-slate-900">
                <th className="py-2.5 pr-4 font-semibold">সোর্সের ধরন</th>
                <th className="py-2.5 pr-4 font-semibold">অবস্থা</th>
                <th className="py-2.5 font-semibold">কার্যকরী পদ্ধতি</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-slate-700">
              <tr>
                <td className="py-3 pr-4 font-medium text-slate-900">
                  ব্রাউজার লোকাল MP4 / WebM (এই স্টুডিও)
                </td>
                <td className="py-3 pr-4 text-[#16A34A] font-semibold whitespace-nowrap">
                  সরাসরি সাপোর্টেড
                </td>
                <td className="py-3">
                  ২ GB ফাইল আপলোড ছাড়াই ব্রাউজার ক্যানভাসে ৪×৪ Contact Sheet তৈরি হয়ে Gemini Vision-এ যায়।
                </td>
              </tr>
              <tr>
                <td className="py-3 pr-4 font-medium text-slate-900">
                  ফোনের স্টোরেজ (<code className="font-mono text-xs">/sdcard/Download</code>)
                </td>
                <td className="py-3 pr-4 text-[#16A34A] font-semibold whitespace-nowrap">
                  Termux প্রধান পথ
                </td>
                <td className="py-3">
                  ডাবল কপি ছাড়াই Termux FastAPI সরাসরি ফাইল পড়ে ক্লিপ কাটে ও embedded `.srt` চেক করে।
                </td>
              </tr>
              <tr>
                <td className="py-3 pr-4 font-medium text-slate-900">
                  YouTube পাবলিক ভিডিও / ট্রেইলার
                </td>
                <td className="py-3 pr-4 text-[#1D4ED8] font-semibold whitespace-nowrap">
                  সাপোর্টেড (yt-dlp)
                </td>
                <td className="py-3">
                  শুধু সাবটাইটেল ও প্রয়োজনীয় টাইম-রেঞ্জ নামিয়ে ডেটা ও স্টোরেজ সাশ্রয় করে।
                </td>
              </tr>
              <tr>
                <td className="py-3 pr-4 font-medium text-slate-900">
                  Netflix / Prime / Chorki / Hoichoi
                </td>
                <td className="py-3 pr-4 text-[#DC2626] font-semibold whitespace-nowrap">
                  অসমর্থিত (DRM)
                </td>
                <td className="py-3">
                  DRM এনক্রিপশনের কারণে সরাসরি ক্লিপ কাটা সম্ভব নয়; বিকল্প হিসেবে ট্রেইলার ও মেটাডেটা ব্যবহার করুন।
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
