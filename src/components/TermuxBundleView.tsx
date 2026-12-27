import { Check, Copy, Download, Terminal } from 'lucide-react';
import { useState } from 'react';
import { TERMUX_BUNDLE_FILES } from '../data/gapAuditAndBundle';

export default function TermuxBundleView() {
  const [activeFile, setActiveFile] = useState(TERMUX_BUNDLE_FILES[1].filename);
  const [copiedFile, setCopiedFile] = useState<string | null>(null);

  const selected =
    TERMUX_BUNDLE_FILES.find((f) => f.filename === activeFile) || TERMUX_BUNDLE_FILES[0];

  function copyContent(filename: string, content: string) {
    navigator.clipboard.writeText(content).then(() => {
      setCopiedFile(filename);
      setTimeout(() => setCopiedFile(null), 2000);
    });
  }

  function downloadFile(filename: string, content: string) {
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }

  function downloadAllFiles() {
    TERMUX_BUNDLE_FILES.forEach((f, idx) => {
      setTimeout(() => downloadFile(f.filename, f.content), idx * 180);
    });
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <section className="bg-white border border-slate-200 rounded-lg p-6 md:p-8 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-slate-200">
          <div>
            <p className="text-xs font-mono text-slate-500">
              Android 16 · Infinix NOTE Edge (৮ GB RAM) · Termux + FastAPI + edge-tts + FFmpeg
            </p>
            <h1 className="text-2xl font-bold text-slate-900 mt-1">
              গ্যাপ-মুক্ত Termux মোবাইল বান্ডেল (GitHub-এর জন্য প্রস্তুত ৪টি ফাইল)
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              আপনার মূল HTML পরিকল্পনায় থাকা ৩টি ফাইলের সাথে ১-ক্লিক <code className="font-mono text-xs">setup_termux.sh</code> যুক্ত করে সম্পূর্ণ রানিং কোড দেওয়া হয়েছে। প্রতিটি গ্যাপ (Audio-Locked ক্লিপ, Groq ২০-মি. চাঙ্কিং, এমবেডেড SRT ও সিরিজ মেমোরি) এতে বিল্ট-ইন আছে।
            </p>
          </div>
          <button
            type="button"
            onClick={downloadAllFiles}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E3A8A] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer self-start"
          >
            <Download className="w-4 h-4" />
            সব ৪টি ফাইল ডাউনলোড
          </button>
        </div>

        {/* File Switcher Tabs */}
        <div className="flex flex-wrap items-center gap-2">
          {TERMUX_BUNDLE_FILES.map((file) => (
            <button
              key={file.filename}
              type="button"
              onClick={() => setActiveFile(file.filename)}
              className={`px-3.5 py-2 text-xs font-mono font-medium rounded-md border transition-colors whitespace-nowrap cursor-pointer ${
                activeFile === file.filename
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
              }`}
            >
              {file.filename}
            </button>
          ))}
        </div>

        {/* Selected File Inspector */}
        <div className="border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <div className="text-sm font-mono font-semibold text-slate-900">
                {selected.filename}
              </div>
              <div className="text-xs text-slate-600">{selected.purposeBn}</div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => copyContent(selected.filename, selected.content)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-100 rounded-md cursor-pointer"
              >
                {copiedFile === selected.filename ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-[#16A34A]" />
                    কপি হয়েছে
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    কপি করুন
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => downloadFile(selected.filename, selected.content)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#1E3A8A] bg-blue-50 hover:bg-blue-100 rounded-md cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                ডাউনলোড
              </button>
            </div>
          </div>
          <pre className="p-4 text-xs font-mono bg-[#0F172A] text-slate-100 overflow-x-auto max-h-[480px] leading-relaxed">
            {selected.content}
          </pre>
        </div>
      </section>

      {/* Step-by-Step Termux Runbook */}
      <section className="bg-white border border-slate-200 rounded-lg p-6 md:p-8 space-y-4">
        <div className="flex items-center gap-2">
          <Terminal className="w-4 h-4 text-[#1D4ED8]" />
          <h2 className="text-lg font-bold text-slate-900">
            ফোনের Termux-এ চালানোর ধাপ (Private GitHub + Android 16)
          </h2>
        </div>

        <ol className="space-y-3 text-sm text-slate-700 list-decimal pl-5">
          <li>
            উপরের ৪টি ফাইল আপনার একটি <strong>Private GitHub Repository</strong>-তে আপলোড করুন।
          </li>
          <li>
            ফোনের Android Settings → Apps → Termux → Battery-তে গিয়ে <strong>Unrestricted</strong> নির্বাচন করুন।
          </li>
          <li>
            Termux খুলে নিচের কমান্ডগুলো চালান:
            <pre className="mt-2 p-3 text-xs font-mono bg-slate-900 text-slate-100 rounded-md overflow-x-auto">
{`git clone https://github.com/YOUR_USERNAME/YOUR_PRIVATE_REPO.git
cd YOUR_PRIVATE_REPO
bash setup_termux.sh`}
            </pre>
          </li>
          <li>
            আপনার লোকাল ক্রেডেনশিয়াল Termux এনভায়রনমেন্টে সেট করে সার্ভার চালু করুন ও Chrome-এ <code className="font-mono text-xs">http://127.0.0.1:8000</code> ওপেন করুন:
            <pre className="mt-2 p-3 text-xs font-mono bg-slate-900 text-slate-100 rounded-md overflow-x-auto">
{`export GEMINI_API_KEY="YOUR_KEY"
python server.py`}
            </pre>
          </li>
          <li>
            ভবিষ্যতে কোনো আপডেট করলে রিপো ফোল্ডারে শুধু <code className="font-mono text-xs">git pull</code> দিলেই নতুন ভার্সন চলে আসবে।
          </li>
        </ol>
      </section>
    </div>
  );
}
